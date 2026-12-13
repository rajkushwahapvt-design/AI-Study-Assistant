import React from "react";
import { useAuth } from "../context/AuthContext";

export default function ProgressSection() {
    const { isAuthenticated, subjects, progress, resetProgress, requireAuth } = useAuth();

    const validIds = new Set();
    let total = 0;
    subjects.forEach((subj) => {
        (subj.topics || []).forEach((t) => {
            total += 1;
            validIds.add(`${subj.key}-${t.name}`);
        });
    });

    const completed =
        total > 0
            ? progress.completedTopics.filter((id) => validIds.has(id)).length
            : progress.completedTopics.length;
    const remaining = Math.max(0, total - completed);
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    async function handleReset() {
        if (!requireAuth("Please sign in to manage your study progress.")) return;
        if (!window.confirm("Are you sure you want to reset your progress?")) return;
        await resetProgress();
    }

    return (
        <section className="progress" id="progress">
            <div className="section-heading">
                <span>YOUR JOURNEY</span>
                <h2>Your Progress 📈</h2>
                <p>Synced securely with your MongoDB student profile.</p>
            </div>

            <div className="progress-container">
                <div className="progress-header">
                    <h3>Overall Progress</h3>
                    <strong>{percentage}%</strong>
                </div>

                <div className="progress-bar">
                    <div
                        className="progress-fill"
                        style={{ width: `${percentage}%` }}
                    />
                </div>

                <p id="progress-text">
                    {isAuthenticated
                        ? `${completed} / ${total} Topics Completed`
                        : "Sign in to track completed topics"}
                </p>
            </div>

            <div className="progress-stats">
                <div className="progress-box">
                    <span>✅</span>
                    <p>Completed</p>
                    <h3>{completed}</h3>
                </div>
                <div className="progress-box">
                    <span>📚</span>
                    <p>Remaining</p>
                    <h3>{remaining}</h3>
                </div>
                <div className="progress-box">
                    <span>🎯</span>
                    <p>Quiz Score</p>
                    <h3>{progress.quizScore}%</h3>
                </div>
            </div>

            {isAuthenticated && (
                <button id="reset-progress" type="button" onClick={handleReset}>
                    Reset Progress
                </button>
            )}
        </section>
    );
}
