import "./lib/settings.js"; // first, so that all other files get their settings
import http from "http";
import express from "express";
import cors from "cors";
import { connectDB } from "./lib/db.js";
import { startSocket } from "./lib/socket.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { checkHealth } from "./controllers/healthController.js";
import { errorHandler, notFound } from "./middleware/error.js";

const app = express();
const server = http.createServer(app);

// Socket.IO uses the same server, so normal requests and live messages come to one address.
startSocket(server);

app.use(cors());
app.use(express.json({ limit: "4mb" })); // photos come as text inside JSON, so the limit is 4 MB

// Open routes. GitHub shows the address of this server, so a visitor who opens it goes to the website.
app.get("/", (req, res) => res.redirect("https://instant-chat-frontend-side.vercel.app"));
app.get("/api/status", (req, res) => res.send("Server is live"));
app.get("/api/health", checkHealth);

// Every route below needs the database, so connect first. If it is already connected, this takes no time.
app.use("/api", async (req, res, next) => {
  await connectDB();
  next();
});

app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// Every error in the project comes here and goes to the browser as a clear message.
app.use(notFound);
app.use(errorHandler);

// Vercel starts the server by itself. On your computer we start it here.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => console.log("Server is running on port", PORT));
}

export default server;
