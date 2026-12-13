import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import { renderSanitizedMarkdown } from "../utils/markdown";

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
        saveLibraryItem,
        requireAuth
    } = useAuth();

    const [selectedSubjectKey, setSelectedSubjectKey] = useState("");
    const [activeTopic, setActiveTopic] = useState(null);
    const [topicLoading, setTopicLoading] = useState(false);
    const [topicError, setTopicError] = useState("");
    const [selectedOptions, setSelectedOptions] = useState({});
    const [practiceResults, setPracticeResults] = useState({});
    const [saveLessonState, setSaveLessonState] = useState("idle");

    const [customSubjectInput, setCustomSubjectInput] = useState("");
    const [addingSubject, setAddingSubject] = useState(false);
    const [customError, setCustomError] = useState("");

    const selectedSubject = subjects.find((s) => s.key === selectedSubjectKey) || null;

    async function handleOpenTopic(subjectKey, topicName, refresh = false) {
        if (!requireAuth("Please sign in to load deep Gemini AI topic lessons.")) {
            return;
        }
        setTopicLoading(true);
        setTopicError("");
        setSelectedOptions({});
        setPracticeResults({});
        setSaveLessonState("idle");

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

    function handleCheckPractice(qIdx, qObj) {
        const chosen = selectedOptions[qIdx];
        if (chosen === undefined) {
            setPracticeResults((prev) => ({
                ...prev,
                [qIdx]: { correct: false, text: "⚠️ Please select an option first." }
            }));
            return;
        }
        const isCorrect = chosen === qObj.answerIndex;
        setPracticeResults((prev) => ({
            ...prev,
            [qIdx]: {
                correct: isCorrect,
                text: isCorrect
                    ? `✅ Correct! ${qObj.explanation || ""}`
                    : `❌ Incorrect. Correct answer: ${qObj.options[qObj.answerIndex]}. ${
                          qObj.explanation || ""
                      }`
            }
        }));
    }

    async function handleSaveLessonToLibrary() {
        if (!activeTopic) return;
        setSaveLessonState("saving");
        try {
            const markdownContent = [
                `# ${activeTopic.name}`,
                activeTopic.description,
                activeTopic.subtopics?.length
                    ? "## Core Subtopics\n" +
                      activeTopic.subtopics
                          .map((s) => `### ${s.title}\n${s.explanation}`)
                          .join("\n\n")
                    : "",
                activeTopic.detailedTheory
                    ? `## Detailed Theory\n${activeTopic.detailedTheory}`
                    : "",
                activeTopic.keyPoints?.length
                    ? "## Key Takeaways\n" +
                      activeTopic.keyPoints.map((k) => `- ${k}`).join("\n")
                    : "",
                activeTopic.example ? `## Example\n\`\`\`\n${activeTopic.example}\n\`\`\`` : "",
                activeTopic.complexity ? `## Complexity / Performance\n${activeTopic.complexity}` : ""
            ]
                .filter(Boolean)
                .join("\n\n");

            await saveLibraryItem({
                featureType: "notes",
                subject: activeTopic.subjectKey,
                topic: activeTopic.name,
                content: markdownContent
            });
            setSaveLessonState("saved");
        } catch (err) {
            setSaveLessonState("idle");
            setTopicError(err.message);
        }
    }

    const practiceList = Array.isArray(activeTopic?.practice)
        ? activeTopic.practice
        : activeTopic?.practice
        ? [activeTopic.practice]
        : [];

    return (
        <section className="subjects" id="subjects">
            <div className="section-heading">
                <span>AI CURRICULUM</span>
                <h2>Your Subjects</h2>
                <p>
                    Explore complete subject roadmaps, in-depth chapters, internal
                    mechanisms, worked examples, and practice MCQs from Google Gemini.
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
                            Once signed in, Google Gemini generates complete subject roadmaps
                            and deep study chapters on demand.
                        </p>
                    </div>
                </div>
            ) : subjectsLoading && subjects.length === 0 ? (
                <div className="subject-content">
                    <div className="empty-state">
                        <div>🤖</div>
                        <h3>Generating Deep Curriculum from Google Gemini...</h3>
                        <p>Preparing comprehensive subjects and topics for your study session.</p>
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
                                <span>{subj.topics?.length || 0} Deep Topics →</span>
                            </button>
                        ))}
                    </div>

                    <div className="subject-content">
                        {topicLoading ? (
                            <div className="empty-state">
                                <div>🤖</div>
                                <h3>Generating Deep Study Chapter...</h3>
                                <p>
                                    Building full theory, internal concepts, real-world examples,
                                    and practice questions via Google Gemini.
                                </p>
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
                                    <button type="button" onClick={() => setActiveTopic(null)}>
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
                                        🔄 Regenerate Deep Lesson
                                    </button>
                                </div>

                                <h2>📚 {activeTopic.name}</h2>
                                <div className="lesson-badges">
                                    <span className="difficulty">{activeTopic.difficulty}</span>
                                    {activeTopic.estimatedReadTime && (
                                        <span className="read-time-badge">
                                            ⏱ {activeTopic.estimatedReadTime}
                                        </span>
                                    )}
                                </div>

                                <h3>📖 Introduction</h3>
                                <p>{activeTopic.description}</p>

                                {activeTopic.subtopics?.length > 0 && (
                                    <>
                                        <h3>🧩 Inside {activeTopic.name} (Core Sub-Concepts)</h3>
                                        <div className="subtopics-grid">
                                            {activeTopic.subtopics.map((sub, idx) => (
                                                <div key={idx} className="subtopic-card">
                                                    <h4>
                                                        {idx + 1}. {sub.title}
                                                    </h4>
                                                    <p>{sub.explanation}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}

                                {activeTopic.detailedTheory && (
                                    <>
                                        <h3>📘 Complete Study Notes &amp; Architecture</h3>
                                        <div
                                            className="deep-theory-box ai-response"
                                            dangerouslySetInnerHTML={{
                                                __html: renderSanitizedMarkdown(
                                                    activeTopic.detailedTheory
                                                )
                                            }}
                                        />
                                    </>
                                )}

                                <h3>💡 Key Exam Takeaways</h3>
                                <div className="key-points">
                                    {activeTopic.keyPoints.map((point, idx) => (
                                        <div key={idx} className="key-point">
                                            ✓ {point}
                                        </div>
                                    ))}
                                </div>

                                {activeTopic.example && (
                                    <>
                                        <h3>💻 Worked Example / Code</h3>
                                        <div className="topic-example">
                                            <pre>
                                                <code>{activeTopic.example}</code>
                                            </pre>
                                        </div>
                                        {activeTopic.exampleExplanation && (
                                            <p className="example-explanation">
                                                {activeTopic.exampleExplanation}
                                            </p>
                                        )}
                                    </>
                                )}

                                <h3>⏱ Complexity &amp; Performance</h3>
                                <p>{activeTopic.complexity}</p>

                                {activeTopic.realWorldApplications?.length > 0 && (
                                    <>
                                        <h3>🌍 Real-World Applications</h3>
                                        <div className="key-points">
                                            {activeTopic.realWorldApplications.map((app, idx) => (
                                                <div key={idx} className="key-point">
                                                    🚀 {app}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}

                                {activeTopic.examTips?.length > 0 && (
                                    <>
                                        <h3>🎯 Exam &amp; Interview Tips</h3>
                                        <div className="tips-box">
                                            <ul>
                                                {activeTopic.examTips.map((tip, idx) => (
                                                    <li key={idx}>{tip}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </>
                                )}

                                <h3>🧠 Quick Check ({practiceList.length} Questions)</h3>
                                <div className="practice-stack">
                                    {practiceList.map((qObj, qIdx) => (
                                        <div key={qIdx} className="practice-box">
                                            <p className="practice-question">
                                                Q{qIdx + 1}. {qObj.question}
                                            </p>
                                            <div className="practice-options">
                                                {qObj.options.map((option, optIdx) => (
                                                    <label key={optIdx}>
                                                        <input
                                                            type="radio"
                                                            name={`topic-practice-${qIdx}`}
                                                            checked={
                                                                selectedOptions[qIdx] === optIdx
                                                            }
                                                            onChange={() =>
                                                                setSelectedOptions((prev) => ({
                                                                    ...prev,
                                                                    [qIdx]: optIdx
                                                                }))
                                                            }
                                                        />
                                                        {option}
                                                    </label>
                                                ))}
                                            </div>
                                            <button
                                                type="button"
                                                className="check-answer-btn"
                                                onClick={() => handleCheckPractice(qIdx, qObj)}
                                            >
                                                Check Answer
                                            </button>
                                            {practiceResults[qIdx] && (
                                                <p
                                                    className={`practice-result ${
                                                        practiceResults[qIdx].correct
                                                            ? "correct"
                                                            : "wrong"
                                                    }`}
                                                >
                                                    {practiceResults[qIdx].text}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="lesson-footer-actions">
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

                                    <button
                                        type="button"
                                        className="save-library-btn"
                                        disabled={saveLessonState !== "idle"}
                                        onClick={handleSaveLessonToLibrary}
                                    >
                                        {saveLessonState === "saving"
                                            ? "Saving..."
                                            : saveLessonState === "saved"
                                            ? "✓ Saved to Library"
                                            : "💾 Save Lesson to Library"}
                                    </button>
                                </div>
                            </div>
                        ) : selectedSubject ? (
                            <>
                                <h2>
                                    {selectedSubject.icon} {selectedSubject.title}
                                </h2>
                                <p className="subject-overview-text">
                                    {selectedSubject.overview || selectedSubject.description}
                                </p>

                                {selectedSubject.coreUnits?.length > 0 && (
                                    <div className="core-units-row">
                                        {selectedSubject.coreUnits.map((unit, idx) => (
                                            <span key={idx} className="unit-pill">
                                                {unit}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <h3>📚 Complete Topic Roadmap ({selectedSubject.topics.length} Chapters)</h3>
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
                                                {topic.summary && (
                                                    <p className="topic-card-summary">
                                                        {topic.summary}
                                                    </p>
                                                )}
                                                <p className="topic-card-meta">
                                                    {topic.difficulty} •{" "}
                                                    {isDone ? "✓ Completed" : "Read Deep Chapter →"}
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
                                    Choose any subject card above to view its full syllabus roadmap
                                    and open complete multi-section study chapters.
                                </p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
