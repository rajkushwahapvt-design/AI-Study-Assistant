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
        { upsert: true, returnDocument: "after" }
    );

    return { data, fromCache: false };
}

function normalizeSubjectItem(subj, fallbackTitle = "") {
    return {
        key: String(subj.key || fallbackTitle || "CUSTOM").trim().toUpperCase().slice(0, 24),
        title: String(subj.title || fallbackTitle || subj.key || "").trim(),
        icon: String(subj.icon || "📚").slice(0, 6),
        description: String(subj.description || "").trim(),
        overview: String(subj.overview || subj.description || "").trim(),
        coreUnits: Array.isArray(subj.coreUnits)
            ? subj.coreUnits.map((u) => String(u).trim()).filter(Boolean).slice(0, 8)
            : [],
        topics: Array.isArray(subj.topics)
            ? subj.topics
                  .filter((t) => typeof t?.name === "string" && t.name.trim())
                  .slice(0, 15)
                  .map((t) => ({
                      name: t.name.trim(),
                      difficulty: ["Easy", "Medium", "Hard"].includes(t.difficulty)
                          ? t.difficulty
                          : "Medium",
                      summary: String(t.summary || "").trim()
                  }))
            : []
    };
}

// GENERATE SUBJECTS & DEEP TOPIC ROADMAPS FROM GEMINI
router.post("/subjects", aiLimiter, async (req, res) => {
    try {
        const refresh = Boolean(req.body?.refresh);
        const customSubject =
            typeof req.body?.customSubject === "string"
                ? req.body.customSubject.trim().slice(0, 60)
                : "";

        if (customSubject) {
            const cacheKey = `subject:custom:v2:${customSubject.toLowerCase()}`;
            const { data, fromCache } = await getCachedOrGenerate(
                cacheKey,
                refresh,
                async () => {
                    const prompt = `
Generate a comprehensive college-level computer science study curriculum for the subject "${customSubject}".
Return ONLY valid JSON in this exact format:
{
  "key": "${customSubject.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 20) || "CUSTOM"}",
  "title": "${customSubject}",
  "icon": "📘",
  "description": "Concise 1-sentence tagline.",
  "overview": "Detailed 3-4 sentence overview explaining what ${customSubject} covers, why it matters, and how its modules connect.",
  "coreUnits": ["Unit 1: Foundations", "Unit 2: Core Mechanisms", "Unit 3: Algorithms & Design", "Unit 4: Optimization & Real-World Systems"],
  "topics": [
    {
      "name": "Topic 1",
      "difficulty": "Easy",
      "summary": "1-sentence preview of what this topic teaches."
    }
  ]
}
Rules:
- Generate 10 to 12 thorough, progressive topics from fundamentals to advanced exam concepts.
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

                    return normalizeSubjectItem(parsed, customSubject);
                }
            );

            return res.json({ success: true, subject: data, cached: fromCache });
        }

        const cacheKey = "subjects:core:v2";
        const { data, fromCache } = await getCachedOrGenerate(
            cacheKey,
            refresh,
            async () => {
                const prompt = `
Generate a rich, comprehensive B.Tech Computer Science curriculum covering these 6 core subjects: DSA, COA, DBMS, CN, OS, PYTHON.
Return ONLY valid JSON in this exact format:
{
  "subjects": [
    {
      "key": "DSA",
      "title": "Data Structures & Algorithms",
      "icon": "🧠",
      "description": "Concise 1-sentence tagline.",
      "overview": "Detailed 3-4 sentence overview explaining the subject's scope, core architecture, and exam importance.",
      "coreUnits": ["Unit 1", "Unit 2", "Unit 3", "Unit 4"],
      "topics": [
        {
          "name": "Arrays & Sliding Window",
          "difficulty": "Easy",
          "summary": "1-sentence summary of what the student will master."
        }
      ]
    }
  ]
}
Rules:
- Include all 6 subjects with exact keys: "DSA", "COA", "DBMS", "CN", "OS", "PYTHON".
- Include 10 to 12 thorough topics per subject covering all major university & interview syllabus chapters (e.g., for OS: OS Architecture & System Calls, Process Management & PCB, Threads & Concurrency, CPU Scheduling Algorithms, Process Synchronization & Semaphores, Deadlocks, Memory Management & Paging, Virtual Memory & Page Replacement, File Systems & Disk Scheduling, I/O Management & Protection).
- Each topic must include "name", "difficulty" ("Easy"|"Medium"|"Hard"), and a helpful 1-sentence "summary".
- Return ONLY JSON with no markdown outside JSON.
`;
                const { text } = await generateTextWithFallback(prompt);
                const parsed = extractJsonPayload(text);

                if (!Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
                    throw new Error("AI did not return a valid subjects list.");
                }

                return parsed.subjects.map((subj) => normalizeSubjectItem(subj));
            }
        );

        return res.json({ success: true, subjects: data, cached: fromCache });
    } catch (error) {
        console.error("AI Subjects Error:", error);
        const { statusCode, message } = mapGeminiHttpError(error);
        return res.status(statusCode).json({ success: false, error: message });
    }
});

// GENERATE DEEP, MULTI-SECTION TOPIC LESSON + 3 PRACTICE MCQS FROM GEMINI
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

        const cacheKey = `topic:v2:${subject.toLowerCase()}:${topicName.toLowerCase()}`;
        const { data, fromCache } = await getCachedOrGenerate(
            cacheKey,
            refresh,
            async () => {
                const prompt = `
You are an expert computer science professor writing an in-depth, complete textbook-style study chapter for college students preparing for exams and technical interviews.

Subject: ${subject}
Topic: ${topicName}

Cover EVERYTHING inside this topic deeply — do NOT give a shallow 3-line summary. Explain architecture, internal mechanisms, algorithms/types, trade-offs, worked examples, real-world usage, and exam traps.

Return ONLY valid JSON in this exact format:
{
  "name": "${topicName}",
  "difficulty": "Medium",
  "estimatedReadTime": "8-10 min read",
  "description": "Clear 3-4 sentence introduction explaining what ${topicName} is, why it exists, and what problem it solves.",
  "detailedTheory": "Rich multi-section Markdown deep dive (use ### subheadings, bullet lists, comparison tables or ASCII flow if useful, step-by-step working, types/variants, edge cases, and formulas).",
  "subtopics": [
    {
      "title": "Sub-concept 1 Name",
      "explanation": "Detailed 3-5 sentence explanation of this sub-concept inside ${topicName}."
    }
  ],
  "keyPoints": [
    "Exam-ready takeaway 1",
    "Exam-ready takeaway 2"
  ],
  "example": "Detailed multi-line code snippet, trace table, or step-by-step numerical walkthrough",
  "exampleExplanation": "Step-by-step explanation of how the example works.",
  "complexity": "Detailed time/space complexity or system performance & overhead analysis",
  "realWorldApplications": [
    "Real-world system/industry application 1",
    "Real-world system/industry application 2"
  ],
  "examTips": [
    "Common mistake or exam/viva tip 1",
    "Common mistake or exam/viva tip 2"
  ],
  "practice": [
    {
      "question": "Conceptual or numerical MCQ 1",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Clear explanation of why the correct option is right."
    }
  ]
}

Rules:
- difficulty must be "Easy", "Medium", or "Hard".
- subtopics must contain 4 to 6 deep sub-concepts covering the internals of ${topicName}.
- keyPoints must contain 6 to 8 crisp points.
- realWorldApplications must contain 3 to 4 concrete applications.
- examTips must contain 3 to 4 important exam/interview tips or common pitfalls.
- practice MUST contain exactly 3 high-quality MCQs, each with 4 options and answerIndex (0..3).
- Do NOT use raw LaTeX backslashes or unescaped backslashes inside JSON strings; write math and code cleanly without invalid escape sequences.
- Inside JSON strings, escape newlines properly (\\n). Return ONLY valid JSON with no text outside JSON.
`;
                let parsed = null;
                let validPractice = [];
                let lastErr = null;

                for (let parseAttempt = 1; parseAttempt <= 2; parseAttempt++) {
                    try {
                        const { text } = await generateTextWithFallback(prompt);
                        const candidate = extractJsonPayload(text);

                        const rawPractice = Array.isArray(candidate.practice)
                            ? candidate.practice
                            : candidate.practice
                            ? [candidate.practice]
                            : [];

                        const valid = rawPractice.filter(
                            (q) =>
                                q &&
                                typeof q.question === "string" &&
                                Array.isArray(q.options) &&
                                q.options.length === 4 &&
                                Number.isInteger(q.answerIndex) &&
                                q.answerIndex >= 0 &&
                                q.answerIndex <= 3
                        );

                        if (
                            typeof candidate.description !== "string" ||
                            !Array.isArray(candidate.keyPoints) ||
                            valid.length === 0
                        ) {
                            throw new Error("AI generated an invalid topic lesson format.");
                        }

                        parsed = candidate;
                        validPractice = valid;
                        break;
                    } catch (err) {
                        lastErr = err;
                    }
                }

                if (!parsed) {
                    throw lastErr || new Error("Could not generate valid topic lesson.");
                }

                return {
                    name: String(parsed.name || topicName).trim(),
                    difficulty: ["Easy", "Medium", "Hard"].includes(parsed.difficulty)
                        ? parsed.difficulty
                        : "Medium",
                    estimatedReadTime: String(
                        parsed.estimatedReadTime || "8 min read"
                    ).trim(),
                    description: parsed.description.trim(),
                    detailedTheory: String(parsed.detailedTheory || "").trim(),
                    subtopics: Array.isArray(parsed.subtopics)
                        ? parsed.subtopics
                              .filter(
                                  (s) =>
                                      s &&
                                      typeof s.title === "string" &&
                                      typeof s.explanation === "string"
                              )
                              .map((s) => ({
                                  title: s.title.trim(),
                                  explanation: s.explanation.trim()
                              }))
                        : [],
                    keyPoints: parsed.keyPoints
                        .map((p) => String(p).trim())
                        .filter(Boolean),
                    example: String(parsed.example || "").trim(),
                    exampleExplanation: String(
                        parsed.exampleExplanation || ""
                    ).trim(),
                    complexity: String(parsed.complexity || "N/A").trim(),
                    realWorldApplications: Array.isArray(
                        parsed.realWorldApplications
                    )
                        ? parsed.realWorldApplications
                              .map((a) => String(a).trim())
                              .filter(Boolean)
                        : [],
                    examTips: Array.isArray(parsed.examTips)
                        ? parsed.examTips
                              .map((t) => String(t).trim())
                              .filter(Boolean)
                        : [],
                    practice: validPractice.map((q) => ({
                        question: q.question.trim(),
                        options: q.options.map((o) => String(o).trim()),
                        answerIndex: q.answerIndex,
                        explanation: String(q.explanation || "").trim()
                    }))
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
