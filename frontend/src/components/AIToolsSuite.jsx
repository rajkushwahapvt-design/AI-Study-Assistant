import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import { renderSanitizedMarkdown } from "../utils/markdown";

function SubjectSelect({ id, value, onChange }) {
    const { subjects } = useAuth();
    const choices =
        subjects.length > 0
            ? subjects.map((s) => s.key)
            : ["DSA", "DBMS", "OS", "CN", "COA", "PYTHON"];

    return (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
            {choices.map((key) => (
                <option key={key} value={key}>
                    {key}
                </option>
            ))}
        </select>
    );
}

function useAITextGenerator(featureType, placeholderText) {
    const { requireAuth, saveLibraryItem } = useAuth();
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState("");
    const [output, setOutput] = useState("");
    const [lastMeta, setLastMeta] = useState(null);
    const [saveState, setSaveState] = useState("idle");

    async function runPrompt({ prompt, subject, topic, successMessage }) {
        if (!requireAuth("Please sign in to use Gemini AI study tools.")) {
            return;
        }
        setLoading(true);
        setSaveState("idle");
        setStatus("Generating with Google Gemini...");
        setOutput("");

        try {
            const data = await apiFetch("/api/generate", {
                method: "POST",
                body: JSON.stringify({ prompt })
            });
            setOutput(data.text);
            setLastMeta({ featureType, subject, topic, content: data.text });
            setStatus(successMessage);
        } catch (err) {
            setStatus(err.message);
            setLastMeta(null);
        } finally {
            setLoading(false);
        }
    }

    async function handleSave() {
        if (!lastMeta) return;
        setSaveState("saving");
        try {
            await saveLibraryItem(lastMeta);
            setSaveState("saved");
        } catch (err) {
            setSaveState("idle");
            setStatus(err.message);
        }
    }

    return {
        loading,
        status,
        setStatus,
        output,
        placeholderText,
        lastMeta,
        saveState,
        runPrompt,
        handleSave
    };
}

function OutputPanel({ gen }) {
    return (
        <>
            <p className="ai-status" aria-live="polite">
                {gen.status}
            </p>
            <div className="tutor-answer ai-response">
                {gen.output ? (
                    <div
                        dangerouslySetInnerHTML={{
                            __html: renderSanitizedMarkdown(gen.output)
                        }}
                    />
                ) : (
                    <span>{gen.loading ? "Please wait..." : gen.placeholderText}</span>
                )}
            </div>
            {gen.lastMeta && (
                <button
                    type="button"
                    className="save-library-btn"
                    disabled={gen.saveState !== "idle"}
                    onClick={gen.handleSave}
                >
                    {gen.saveState === "saving"
                        ? "Saving..."
                        : gen.saveState === "saved"
                        ? "✓ Saved to Library"
                        : "💾 Save to My Library"}
                </button>
            )}
        </>
    );
}

export function AITutorSection() {
    const [subject, setSubject] = useState("DSA");
    const [question, setQuestion] = useState("");
    const gen = useAITextGenerator(
        "tutor",
        "Your AI-generated explanation will appear here."
    );

    function handleAsk(e) {
        e.preventDefault();
        const q = question.trim();
        if (!q) {
            gen.setStatus("Please enter a question first.");
            return;
        }
        gen.runPrompt({
            subject,
            topic: q.slice(0, 120),
            successMessage: "Explanation generated successfully!",
            prompt: `
You are a friendly and expert college-level study tutor.
Subject: ${subject}
Student's question: ${q}

Explain in simple language following this structure:
1. Basic explanation
2. Important concepts
3. Step-by-step explanation
4. A practical example (include code if programming)
5. Important points for exams
`
        });
    }

    return (
        <section id="ai-tutor" className="ai-tutor-section">
            <div className="section-heading">
                <h2>🤖 AI Study Tutor</h2>
                <p>Ask anything. Understand concepts with your personal Gemini tutor.</p>
            </div>
            <form className="ai-tutor-card" onSubmit={handleAsk}>
                <label htmlFor="tutor-subject">Choose Subject</label>
                <SubjectSelect id="tutor-subject" value={subject} onChange={setSubject} />

                <label htmlFor="tutor-question">What do you want to learn?</label>
                <textarea
                    id="tutor-question"
                    rows={4}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Example: Explain binary search with an example..."
                />

                <button type="submit" className="ai-action-btn" disabled={gen.loading}>
                    {gen.loading ? "Thinking..." : "Ask AI Tutor"}
                </button>

                <OutputPanel gen={gen} />
            </form>
        </section>
    );
}

