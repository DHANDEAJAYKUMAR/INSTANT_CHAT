import { Server } from "socket.io";
import User, { isOnline } from "../models/User.js";
import { connectDB } from "./db.js";
import { readToken } from "./token.js";

let io;

// Which browser tabs of each user are connected now.
// Example: { "user id of Ajay": ["socket id of tab 1", "socket id of tab 2"] }
const userSocketMap = {};

// Sends a live event to all open tabs of one user.
export const sendToUser = (userId, event, data) => {
  if (Object.hasOwn(userSocketMap, userId)) io.to(userSocketMap[userId]).emit(event, data);
};

// Saves in MongoDB that this user is online now, or that he left now.
export const setOnline = (userId, online) => User.updateOne({ _id: userId }, { online, lastSeen: new Date() });

// Tells every connected browser who is online.
export const sendOnlineUsers = async () => {
  const users = await User.find({ $or: [{ online: true }, { isBot: true }] });
  io.emit("getOnlineUsers", users.filter(isOnline).map((user) => user._id));
};

export const startSocket = (server) => {
  io = new Server(server, { cors: { origin: "*" } });

  // Before the connection opens, check the login token. So nobody can read another person's messages.
  io.use(async (socket, next) => {
    try {
      socket.userId = readToken(socket.handshake.auth.token);
      await connectDB();
      next();
    } catch {
      next(new Error("Please login again."));
    }
  });

  io.on("connection", async (socket) => {
    const { userId } = socket;

    // Add these first. Events can come while the database is still working.
    userSocketMap[userId] = [...(userSocketMap[userId] || []), socket.id];

    socket.on("typing", (receiverId) => sendToUser(receiverId, "typing", userId));

    // Every 25 seconds Socket.IO checks that the browser is still there. We save that time.
    socket.conn.on("heartbeat", () => run(setOnline(userId, true)));

    socket.on("disconnect", () => {
      userSocketMap[userId] = userSocketMap[userId].filter((id) => id !== socket.id);
      if (userSocketMap[userId].length === 0) delete userSocketMap[userId];

      // Wait 5 seconds. After a page refresh, or if another tab is open, the user is still here.
      setTimeout(() => {
        if (!userSocketMap[userId]) run(setOnline(userId, false).then(sendOnlineUsers));
      }, 5000);
    });

    run(setOnline(userId, true).then(sendOnlineUsers));
  });
};

// Socket events are not requests, so their errors are only written in the logs.
const run = (work) => work.catch((error) => console.error("Socket work failed:", error.message));
