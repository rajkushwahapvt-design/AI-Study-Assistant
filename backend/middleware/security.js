import helmet from "helmet";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { stripMongoOperators } from "../utils/validators.js";

/**
 * Configure HTTP security headers with Helmet.
 */
export const helmetMiddleware = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://cdn.jsdelivr.net"
            ],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            connectSrc: [
                "'self'",
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "https://ai-study-assistant-23tf.onrender.com"
            ],
            imgSrc: ["'self'", "data:"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'none'"]
        }
    },
    crossOriginResourcePolicy: { policy: "cross-origin" }
});

/**
 * Sanitize incoming request body against NoSQL operator injection.
 */
export function noSqlSanitizer(req, _res, next) {
    if (req.body && typeof req.body === "object") {
        req.body = stripMongoOperators(req.body);
    }
    next();
}

/**
 * Strict rate limiter for authentication routes to prevent brute-force attacks.
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many authentication attempts. Please try again in 15 minutes."
    }
});

/**
 * Rate limiter for AI generation calls to protect Gemini API quota.
 */
export const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 35,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
    message: {
        success: false,
        error: "AI request limit reached. Please wait a few minutes before generating more."
    }
});

/**
 * General API rate limiter.
 */
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 250,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many requests. Please slow down."
    }
});