export function AINotesSection() {
    const [subject, setSubject] = useState("DSA");
    const [topic, setTopic] = useState("");
    const gen = useAITextGenerator(
        "notes",
        "Your generated notes will appear here."
    );

    function handleGenerate(e) {
        e.preventDefault();
        const t = topic.trim();
        if (!t) {
            gen.setStatus("Please enter a topic.");
            return;
        }
        gen.runPrompt({
            subject,
            topic: t.slice(0, 120),
            successMessage: "Notes generated successfully!",
            prompt: `
You are an expert college study notes generator.
Subject: ${subject}
Topic: ${t}

Generate clear, accurate, exam-oriented notes in simple language including:
1. Introduction
2. Important concepts
3. Detailed explanation
4. Examples
5. Important exam points
6. Five possible exam questions
`
        });
    }

    return (
        <section id="ai-notes" className="ai-tutor-section">
            <div className="section-heading">
                <h2>📝 AI Notes Generator</h2>
                <p>Generate exam-ready notes using Gemini AI.</p>
            </div>
            <form className="ai-tutor-card" onSubmit={handleGenerate}>
                <label htmlFor="notes-subject">Select Subject</label>
                <SubjectSelect id="notes-subject" value={subject} onChange={setSubject} />

                <label htmlFor="notes-topic">Enter Topic</label>
                <input
                    id="notes-topic"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Example: Process Scheduling"
                />

                <button type="submit" className="ai-action-btn" disabled={gen.loading}>
                    {gen.loading ? "Generating..." : "Generate Notes"}
                </button>

                <OutputPanel gen={gen} />
            </form>
        </section>
    );
}

export function AIPlannerSection() {
    const [subject, setSubject] = useState("DSA");
    const [syllabus, setSyllabus] = useState("");
    const [examDate, setExamDate] = useState("");
    const [hours, setHours] = useState("");
    const gen = useAITextGenerator(
        "planner",
        "Your personalized study plan will appear here."
    );

    function handlePlan(e) {
        e.preventDefault();
        const syl = syllabus.trim();
        const hrs = Number(hours);
        if (!syl || !examDate || !hrs) {
            gen.setStatus("Please fill all fields.");
            return;
        }
        const selected = new Date(examDate + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selected < today) {
            gen.setStatus("Please select a future exam date.");
            return;
        }
        if (hrs < 1 || hrs > 16) {
            gen.setStatus("Daily study hours must be between 1 and 16.");
            return;
        }
        gen.runPrompt({
            subject,
            topic: `Exam Plan (${examDate})`,
            successMessage: "Study plan generated successfully!",
            prompt: `
You are an expert academic study planner.
Subject: ${subject}
Syllabus: ${syl}
Exam date: ${examDate}
Available study hours per day: ${hrs}

Create a practical study plan until the exam date including:
1. Topic-wise daily schedule
2. Revision sessions
3. Practice questions and mock tests
4. Breaks and buffer time
5. Final revision strategy
`
        });
    }

    return (
        <section id="ai-planner" className="ai-tutor-section">
            <div className="section-heading">
                <h2>📅 AI Study Planner</h2>
                <p>Create your personalized study timetable with Gemini AI.</p>
            </div>
            <form className="ai-tutor-card" onSubmit={handlePlan}>
                <label htmlFor="planner-subject">Select Subject</label>
                <SubjectSelect id="planner-subject" value={subject} onChange={setSubject} />

                <label htmlFor="planner-syllabus">Enter Your Syllabus</label>
                <textarea
                    id="planner-syllabus"
                    rows={4}
                    value={syllabus}
                    onChange={(e) => setSyllabus(e.target.value)}
                    placeholder="Example: Arrays, Linked List, Trees, Graphs, Hashing..."
                />

                <label htmlFor="planner-exam-date">Exam Date</label>
                <input
                    id="planner-exam-date"
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                />

                <label htmlFor="planner-hours">Daily Available Study Hours</label>
                <input
                    id="planner-hours"
                    type="number"
                    min={1}
                    max={16}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="Example: 4"
                />

                <button type="submit" className="ai-action-btn" disabled={gen.loading}>
                    {gen.loading ? "Planning..." : "Generate Study Plan"}
                </button>

                <OutputPanel gen={gen} />
            </form>
        </section>
    );
}

export function AISummarizerSection() {
    const [subject, setSubject] = useState("DSA");
    const [notes, setNotes] = useState("");
    const gen = useAITextGenerator(
        "summary",
        "Your AI-generated summary will appear here."
    );

    function handleSummarize(e) {
        e.preventDefault();
        const trimmed = notes.trim();
        if (!trimmed) {
            gen.setStatus("Please enter your notes first.");
            return;
        }
        gen.runPrompt({
            subject,
            topic: trimmed.slice(0, 60) + (trimmed.length > 60 ? "..." : ""),
            successMessage: "Notes summarized successfully!",
            prompt: `
You are an expert study notes summarizer.
Subject: ${subject}

Original notes:
${trimmed}

Summarize these notes accurately including:
1. Short summary
2. Important definitions
3. Key concepts
4. Important formulas (if any)
5. Important exam points
`
        });
    }

    return (
        <section id="ai-summarizer" className="ai-tutor-section">
            <div className="section-heading">
                <h2>📝 AI Summarizer</h2>
                <p>Convert lengthy study material into quick revision notes.</p>
            </div>
            <form className="ai-tutor-card" onSubmit={handleSummarize}>
                <label htmlFor="summary-subject">Select Subject</label>
                <SubjectSelect id="summary-subject" value={subject} onChange={setSubject} />

                <label htmlFor="summary-input">Paste Your Study Material</label>
                <textarea
                    id="summary-input"
                    rows={6}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Paste your notes or study material here..."
                />

                <button type="submit" className="ai-action-btn" disabled={gen.loading}>
                    {gen.loading ? "Summarizing..." : "Generate Summary"}
                </button>

                <OutputPanel gen={gen} />
            </form>
        </section>
    );
}
