import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    password: { type: String, required: true }, // bcrypt hash, never the real password
    profilePic: { type: String, default: "" },
    bio: { type: String, default: "" },

    online: { type: Boolean, default: false },
    lastSeen: { type: Date },

    isBot: { type: Boolean, default: false },
    isGuest: { type: Boolean, default: false },
    expiresAt: { type: Date }, // only for guests
  },
  { timestamps: true }
);

// MongoDB deletes a guest by itself when this time is over.
userSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Fields that other people can see. Email and password are not here.
userSchema.statics.PUBLIC = "fullName profilePic bio online lastSeen isBot isGuest";

// Online means: connected, and we heard from the browser in the last 70 seconds. The bot is always online.
export const isOnline = (user) =>
  Boolean(user.isBot || (user.online && Date.now() - user.lastSeen < 70 * 1000));

const User = mongoose.model("User", userSchema);

export default User;
