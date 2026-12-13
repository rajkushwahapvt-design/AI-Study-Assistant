import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import StudyProgress from "../models/StudyProgress.js";
import { authenticateToken } from "../middleware/auth.js";
import { authLimiter } from "../middleware/security.js";
import {
    validateEmail,
    validateName,
    validatePassword
} from "../utils/validators.js";
import {
    hashToken,
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken
} from "../utils/tokens.js";

const router = express.Router();

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("DummyPassword!123", BCRYPT_ROUNDS);

async function issueAuthSession(user, req) {
    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user);

    await RefreshToken.create({
        userId: user._id,
        tokenHash: refresh.tokenHash,
        expiresAt: refresh.expiresAt,
        userAgent: String(req.headers["user-agent"] || "").slice(0, 250),
        ipAddress: String(req.ip || "").slice(0, 64)
    });

    return {
        accessToken,
        refreshToken: refresh.token
    };
}

function serializeProgress(progress) {
    if (!progress) {
        return {
            completedTopics: [],
            quizScore: 0,
            streak: 0,
            lastStudyDate: ""
        };
    }

    return {
        completedTopics: progress.completedTopics || [],
        quizScore: progress.quizScore || 0,
        streak: progress.streak || 0,
        lastStudyDate: progress.lastStudyDate || ""
    };
}

// REGISTER
router.post("/register", authLimiter, async (req, res, next) => {
    try {
        const nameCheck = validateName(req.body?.name);
        if (!nameCheck.valid) {
            return res.status(400).json({ success: false, error: nameCheck.error });
        }

        const emailCheck = validateEmail(req.body?.email);
        if (!emailCheck.valid) {
            return res.status(400).json({ success: false, error: emailCheck.error });
        }

        const passwordCheck = validatePassword(req.body?.password);
        if (!passwordCheck.valid) {
            return res.status(400).json({ success: false, error: passwordCheck.error });
        }

        const existingUser = await User.findOne({ email: emailCheck.value });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                error: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);

        const user = await User.create({
            name: nameCheck.value,
            email: emailCheck.value,
            passwordHash
        });

        const progress = await StudyProgress.create({
            userId: user._id
        });

        const tokens = await issueAuthSession(user, req);

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: user.toJSON(),
            progress: serializeProgress(progress)
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                error: "An account with this email already exists."
            });
        }
        return next(error);
    }
});

// LOGIN
router.post("/login", authLimiter, async (req, res, next) => {
    try {
        const emailCheck = validateEmail(req.body?.email);
        const rawPassword = req.body?.password;

        if (!emailCheck.valid || typeof rawPassword !== "string" || !rawPassword) {
            return res.status(400).json({
                success: false,
                error: "Please enter a valid email and password."
            });
        }

        const user = await User.findOne({ email: emailCheck.value }).select("+passwordHash");

        if (!user) {
            // Timing-attack mitigation: still run bcrypt compare when user does not exist.
            await bcrypt.compare(rawPassword, DUMMY_PASSWORD_HASH);
            return res.status(401).json({
                success: false,
                error: "Invalid email or password."
            });
        }

        if (user.isLocked()) {
            const minutesLeft = Math.ceil(
                (user.lockUntil.getTime() - Date.now()) / 60000
            );
            return res.status(423).json({
                success: false,
                error: `Account temporarily locked due to failed login attempts. Try again in ${minutesLeft} minute(s).`
            });
        }

        const isMatch = await bcrypt.compare(rawPassword, user.passwordHash);

        if (!isMatch) {
            user.failedLoginAttempts += 1;
            if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
                user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
            }
            await user.save();

            return res.status(401).json({
                success: false,
                error: "Invalid email or password."
            });
        }

        if (user.failedLoginAttempts > 0 || user.lockUntil) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
            await user.save();
        }

        let progress = await StudyProgress.findOne({ userId: user._id });
        if (!progress) {
            progress = await StudyProgress.create({ userId: user._id });
        }

        const tokens = await issueAuthSession(user, req);

        return res.json({
            success: true,
            message: "Signed in successfully.",
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: user.toJSON(),
            progress: serializeProgress(progress)
        });
    } catch (error) {
        return next(error);
    }
});

