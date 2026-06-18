import mongoose from "mongoose";
import { config } from "./config.js";

let isConnected = false;

export async function connectDB() {
  if (isConnected) {
    return mongoose.connection;
  }
  try {
    await mongoose.connect(config.mongodbUri, {
      maxPoolSize: 20,
      minPoolSize: 5,
    });
    isConnected = true;
    console.log(`[PID: ${process.pid}] ✅ Mongoose connected.`);
    await mongoose.connection.syncIndexes();
    process.on("exit", () => {
      if (mongoose.connection.readyState === 1) {
        mongoose.connection.close();
      }
    });

    return mongoose.connection;
  } catch (error) {
    console.error(`[PID: ${process.pid}] ❌ Mongoose connection error:`, err);
    throw err;
  }
}

export function getConnection() {
  if (!isConnected) {
    throw new Error("Database not connected. Call connectDB() first.");
  }
  return mongoose.connection;
}
