import React, { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
    { to: "/", label: "Dashboard", end: true },
    { to: "/subjects", label: "Subjects" },
    { to: "/quiz", label: "AI Quiz" },
    { to: "/tutor", label: "AI Tutor" },
    { to: "/notes", label: "AI Notes" },
    { to: "/flashcards", label: "Flashcards" },
    { to: "/planner", label: "Planner" },
    { to: "/summarizer", label: "Summarizer" },
    { to: "/library", label: "Library" },
    { to: "/progress", label: "Progress" }
];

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

    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        function handleResize() {
            if (window.innerWidth > 1100) {
                setMenuOpen(false);
            }
        }
        function handleKeyDown(e) {
            if (e.key === "Escape") {
                setMenuOpen(false);
            }
        }
        window.addEventListener("resize", handleResize);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    function closeMenu() {
        setMenuOpen(false);
    }

    return (
        <header>
            <nav aria-label="Primary Navigation">
                <Link to="/" className="logo" onClick={closeMenu}>
                    🤖 AI Study
                </Link>

                <div className={`nav-collapse ${menuOpen ? "open" : ""}`}>
                    <div className="nav-links">
                        {NAV_ITEMS.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                onClick={closeMenu}
                                className={({ isActive }) => (isActive ? "nav-active" : "")}
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </div>

                    <div className="nav-actions">
                        {isAuthenticated ? (
                            <div className="auth-nav-group">
                                <span className="nav-user-badge">👤 {user.name}</span>
                                <button
                                    type="button"
                                    className="nav-secondary-btn"
                                    onClick={() => {
                                        closeMenu();
                                        setAccountModalOpen(true);
                                    }}
                                >
                                    Account
                                </button>
                                <button
                                    type="button"
                                    className="nav-logout-btn"
                                    onClick={() => {
                                        closeMenu();
                                        logout();
                                    }}
                                >
                                    Sign Out
                                </button>
                            </div>
                        ) : (
                            <div className="auth-nav-group">
                                <button
                                    type="button"
                                    className="nav-auth-btn"
                                    onClick={() => {
                                        closeMenu();
                                        openAuthModal("login");
                                    }}
                                >
                                    Sign In
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="nav-right-controls">
                    <button id="theme-btn" type="button" onClick={toggleTheme}>
                        {theme === "light" ? "🌙 Dark" : "☀️ Light"}
                    </button>

                    <button
                        type="button"
                        className="nav-menu-toggle"
                        aria-label={menuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((prev) => !prev)}
                    >
                        {menuOpen ? "✕" : "☰"}
                    </button>
                </div>
            </nav>
        </header>
    );
}
