import express from "express";
import AiContentCache from "../models/AiContentCache.js";
import { authenticateToken } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/security.js";
import {
    extractJsonPayload,
    generateTextWithFallback,
    mapGeminiHttpError
} from "../services/gemini.js";

const router = express.Router();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

router.use(authenticateToken);

async function getCachedOrGenerate(cacheKey, refresh, producer) {
    if (!refresh) {
        const cached = await AiContentCache.findOne({
            cacheKey,
            expiresAt: { $gt: new Date() }
        }).lean();

        if (cached?.payload) {
            return { data: cached.payload, fromCache: true };
        }
    }

    const data = await producer();
    await AiContentCache.findOneAndUpdate(
        { cacheKey },
        {
            $set: {
                payload: data,
                expiresAt: new Date(Date.now() + CACHE_TTL_MS)
            }
        },
        { upsert: true, new: true }
    );

    return { data, fromCache: false };
}

// GENERATE SUBJECTS & TOPICS CURRICULUM FROM GEMINI
router.post("/subjects", aiLimiter, async (req, res) => {
    try {
        const refresh = Boolean(req.body?.refresh);
        const customSubject =
            typeof req.body?.customSubject === "string"
                ? req.body.customSubject.trim().slice(0, 60)
                : "";

        if (customSubject) {
            const cacheKey = `subject:custom:${customSubject.toLowerCase()}`;
            const { data, fromCache } = await getCachedOrGenerate(
                cacheKey,
                refresh,
                async () => {
                    const prompt = `
Generate a structured college-level computer science study curriculum for the subject "${customSubject}".
Return ONLY valid JSON in this exact format:
{
  "key": "${customSubject.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 20) || "CUSTOM"}",
  "title": "${customSubject}",
  "icon": "📘",
  "description": "Concise 1-sentence description of the subject.",
  "topics": [
    { "name": "Topic 1", "difficulty": "Easy" }
  ]
}
Rules:
- Generate 8 to 10 essential topics ordered from foundational to advanced.
- Each difficulty must be "Easy", "Medium", or "Hard".
- Pick one relevant emoji for "icon".
- Return ONLY JSON with no markdown outside JSON.
`;
                    const { text } = await generateTextWithFallback(prompt);
                    const parsed = extractJsonPayload(text);

                    if (
                        typeof parsed.title !== "string" ||
                        typeof parsed.description !== "string" ||
                        !Array.isArray(parsed.topics) ||
                        parsed.topics.length < 3
                    ) {
                        throw new Error("AI generated an invalid subject structure.");
                    }

                    return {
                        key: String(parsed.key || customSubject).toUpperCase().slice(0, 24),
                        title: parsed.title.trim(),
                        icon: String(parsed.icon || "📘").slice(0, 6),
                        description: parsed.description.trim(),
                        topics: parsed.topics
                            .filter((t) => typeof t?.name === "string" && t.name.trim())
                            .slice(0, 12)
                            .map((t) => ({
                                name: t.name.trim(),
                                difficulty: ["Easy", "Medium", "Hard"].includes(t.difficulty)
                                    ? t.difficulty
                                    : "Medium"
                            }))
                    };
                }
            );

            return res.json({ success: true, subject: data, cached: fromCache });
        }

        const cacheKey = "subjects:core:v1";
        const { data, fromCache } = await getCachedOrGenerate(
            cacheKey,
            refresh,
            async () => {
                const prompt = `
Generate a structured B.Tech Computer Science curriculum covering these 6 core subjects: DSA, COA, DBMS, CN, OS, PYTHON.
Return ONLY valid JSON in this exact format:
{
  "subjects": [
    {
      "key": "DSA",
      "title": "Data Structures & Algorithms",
      "icon": "🧠",
      "description": "Concise 1-sentence description.",
      "topics": [
        { "name": "Arrays", "difficulty": "Easy" }
      ]
    }
  ]
}
Rules:
- Include all 6 subjects with exact keys: "DSA", "COA", "DBMS", "CN", "OS", "PYTHON".
- Include 8 to 10 important topics per subject ordered from basics to advanced.
- Each difficulty must be "Easy", "Medium", or "Hard".
- Return ONLY JSON with no markdown outside JSON.
`;
                const { text } = await generateTextWithFallback(prompt);
                const parsed = extractJsonPayload(text);

                if (!Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
                    throw new Error("AI did not return a valid subjects list.");
                }

                return parsed.subjects.map((subj) => ({
                    key: String(subj.key || "").trim().toUpperCase(),
                    title: String(subj.title || subj.key || "").trim(),
                    icon: String(subj.icon || "📚").slice(0, 6),
                    description: String(subj.description || "").trim(),
                    topics: Array.isArray(subj.topics)
                        ? subj.topics
                              .filter((t) => typeof t?.name === "string" && t.name.trim())
                              .map((t) => ({
                                  name: t.name.trim(),
                                  difficulty: ["Easy", "Medium", "Hard"].includes(t.difficulty)
                                      ? t.difficulty
                                      : "Medium"
                              }))
                        : []
                }));
            }
        );

        return res.json({ success: true, subjects: data, cached: fromCache });
    } catch (error) {
        console.error("AI Subjects Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

// GENERATE FULL TOPIC LESSON + QUICK PRACTICE QUESTION FROM GEMINI
router.post("/topic-detail", aiLimiter, async (req, res) => {
    try {
        const subject =
            typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
        const topicName =
            typeof req.body?.topicName === "string" ? req.body.topicName.trim() : "";
        const refresh = Boolean(req.body?.refresh);

        if (!subject || !topicName || subject.length > 60 || topicName.length > 120) {
            return res.status(400).json({
                success: false,
                error: "Valid subject and topicName are required."
            });
        }

        const cacheKey = `topic:${subject.toLowerCase()}:${topicName.toLowerCase()}`;
        const { data, fromCache } = await getCachedOrGenerate(
            cacheKey,
            refresh,
            async () => {
                const prompt = `
You are an expert computer science professor.
Create a concise, exam-ready study lesson for:
Subject: ${subject}
Topic: ${topicName}

Return ONLY valid JSON in this exact format:
{
  "name": "${topicName}",
  "difficulty": "Easy",
  "description": "Clear 2-4 sentence explanation of the concept.",
  "keyPoints": [
    "Key point 1",
    "Key point 2",
    "Key point 3",
    "Key point 4"
  ],
  "example": "Short practical code snippet or real-world example",
  "complexity": "Time/Space complexity or performance/architectural note",
  "practice": {
    "question": "One multiple-choice quick check question",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answerIndex": 0,
    "explanation": "Why this option is correct."
  }
}

Rules:
- difficulty must be "Easy", "Medium", or "Hard".
- keyPoints must have 4 to 6 items.
- practice.options must have exactly 4 distinct options.
- practice.answerIndex must be 0, 1, 2, or 3.
- Return ONLY JSON with no markdown outside JSON.
`;
                const { text } = await generateTextWithFallback(prompt);
                const parsed = extractJsonPayload(text);

                if (
                    typeof parsed.description !== "string" ||
                    !Array.isArray(parsed.keyPoints) ||
                    !parsed.practice ||
                    !Array.isArray(parsed.practice.options) ||
                    parsed.practice.options.length !== 4 ||
                    !Number.isInteger(parsed.practice.answerIndex) ||
                    parsed.practice.answerIndex < 0 ||
                    parsed.practice.answerIndex > 3
                ) {
                    throw new Error("AI generated an invalid topic lesson format.");
                }

                return {
                    name: String(parsed.name || topicName).trim(),
                    difficulty: ["Easy", "Medium", "Hard"].includes(parsed.difficulty)
                        ? parsed.difficulty
                        : "Medium",
                    description: parsed.description.trim(),
                    keyPoints: parsed.keyPoints.map((p) => String(p).trim()).filter(Boolean),
                    example: String(parsed.example || "").trim(),
                    complexity: String(parsed.complexity || "N/A").trim(),
                    practice: {
                        question: String(parsed.practice.question).trim(),
                        options: parsed.practice.options.map((o) => String(o).trim()),
                        answerIndex: parsed.practice.answerIndex,
                        explanation: String(parsed.practice.explanation || "").trim()
                    }
                };
            }
        );

        return res.json({ success: true, topic: data, cached: fromCache });
    } catch (error) {
        console.error("AI Topic Detail Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

// GENERATE CONFIGURABLE QUIZ (1 TO 25 QUESTIONS) FROM GEMINI
router.post("/quiz", aiLimiter, async (req, res) => {
    try {
        const subject =
            typeof req.body?.subject === "string" && req.body.subject.trim()
                ? req.body.subject.trim().slice(0, 60)
                : "Computer Science (DSA, DBMS, OS, CN, COA, Python)";
        const topic =
            typeof req.body?.topic === "string"
                ? req.body.topic.trim().slice(0, 120)
                : "";
        const difficulty = ["Easy", "Medium", "Hard", "Mixed"].includes(
            req.body?.difficulty
        )
            ? req.body.difficulty
            : "Mixed";

        const questionCount = Number(req.body?.questionCount ?? 10);
        if (
            !Number.isInteger(questionCount) ||
            questionCount < 1 ||
            questionCount > 25
        ) {
            return res.status(400).json({
                success: false,
                error: "Number of questions must be an integer between 1 and 25."
            });
        }

        const prompt = `
Generate exactly ${questionCount} multiple-choice questions for college computer science students.

Subject: ${subject}
${topic ? `Topic focus: ${topic}` : "Cover diverse core concepts from this subject."}
Difficulty: ${difficulty}

Return ONLY valid JSON. Do not include markdown or explanations outside JSON.
Use this exact format:
{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "explanation": "Clear explanation of the correct answer"
    }
  ]
}

Rules:
- Generate EXACTLY ${questionCount} unique questions.
- Every question must have EXACTLY 4 options.
- "answer" must be an integer 0, 1, 2, or 3.
- Provide a clear explanation for every question.
`;

        let questions = null;
        let lastError = null;

        for (let parseAttempt = 1; parseAttempt <= 2; parseAttempt++) {
            try {
                const { text } = await generateTextWithFallback(prompt);
                const parsed = extractJsonPayload(text);
                const list = parsed?.questions;

                if (!Array.isArray(list) || list.length !== questionCount) {
                    throw new Error(
                        `AI returned ${Array.isArray(list) ? list.length : 0} questions instead of ${questionCount}.`
                    );
                }

                for (const q of list) {
                    if (
                        typeof q.question !== "string" ||
                        !q.question.trim() ||
                        !Array.isArray(q.options) ||
                        q.options.length !== 4 ||
                        !Number.isInteger(q.answer) ||
                        q.answer < 0 ||
                        q.answer > 3 ||
                        typeof q.explanation !== "string"
                    ) {
                        throw new Error("AI generated an invalid question format.");
                    }
                }

                questions = list.map((q) => ({
                    question: q.question.trim(),
                    options: q.options.map((o) => String(o).trim()),
                    answer: q.answer,
                    explanation: q.explanation.trim()
                }));
                break;
            } catch (err) {
                lastError = err;
            }
        }

        if (!questions) {
            throw lastError || new Error("Could not generate valid quiz questions.");
        }

        return res.json({
            success: true,
            questionCount,
            questions
        });
    } catch (error) {
        console.error("AI Quiz Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

// GENERATE CONFIGURABLE FLASHCARDS FROM GEMINI
router.post("/flashcards", aiLimiter, async (req, res) => {
    try {
        const subject =
            typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
        const topic =
            typeof req.body?.topic === "string" ? req.body.topic.trim() : "";
        const cardCount = Number(req.body?.cardCount ?? 10);

        if (!subject || !topic) {
            return res.status(400).json({
                success: false,
                error: "Subject and topic are required."
            });
        }

        if (!Number.isInteger(cardCount) || cardCount < 3 || cardCount > 20) {
            return res.status(400).json({
                success: false,
                error: "Flashcard count must be between 3 and 20."
            });
        }

        const prompt = `
Generate exactly ${cardCount} educational flashcards.

Subject: ${subject}
Topic: ${topic}

Return ONLY valid JSON in this format:
{
  "flashcards": [
    {
      "question": "Question or concept",
      "answer": "Clear and simple answer"
    }
  ]
}

Rules:
- Generate exactly ${cardCount} flashcards.
- Every flashcard must have non-empty "question" and "answer".
- Return ONLY JSON with no markdown outside JSON.
`;

        const { text } = await generateTextWithFallback(prompt);
        const parsed = extractJsonPayload(text);
        const cards = parsed?.flashcards;

        if (!Array.isArray(cards) || cards.length !== cardCount) {
            throw new Error(`AI did not generate ${cardCount} flashcards.`);
        }

        for (const card of cards) {
            if (
                typeof card.question !== "string" ||
                typeof card.answer !== "string" ||
                !card.question.trim() ||
                !card.answer.trim()
            ) {
                throw new Error("AI generated an invalid flashcard.");
            }
        }

        return res.json({
            success: true,
            flashcards: cards.map((c) => ({
                question: c.question.trim(),
                answer: c.answer.trim()
            }))
        });
    } catch (error) {
        console.error("AI Flashcards Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

// PERSONALIZED AI STUDY RECOMMENDATION FROM GEMINI
router.post("/recommendation", aiLimiter, async (req, res) => {
    try {
        const completedCount = Number(req.body?.completedCount || 0);
        const totalCount = Number(req.body?.totalCount || 0);
        const quizScore = Number(req.body?.quizScore || 0);
        const completedTopics = Array.isArray(req.body?.completedTopics)
            ? req.body.completedTopics.slice(-10)
            : [];

        const prompt = `
You are an AI academic coach. Based on this student's current progress, suggest their next best study step.
Completed topics count: ${completedCount} out of ${totalCount}
Latest quiz score: ${quizScore}%
Recently completed topics: ${completedTopics.join(", ") || "None yet"}

Return ONLY valid JSON in this exact format:
{
  "title": "Short motivational recommendation title (max 8 words)",
  "message": "1-2 sentence actionable recommendation on what to study or revise next."
}
`;

        const { text } = await generateTextWithFallback(prompt);
        const parsed = extractJsonPayload(text);

        if (typeof parsed.title !== "string" || typeof parsed.message !== "string") {
            throw new Error("Invalid AI recommendation format.");
        }

        return res.json({
            success: true,
            recommendation: {
                title: parsed.title.trim(),
                message: parsed.message.trim()
            }
        });
    } catch (error) {
        console.error("AI Recommendation Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

export default router;
