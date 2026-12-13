import User from "../models/User.js";
import { verifyAccessToken } from "../utils/tokens.js";

/**
 * Middleware that requires a valid Bearer JWT access token.
 */
export async function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                error: "Authentication required. Please sign in."
            });
        }

        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                success: false,
                error: "Authentication token missing."
            });
        }

        const payload = verifyAccessToken(token);
        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({
                success: false,
                error: "Account no longer exists. Please sign in again."
            });
        }

        req.user = {
            id: String(user._id),
            name: user.name,
            email: user.email,
            role: user.role
        };

        return next();
    } catch (error) {
        const isExpired = error.name === "TokenExpiredError";
        return res.status(401).json({
            success: false,
            code: isExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
            error: isExpired
                ? "Session expired. Refreshing authentication..."
                : "Invalid authentication token. Please sign in again."
        });
    }
}
