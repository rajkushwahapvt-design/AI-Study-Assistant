import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import Hero from "./Hero";

const FEATURE_BLOCKS = [
    {
        path: "/subjects",
        icon: "📚",
        tag: "AI Curriculum",
        accent: "indigo",
        title: "AI Subjects & Deep Chapters",
        description:
            "Browse DSA, OS, DBMS, CN, COA, Python or generate custom subjects with multi-tab interactive lessons & MCQs."
    },
    {
        path: "/quiz",
        icon: "🧠",
        tag: "Adaptive Test",
        accent: "cyan",
        title: "Dynamic AI Quiz",
        description:
            "Pick any subject, topic, difficulty, and custom question count (1–25 Qs) with live scoring & explanations."
    },
    {
        path: "/tutor",
        icon: "🤖",
        tag: "1-on-1 Tutor",
        accent: "violet",
        title: "AI Study Tutor",
        description:
            "Ask any concept question and get step-by-step interactive cards, practical code examples, and exam takeaways."
    },
    {
        path: "/notes",
        icon: "📝",
        tag: "Exam Prep",
        accent: "emerald",
        title: "AI Notes Generator",
        description:
            "Generate structured topic cards covering definitions, detailed breakdowns, examples, and probable exam questions."
    },
    {
        path: "/flashcards",
        icon: "🃏",
        tag: "Active Recall",
        accent: "amber",
        title: "AI Flashcards",
        description:
            "Create 3–20 interactive flip cards for rapid revision and memory recall before exams or interviews."
    },
    {
        path: "/planner",
        icon: "📅",
        tag: "Schedule Builder",
        accent: "pink",
        title: "AI Study Planner",
        description:
            "Build a day-by-day interactive study checklist tailored to your syllabus, exam date, and daily hours."
    },
    {
        path: "/summarizer",
        icon: "⚡",
        tag: "Fast Revision",
        accent: "sky",
        title: "AI Summarizer",
        description:
            "Paste lengthy textbook notes or articles and convert them into bite-sized key points, formulas & cards."
    },
    {
        path: "/library",
        icon: "🗂️",
        tag: "MongoDB Vault",
        accent: "teal",
        title: "My Saved Library",
        description:
            "Search, filter, and revisit all your bookmarked AI tutor answers, notes, study plans, and summaries."
    },
    {
        path: "/progress",
        icon: "📈",
        tag: "Analytics",
        accent: "orange",
        title: "Progress & Mastery",
        description:
            "Track subject-wise completion bars, daily study streak, and your synced quiz scores in MongoDB."
    }
];

