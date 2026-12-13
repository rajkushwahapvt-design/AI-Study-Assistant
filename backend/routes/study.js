import express from "express";
import mongoose from "mongoose";
import StudyProgress from "../models/StudyProgress.js";
import StudyHistory from "../models/StudyHistory.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

const ALLOWED_FEATURES = new Set([
    "tutor",
    "notes",
    "quiz",
    "flashcards",
    "planner",
    "summary"
]);

router.use(authenticateToken);

// GET STUDY PROGRESS
router.get("/progress", async (req, res, next) => {
    try {
        let progress = await StudyProgress.findOne({ userId: req.user.id });
        if (!progress) {
            progress = await StudyProgress.create({ userId: req.user.id });
        }

        return res.json({
            success: true,
            progress: {
                completedTopics: progress.completedTopics,
                quizScore: progress.quizScore,
                streak: progress.streak,
                lastStudyDate: progress.lastStudyDate
            }
        });
    } catch (error) {
        return next(error);
    }
});

// UPDATE / SYNC STUDY PROGRESS
router.put("/progress", async (req, res, next) => {
    try {
        const body = req.body || {};
        const updateFields = {};

        if (body.completedTopics !== undefined) {
            if (!Array.isArray(body.completedTopics) || body.completedTopics.length > 300) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid completedTopics list."
                });
            }

            const cleanTopics = [
                ...new Set(
                    body.completedTopics
                        .filter((item) => typeof item === "string" && item.trim())
                        .map((item) => item.trim().slice(0, 120))
                )
            ];
            updateFields.completedTopics = cleanTopics;
        }

        if (body.quizScore !== undefined) {
            const score = Number(body.quizScore);
            if (!Number.isFinite(score) || score < 0 || score > 100) {
                return res.status(400).json({
                    success: false,
                    error: "Quiz score must be between 0 and 100."
                });
            }
            updateFields.quizScore = Math.round(score);
        }

        if (body.streak !== undefined) {
            const streak = Number(body.streak);
            if (!Number.isInteger(streak) || streak < 0 || streak > 36500) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid streak value."
                });
            }
            updateFields.streak = streak;
        }

        if (body.lastStudyDate !== undefined) {
            if (typeof body.lastStudyDate !== "string" || body.lastStudyDate.length > 40) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid lastStudyDate value."
                });
            }
            updateFields.lastStudyDate = body.lastStudyDate.trim();
        }

        const progress = await StudyProgress.findOneAndUpdate(
            { userId: req.user.id },
            { $set: updateFields },
            { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
        );

        return res.json({
            success: true,
            progress: {
                completedTopics: progress.completedTopics,
                quizScore: progress.quizScore,
                streak: progress.streak,
                lastStudyDate: progress.lastStudyDate
            }
        });
    } catch (error) {
        return next(error);
    }
});

// RESET STUDY PROGRESS
router.delete("/progress", async (req, res, next) => {
    try {
        const progress = await StudyProgress.findOneAndUpdate(
            { userId: req.user.id },
            {
                $set: {
                    completedTopics: [],
                    quizScore: 0
                }
            },
            { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
        );

        return res.json({
            success: true,
            progress: {
                completedTopics: progress.completedTopics,
                quizScore: progress.quizScore,
                streak: progress.streak,
                lastStudyDate: progress.lastStudyDate
            }
        });
    } catch (error) {
        return next(error);
    }
});

// LIST SAVED STUDY LIBRARY ITEMS
router.get("/history", async (req, res, next) => {
    try {
        const filter = { userId: req.user.id };
        const featureType = req.query.featureType;

        if (typeof featureType === "string" && ALLOWED_FEATURES.has(featureType)) {
            filter.featureType = featureType;
        }

        const items = await StudyHistory.find(filter)
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        return res.json({
            success: true,
            items: items.map((item) => ({
                id: String(item._id),
                featureType: item.featureType,
                subject: item.subject,
                topic: item.topic,
                content: item.content,
                createdAt: item.createdAt
            }))
        });
    } catch (error) {
        return next(error);
    }
});

// SAVE STUDY ITEM TO LIBRARY
router.post("/history", async (req, res, next) => {
    try {
        const { featureType, subject, topic, content } = req.body || {};

        if (!ALLOWED_FEATURES.has(featureType)) {
            return res.status(400).json({
                success: false,
                error: "Invalid study feature type."
            });
        }

        if (typeof subject !== "string" || !subject.trim() || subject.trim().length > 40) {
            return res.status(400).json({
                success: false,
                error: "Valid subject is required."
            });
        }

        if (typeof topic !== "string" || !topic.trim() || topic.trim().length > 150) {
            return res.status(400).json({
                success: false,
                error: "Valid topic is required."
            });
        }

        if (typeof content !== "string" || !content.trim() || content.length > 50000) {
            return res.status(400).json({
                success: false,
                error: "Study content is invalid or too long."
            });
        }

        const item = await StudyHistory.create({
            userId: req.user.id,
            featureType,
            subject: subject.trim(),
            topic: topic.trim(),
            content: content.trim()
        });

        return res.status(201).json({
            success: true,
            item: {
                id: String(item._id),
                featureType: item.featureType,
                subject: item.subject,
                topic: item.topic,
                content: item.content,
                createdAt: item.createdAt
            }
        });
    } catch (error) {
        return next(error);
    }
});

// DELETE SAVED STUDY ITEM (IDOR-PROTECTED)
router.delete("/history/:id", async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                error: "Invalid item ID."
            });
        }

        const deleted = await StudyHistory.findOneAndDelete({
            _id: id,
            userId: req.user.id
        });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: "Saved item not found."
            });
        }

        return res.json({
            success: true,
            message: "Saved item deleted."
        });
    } catch (error) {
        return next(error);
    }
});

export default router;
