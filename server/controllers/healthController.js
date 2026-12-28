import User from "../models/User.js";
import { cloudinary } from "../lib/cloudinary.js";
import { connectDB } from "../lib/db.js";
import { SETTINGS } from "../lib/settings.js";

// Runs one small check and returns "ok" or "not working".
const test = async (check) => {
  try {
    await check();
    return "ok";
  } catch (error) {
    const { message, http_code: code } = error.error || error; // Cloudinary keeps the details inside "error"
    console.error("Health check failed:", code || "", message);
    return code ? `not working (error ${code})` : "not working";
  }
};

// Open /api/health in the browser to see what is working. It never shows any key or password.
export const checkHealth = async (req, res) => {
  let accounts = 0;

  const [database, photos] = await Promise.all([
    test(async () => {
      await connectDB();
      accounts = await User.countDocuments({ isBot: { $ne: true }, isGuest: { $ne: true } });
    }),
    test(() => cloudinary.api.ping()),
  ]);

  res.json({ server: "ok", database, accounts, photos, missingSettings: SETTINGS.filter((name) => !process.env[name]) });
};
