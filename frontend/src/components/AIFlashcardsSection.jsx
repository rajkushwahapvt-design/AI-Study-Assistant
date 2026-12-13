import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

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
            setStatus(`${(data.flashcards || []).length} flashcards generated!`);
        } catch (err) {
            setStatus(err.message);
        } finally {
            setLoading(false);
        }
    }

    const currentCard = cards[index];

    return (
        <section id="ai-flashcards" className="ai-tutor-section">
            <div className="section-heading">
                <h2>🃏 AI Flashcards</h2>
                <p>Learn faster with Gemini-generated question &amp; answer cards.</p>
            </div>

            <div className="ai-tutor-card">
                <form onSubmit={handleGenerate}>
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

                    <label htmlFor="flashcard-count">Number of Flashcards (3–20)</label>
                    <input
                        id="flashcard-count"
                        type="number"
                        min={3}
                        max={20}
                        value={cardCount}
                        onChange={(e) => setCardCount(e.target.value)}
                    />

                    <button type="submit" className="ai-action-btn" disabled={loading}>
                        {loading ? "Generating..." : "Generate Flashcards"}
                    </button>
                </form>

                <p className="ai-status" aria-live="polite">
                    {status}
                </p>

                {currentCard && (
                    <div id="flashcard-container">
                        <div className="flashcard">
                            <p>
                                Card {index + 1} / {cards.length}
                            </p>
                            <div
                                className="flashcard-content"
                                onClick={() => setFlipped((prev) => !prev)}
                            >
                                <h3>{flipped ? "Answer" : "Question"}</h3>
                                <p>{flipped ? currentCard.answer : currentCard.question}</p>
                                <small>Click card to flip</small>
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
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={index === cards.length - 1}
                                    onClick={() => {
                                        setIndex((i) => i + 1);
                                        setFlipped(false);
                                    }}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
