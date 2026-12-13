import mongoose from "mongoose";

/**
 * Connect to MongoDB using the configured MONGODB_URI.
 */
export async function connectDB() {
    const mongoUri = (process.env.MONGODB_URI || process.env.MONGO_URI || "").trim();

    if (!mongoUri) {
        throw new Error("MONGODB_URI is missing in environment variables.");
    }

    mongoose.set("strictQuery", true);

    await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 15000
    });

    console.log("MongoDB connected successfully.");
}

/**
 * Gracefully close the MongoDB connection on process termination.
 */
export async function disconnectDB() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        console.log("MongoDB disconnected.");
    }
}
