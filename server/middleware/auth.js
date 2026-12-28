import User from "../models/User.js";
import { readToken } from "../lib/token.js";
import { AppError } from "./error.js";

// Runs before every private route. It reads the token and finds the user.
export const protectRoute = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  let userId;

  try {
    userId = readToken(token);
  } catch {
    throw new AppError(401, "Please login again.");
  }

  req.user = await User.findById(userId);
  if (!req.user) throw new AppError(401, "Please login again.");
  next();
};
