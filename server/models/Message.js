import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, default: "" },
    image: { type: String, default: "" }, // Cloudinary link
    seen: { type: Boolean, default: false },
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message" }, // the message that this one answers
    forwarded: { type: Boolean, default: false },
    hiddenFor: { type: [mongoose.Schema.Types.ObjectId], select: false }, // people who pressed "Delete for me"
  },
  { timestamps: true }
);

// Indexes work like the index of a book: MongoDB finds the messages of two people without reading all messages.
messageSchema.index({ senderId: 1, receiverId: 1, createdAt: 1 });
messageSchema.index({ receiverId: 1, seen: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
