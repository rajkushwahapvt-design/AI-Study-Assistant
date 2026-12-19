import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import PageHeader from "./PageHeader";

const QUESTION_PRESETS = [5, 10, 15, 20];

export default function QuizSection() {
    const { subjects, saveQuizScore, requireAuth } = useAuth();

    const [subject, setSubject] = useState("DSA");
    const [topic, setTopic] = useState("");
    const [difficulty, setDifficulty] = useState("Mixed");
    const [questionCount, setQuestionCount] = useState(10);

    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [answered, setAnswered] = useState(false);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const subjectChoices =
        subjects.length > 0
            ? subjects.map((s) => s.key)
            : ["DSA", "DBMS", "OS", "CN", "COA", "PYTHON"];

    async function handleGenerateQuiz(e) {
        if (e) e.preventDefault();
        if (!requireAuth("Please sign in to generate a Gemini AI quiz.")) {
            return;
        }

        const count = Math.min(25, Math.max(1, Number(questionCount) || 10));
        setLoading(true);
        setError("");
        setQuestions([]);
        setCurrentIdx(0);
        setSelectedIdx(null);
        setAnswered(false);
        setScore(0);
        setFinished(false);

        try {
            const data = await apiFetch("/api/ai/quiz", {
                method: "POST",
                body: JSON.stringify({
                    subject,
                    topic: topic.trim(),
                    difficulty,
                    questionCount: count
                })
            });
            setQuestions(data.questions || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    function handleSelectOption(idx) {
        if (answered) return;
        setSelectedIdx(idx);
        setAnswered(true);

        const currentQ = questions[currentIdx];
        if (idx === currentQ.answer) {
            setScore((prev) => prev + 1);
        }
    }

    async function handleNext() {
        if (!answered) return;
        if (currentIdx + 1 < questions.length) {
            setCurrentIdx((prev) => prev + 1);
            setSelectedIdx(null);
            setAnswered(false);
        } else {
            const percentage = Math.round((score / questions.length) * 100);
            setFinished(true);
            await saveQuizScore(percentage);
        }
    }

    function handleRetakeSameQuiz() {
        setCurrentIdx(0);
        setSelectedIdx(null);
        setAnswered(false);
        setScore(0);
        setFinished(false);
    }

    const currentQuestion = questions[currentIdx];

    return (
        <section className="page-shell">
            <PageHeader
                badge="ADAPTIVE GEMINI QUIZ"
                title="🧠 Dynamic AI Quiz"
                subtitle="Configure subject, topic, difficulty, and exact number of questions (1–25) in an interactive arena."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form quiz-config-form" onSubmit={handleGenerateQuiz}>
                    <div className="quiz-config-grid">
                        <div>
                            <label htmlFor="quiz-subject">Subject</label>
                            <select
                                id="quiz-subject"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                            >
                                <option value="Mixed Computer Science">
                                    Mixed (All Subjects)
                                </option>
                                {subjectChoices.map((key) => (
                                    <option key={key} value={key}>
                                        {key}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="quiz-difficulty">Difficulty</label>
                            <select
                                id="quiz-difficulty"
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                            >
                                <option value="Mixed">Mixed</option>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                        </div>
                    </div>

                    <label htmlFor="quiz-topic">Topic (Optional)</label>
                    <input
                        id="quiz-topic"
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Binary Search, Normalization, TCP/IP"
                        maxLength={120}
                    />

                    <label htmlFor="quiz-count">
                        Number of Questions: <strong>{questionCount}</strong>
                    </label>
                    <div className="question-count-row">
                        <div className="preset-pills">
                            {QUESTION_PRESETS.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    className={`preset-pill ${
                                        Number(questionCount) === preset ? "active" : ""
                                    }`}
                                    onClick={() => setQuestionCount(preset)}
                                >
                                    {preset} Qs
                                </button>
                            ))}
                        </div>
                        <input
                            id="quiz-count"
                            type="number"
                            min={1}
                            max={25}
                            value={questionCount}
                            onChange={(e) => setQuestionCount(e.target.value)}
                            className="count-number-input"
                            aria-label="Custom number of questions"
                        />
                    </div>

                    <button type="submit" className="ai-action-btn full-width" disabled={loading}>
                        {loading
                            ? `Generating ${questionCount} Questions...`
                            : `Start ${questionCount}-Question Quiz →`}
                    </button>

                    {error && <p className="form-message error">{error}</p>}
                </form>

                <div className="workspace-output-panel">
                    {loading ? (
                        <div className="workspace-placeholder">
                            <div className="pulse-icon">🧠</div>
                            <h3>Crafting {questionCount} Questions...</h3>
                            <p>Google Gemini is generating custom MCQs and explanations.</p>
                        </div>
                    ) : questions.length === 0 ? (
                        <div className="workspace-placeholder">
                            <div className="placeholder-emoji">🎯</div>
                            <h3>Quiz Arena Ready</h3>
                            <p>
                                Configure your quiz on the left and click &ldquo;Start Quiz&rdquo; to
                                begin testing your knowledge.
                            </p>
                        </div>
                    ) : finished ? (
                        <div className="quiz-result">
                            <h2>🎉 Quiz Completed!</h2>
                            <h3>
                                {score} / {questions.length}
                            </h3>
                            <p>
                                Your Score: {Math.round((score / questions.length) * 100)}% (Synced to
                                MongoDB)
                            </p>
                            <div className="quiz-result-actions">
                                <button
                                    type="button"
                                    className="retake-quiz-btn"
                                    onClick={handleRetakeSameQuiz}
                                >
                                    Retake This Quiz
                                </button>
                                <button
                                    type="button"
                                    className="secondary-btn auth-banner-btn"
                                    onClick={() => handleGenerateQuiz()}
                                >
                                    Generate New Quiz
                                </button>
                            </div>
                        </div>
                    ) : (
                        currentQuestion && (
                            <div className="active-quiz-box no-top-border">
                                <div className="quiz-top">
                                    <span>
                                        Question {currentIdx + 1} / {questions.length}
                                    </span>
                                    <span>Score: {score}</span>
                                </div>

                                <div className="mini-progress-track" style={{ marginBottom: "18px" }}>
                                    <div
                                        className="mini-progress-fill"
                                        style={{
                                            width: `${Math.round(
                                                ((currentIdx + (answered ? 1 : 0)) / questions.length) *
                                                    100
                                            )}%`
                                        }}
                                    />
                                </div>

                                <div className="quiz-question">
                                    <h3>{currentQuestion.question}</h3>
                                </div>

                                <div className="ai-quiz-options">
                                    {currentQuestion.options.map((option, idx) => {
                                        let stateClass = "";
                                        if (answered) {
                                            if (idx === currentQuestion.answer) {
                                                stateClass = "option-correct";
                                            } else if (idx === selectedIdx) {
                                                stateClass = "option-wrong";
                                            }
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                disabled={answered}
                                                className={`ai-quiz-option ${stateClass}`}
                                                onClick={() => handleSelectOption(idx)}
                                            >
                                                {option}
                                            </button>
                                        );
                                    })}
                                </div>

                                {answered && (
                                    <>
                                        <div id="ai-quiz-feedback">
                                            {selectedIdx === currentQuestion.answer
                                                ? "✅ Correct! "
                                                : `❌ Incorrect. Correct answer: ${
                                                      currentQuestion.options[currentQuestion.answer]
                                                  }. `}
                                            {currentQuestion.explanation}
                                        </div>
                                        <button type="button" id="next-btn" onClick={handleNext}>
                                            {currentIdx + 1 === questions.length
                                                ? "See Result →"
                                                : "Next Question →"}
                                        </button>
                                    </>
                                )}
                            </div>
                        )
                    )}
                </div>
            </div>
        </section>
    );
}
