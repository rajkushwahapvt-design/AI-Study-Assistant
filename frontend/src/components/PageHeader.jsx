import React from "react";
import { Link } from "react-router-dom";

export default function PageHeader({ badge, title, subtitle, backLabel = "Back to Dashboard" }) {
    return (
        <div className="page-top-bar">
            <div className="page-top-nav">
                <Link to="/" className="back-dashboard-btn">
                    ← {backLabel}
                </Link>
                {badge && <span className="page-badge">{badge}</span>}
            </div>
            <div className="page-heading">
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
        </div>
    );
}
