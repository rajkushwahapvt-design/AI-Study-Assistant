import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

export default function SubjectsSection() {
    const {
        isAuthenticated,
        subjects,
        subjectsLoading,
        subjectsError,
        loadSubjects,
        addCustomSubject,
        progress,
        markTopicCompleted,
        requireAuth
    } = useAuth();

    const [selectedSubjectKey, setSelectedSubjectKey] = useState("");
    const [activeTopic, setActiveTopic] = useState(null);
    const [topicLoading, setTopicLoading] = useState(false);
    const [topicError, setTopicError] = useState("");
    const [selectedOption, setSelectedOption] = useState(null);
    const [practiceResult, setPracticeResult] = useState(null);
    const [customSubjectInput, setCustomSubjectInput] = useState("");
    const [addingSubject, setAddingSubject] = useState(false);
    const [customError, setCustomError] = useState("");

    const selectedSubject = subjects.find((s) => s.key === selectedSubjectKey) || null;

    async function handleOpenTopic(subjectKey, topicName, refresh = false) {
        if (!requireAuth("Please sign in to load AI-generated topic lessons.")) {
            return;
        }
        setTopicLoading(true);
        setTopicError("");
        setSelectedOption(null);
        setPracticeResult(null);

        try {
            const data = await apiFetch("/api/ai/topic-detail", {
                method: "POST",
                body: JSON.stringify({ subject: subjectKey, topicName, refresh })
            });
            setActiveTopic({ subjectKey, ...data.topic });
        } catch (err) {
            setTopicError(err.message);
        } finally {
            setTopicLoading(false);
        }
    }

    async function handleAddCustomSubject(e) {
        e.preventDefault();
        if (!requireAuth("Sign in to generate a custom AI subject curriculum.")) {
            return;
        }
        const trimmed = customSubjectInput.trim();
        if (!trimmed) return;

        setAddingSubject(true);
        setCustomError("");
        try {
            const added = await addCustomSubject(trimmed);
            setCustomSubjectInput("");
            if (added) {
                setSelectedSubjectKey(added.key);
                setActiveTopic(null);
            }
        } catch (err) {
            setCustomError(err.message);
        } finally {
            setAddingSubject(false);
        }
    }

    function handleCheckPractice() {
        if (selectedOption === null) {
            setPracticeResult({
                correct: false,
                text: "⚠️ Please select an answer."
            });
            return;
        }
        const isCorrect = selectedOption === activeTopic.practice.answerIndex;
        setPracticeResult({
            correct: isCorrect,
            text: isCorrect
                ? `✅ Correct! ${activeTopic.practice.explanation || ""}`
                : `❌ Incorrect. Correct answer: ${
                      activeTopic.practice.options[activeTopic.practice.answerIndex]
                  }. ${activeTopic.practice.explanation || ""}`
        });
    }

    return (
        <section className="subjects" id="subjects">
            <div className="section-heading">
                <span>AI CURRICULUM</span>
                <h2>Your Subjects</h2>
                <p>
                    Subjects, topics, lessons, and practice checks generated live via
                    Google Gemini API.
                </p>
            </div>

            {isAuthenticated && (
                <div className="subjects-toolbar">
                    <form className="custom-subject-form" onSubmit={handleAddCustomSubject}>
                        <input
                            type="text"
                            value={customSubjectInput}
                            onChange={(e) => setCustomSubjectInput(e.target.value)}
                            placeholder="Add any custom subject (e.g., Machine Learning, React, System Design)..."
                            maxLength={60}
                        />
                        <button
                            type="submit"
                            className="ai-action-btn compact-btn"
                            disabled={addingSubject}
                        >
                            {addingSubject ? "Generating..." : "+ Generate Subject"}
                        </button>
                    </form>
                    <button
                        type="button"
                        className="nav-secondary-btn"
                        onClick={() => loadSubjects(true)}
                        disabled={subjectsLoading}
                    >
                        {subjectsLoading ? "Refreshing..." : "🔄 Regenerate Curriculum"}
                    </button>
                </div>
            )}

            {customError && <p className="form-message error center-text">{customError}</p>}
            {subjectsError && <p className="form-message error center-text">{subjectsError}</p>}

            {!isAuthenticated ? (
                <div className="subject-content">
                    <div className="empty-state">
                        <div>🔐</div>
                        <h3>Sign in to load your Gemini AI Subjects</h3>
                        <p>
                            Once signed in, Google Gemini generates your complete subject
                            catalog and interactive lessons on demand.
                        </p>
                    </div>
                </div>
            ) : subjectsLoading && subjects.length === 0 ? (
                <div className="subject-content">
                    <div className="empty-state">
                        <div>🤖</div>
                        <h3>Generating Subjects from Google Gemini...</h3>
                        <p>Please wait a moment while Gemini prepares your curriculum.</p>
                    </div>
                </div>
            ) : (
                <>
                    <div className="subject-container">
                        {subjects.map((subj) => (
                            <button
                                key={subj.key}
                                type="button"
                                className={`subject-card ${
                                    selectedSubjectKey === subj.key ? "active-subject" : ""
                                }`}
                                onClick={() => {
                                    setSelectedSubjectKey(subj.key);
                                    setActiveTopic(null);
                                    setTopicError("");
                                }}
                            >
                                <div className="subject-icon">{subj.icon || "📚"}</div>
                                <h3>{subj.key}</h3>
                                <p>{subj.title}</p>
                                <span>{subj.topics?.length || 0} Topics →</span>
                            </button>
                        ))}
                    </div>

                    <div className="subject-content">
                        {topicLoading ? (
                            <div className="empty-state">
                                <div>🤖</div>
                                <h3>Generating AI Lesson...</h3>
                                <p>Fetching detailed notes, examples, and quick check from Gemini.</p>
                            </div>
                        ) : topicError ? (
                            <div className="empty-state">
                                <div>⚠️</div>
                                <h3>Could not load topic</h3>
                                <p>{topicError}</p>
                            </div>
                        ) : activeTopic ? (
                            <div className="topic-detail">
                                <div className="topic-detail-actions">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTopic(null)}
                                    >
                                        ← Back to {activeTopic.subjectKey}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleOpenTopic(
                                                activeTopic.subjectKey,
                                                activeTopic.name,
                                                true
                                            )
                                        }
                                    >
                                        🔄 Regenerate Lesson
                                    </button>
                                </div>

                                <h2>📚 {activeTopic.name}</h2>
                                <span className="difficulty">{activeTopic.difficulty}</span>

                                <h3>📖 What is {activeTopic.name}?</h3>
                                <p>{activeTopic.description}</p>

                                <h3>💡 Key Concepts</h3>
                                <div className="key-points">
                                    {activeTopic.keyPoints.map((point, idx) => (
                                        <div key={idx} className="key-point">
                                            ✓ {point}
                                        </div>
                                    ))}
                                </div>

                                <h3>💻 Example</h3>
                                <div className="topic-example">
                                    <code>{activeTopic.example}</code>
                                </div>

                                <h3>⏱ Complexity / Performance</h3>
                                <p>{activeTopic.complexity}</p>

                                <h3>🧠 Quick Check</h3>
                                <div className="practice-box">
                                    <p className="practice-question">
                                        {activeTopic.practice.question}
                                    </p>
                                    <div className="practice-options">
                                        {activeTopic.practice.options.map((option, idx) => (
                                            <label key={idx}>
                                                <input
                                                    type="radio"
                                                    name="topic-practice"
                                                    checked={selectedOption === idx}
                                                    onChange={() => setSelectedOption(idx)}
                                                />
                                                {option}
                                            </label>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        className="check-answer-btn"
                                        onClick={handleCheckPractice}
                                    >
                                        Check Answer
                                    </button>
                                    {practiceResult && (
                                        <p
                                            className={`practice-result ${
                                                practiceResult.correct ? "correct" : "wrong"
                                            }`}
                                        >
                                            {practiceResult.text}
                                        </p>
                                    )}
                                </div>

                                {(() => {
                                    const topicId = `${activeTopic.subjectKey}-${activeTopic.name}`;
                                    const isDone = progress.completedTopics.includes(topicId);
                                    return (
                                        <button
                                            type="button"
                                            id="complete-btn"
                                            disabled={isDone}
                                            onClick={() => markTopicCompleted(topicId)}
                                        >
                                            {isDone ? "✓ Completed" : "✓ Mark as Completed"}
                                        </button>
                                    );
                                })()}
                            </div>
                        ) : selectedSubject ? (
                            <>
                                <h2>
                                    {selectedSubject.icon} {selectedSubject.title}
                                </h2>
                                <p>{selectedSubject.description}</p>
                                <h3>📚 AI-Generated Topics</h3>
                                <div className="topic-list">
                                    {selectedSubject.topics.map((topic, idx) => {
                                        const topicId = `${selectedSubject.key}-${topic.name}`;
                                        const isDone =
                                            progress.completedTopics.includes(topicId);
                                        return (
                                            <div
                                                key={idx}
                                                className="topic-card"
                                                onClick={() =>
                                                    handleOpenTopic(selectedSubject.key, topic.name)
                                                }
                                            >
                                                <h4>{topic.name}</h4>
                                                <p>
                                                    {topic.difficulty} •{" "}
                                                    {isDone ? "✓ Completed" : "Learn with AI →"}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        ) : (
                            <div className="empty-state">
                                <div>📚</div>
                                <h3>Select a subject</h3>
                                <p>
                                    Choose any subject card above to browse topics and generate
                                    an interactive lesson via Google Gemini.
                                </p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
