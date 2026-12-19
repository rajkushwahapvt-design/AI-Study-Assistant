import React, { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import { parseMarkdownSections, renderSanitizedMarkdown } from "../utils/markdown";
import PageHeader from "./PageHeader";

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

function useAITextGenerator(featureType, emptyTitle, emptySubtitle) {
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

    function clearOutput() {
        setOutput("");
        setLastMeta(null);
        setStatus("");
        setSaveState("idle");
    }

    return {
        loading,
        status,
        setStatus,
        output,
        emptyTitle,
        emptySubtitle,
        lastMeta,
        saveState,
        runPrompt,
        handleSave,
        clearOutput
    };
}

function InteractiveOutputWorkspace({ gen, mode = "cards", checklistEnabled = false }) {
    const [viewMode, setViewMode] = useState(mode);
    const [copied, setCopied] = useState(false);
    const [checkedSections, setCheckedSections] = useState({});
    const [activeSectionId, setActiveSectionId] = useState("");

    const sections = useMemo(() => parseMarkdownSections(gen.output), [gen.output]);

    const completedTasks = Object.values(checkedSections).filter(Boolean).length;

    async function handleCopy() {
        if (!gen.output) return;
        try {
            await navigator.clipboard.writeText(gen.output);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // clipboard unavailable
        }
    }

    function toggleCheck(id) {
        setCheckedSections((prev) => ({ ...prev, [id]: !prev[id] }));
    }

    return (
        <div className="workspace-output-panel">
            <div className="workspace-toolbar">
                <div className="workspace-toolbar-left">
                    <span className="toolbar-status-dot" />
                    <span className="ai-status-inline" aria-live="polite">
                        {gen.status || "Ready"}
                    </span>
                </div>

                {gen.output && (
                    <div className="workspace-toolbar-actions">
                        <div className="view-switch">
                            <button
                                type="button"
                                className={`view-switch-btn ${viewMode === "cards" ? "active" : ""}`}
                                onClick={() => setViewMode("cards")}
                            >
                                Web Cards
                            </button>
                            <button
                                type="button"
                                className={`view-switch-btn ${viewMode === "tabs" ? "active" : ""}`}
                                onClick={() => {
                                    setViewMode("tabs");
                                    if (!activeSectionId && sections[0]) {
                                        setActiveSectionId(sections[0].id);
                                    }
                                }}
                            >
                                Tabbed View
                            </button>
                        </div>

                        <button type="button" className="tool-chip-btn" onClick={handleCopy}>
                            {copied ? "✓ Copied" : "📋 Copy"}
                        </button>

                        {gen.lastMeta && (
                            <button
                                type="button"
                                className="save-library-btn compact-save"
                                disabled={gen.saveState !== "idle"}
                                onClick={gen.handleSave}
                            >
                                {gen.saveState === "saving"
                                    ? "Saving..."
                                    : gen.saveState === "saved"
                                    ? "✓ Saved"
                                    : "💾 Save"}
                            </button>
                        )}

                        <button type="button" className="tool-chip-btn" onClick={gen.clearOutput}>
                            Clear
                        </button>
                    </div>
                )}
            </div>

            {gen.loading ? (
                <div className="workspace-placeholder">
                    <div className="pulse-icon">🤖</div>
                    <h3>Generating Interactive Study Workspace...</h3>
                    <p>Google Gemini is structuring your content into interactive cards.</p>
                </div>
            ) : !gen.output ? (
                <div className="workspace-placeholder">
                    <div className="placeholder-emoji">✨</div>
                    <h3>{gen.emptyTitle}</h3>
                    <p>{gen.emptySubtitle}</p>
                </div>
            ) : (
                <>
                    {checklistEnabled && sections.length > 0 && (
                        <div className="planner-progress-strip">
                            <span>
                                Study Checklist Progress:{" "}
                                <strong>
                                    {completedTasks} / {sections.length} phases completed
                                </strong>
                            </span>
                            <div className="mini-progress-track">
                                <div
                                    className="mini-progress-fill"
                                    style={{
                                        width: `${Math.round((completedTasks / sections.length) * 100)}%`
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {viewMode === "tabs" ? (
                        <div className="tabbed-ai-view">
                            <div className="ai-section-tabs">
                                {sections.map((sec, idx) => (
                                    <button
                                        key={sec.id}
                                        type="button"
                                        className={`ai-section-tab ${
                                            (activeSectionId || sections[0]?.id) === sec.id
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() => setActiveSectionId(sec.id)}
                                    >
                                        {idx + 1}. {sec.title}
                                    </button>
                                ))}
                            </div>
                            {(() => {
                                const current =
                                    sections.find(
                                        (s) => s.id === (activeSectionId || sections[0]?.id)
                                    ) || sections[0];
                                return (
                                    <div className="web-section-card active-tab-card">
                                        <div className="web-card-head">
                                            <h4>{current.title}</h4>
                                            {checklistEnabled && (
                                                <label className="phase-check-pill">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(checkedSections[current.id])}
                                                        onChange={() => toggleCheck(current.id)}
                                                    />
                                                    Done
                                                </label>
                                            )}
                                        </div>
                                        <div
                                            className="ai-response"
                                            dangerouslySetInnerHTML={{
                                                __html: renderSanitizedMarkdown(current.body)
                                            }}
                                        />
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="web-cards-grid">
                            {sections.map((sec, idx) => (
                                <article
                                    key={sec.id}
                                    className={`web-section-card ${
                                        checkedSections[sec.id] ? "phase-done" : ""
                                    }`}
                                >
                                    <div className="web-card-head">
                                        <div className="web-card-title-group">
                                            <span className="web-card-index">{idx + 1}</span>
                                            <h4>{sec.title}</h4>
                                        </div>
                                        {checklistEnabled && (
                                            <label className="phase-check-pill">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(checkedSections[sec.id])}
                                                    onChange={() => toggleCheck(sec.id)}
                                                />
                                                Mark Done
                                            </label>
                                        )}
                                    </div>
                                    <div
                                        className="ai-response"
                                        dangerouslySetInnerHTML={{
                                            __html: renderSanitizedMarkdown(sec.body)
                                        }}
                                    />
                                </article>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export function AITutorSection() {
    const [subject, setSubject] = useState("DSA");
    const [question, setQuestion] = useState("");
    const gen = useAITextGenerator(
        "tutor",
        "Ask Your AI Study Tutor",
        "Pick a subject, type any doubt or click a quick starter prompt, and get structured interactive explanation cards."
    );

    const starterPrompts = [
        "Explain Binary Search with dry run & code",
        "How does Deadlock happen in OS and how to prevent it?",
        "Difference between BCNF and 3NF in DBMS",
        "Explain TCP 3-Way Handshake simply"
    ];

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
            successMessage: "Explanation ready!",
            prompt: `
You are a friendly and expert college-level study tutor.
Subject: ${subject}
Student's question: ${q}

Format your response using clean Markdown ## headings for each section:
## 1. Simple Overview
## 2. Core Concepts
## 3. Step-by-Step Breakdown
## 4. Practical Example
## 5. Exam & Interview Points
`
        });
    }

    return (
        <section className="page-shell">
            <PageHeader
                badge="1-ON-1 GEMINI TUTOR"
                title="🤖 AI Study Tutor"
                subtitle="Interactive step-by-step concept breakdowns, code examples, and exam insights."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form" onSubmit={handleAsk}>
                    <label htmlFor="tutor-subject">Choose Subject</label>
                    <SubjectSelect id="tutor-subject" value={subject} onChange={setSubject} />

                    <label htmlFor="tutor-question">What do you want to learn?</label>
                    <textarea
                        id="tutor-question"
                        rows={5}
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Example: Explain binary search with an example..."
                    />

                    <div className="starter-chips">
                        <span>Quick Prompts:</span>
                        {starterPrompts.map((item) => (
                            <button
                                key={item}
                                type="button"
                                className="starter-chip"
                                onClick={() => setQuestion(item)}
                            >
                                {item}
                            </button>
                        ))}
                    </div>

                    <button type="submit" className="ai-action-btn full-width" disabled={gen.loading}>
                        {gen.loading ? "Thinking..." : "Ask AI Tutor →"}
                    </button>
                </form>

                <InteractiveOutputWorkspace gen={gen} />
            </div>
        </section>
    );
}

export function AINotesSection() {
    const [subject, setSubject] = useState("DSA");
    const [topic, setTopic] = useState("");
    const gen = useAITextGenerator(
        "notes",
        "Generate Structured Exam Notes",
        "Enter any topic and Gemini builds clean web cards for definitions, architecture, examples, and exam questions."
    );

    const sampleTopics = ["Process Scheduling", "AVL Trees", "Normalization", "OSI Model"];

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
            successMessage: "Notes generated!",
            prompt: `
You are an expert college study notes generator.
Subject: ${subject}
Topic: ${t}

Format cleanly using Markdown ## headings for each section:
## 1. Introduction
## 2. Important Concepts
## 3. Detailed Explanation
## 4. Practical Examples
## 5. Important Exam Points
## 6. Five Probable Exam Questions
`
        });
    }

    return (
        <section className="page-shell">
            <PageHeader
                badge="EXAM-READY CARDS"
                title="📝 AI Notes Generator"
                subtitle="Generate structured, interactive study notes instead of walls of plain text."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form" onSubmit={handleGenerate}>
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

                    <div className="starter-chips">
                        <span>Popular Topics:</span>
                        {sampleTopics.map((item) => (
                            <button
                                key={item}
                                type="button"
                                className="starter-chip"
                                onClick={() => setTopic(item)}
                            >
                                {item}
                            </button>
                        ))}
                    </div>

                    <button type="submit" className="ai-action-btn full-width" disabled={gen.loading}>
                        {gen.loading ? "Generating..." : "Generate Study Notes →"}
                    </button>
                </form>

                <InteractiveOutputWorkspace gen={gen} />
            </div>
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
        "Your Interactive Study Roadmap",
        "Enter your syllabus, exam date, and daily study hours to get an interactive phase-by-phase checklist."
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
            successMessage: "Study plan ready! Tick off phases as you complete them.",
            prompt: `
You are an expert academic study planner.
Subject: ${subject}
Syllabus: ${syl}
Exam date: ${examDate}
Available study hours per day: ${hrs}

Format the plan using clear Markdown ## headings for each phase/day block so each becomes a checklist card:
## Phase 1: Core Foundations
## Phase 2: Deep Practice & Problem Solving
## Phase 3: Revision & Weak Areas
## Phase 4: Mock Tests & Time Management
## Phase 5: Final Day Revision Strategy
Include daily time blocks, break buffers, and exact topics inside each phase.
`
        });
    }

    return (
        <section className="page-shell">
            <PageHeader
                badge="INTERACTIVE TIMETABLE"
                title="📅 AI Study Planner"
                subtitle="Turn your syllabus and exam date into an interactive checklist roadmap."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form" onSubmit={handlePlan}>
                    <label htmlFor="planner-subject">Select Subject</label>
                    <SubjectSelect id="planner-subject" value={subject} onChange={setSubject} />

                    <label htmlFor="planner-syllabus">Enter Your Syllabus</label>
                    <textarea
                        id="planner-syllabus"
                        rows={4}
                        value={syllabus}
                        onChange={(e) => setSyllabus(e.target.value)}
                        placeholder="Example: Arrays, Linked List, Trees, Graphs, Dynamic Programming..."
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

                    <button type="submit" className="ai-action-btn full-width" disabled={gen.loading}>
                        {gen.loading ? "Building Schedule..." : "Generate Study Plan →"}
                    </button>
                </form>

                <InteractiveOutputWorkspace gen={gen} checklistEnabled={true} />
            </div>
        </section>
    );
}

export function AISummarizerSection() {
    const [subject, setSubject] = useState("DSA");
    const [notes, setNotes] = useState("");
    const gen = useAITextGenerator(
        "summary",
        "Instant Revision Cards",
        "Paste long notes or textbook text on the left to extract concise summary cards, key formulas, and exam points."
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
            successMessage: "Summary cards generated!",
            prompt: `
You are an expert study notes summarizer.
Subject: ${subject}

Original notes:
${trimmed}

Format cleanly using Markdown ## headings:
## 1. TL;DR Executive Summary
## 2. Key Definitions
## 3. Core Concepts
## 4. Important Formulas & Rules
## 5. High-Yield Exam Points
`
        });
    }

    return (
        <section className="page-shell">
            <PageHeader
                badge="FAST REVISION"
                title="⚡ AI Summarizer"
                subtitle="Convert lengthy study material into clean, interactive revision cards."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form" onSubmit={handleSummarize}>
                    <label htmlFor="summary-subject">Select Subject</label>
                    <SubjectSelect id="summary-subject" value={subject} onChange={setSubject} />

                    <label htmlFor="summary-input">Paste Your Study Material</label>
                    <textarea
                        id="summary-input"
                        rows={8}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Paste your lecture notes, article, or textbook paragraphs here..."
                    />

                    <button type="submit" className="ai-action-btn full-width" disabled={gen.loading}>
                        {gen.loading ? "Summarizing..." : "Generate Summary Cards →"}
                    </button>
                </form>

                <InteractiveOutputWorkspace gen={gen} />
            </div>
        </section>
    );
}
