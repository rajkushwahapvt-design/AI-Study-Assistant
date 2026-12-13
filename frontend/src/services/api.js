export const STORAGE_KEYS = {
    accessToken: "asa_access_token",
    refreshToken: "asa_refresh_token",
    user: "asa_user",
    theme: "asa_theme"
};

export function getApiBaseUrl() {
    if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL.replace(/\/+$/, "");
    }
    if (typeof window !== "undefined") {
        const { hostname, port } = window.location;
        if ((hostname === "localhost" || hostname === "127.0.0.1") && port === "5173") {
            return "";
        }
        if ((hostname === "localhost" || hostname === "127.0.0.1") && port === "3000") {
            return "";
        }
        if (hostname === "localhost" || hostname === "127.0.0.1") {
            return "http://localhost:3000";
        }
    }
    return "https://ai-study-assistant-23tf.onrender.com";
}

const API_BASE = getApiBaseUrl();
let refreshPromise = null;

export function getStoredTokens() {
    return {
        accessToken: localStorage.getItem(STORAGE_KEYS.accessToken) || "",
        refreshToken: localStorage.getItem(STORAGE_KEYS.refreshToken) || ""
    };
}

export function storeAuthData({ accessToken, refreshToken, user }) {
    if (accessToken) {
        localStorage.setItem(STORAGE_KEYS.accessToken, accessToken);
    }
    if (refreshToken) {
        localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
    }
    if (user) {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    }
}

export function clearStoredAuth() {
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
    localStorage.removeItem(STORAGE_KEYS.user);
}

async function refreshSessionTokens() {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return false;

    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
        try {
            const response = await fetch(`${API_BASE}/api/auth/refresh`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refreshToken })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.success || !data.accessToken) {
                clearStoredAuth();
                return false;
            }
            storeAuthData(data);
            return true;
        } catch {
            return false;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

export async function apiFetch(endpoint, options = {}, allowRefresh = true) {
    const { accessToken } = getStoredTokens();
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
        signal: options.signal || AbortSignal.timeout(65000)
    });

    if (response.status === 401 && allowRefresh && getStoredTokens().refreshToken) {
        const ok = await refreshSessionTokens();
        if (ok) {
            return apiFetch(endpoint, options, false);
        }
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
        const fallbackMsg =
            response.status === 404
                ? "Backend API route not found. Please ensure the latest MERN backend is deployed/running."
                : `Request failed (HTTP ${response.status}).`;
        const error = new Error(
            data.error || data.message || fallbackMsg
        );
        error.status = response.status;
        throw error;
    }

    return data;
}