export default function Dashboard() {
    const navigate = useNavigate();
    const {
        user,
        isAuthenticated,
        progress,
        subjects,
        libraryItems,
        openAuthModal,
        requireAuth
    } = useAuth();

    const [aiRec, setAiRec] = useState(null);
    const [recLoading, setRecLoading] = useState(false);
    const [recError, setRecError] = useState("");

    const validIds = new Set();
    let totalTopics = 0;
    subjects.forEach((subj) => {
        (subj.topics || []).forEach((t) => {
            totalTopics += 1;
            validIds.add(`${subj.key}-${t.name}`);
        });
    });

    const completedCount =
        totalTopics > 0
            ? progress.completedTopics.filter((id) => validIds.has(id)).length
            : progress.completedTopics.length;

    const percentage =
        totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;

    async function fetchAIRecommendation() {
        if (!requireAuth("Sign in to get a personalized Gemini AI study recommendation.")) {
            return;
        }
        setRecLoading(true);
        setRecError("");
        try {
            const data = await apiFetch("/api/ai/recommendation", {
                method: "POST",
                body: JSON.stringify({
                    completedCount,
                    totalCount: totalTopics,
                    quizScore: progress.quizScore,
                    completedTopics: progress.completedTopics
                })
            });
            setAiRec(data.recommendation);
        } catch (err) {
            setRecError(err.message);
        } finally {
            setRecLoading(false);
        }
    }

    function getFeatureBadge(path) {
        if (path === "/subjects" && subjects.length > 0) return `${subjects.length} Subjects`;
        if (path === "/library" && isAuthenticated) return `${libraryItems.length} Saved`;
        if (path === "/progress" && isAuthenticated) return `${percentage}% Done`;
        return "Open →";
    }

    const defaultTitle =
        percentage === 0
            ? "Pick a Study Block Below 🚀"
            : percentage < 50
            ? "Keep Building Momentum 📚"
            : "Strong Progress — Keep Revising 🔥";

    const defaultText = isAuthenticated
        ? "Ask Google Gemini for a personalized study tip, or click any AI feature block below to open its dedicated workspace."
        : "Sign in or create an account to unlock all Gemini AI workspaces and cloud progress sync.";

    return (
        <div className="dashboard-page">
            {!isAuthenticated && <Hero />}

            <section className="dashboard" id="dashboard">
                <div className="dashboard-inner">
                    <div className="dashboard-header-row">
                        <div>
                            <span className="section-eyebrow">STUDENT WORKSPACE</span>
                            <h2>
                                {isAuthenticated
                                    ? `Welcome back, ${user.name} 👋`
                                    : "Your AI Learning Hub 👋"}
                            </h2>
                            <p className="dashboard-subtitle">
                                Choose any AI tool block below to launch its dedicated interactive page.
                            </p>
                        </div>

                        {!isAuthenticated && (
                            <div className="auth-banner-actions">
                                <button
                                    type="button"
                                    className="primary-btn auth-banner-btn"
                                    onClick={() => openAuthModal("login")}
                                >
                                    Sign In
                                </button>
                                <button
                                    type="button"
                                    className="secondary-btn auth-banner-btn"
                                    onClick={() => openAuthModal("register")}
                                >
                                    Create Account
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="dashboard-grid">
                        <div className="dashboard-card">
                            <div className="dashboard-icon">🔥</div>
                            <div>
                                <p>Study Streak</p>
                                <h3>
                                    {progress.streak} Day{progress.streak === 1 ? "" : "s"}
                                </h3>
                            </div>
                        </div>

                        <div className="dashboard-card">
                            <div className="dashboard-icon">📚</div>
                            <div>
                                <p>Completed Topics</p>
                                <h3>{completedCount}</h3>
                            </div>
                        </div>

                        <div className="dashboard-card">
                            <div className="dashboard-icon">🎯</div>
                            <div>
                                <p>Latest Quiz Score</p>
                                <h3>{progress.quizScore}%</h3>
                            </div>
                        </div>

                        <div className="dashboard-card">
                            <div className="dashboard-icon">📈</div>
                            <div>
                                <p>Overall Mastery</p>
                                <h3>{percentage}%</h3>
                            </div>
                        </div>
                    </div>

                    {/* FEATURE BLOCKS GRID */}
                    <div className="feature-hub-header">
                        <div>
                            <span className="section-eyebrow">AI STUDY WORKSPACES</span>
                            <h3>Explore Features</h3>
                        </div>
                        <p>Click any block to open it in its own focused page</p>
                    </div>

                    <div className="feature-blocks-grid">
                        {FEATURE_BLOCKS.map((block) => (
                            <button
                                key={block.path}
                                type="button"
                                className={`feature-block accent-${block.accent}`}
                                onClick={() => navigate(block.path)}
                            >
                                <div className="feature-block-top">
                                    <span className="feature-block-icon">{block.icon}</span>
                                    <span className="feature-block-tag">{block.tag}</span>
                                </div>
                                <h4>{block.title}</h4>
                                <p>{block.description}</p>
                                <div className="feature-block-footer">
                                    <span>{getFeatureBadge(block.path)}</span>
                                    <span className="feature-arrow">Launch Workspace →</span>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* GEMINI COACH BANNER */}
                    <div className="ai-card">
                        <div className="ai-avatar">🤖</div>
                        <div className="ai-info">
                            <span>GEMINI AI STUDY COACH</span>
                            <h3>{aiRec ? aiRec.title : defaultTitle}</h3>
                            <p>{aiRec ? aiRec.message : defaultText}</p>
                            {recError && <p className="form-message error">{recError}</p>}
                            <div className="ai-card-actions">
                                <button
                                    type="button"
                                    className="primary-btn auth-banner-btn"
                                    onClick={fetchAIRecommendation}
                                    disabled={recLoading}
                                >
                                    {recLoading
                                        ? "Asking Gemini..."
                                        : "✨ Get Personalized AI Tip"}
                                </button>
                                <button
                                    type="button"
                                    className="secondary-btn auth-banner-btn"
                                    onClick={() => navigate("/subjects")}
                                >
                                    Open AI Subjects →
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
