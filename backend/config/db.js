import dns from "node:dns";
import mongoose from "mongoose";

function extractDbNameFromUri(uri) {
    const withoutQuery = uri.split("?")[0];
    const schemeIdx = withoutQuery.indexOf("://");
    if (schemeIdx === -1) return "";
    const afterScheme = withoutQuery.slice(schemeIdx + 3);
    const slashIdx = afterScheme.indexOf("/");
    if (slashIdx === -1) return "";
    return afterScheme.slice(slashIdx + 1).trim();
}

/**
 * Connect to MongoDB using the configured MONGODB_URI.
 * Defaults to "ai_study_assistant" when the URI omits a database path (common in Atlas SRV URIs).
 */
export async function connectDB() {
    const mongoUri = (process.env.MONGODB_URI || process.env.MONGO_URI || "").trim();

    if (!mongoUri) {
        throw new Error("MONGODB_URI is missing in environment variables.");
    }

    const uriDbName = extractDbNameFromUri(mongoUri);
    const dbName = process.env.MONGODB_DB_NAME || uriDbName || "ai_study_assistant";

    mongoose.set("strictQuery", true);

    try {
        await mongoose.connect(mongoUri, {
            dbName,
            serverSelectionTimeoutMS: 15000
        });
    } catch (error) {
        // On some Windows networks, Node's c-ares SRV lookup fails with ECONNREFUSED on local DNS.
        if (
            mongoUri.startsWith("mongodb+srv://") &&
            (error?.code === "ECONNREFUSED" || error?.syscall === "querySrv")
        ) {
            dns.setServers(["8.8.8.8", "1.1.1.1"]);
            await mongoose.connect(mongoUri, {
                dbName,
                serverSelectionTimeoutMS: 15000
            });
        } else {
            throw error;
        }
    }

    console.log(
        `MongoDB connected successfully (database: ${mongoose.connection.name}).`
    );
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
