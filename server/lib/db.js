import mongoose from "mongoose";
import { AppError } from "../middleware/error.js";
import { removeOldDemo } from "./cleanup.js";

let connection;

// An address with options, like ".../?retryWrites=true", opens MongoDB's default database, "test".
// The first version of this site saved its accounts and messages like that, so we keep the same rule.
// An address without options opens the database "chat-app".
const databaseName = (address) => (address?.includes("?") ? undefined : "chat-app");

// Connects to MongoDB once and uses the same connection for all requests.
// If it fails, the next request tries again.
export const connectDB = () => {
  if (!connection) {
    const address = process.env.MONGODB_URI;

    connection = mongoose
      .connect(address, { dbName: databaseName(address), serverSelectionTimeoutMS: 8000 })
      .then(removeOldDemo)
      .catch((error) => {
        connection = undefined;
        console.error("MongoDB is not connected:", error.message);
        throw new AppError(503, "The database is not answering. Please try again after one minute.");
      });
  }
  return connection;
};
