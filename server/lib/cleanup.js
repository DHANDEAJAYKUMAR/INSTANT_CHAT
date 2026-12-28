import User from "../models/User.js";
import Message from "../models/Message.js";

// Runs after the update that removed the demo: deletes the demo bot, the demo guests and their messages.
// Real accounts are never touched, because only demo accounts have an email that ends with "@instantchat.demo".
export const removeOldDemo = async () => {
  try {
    const demoPeople = await User.find({ email: /@instantchat\.demo$/ }).distinct("_id");
    if (demoPeople.length) {
      await Message.deleteMany({ $or: [{ senderId: { $in: demoPeople } }, { receiverId: { $in: demoPeople } }] });
      await User.deleteMany({ _id: { $in: demoPeople } });
    }
    for (const model of [User, Message]) await model.collection.dropIndex("expiresAt_1").catch(() => {});
    console.log("Old demo accounts removed:", demoPeople.length);
  } catch (error) {
    console.error("Old demo accounts are not removed:", error.message);
  }
};
