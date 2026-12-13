import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
    STORAGE_KEYS,
    apiFetch,
    clearStoredAuth,
    getStoredTokens,
    storeAuthData
} from "../services/api";

const AuthContext = createContext(null);

const EMPTY_PROGRESS = {
    completedTopics: [],
    quizScore: 0,
    streak: 0,
    lastStudyDate: ""
};

function getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function parseUtcDay(dateStr) {
    if (!dateStr) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [y, m, d] = dateStr.split("-").map(Number);
        return Date.UTC(y, m - 1, d);
    }
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return null;
    return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function computeUpdatedStreak(currentStreak, lastStudyDate) {
    const todayStr = getTodayDateString();
    const todayUtc = parseUtcDay(todayStr);
    const lastUtc = parseUtcDay(lastStudyDate);

    if (!lastUtc) {
        return { streak: Math.max(1, currentStreak), lastStudyDate: todayStr };
    }
    const diffDays = Math.round((todayUtc - lastUtc) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
        return { streak: Math.max(1, currentStreak + 1), lastStudyDate: todayStr };
    }
    if (diffDays > 1 || diffDays < 0) {
        return { streak: 1, lastStudyDate: todayStr };
    }
    return { streak: Math.max(1, currentStreak), lastStudyDate: todayStr };
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.user);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });
    const [progress, setProgress] = useState(EMPTY_PROGRESS);
    const [subjects, setSubjects] = useState([]);
    const [subjectsLoading, setSubjectsLoading] = useState(false);
    const [subjectsError, setSubjectsError] = useState("");
    const [libraryItems, setLibraryItems] = useState([]);
    const [authModal, setAuthModal] = useState({ open: false, tab: "login", promptMessage: "" });
    const [accountModalOpen, setAccountModalOpen] = useState(false);
    const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_KEYS.theme) || "dark");
    const [initializing, setInitializing] = useState(true);

    useEffect(() => {
        document.body.classList.toggle("light-mode", theme === "light");
        localStorage.setItem(STORAGE_KEYS.theme, theme);
    }, [theme]);

    const toggleTheme = useCallback(() => {
        setTheme((prev) => (prev === "light" ? "dark" : "light"));
    }, []);

    const openAuthModal = useCallback((tab = "login", promptMessage = "") => {
        setAuthModal({ open: true, tab, promptMessage });
    }, []);

    const closeAuthModal = useCallback(() => {
        setAuthModal((prev) => ({ ...prev, open: false, promptMessage: "" }));
    }, []);

    const loadSubjects = useCallback(async (refresh = false) => {
        setSubjectsLoading(true);
        setSubjectsError("");
        try {
            const data = await apiFetch("/api/ai/subjects", {
                method: "POST",
                body: JSON.stringify({ refresh })
            });
            setSubjects(data.subjects || []);
        } catch (err) {
            setSubjectsError(err.message);
        } finally {
            setSubjectsLoading(false);
        }
    }, []);

    const addCustomSubject = useCallback(async (customSubject) => {
        const data = await apiFetch("/api/ai/subjects", {
            method: "POST",
            body: JSON.stringify({ customSubject })
        });
        if (data.subject) {
            setSubjects((prev) => {
                const exists = prev.some(
                    (s) => s.key.toLowerCase() === data.subject.key.toLowerCase()
                );
                return exists
                    ? prev.map((s) =>
                          s.key.toLowerCase() === data.subject.key.toLowerCase()
                              ? data.subject
                              : s
                      )
                    : [...prev, data.subject];
            });
        }
        return data.subject;
    }, []);

    const loadLibrary = useCallback(async (featureType = "") => {
        const query = featureType ? `?featureType=${encodeURIComponent(featureType)}` : "";
        const data = await apiFetch(`/api/study/history${query}`, { method: "GET" });
        setLibraryItems(data.items || []);
    }, []);

    const hydrateAuthenticatedUser = useCallback(
        async (data) => {
            storeAuthData(data);
            setUser(data.user);

            const baseProgress = data.progress || EMPTY_PROGRESS;
            const streakInfo = computeUpdatedStreak(
                baseProgress.streak || 0,
                baseProgress.lastStudyDate || ""
            );
            const merged = {
                completedTopics: baseProgress.completedTopics || [],
                quizScore: baseProgress.quizScore || 0,
                streak: streakInfo.streak,
                lastStudyDate: streakInfo.lastStudyDate
            };
            setProgress(merged);

            if (
                streakInfo.streak !== baseProgress.streak ||
                streakInfo.lastStudyDate !== baseProgress.lastStudyDate
            ) {
                apiFetch("/api/study/progress", {
                    method: "PUT",
                    body: JSON.stringify(merged)
                }).catch(() => {});
            }

            await Promise.allSettled([loadSubjects(false), loadLibrary("")]);
        },
        [loadLibrary, loadSubjects]
    );

    useEffect(() => {
        let active = true;
        async function restore() {
            const { accessToken, refreshToken } = getStoredTokens();
            if (!accessToken && !refreshToken) {
                if (active) setInitializing(false);
                return;
            }
            try {
                const data = await apiFetch("/api/auth/me", { method: "GET" });
                if (active) {
                    await hydrateAuthenticatedUser(data);
                }
            } catch {
                clearStoredAuth();
                if (active) {
                    setUser(null);
                    setProgress(EMPTY_PROGRESS);
                    setSubjects([]);
                    setLibraryItems([]);
                }
            } finally {
                if (active) setInitializing(false);
            }
        }
        restore();
        return () => {
            active = false;
        };
    }, [hydrateAuthenticatedUser]);

    const login = useCallback(
        async (email, password) => {
            const data = await apiFetch(
                "/api/auth/login",
                {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                },
                false
            );
            await hydrateAuthenticatedUser(data);
            closeAuthModal();
            return data;
        },
        [closeAuthModal, hydrateAuthenticatedUser]
    );

    const register = useCallback(
        async (name, email, password) => {
            const data = await apiFetch(
                "/api/auth/register",
                {
                    method: "POST",
                    body: JSON.stringify({ name, email, password })
                },
                false
            );
            await hydrateAuthenticatedUser(data);
            closeAuthModal();
            return data;
        },
        [closeAuthModal, hydrateAuthenticatedUser]
    );

    const logout = useCallback(async () => {
        const { refreshToken } = getStoredTokens();
        try {
            if (refreshToken) {
                await apiFetch(
                    "/api/auth/logout",
                    {
                        method: "POST",
                        body: JSON.stringify({ refreshToken })
                    },
                    false
                );
            }
        } catch {
            // best effort
        } finally {
            clearStoredAuth();
            setUser(null);
            setProgress(EMPTY_PROGRESS);
            setSubjects([]);
            setLibraryItems([]);
            setAccountModalOpen(false);
        }
    }, []);

    const changePassword = useCallback(async (currentPassword, newPassword) => {
        const data = await apiFetch("/api/auth/change-password", {
            method: "POST",
            body: JSON.stringify({ currentPassword, newPassword })
        });
        storeAuthData(data);
        return data;
    }, []);

    const syncProgress = useCallback(async (nextProgress) => {
        setProgress(nextProgress);
        if (!getStoredTokens().accessToken) return;
        try {
            await apiFetch("/api/study/progress", {
                method: "PUT",
                body: JSON.stringify(nextProgress)
            });
        } catch (err) {
            console.warn("Progress sync failed:", err.message);
        }
    }, []);

    const markTopicCompleted = useCallback(
        async (topicId) => {
            const nextTopics = progress.completedTopics.includes(topicId)
                ? progress.completedTopics
                : [...progress.completedTopics, topicId];
            await syncProgress({ ...progress, completedTopics: nextTopics });
        },
        [progress, syncProgress]
    );

    const saveQuizScore = useCallback(
        async (percentage) => {
            await syncProgress({ ...progress, quizScore: percentage });
        },
        [progress, syncProgress]
    );

    const resetProgress = useCallback(async () => {
        await apiFetch("/api/study/progress", { method: "DELETE" });
        setProgress((prev) => ({
            ...prev,
            completedTopics: [],
            quizScore: 0
        }));
    }, []);

    const saveLibraryItem = useCallback(
        async (payload) => {
            const data = await apiFetch("/api/study/history", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            await loadLibrary("");
            return data.item;
        },
        [loadLibrary]
    );

    const deleteLibraryItem = useCallback(async (id) => {
        await apiFetch(`/api/study/history/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        setLibraryItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const requireAuth = useCallback(
        (promptMessage = "Please sign in to access Gemini AI study features.") => {
            if (user && getStoredTokens().accessToken) return true;
            openAuthModal("login", promptMessage);
            return false;
        },
        [openAuthModal, user]
    );

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: Boolean(user),
                initializing,
                progress,
                subjects,
                subjectsLoading,
                subjectsError,
                libraryItems,
                theme,
                toggleTheme,
                authModal,
                openAuthModal,
                closeAuthModal,
                accountModalOpen,
                setAccountModalOpen,
                login,
                register,
                logout,
                changePassword,
                loadSubjects,
                addCustomSubject,
                markTopicCompleted,
                saveQuizScore,
                resetProgress,
                loadLibrary,
                saveLibraryItem,
                deleteLibraryItem,
                requireAuth
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }
    return ctx;
}
