import React, { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { renderSanitizedMarkdown } from "../utils/markdown";
import PageHeader from "./PageHeader";

export default function SavedLibrarySection() {
    const { isAuthenticated, libraryItems, loadLibrary, deleteLibraryItem, openAuthModal } =
        useAuth();
    const [filter, setFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedItem, setSelectedItem] = useState(null);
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

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return libraryItems;
        return libraryItems.filter(
            (item) =>
                item.subject?.toLowerCase().includes(q) ||
                item.topic?.toLowerCase().includes(q) ||
                item.content?.toLowerCase().includes(q)
        );
    }, [libraryItems, searchQuery]);

    return (
        <section className="page-shell">
            <PageHeader
                badge="MONGODB STUDY VAULT"
                title="🗂️ My Saved Study Library"
                subtitle="Search, filter, and open your saved AI tutor explanations, notes, plans, and summaries."
            />

            <div className="ai-tutor-card" style={{ maxWidth: "1100px" }}>
                <div className="library-toolbar">
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search saved notes by subject, topic, or keyword..."
                        aria-label="Search saved library"
                    />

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

                {!isAuthenticated ? (
                    <div className="empty-state">
                        <div>🔐</div>
                        <h3>Sign in to access your Cloud Library</h3>
                        <p>All saved notes, plans, and summaries sync securely with MongoDB.</p>
                        <button
                            type="button"
                            className="primary-btn auth-banner-btn"
                            style={{ marginTop: "14px" }}
                            onClick={() => openAuthModal("login")}
                        >
                            Sign In →
                        </button>
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="empty-state">
                        <div>📭</div>
                        <h3>No saved study items found</h3>
                        <p>
                            Generate notes, explanations, plans, or summaries and click &ldquo;Save&rdquo;
                            to store them here.
                        </p>
                    </div>
                ) : (
                    <div className="library-cards-grid">
                        {filteredItems.map((item) => (
                            <article key={item.id} className="library-card interactive-vault-card">
                                <div className="library-card-header">
                                    <div>
                                        <span className="library-badge">{item.featureType}</span>
                                        <strong>
                                            {item.subject} — {item.topic}
                                        </strong>
                                        <div className="library-meta">
                                            Saved on {new Date(item.createdAt).toLocaleString()}
                                        </div>
                                    </div>
                                </div>

                                <p className="library-snippet">
                                    {item.content.replace(/[#*`>-]/g, "").slice(0, 150)}...
                                </p>

                                <div className="library-card-actions">
                                    <button
                                        type="button"
                                        className="primary-btn auth-banner-btn"
                                        onClick={() => setSelectedItem(item)}
                                    >
                                        Open Reader →
                                    </button>
                                    <button
                                        type="button"
                                        className="library-delete-btn"
                                        onClick={() => {
                                            if (selectedItem?.id === item.id) setSelectedItem(null);
                                            deleteLibraryItem(item.id);
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {selectedItem && (
                <div
                    className="modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setSelectedItem(null);
                    }}
                >
                    <div className="modal-card reader-modal">
                        <button
                            type="button"
                            className="modal-close"
                            onClick={() => setSelectedItem(null)}
                            aria-label="Close reader"
                        >
                            ✕
                        </button>
                        <span className="library-badge">{selectedItem.featureType}</span>
                        <h2>
                            {selectedItem.subject} — {selectedItem.topic}
                        </h2>
                        <p className="modal-subtitle">
                            Saved on {new Date(selectedItem.createdAt).toLocaleString()}
                        </p>
                        <div
                            className="library-content ai-response"
                            dangerouslySetInnerHTML={{
                                __html: renderSanitizedMarkdown(selectedItem.content)
                            }}
                        />
                    </div>
                </div>
            )}
        </section>
    );
}
