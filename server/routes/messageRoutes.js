import express from "express";
import { protectRoute } from "../middleware/auth.js";
import {
  clearChat,
  deleteForEveryone,
  deleteForMe,
  getMessages,
  getUsers,
  markAsSeen,
  sendMessage,
} from "../controllers/messageController.js";

const messageRouter = express.Router();

messageRouter.use(protectRoute);

messageRouter.get("/users", getUsers);
messageRouter.get("/:id", getMessages);
messageRouter.put("/seen/:id", markAsSeen);
messageRouter.post("/send/:id", sendMessage);
messageRouter.put("/hide/:id", deleteForMe);
messageRouter.delete("/:id", deleteForEveryone);
messageRouter.put("/clear/:id", clearChat);

export default messageRouter;
