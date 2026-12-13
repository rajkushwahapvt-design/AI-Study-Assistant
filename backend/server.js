import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";

import { connectDB, disconnectDB } from "./config/db.js";
import { authenticateToken } from "./middleware/auth.js";
import {
    aiLimiter,
    apiLimiter,
    helmetMiddleware,
    noSqlSanitizer
} from "./middleware/security.js";
import authRoutes from "./routes/auth.js";
import studyRoutes from "./routes/study.js";
import aiRoutes from "./routes/ai.js";
import {
    FALLBACK_MODEL,
    MODEL,
    generateTextWithFallback,
    mapGeminiHttpError
} from "./services/gemini.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REACT_DIST_DIR = path.resolve(__dirname, "..", "frontend", "dist");

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is missing!");
    process.exit(1);
}

// Security headers & body parsing
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmetMiddleware);

// CORS CONFIGURATION
const envOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const allowedOrigins = [
    "https://rajkushwahapvt-design.github.io",
    `http://127.0.0.1:${PORT}`,
    `http://localhost:${PORT}`,
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:5050",
    "http://localhost:5050",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    ...envOrigins
];

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            const err = new Error("Origin not allowed by CORS");
            err.status = 403;
            return callback(err);
        },
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);

app.use(express.json({ limit: "1mb" }));
app.use(noSqlSanitizer);
app.use("/api", apiLimiter);

// HEALTH CHECK
app.get("/api/health", (_req, res) => {
    res.json({
        success: true,
        message: "AI Study Assistant MERN Backend is running!"
    });
});

// AUTH, STUDY & GEMINI AI ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/study", studyRoutes);
app.use("/api/ai", aiRoutes);

// PROTECTED GENERAL AI GENERATION ROUTE
app.post("/api/generate", authenticateToken, aiLimiter, async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                error: "Please provide a valid prompt."
            });
        }

        if (prompt.length > 30000) {
            return res.status(400).json({
                success: false,
                error: "Prompt is too long."
            });
        }

        const { text, model } = await generateTextWithFallback(prompt);

        return res.json({
            success: true,
            text,
            model
        });
    } catch (error) {
        console.error("Final Backend Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({
            success: false,
            error: message
        });
    }
});

// API 404 HANDLER
app.use("/api", (_req, res) => {
    res.status(404).json({
        success: false,
        error: "API endpoint not found."
    });
});

// SERVE BUILT REACT PRODUCTION BUNDLE (frontend/dist)
if (fs.existsSync(REACT_DIST_DIR)) {
    app.use(express.static(REACT_DIST_DIR));
    app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(REACT_DIST_DIR, "index.html"));
    });
} else {
    app.get("/", (_req, res) => {
        res.json({
            success: true,
            message:
                "Backend running. Build frontend (npm --prefix frontend run build) or run Vite dev server."
        });
    });
}

// GLOBAL ERROR HANDLER
app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && "body" in err) {
        return res.status(400).json({
            success: false,
            error: "Malformed JSON payload."
        });
    }

    const status = err.status || 500;
    const message =
        status >= 500 && process.env.NODE_ENV === "production"
            ? "Internal server error."
            : err.message || "Internal server error.";

    if (status >= 500) {
        console.error("Unhandled Server Error:", err);
    }

    return res.status(status).json({
        success: false,
        error: message
    });
});

// CONNECT TO MONGODB & START SERVER
async function startServer() {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
            console.log(`Primary model: ${MODEL}`);
            console.log(`Fallback model: ${FALLBACK_MODEL}`);
        });

        const shutdown = async () => {
            console.log("Shutting down server...");
            server.close(async () => {
                await disconnectDB();
                process.exit(0);
            });
        };

        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
}

startServer();
