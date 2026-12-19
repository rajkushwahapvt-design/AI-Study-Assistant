import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer>
            <div className="footer-logo">🤖 AI Study Assistant</div>
            <p>Full-Stack Multi-Page MERN Platform powered by Google Gemini AI.</p>
            <div className="footer-links">
                <Link to="/">Dashboard</Link>
                <Link to="/subjects">Subjects</Link>
                <Link to="/quiz">AI Quiz</Link>
                <Link to="/planner">Planner</Link>
                <Link to="/library">Library</Link>
                <Link to="/progress">Progress</Link>
            </div>
            <p className="copyright">© 2026 AI Study Assistant</p>
        </footer>
    );
}
