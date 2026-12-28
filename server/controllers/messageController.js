import mongoose from "mongoose";
import Message from "../models/Message.js";
import User, { isOnline } from "../models/User.js";
import { savePhoto } from "../lib/cloudinary.js";
import { answerFromBot, getBot } from "../lib/demo.js";
import { sendOnlineUsers, sendToUser, setOnline } from "../lib/socket.js";
import { AppError } from "../middleware/error.js";

// The id in the address must be a real MongoDB id.
const readId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, "This person is not found.");
  return id;
};

// Left side list: every person, with the last message and the number of unread messages.
export const getUsers = async (req, res) => {
  const me = req.user;
  await Promise.all([setOnline(me._id, true), getBot()]);
  if (!isOnline(me)) await sendOnlineUsers(); // he just came, so tell the others

  // Guests see guests, members see members, and everybody sees the bot.
  const people = await User.find({
    _id: { $ne: me._id },
    $or: [{ isBot: true }, { isGuest: me.isGuest ? true : { $ne: true } }],
  }).select(User.PUBLIC).lean();

  // Same idea as SQL: WHERE sender = me OR receiver = me, ORDER BY time, GROUP BY the other person
  const chats = await Message.aggregate([
    { $match: { $or: [{ senderId: me._id }, { receiverId: me._id }] } },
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

  const messages = await Message.find({
    $or: [
      { senderId: me, receiverId: person },
      { senderId: person, receiverId: me },
    ],
  }).sort({ createdAt: -1 }).limit(200);

  res.json({ success: true, messages: messages.reverse() });
};

export const markAsSeen = async (req, res) => {
  await markSeen(req.user._id, readId(req.params.id));
  res.json({ success: true });
};

export const sendMessage = async (req, res) => {
  const sender = req.user;
  const receiver = await User.findById(readId(req.params.id));

  if (!receiver) throw new AppError(404, "This person is not here now.");
  if (!receiver.isBot && receiver.isGuest !== sender.isGuest) throw new AppError(403, "Guests can chat only with guests.");

  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text && !req.body?.image) throw new AppError(400, "Please type a message.");
  if (text.length > 2000) throw new AppError(400, "Please keep the message below 2000 letters.");

  // 1. Save in MongoDB
  const message = await Message.create({
    senderId: sender._id,
    receiverId: receiver._id,
    text,
    image: req.body.image ? await savePhoto(req.body.image) : "",
    expiresAt: sender.expiresAt,
  });

  // 2. Send it live to the receiver's browser
  sendToUser(receiver._id, "newMessage", message);

  // 3. Answer the sender
  res.json({ success: true, message });

  if (receiver.isBot) {
    answerFromBot(receiver, sender, message).catch((error) => console.error("Bot could not answer:", error.message));
  }
};
