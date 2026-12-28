import User from "../models/User.js";
import Message from "../models/Message.js";
import { sendToUser } from "./socket.js";
import { AppError } from "../middleware/error.js";

// "Try demo" gives a visitor a guest account, so he can test the chat without sign up.
// Guests see only the Demo Bot and other guests. Guest accounts and their messages are deleted after one day.
const ONE_DAY = 24 * 60 * 60 * 1000;

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

const BOT = {
  fullName: "Demo Bot",
  bio: "I am a small program. I answer your messages, so you can test this chat alone.",
  password: "nobody can login as bot",
  isBot: true,
};
let bot;

// Finds the Demo Bot, or creates it the first time.
export const getBot = async () => {
  if (!bot) bot = await User.findOneAndUpdate({ email: "bot@instantchat.demo" }, { $set: BOT }, { upsert: true, returnDocument: "after" });
  return bot;
};

export const createGuest = async () => {
  if ((await User.countDocuments({ isGuest: true })) >= 300) {
    throw new AppError(429, "Too many people are trying the demo now. Please create an account.");
  }

  const number = Math.floor(1000 + Math.random() * 9000);
  const guest = await User.create({
    fullName: `Guest ${number}`,
    email: `guest-${Date.now()}-${number}@instantchat.demo`,
    password: "nobody can login as guest",
    bio: "I am trying the demo.",
    isGuest: true,
    expiresAt: new Date(Date.now() + ONE_DAY),
  });

  await sendFromBot(await getBot(), guest, "Hi! I am a bot. Send me any message and see how fast the answer comes.");
  return guest;
};

const tips = [
  "This answer came through Socket.IO, without refreshing the page.",
  "See the two ticks near your message? They change colour when the other person opens the chat.",
  "Try a photo too. Press the picture button near the text box.",
  "Now open this site in a second tab and press Try demo again. You can chat between the two tabs.",
  "That is everything I know. Create an account to chat with real people.",
];

// The bot reads the message, shows "typing", and then answers.
export const answerFromBot = async (bot, user, message) => {
  await Message.updateMany({ senderId: user._id, receiverId: bot._id, seen: false }, { seen: true });
  sendToUser(user._id, "messagesSeen", bot._id);
  sendToUser(user._id, "typing", bot._id);
  await wait(1.2);

  const count = await Message.countDocuments({ senderId: user._id, receiverId: bot._id });
  const answer = message.image
    ? "Nice photo! It is saved in Cloudinary, and MongoDB keeps only its link."
    : tips[(count - 1) % tips.length];

  await sendFromBot(bot, user, answer);
};

const sendFromBot = async (bot, user, text) => {
  const message = await Message.create({ senderId: bot._id, receiverId: user._id, text, expiresAt: user.expiresAt });
  sendToUser(user._id, "newMessage", message);
};
