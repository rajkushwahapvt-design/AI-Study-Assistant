import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const JWT_ISSUER = "ai-study-assistant";
const JWT_AUDIENCE = "ai-study-assistant-users";

function getSecrets() {
    const accessSecret = process.env.JWT_ACCESS_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;

    if (!accessSecret || accessSecret.length < 32) {
        throw new Error("JWT_ACCESS_SECRET must be set and at least 32 characters.");
    }
    if (!refreshSecret || refreshSecret.length < 32) {
        throw new Error("JWT_REFRESH_SECRET must be set and at least 32 characters.");
    }

    return { accessSecret, refreshSecret };
}

/**
 * Convert compact duration string (e.g. "15m", "7d") to milliseconds.
 */
export function parseDurationToMs(value, fallbackMs) {
    if (typeof value !== "string") return fallbackMs;
    const match = /^(\d+)([smhd])$/i.exec(value.trim());
    if (!match) return fallbackMs;

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000
    };

    return amount * multipliers[unit];
}

/**
 * Create a short-lived signed JWT access token for API authorization.
 */
export function signAccessToken(user) {
    const { accessSecret } = getSecrets();
    const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";

    return jwt.sign(
        {
            sub: String(user._id || user.id),
            email: user.email,
            role: user.role || "student",
            type: "access"
        },
        accessSecret,
        {
            algorithm: "HS256",
            expiresIn,
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE
        }
    );
}

/**
 * Create a longer-lived signed JWT refresh token with a unique jti.
 */
export function signRefreshToken(user) {
    const { refreshSecret } = getSecrets();
    const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "7d";
    const expiresMs = parseDurationToMs(expiresIn, 7 * 24 * 60 * 60 * 1000);

    const token = jwt.sign(
        {
            sub: String(user._id || user.id),
            jti: crypto.randomUUID(),
            type: "refresh"
        },
        refreshSecret,
        {
            algorithm: "HS256",
            expiresIn,
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE
        }
    );

    return {
        token,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + expiresMs)
    };
}

/**
 * Verify an access JWT and ensure its token type matches.
 */
export function verifyAccessToken(token) {
    const { accessSecret } = getSecrets();
    const payload = jwt.verify(token, accessSecret, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE
    });

    if (payload.type !== "access" || !payload.sub) {
        throw new Error("Invalid access token type.");
    }

    return payload;
}

/**
 * Verify a refresh JWT and ensure its token type matches.
 */
export function verifyRefreshToken(token) {
    const { refreshSecret } = getSecrets();
    const payload = jwt.verify(token, refreshSecret, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE
    });

    if (payload.type !== "refresh" || !payload.sub) {
        throw new Error("Invalid refresh token type.");
    }

    return payload;
}

/**
 * Hash tokens with SHA-256 before storing or querying in MongoDB.
 */
export function hashToken(token) {
    return crypto.createHash("sha256").update(String(token)).digest("hex");
}
