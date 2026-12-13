import React from "react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const {
        user,
        isAuthenticated,
        theme,
        toggleTheme,
        openAuthModal,
        setAccountModalOpen,
        logout
    } = useAuth();

    return (
        <header>
            <nav>
                <div className="logo">🤖 AI Study</div>

                <div className="nav-links">
                    <a href="#dashboard">Dashboard</a>
                    <a href="#subjects">Subjects</a>
                    <a href="#quiz">AI Quiz</a>
                    <a href="#ai-tutor">AI Tutor</a>
                    <a href="#ai-notes">AI Notes</a>
                    <a href="#ai-flashcards">Flashcards</a>
                    <a href="#ai-planner">Planner</a>
                    <a href="#ai-summarizer">Summarizer</a>
                    <a href="#saved-library">Library</a>
                    <a href="#progress">Progress</a>
                </div>

                <div className="nav-actions">
                    {isAuthenticated ? (
                        <div className="auth-nav-group">
                            <span className="nav-user-badge">👤 {user.name}</span>
                            <button
                                type="button"
                                className="nav-secondary-btn"
                                onClick={() => setAccountModalOpen(true)}
                            >
                                Account
                            </button>
                            <button
                                type="button"
                                className="nav-logout-btn"
                                onClick={logout}
                            >
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <div className="auth-nav-group">
                            <button
                                type="button"
                                className="nav-auth-btn"
                                onClick={() => openAuthModal("login")}
                            >
                                Sign In
                            </button>
                        </div>
                    )}

                    <button id="theme-btn" type="button" onClick={toggleTheme}>
                        {theme === "light" ? "🌙 Dark" : "☀️ Light"}
                    </button>
                </div>
            </nav>
        </header>
    );
}
