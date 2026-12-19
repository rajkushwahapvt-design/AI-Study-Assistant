import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";
import PageHeader from "./PageHeader";

export default function AIFlashcardsSection() {
    const { subjects, requireAuth } = useAuth();
    const [subject, setSubject] = useState("DSA");
    const [topic, setTopic] = useState("");
    const [cardCount, setCardCount] = useState(10);
    const [cards, setCards] = useState([]);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState("");

    const subjectChoices =
        subjects.length > 0
            ? subjects.map((s) => s.key)
            : ["DSA", "DBMS", "OS", "CN", "COA", "PYTHON"];

    const sampleTopics = ["Hashing", "Paging & Segmentation", "B-Trees", "HTTP vs HTTPS"];

    async function handleGenerate(e) {
        e.preventDefault();
        if (!requireAuth("Please sign in to generate AI flashcards.")) return;

        const trimmed = topic.trim();
        if (!trimmed) {
            setStatus("Please enter a topic.");
            return;
        }

        const count = Math.min(20, Math.max(3, Number(cardCount) || 10));
        setLoading(true);
        setStatus("Generating flashcards with Gemini...");
        setCards([]);

        try {
            const data = await apiFetch("/api/ai/flashcards", {
                method: "POST",
                body: JSON.stringify({ subject, topic: trimmed, cardCount: count })
            });
            setCards(data.flashcards || []);
            setIndex(0);
            setFlipped(false);
            setStatus(`${(data.flashcards || []).length} flashcards ready!`);
        } catch (err) {
            setStatus(err.message);
        } finally {
            setLoading(false);
        }
    }

    const currentCard = cards[index];

    return (
        <section className="page-shell">
            <PageHeader
                badge="ACTIVE RECALL DECK"
                title="🃏 AI Flashcards"
                subtitle="Generate 3–20 interactive question & answer cards for fast revision."
            />

            <div className="workspace-split">
                <form className="ai-tutor-card workspace-form" onSubmit={handleGenerate}>
                    <label htmlFor="flashcard-subject">Select Subject</label>
                    <select
                        id="flashcard-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                    >
                        {subjectChoices.map((key) => (
                            <option key={key} value={key}>
                                {key}
                            </option>
                        ))}
                    </select>

                    <label htmlFor="flashcard-topic">Enter Topic</label>
                    <input
                        id="flashcard-topic"
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Example: Hashing"
                    />

                    <div className="starter-chips">
                        <span>Quick Topics:</span>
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

                    <label htmlFor="flashcard-count">Number of Flashcards (3–20)</label>
                    <input
                        id="flashcard-count"
                        type="number"
                        min={3}
                        max={20}
                        value={cardCount}
                        onChange={(e) => setCardCount(e.target.value)}
                    />

                    <button type="submit" className="ai-action-btn full-width" disabled={loading}>
                        {loading ? "Generating Deck..." : "Generate Flashcard Deck →"}
                    </button>

                    <p className="ai-status" aria-live="polite">
                        {status}
                    </p>
                </form>

                <div className="workspace-output-panel">
                    {loading ? (
                        <div className="workspace-placeholder">
                            <div className="pulse-icon">🃏</div>
                            <h3>Creating Your Flashcard Deck...</h3>
                            <p>Google Gemini is building active-recall Q&amp;A cards.</p>
                        </div>
                    ) : !currentCard ? (
                        <div className="workspace-placeholder">
                            <div className="placeholder-emoji">🗂️</div>
                            <h3>Interactive Flashcard Stage</h3>
                            <p>
                                Choose a subject and topic on the left to generate a flip-card deck.
                            </p>
                        </div>
                    ) : (
                        <div id="flashcard-container" style={{ marginTop: 0 }}>
                            <div className="mini-progress-track" style={{ marginBottom: "16px" }}>
                                <div
                                    className="mini-progress-fill"
                                    style={{
                                        width: `${Math.round(((index + 1) / cards.length) * 100)}%`
                                    }}
                                />
                            </div>
                            <div className="flashcard" onClick={() => setFlipped((prev) => !prev)}>
                                <p>
                                    Card {index + 1} / {cards.length}
                                </p>
                                <div className="flashcard-content">
                                    <h3>{flipped ? "💡 Answer" : "❓ Question"}</h3>
                                    <p>{flipped ? currentCard.answer : currentCard.question}</p>
                                    <small>Click card to flip</small>
                                </div>
                            </div>
                            <div className="flashcard-controls">
                                <button
                                    type="button"
                                    disabled={index === 0}
                                    onClick={() => {
                                        setIndex((i) => i - 1);
                                        setFlipped(false);
                                    }}
                                >
                                    ← Previous
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFlipped((prev) => !prev)}
                                >
                                    🔄 Flip Card
                                </button>
                                <button
                                    type="button"
                                    disabled={index === cards.length - 1}
                                    onClick={() => {
                                        setIndex((i) => i + 1);
                                        setFlipped(false);
                                    }}
                                >
                                    Next →
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