// REFRESH ACCESS TOKEN (WITH TOKEN ROTATION & REUSE DETECTION)
router.post("/refresh", authLimiter, async (req, res, next) => {
    try {
        const rawRefreshToken = req.body?.refreshToken;
        if (typeof rawRefreshToken !== "string" || !rawRefreshToken.trim()) {
            return res.status(400).json({
                success: false,
                error: "Refresh token is required."
            });
        }

        let payload;
        try {
            payload = verifyRefreshToken(rawRefreshToken);
        } catch {
            return res.status(401).json({
                success: false,
                error: "Refresh token is invalid or expired."
            });
        }

        const tokenHash = hashToken(rawRefreshToken);
        const storedToken = await RefreshToken.findOne({ tokenHash });

        if (!storedToken) {
            return res.status(401).json({
                success: false,
                error: "Refresh token is no longer valid."
            });
        }

        // Reuse detection: a previously rotated/revoked refresh token was presented again.
        if (storedToken.revokedAt) {
            await RefreshToken.updateMany(
                { userId: storedToken.userId, revokedAt: null },
                { $set: { revokedAt: new Date() } }
            );
            return res.status(401).json({
                success: false,
                error: "Session compromised or expired. Please sign in again."
            });
        }

        if (storedToken.expiresAt.getTime() <= Date.now()) {
            return res.status(401).json({
                success: false,
                error: "Refresh token expired. Please sign in again."
            });
        }

        const user = await User.findById(payload.sub);
        if (!user) {
            return res.status(401).json({
                success: false,
                error: "Account no longer exists."
            });
        }

        storedToken.revokedAt = new Date();
        await storedToken.save();

        const tokens = await issueAuthSession(user, req);

        return res.json({
            success: true,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: user.toJSON()
        });
    } catch (error) {
        return next(error);
    }
});

// LOGOUT
router.post("/logout", async (req, res, next) => {
    try {
        const rawRefreshToken = req.body?.refreshToken;
        if (typeof rawRefreshToken === "string" && rawRefreshToken.trim()) {
            await RefreshToken.updateOne(
                { tokenHash: hashToken(rawRefreshToken) },
                { $set: { revokedAt: new Date() } }
            );
        }

        return res.json({
            success: true,
            message: "Signed out successfully."
        });
    } catch (error) {
        return next(error);
    }
});

// GET CURRENT USER PROFILE + PROGRESS
router.get("/me", authenticateToken, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found."
            });
        }

        let progress = await StudyProgress.findOne({ userId: user._id });
        if (!progress) {
            progress = await StudyProgress.create({ userId: user._id });
        }

        return res.json({
            success: true,
            user: user.toJSON(),
            progress: serializeProgress(progress)
        });
    } catch (error) {
        return next(error);
    }
});

// CHANGE PASSWORD
router.post("/change-password", authenticateToken, async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (typeof currentPassword !== "string" || !currentPassword) {
            return res.status(400).json({
                success: false,
                error: "Current password is required."
            });
        }

        const newPasswordCheck = validatePassword(newPassword);
        if (!newPasswordCheck.valid) {
            return res.status(400).json({
                success: false,
                error: newPasswordCheck.error
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                error: "New password must be different from the current password."
            });
        }

        const user = await User.findById(req.user.id).select("+passwordHash");
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found."
            });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: "Current password is incorrect."
            });
        }

        user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
        await user.save();

        // Revoke all previous refresh tokens across all devices.
        await RefreshToken.updateMany(
            { userId: user._id, revokedAt: null },
            { $set: { revokedAt: new Date() } }
        );

        const tokens = await issueAuthSession(user, req);

        return res.json({
            success: true,
            message: "Password updated successfully.",
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        });
    } catch (error) {
        return next(error);
    }
});

export default router;
