import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import mongoose from "mongoose";

import { connectDB } from "./config/db/index.js";
import AppError from "./utils/Error/AppError.js";
import globalErrorHandler from "./middleware/globalErrorHandler.js";

import authRoutes from "./routes/authRoutes/auth.routes.js";
import chatRoutes from "./routes/chatRoutes/chat.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

let server;

app.use(express.json());
app.use(cors());

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.get("/", (req, res) => {
  res.send("Nomado server is running.. ");
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);

app.get("/error", (req, res, next) => {
  next(new AppError("This is a test error!", 400));
});

app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server`, 404));
});

app.use(globalErrorHandler);


const startServer = async () => {
  try {
    await connectDB();
    console.log(" Database connected");

    server = app.listen(PORT, () => {
      console.log(` Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error(" Failed to start server", err);
    process.exit(1);
  }
};

startServer();


//graceful shutdown 
const shutdown = async (signal) => {
  console.log(`\n Received ${signal}. Shutting down gracefully...`);

  try {
    if (server) {
      server.close(() => {
        console.log(" HTTP server closed");
      });
    }

    await mongoose.connection.close(false);
    console.log(" MongoDB connection closed");

    process.exit(0);
  } catch (err) {
    console.error(" Error during shutdown", err);
    process.exit(1);
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("SIGQUIT", shutdown);

process.on("unhandledRejection", (err) => {
  console.error(" Unhandled Rejection:", err);
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  console.error(" Uncaught Exception:", err);
  shutdown("uncaughtException");
});
