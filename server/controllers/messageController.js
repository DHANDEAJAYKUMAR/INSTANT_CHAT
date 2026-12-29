import mongoose from "mongoose";
import Message from "../models/Message.js";
import User, { isOnline } from "../models/User.js";
import { deletePhoto, savePhoto } from "../lib/cloudinary.js";
import { sendOnlineUsers, sendToUser, setOnline } from "../lib/socket.js";
import { AppError } from "../middleware/error.js";

// The id in the address must be a real MongoDB id.
const readId = (id, problem = "This person is not found.") => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, problem);
  return id;
};

// Every message that I can see: sent by me or to me, and not deleted by me for myself.
const myMessages = (me) => ({
  hiddenFor: { $ne: me },
  $or: [{ senderId: me }, { receiverId: me }],
});

// The same, but only with one person.
const chatWith = (me, person) => ({
  hiddenFor: { $ne: me },
  $or: [
    { senderId: me, receiverId: person },
    { senderId: person, receiverId: me },
  ],
});

// A reply saves only the id of the old message, like a foreign key in SQL. "populate" is the JOIN.
// If that message is deleted, the JOIN finds nothing, so the old text does not stay inside the reply.
const quoteFor = (me) => ({ path: "replyTo", select: "senderId text image", match: { hiddenFor: { $ne: me } } });

// Finds one message of mine, or stops with a clear error.
const findMyMessage = async (id, me) => {
  const message = await Message.findOne({ _id: readId(id, "This message is not found."), ...myMessages(me) });
  if (!message) throw new AppError(404, "This message is already deleted.");
  return message;
};

// Left side list: every person, with the last message and the number of unread messages.
export const getUsers = async (req, res) => {
  const me = req.user;
  await setOnline(me._id, true);
  if (!isOnline(me)) await sendOnlineUsers(); // he just came, so tell the others

  const people = await User.find({ _id: { $ne: me._id } }).select(User.PUBLIC).lean();

  // Same idea as SQL: WHERE sender = me OR receiver = me, ORDER BY time, GROUP BY the other person
  const chats = await Message.aggregate([
    { $match: myMessages(me._id) },
    { $unset: "hiddenFor" },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ["$senderId", me._id] }, "$receiverId", "$senderId"] },
        lastMessage: { $first: "$$ROOT" },
        // Unread = sent to me and seen is false
        unseen: { $sum: { $cond: [{ $and: [{ $eq: ["$receiverId", me._id] }, { $eq: ["$seen", false] }] }, 1, 0] } },
      },
    },
  ]);
  const chatOf = Object.fromEntries(chats.map((chat) => [chat._id, chat]));

  const users = people.map((person) => ({
    ...person,
    online: isOnline(person),
    lastMessage: chatOf[person._id]?.lastMessage || null,
    unseen: chatOf[person._id]?.unseen || 0,
  }));

  res.json({ success: true, users });
};

// Marks all messages of one person to me as seen, and tells that person.
const markSeen = async (me, personId) => {
  const { modifiedCount } = await Message.updateMany({ senderId: personId, receiverId: me, seen: false }, { seen: true });
  if (modifiedCount) sendToUser(personId, "messagesSeen", me);
};

// Opens the chat with one person: the last 200 messages, oldest first.
export const getMessages = async (req, res) => {
  const me = req.user._id;
  const person = readId(req.params.id);

  await markSeen(me, person);

  const messages = await Message.find(chatWith(me, person)).sort({ createdAt: -1 }).limit(200).populate(quoteFor(me));
  res.json({ success: true, messages: messages.reverse() });
};

export const markAsSeen = async (req, res) => {
  await markSeen(req.user._id, readId(req.params.id));
  res.json({ success: true });
};

// What to send: new text, a new photo, or a copy of an old message (Forward).
const readContent = async (body, me) => {
  if (body.forwardId) {
    const { text, image } = await findMyMessage(body.forwardId, me);
    return { text, image, forwarded: true };
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text && !body.image) throw new AppError(400, "Please type a message.");
  if (text.length > 2000) throw new AppError(400, "Please keep the message below 2000 letters.");

  return { text, image: body.image ? await savePhoto(body.image) : "" };
};

export const sendMessage = async (req, res) => {
  const me = req.user._id;
  const receiver = await User.findById(readId(req.params.id));
  if (!receiver) throw new AppError(404, "This person is not here now.");

  const body = req.body || {};
  const content = await readContent(body, me);

  // Reply: the old message must be from this same chat, so nobody can read other chats with this.
  const isReply = mongoose.isValidObjectId(body.replyTo);
  const quoted = isReply ? await Message.exists({ _id: body.replyTo, ...chatWith(me, receiver._id) }) : null;

  // 1. Save in MongoDB
  const message = await Message.create({ senderId: me, receiverId: receiver._id, ...content, replyTo: quoted?._id });

  // A reply also shows the old message, but not to a person who deleted it for himself.
  const forMe = (await message.populate(quoteFor(me))).toJSON();
  const forReceiver = (await message.populate(quoteFor(receiver._id))).toJSON();

  // 2. Send it live to the receiver's browser
  sendToUser(receiver._id, "newMessage", forReceiver);

  // 3. Answer the sender
  res.json({ success: true, message: forMe });
};

// Delete for me: the message stays in the database, but I do not see it any more.
export const deleteForMe = async (req, res) => {
  const me = req.user._id;
  const message = await findMyMessage(req.params.id, me);

  await Message.updateOne({ _id: message._id }, { $addToSet: { hiddenFor: me } });
  sendToUser(me, "messageDeleted", message._id); // for my other open tabs

  res.json({ success: true });
};

// Delete for everyone: the message goes out of the database, so both people lose it. Only the sender can do it.
export const deleteForEveryone = async (req, res) => {
  const me = req.user._id;
  const message = await findMyMessage(req.params.id, me);
  if (!message.senderId.equals(me)) throw new AppError(403, "Only the sender can delete a message for everyone.");

  await message.deleteOne();
  sendToUser(message.receiverId, "messageDeleted", message._id);
  sendToUser(me, "messageDeleted", message._id);

  // A forwarded message uses the same photo, so delete the photo only when no other message has it.
  if (message.image && !(await Message.exists({ image: message.image }))) await deletePhoto(message.image);

  res.json({ success: true });
};

// Clear chat: "Delete for me" for all messages with one person.
export const clearChat = async (req, res) => {
  const me = req.user._id;
  const person = readId(req.params.id);

  await Message.updateMany(chatWith(me, person), { $addToSet: { hiddenFor: me } });
  sendToUser(me, "chatCleared", person);

  res.json({ success: true });
};
