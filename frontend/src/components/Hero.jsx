import React from "react";

export default function Hero() {
    return (
        <section className="hero">
            <div className="hero-content">
                <span className="badge">🤖 MERN + GEMINI AI LEARNING</span>
                <h1>
                    Study Smarter.
                    <span>Learn Faster.</span>
                </h1>
                <p>
                    100% AI-driven subjects, adaptive quizzes, smart notes, flashcards,
                    and personalized study plans powered by Google Gemini &amp; MongoDB.
                </p>
                <div className="hero-buttons">
                    <a href="#subjects" className="primary-btn">
                        Explore AI Subjects →
                    </a>
                    <a href="#quiz" className="secondary-btn">
                        Take Custom AI Quiz
                    </a>
                </div>
            </div>
        </section>
    );
}
