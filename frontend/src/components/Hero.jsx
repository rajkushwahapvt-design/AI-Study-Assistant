import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Hero() {
    const { openAuthModal } = useAuth();

    return (
        <section className="hero compact-hero">
            <div className="hero-content">
                <span className="badge">🤖 MERN + GEMINI AI LEARNING</span>
                <h1>
                    Study Smarter.
                    <span>Learn Faster.</span>
                </h1>
                <p>
                    Interactive multi-page AI study workspaces for CS subjects, adaptive quizzes,
                    flashcards, study plans, and cloud progress sync powered by Google Gemini &amp;
                    MongoDB.
                </p>
                <div className="hero-buttons">
                    <button
                        type="button"
                        className="primary-btn auth-banner-btn"
                        onClick={() => openAuthModal("register")}
                    >
                        Get Started Free →
                    </button>
                    <Link to="/subjects" className="secondary-btn">
                        Preview AI Subjects
                    </Link>
                </div>
            </div>
        </section>
    );
}
