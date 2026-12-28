import jwt from "jsonwebtoken";

// After login the user gets this token. It works for 7 days.
export const createToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Returns the user id inside the token. If the token is wrong or old, jwt.verify throws an error.
export const readToken = (token) => jwt.verify(token, process.env.JWT_SECRET).userId;
