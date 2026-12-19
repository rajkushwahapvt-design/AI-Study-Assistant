import React from "react";
import { useAuth } from "../context/AuthContext";
import PageHeader from "./PageHeader";

export default function ProgressSection() {
    const { isAuthenticated, subjects, progress, resetProgress, requireAuth } = useAuth();

    const validIds = new Set();
    let total = 0;
    const subjectStats = subjects.map((subj) => {
        const topics = subj.topics || [];
        const done = topics.filter((t) =>
            progress.completedTopics.includes(`${subj.key}-${t.name}`)
        ).length;
        topics.forEach((t) => {
            total += 1;
            validIds.add(`${subj.key}-${t.name}`);
        });
        return {
            key: subj.key,
            icon: subj.icon || "📘",
            title: subj.title,
            done,
            total: topics.length,
            pct: topics.length > 0 ? Math.round((done / topics.length) * 100) : 0
        };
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
        <section className="page-shell">
            <PageHeader
                badge="MONGODB ANALYTICS"
                title="📈 Your Progress & Mastery"
                subtitle="Per-subject completion breakdown, study streak, and latest quiz score synced with MongoDB."
            />

            <div className="progress-container" style={{ maxWidth: "1000px" }}>
                <div className="progress-header">
                    <h3>Overall Curriculum Mastery</h3>
                    <strong>{percentage}%</strong>
                </div>

                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${percentage}%` }} />
                </div>

                <p id="progress-text">
                    {isAuthenticated
                        ? `${completed} / ${total} Topics Completed`
                        : "Sign in to track completed topics"}
                </p>
            </div>

            <div className="progress-stats" style={{ maxWidth: "1000px" }}>
                <div className="progress-box">
                    <span>🔥</span>
                    <p>Study Streak</p>
                    <h3>
                        {progress.streak} Day{progress.streak === 1 ? "" : "s"}
                    </h3>
                </div>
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

            {isAuthenticated && subjectStats.length > 0 && (
                <div className="subject-progress-grid">
                    {subjectStats.map((s) => (
                        <div key={s.key} className="subject-progress-card">
                            <div className="subject-progress-head">
                                <span>
                                    {s.icon} <strong>{s.key}</strong> — {s.title}
                                </span>
                                <strong>{s.pct}%</strong>
                            </div>
                            <div className="mini-progress-track">
                                <div
                                    className="mini-progress-fill"
                                    style={{ width: `${s.pct}%` }}
                                />
                            </div>
                            <small>
                                {s.done} / {s.total} topics completed
                            </small>
                        </div>
                    ))}
                </div>
            )}

            {isAuthenticated && (
                <button id="reset-progress" type="button" onClick={handleReset}>
                    Reset Progress
                </button>
            )}
        </section>
    );
}
