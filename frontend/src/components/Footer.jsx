import React from "react";

export default function Footer() {
    return (
        <footer>
            <div className="footer-logo">🤖 AI Study Assistant</div>
            <p>Full-Stack MERN Platform powered by Google Gemini AI.</p>
            <div className="footer-links">
                <a href="#dashboard">Dashboard</a>
                <a href="#subjects">Subjects</a>
                <a href="#quiz">AI Quiz</a>
                <a href="#saved-library">Library</a>
                <a href="#progress">Progress</a>
            </div>
            <p className="copyright">© 2026 AI Study Assistant</p>
        </footer>
    );
}
