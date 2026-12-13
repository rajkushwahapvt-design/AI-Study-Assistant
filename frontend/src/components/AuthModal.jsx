import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AuthModal() {
    const { authModal, closeAuthModal, openAuthModal, login, register } = useAuth();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setError(authModal.promptMessage || "");
    }, [authModal.open, authModal.tab, authModal.promptMessage]);

    useEffect(() => {
        function onKeyDown(e) {
            if (e.key === "Escape" && authModal.open) {
                closeAuthModal();
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [authModal.open, closeAuthModal]);

    if (!authModal.open) return null;

    const isRegister = authModal.tab === "register";

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (isRegister && password !== confirm) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            if (isRegister) {
                await register(name.trim(), email.trim(), password);
            } else {
                await login(email.trim(), password);
            }
            setName("");
            setEmail("");
            setPassword("");
            setConfirm("");
        } catch (err) {
            setError(err.message);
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
                if (e.target === e.currentTarget) closeAuthModal();
            }}
        >
            <div className="modal-card">
                <button
                    type="button"
                    className="modal-close"
                    onClick={closeAuthModal}
                    aria-label="Close modal"
                >
                    ✕
                </button>
                <h2>Welcome to AI Study Assistant</h2>
                <p className="modal-subtitle">
                    Sign in or create a MongoDB account to access Gemini AI tools &amp; sync
                    your progress.
                </p>

                <div className="auth-tabs">
                    <button
                        type="button"
                        className={`auth-tab ${!isRegister ? "active" : ""}`}
                        onClick={() => openAuthModal("login")}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        className={`auth-tab ${isRegister ? "active" : ""}`}
                        onClick={() => openAuthModal("register")}
                    >
                        Create Account
                    </button>
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                    {isRegister && (
                        <>
                            <label htmlFor="auth-name">Full Name</label>
                            <input
                                id="auth-name"
                                type="text"
                                required
                                minLength={2}
                                maxLength={60}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Raj Kushwaha"
                            />
                        </>
                    )}

                    <label htmlFor="auth-email">Email</label>
                    <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@example.com"
                    />

                    <label htmlFor="auth-password">Password</label>
                    <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={isRegister ? 8 : 1}
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                            isRegister ? "Create a strong password" : "Enter your password"
                        }
                    />
                    {isRegister && (
                        <small className="password-hint">
                            Min 8 characters with uppercase, lowercase, number, and special
                            character.
                        </small>
                    )}

                    {isRegister && (
                        <>
                            <label htmlFor="auth-confirm">Confirm Password</label>
                            <input
                                id="auth-confirm"
                                type="password"
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                placeholder="Repeat your password"
                            />
                        </>
                    )}

                    <p className="form-message error" aria-live="polite">
                        {error}
                    </p>

                    <button
                        type="submit"
                        className="ai-action-btn full-width"
                        disabled={submitting}
                    >
                        {submitting
                            ? isRegister
                                ? "Creating account..."
                                : "Signing in..."
                            : isRegister
                            ? "Create Account"
                            : "Sign In"}
                    </button>
                </form>
            </div>
        </div>
    );
}
