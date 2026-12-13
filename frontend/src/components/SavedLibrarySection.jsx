import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { renderSanitizedMarkdown } from "../utils/markdown";

export default function SavedLibrarySection() {
    const { isAuthenticated, libraryItems, loadLibrary, deleteLibraryItem } = useAuth();
    const [filter, setFilter] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleFilterChange(nextFilter) {
        setFilter(nextFilter);
        if (!isAuthenticated) return;
        setLoading(true);
        try {
            await loadLibrary(nextFilter);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section id="saved-library" className="ai-tutor-section">
            <div className="section-heading">
                <h2>📚 My Saved Study Library</h2>
                <p>Access your saved AI explanations, notes, plans, and summaries.</p>
            </div>

            <div className="ai-tutor-card">
                <div className="library-toolbar">
                    <select
                        value={filter}
                        onChange={(e) => handleFilterChange(e.target.value)}
                        aria-label="Filter saved study materials"
                    >
                        <option value="">All Categories</option>
                        <option value="tutor">AI Tutor</option>
                        <option value="notes">AI Notes</option>
                        <option value="planner">Study Planner</option>
                        <option value="summary">AI Summarizer</option>
                    </select>

                    <button
                        type="button"
                        className="nav-secondary-btn"
                        disabled={!isAuthenticated || loading}
                        onClick={() => handleFilterChange(filter)}
                    >
                        {loading ? "Refreshing..." : "🔄 Refresh"}
                    </button>
                </div>

                <div className="library-list">
                    {!isAuthenticated ? (
                        <p className="library-empty">
                            Sign in to view and save your personal study library in MongoDB.
                        </p>
                    ) : libraryItems.length === 0 ? (
                        <p className="library-empty">
                            No saved study items yet. Generate notes or explanations and click
                            &ldquo;Save to My Library&rdquo;.
                        </p>
                    ) : (
                        libraryItems.map((item) => (
                            <article key={item.id} className="library-card">
                                <div className="library-card-header">
                                    <div>
                                        <span className="library-badge">
                                            {item.featureType}
                                        </span>
                                        <strong>
                                            {item.subject} — {item.topic}
                                        </strong>
                                        <div className="library-meta">
                                            Saved on{" "}
                                            {new Date(item.createdAt).toLocaleString()}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="library-delete-btn"
                                        onClick={() => deleteLibraryItem(item.id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                                <div
                                    className="library-content ai-response"
                                    dangerouslySetInnerHTML={{
                                        __html: renderSanitizedMarkdown(item.content)
                                    }}
                                />
                            </article>
                        ))
                    )}
                </div>
            </div>
        </section>
    );
}
