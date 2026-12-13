import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

export default function Dashboard() {
    const {
        user,
        isAuthenticated,
        progress,
        subjects,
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

    const defaultTitle =
        percentage === 0
            ? "Start Exploring AI Subjects 🚀"
            : percentage < 50
            ? "Keep Building Momentum 📚"
            : "Strong Progress — Keep Revising 🔥";

    const defaultText = isAuthenticated
        ? "Click below to get a personalized next-step recommendation directly from Google Gemini."
        : "Sign in to load your live AI curriculum, quizzes, and MongoDB-backed study progress.";

    return (
        <section className="dashboard" id="dashboard">
            <div className="section-heading">
                <span>YOUR DASHBOARD</span>
                <h2>{isAuthenticated ? `Welcome back, ${user.name} 👋` : "Welcome back 👋"}</h2>
                <p>Track your AI-powered learning journey.</p>
            </div>

            {!isAuthenticated && (
                <div className="auth-banner">
                    <div>
                        <strong>🔐 Sign in to unlock Gemini AI &amp; MongoDB sync</strong>
                        <p>
                            Every subject, topic lesson, quiz, flashcard deck, and progress stat
                            is dynamically powered by Google Gemini and saved to your account.
                        </p>
                    </div>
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
                </div>
            )}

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
                        <p>Completed</p>
                        <h3>{completedCount}</h3>
                    </div>
                </div>

                <div className="dashboard-card">
                    <div className="dashboard-icon">🎯</div>
                    <div>
                        <p>Quiz Score</p>
                        <h3>{progress.quizScore}%</h3>
                    </div>
                </div>

                <div className="dashboard-card">
                    <div className="dashboard-icon">📈</div>
                    <div>
                        <p>Overall Progress</p>
                        <h3>{percentage}%</h3>
                    </div>
                </div>
            </div>

            <div className="ai-card">
                <div className="ai-avatar">🤖</div>
                <div className="ai-info">
                    <span>GEMINI AI RECOMMENDATION</span>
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
                        <a href="#subjects" className="secondary-btn">
                            Go to Subjects →
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
