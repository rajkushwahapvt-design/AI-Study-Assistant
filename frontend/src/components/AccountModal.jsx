import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AccountModal() {
    const {
        user,
        accountModalOpen,
        setAccountModalOpen,
        changePassword
    } = useAuth();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNew, setConfirmNew] = useState("");
    const [status, setStatus] = useState({ type: "", text: "" });
    const [submitting, setSubmitting] = useState(false);

    if (!accountModalOpen || !user) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setStatus({ type: "", text: "" });

        if (newPassword !== confirmNew) {
            setStatus({ type: "error", text: "New passwords do not match." });
            return;
        }

        setSubmitting(true);
        try {
            await changePassword(currentPassword, newPassword);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmNew("");
            setStatus({
                type: "success",
                text: "Password updated successfully! All other sessions were signed out."
            });
        } catch (err) {
            setStatus({ type: "error", text: err.message });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
                if (e.target === e.currentTarget) setAccountModalOpen(false);
            }}
        >
            <div className="modal-card">
                <button
                    type="button"
                    className="modal-close"
                    onClick={() => setAccountModalOpen(false)}
                    aria-label="Close modal"
                >
                    ✕
                </button>
                <h2>Account &amp; Security</h2>
                <div className="account-summary">
                    <p>
                        <strong>Name:</strong> {user.name}
                    </p>
                    <p>
                        <strong>Email:</strong> {user.email}
                    </p>
                    <p>
                        <strong>Role:</strong> {user.role || "student"}
                    </p>
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                    <h3>Change Password</h3>
                    <label htmlFor="acc-cur-pass">Current Password</label>
                    <input
                        id="acc-cur-pass"
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                    />

                    <label htmlFor="acc-new-pass">New Password</label>
                    <input
                        id="acc-new-pass"
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <small className="password-hint">
                        Min 8 characters with uppercase, lowercase, number, and special
                        character.
                    </small>

                    <label htmlFor="acc-confirm-pass">Confirm New Password</label>
                    <input
                        id="acc-confirm-pass"
                        type="password"
                        required
                        minLength={8}
                        value={confirmNew}
                        onChange={(e) => setConfirmNew(e.target.value)}
                    />

                    <p
                        className={`form-message ${status.type}`}
                        aria-live="polite"
                    >
                        {status.text}
                    </p>

                    <button
                        type="submit"
                        className="ai-action-btn full-width"
                        disabled={submitting}
                    >
                        {submitting ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        </div>
    );
}
