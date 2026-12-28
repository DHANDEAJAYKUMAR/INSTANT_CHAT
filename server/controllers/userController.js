import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { savePhoto } from "../lib/cloudinary.js";
import { createGuest } from "../lib/demo.js";
import { createToken } from "../lib/token.js";
import { AppError } from "../middleware/error.js";

// What the browser gets about the logged in user. The password hash is never sent.
const myDetails = ({ _id, fullName, email, profilePic, bio, isGuest }) => ({ _id, fullName, email, profilePic, bio, isGuest });

const sendLogin = (res, user) => res.json({ success: true, user: myDetails(user), token: createToken(user._id) });

const readText = (value, name, maxLength) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new AppError(400, `Please enter ${name}.`);
  if (text.length > maxLength) throw new AppError(400, `Please keep ${name} below ${maxLength} letters.`);
  return text;
};

export const signup = async (req, res) => {
  const fullName = readText(req.body?.fullName, "your name", 50);
  const email = readText(req.body.email, "your email", 100).toLowerCase();
  const { password } = req.body;

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new AppError(400, "Please enter a correct email.");
  if (typeof password !== "string" || password.length < 6) throw new AppError(400, "The password needs at least 6 letters.");

  if (await User.exists({ email })) throw new AppError(409, "This email already has an account. Please login.");

  // Only the bcrypt hash is saved. Nobody can get the real password back from it.
  const user = await User.create({
    fullName,
    email,
    password: await bcrypt.hash(password, 10),
    bio: "Hi, I am using Instant Chat.",
  });

  sendLogin(res, user);
};

export const login = async (req, res) => {
  const email = readText(req.body?.email, "your email", 100).toLowerCase();
  const { password } = req.body;
  if (typeof password !== "string" || !password) throw new AppError(400, "Please enter your password.");

  // Some old accounts were saved with capital letters in the email, so check both ways.
  const user = await User.findOne({ email: { $in: [email, req.body.email.trim()] } });
  const isCorrect = user && (await bcrypt.compare(password, user.password));

  // The same message for both cases, so nobody can check which emails have an account.
  if (!isCorrect) throw new AppError(401, "The email or password is wrong.");

  sendLogin(res, user);
};

export const startDemo = async (req, res) => {
  sendLogin(res, await createGuest());
};

export const checkAuth = (req, res) => {
  res.json({ success: true, user: myDetails(req.user) });
};

export const updateProfile = async (req, res) => {
  const { user } = req;

  user.fullName = readText(req.body?.fullName, "your name", 50);
  user.bio = readText(req.body.bio, "something about you", 150);
  if (req.body.profilePic) user.profilePic = await savePhoto(req.body.profilePic);
  await user.save();

  res.json({ success: true, user: myDetails(user) });
};
