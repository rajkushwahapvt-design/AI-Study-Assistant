const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validate and normalize an email address.
 */
export function validateEmail(rawEmail) {
    if (typeof rawEmail !== "string") {
        return { valid: false, error: "Email is required." };
    }

    const email = rawEmail.trim().toLowerCase();
    if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
        return { valid: false, error: "Please enter a valid email address." };
    }

    return { valid: true, value: email };
}

/**
 * Validate a user's display name.
 */
export function validateName(rawName) {
    if (typeof rawName !== "string") {
        return { valid: false, error: "Full name is required." };
    }

    const name = rawName.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 60) {
        return {
            valid: false,
            error: "Name must be between 2 and 60 characters."
        };
    }

    return { valid: true, value: name };
}

/**
 * Enforce strong password complexity rules.
 */
export function validatePassword(password) {
    if (typeof password !== "string") {
        return { valid: false, error: "Password is required." };
    }

    if (password.length < 8 || password.length > 128) {
        return {
            valid: false,
            error: "Password must be between 8 and 128 characters."
        };
    }

    if (!/[a-z]/.test(password)) {
        return {
            valid: false,
            error: "Password must contain at least one lowercase letter."
        };
    }

    if (!/[A-Z]/.test(password)) {
        return {
            valid: false,
            error: "Password must contain at least one uppercase letter."
        };
    }

    if (!/\d/.test(password)) {
        return {
            valid: false,
            error: "Password must contain at least one number."
        };
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
        return {
            valid: false,
            error: "Password must contain at least one special character."
        };
    }

    return { valid: true };
}

/**
 * Recursively remove MongoDB operator keys ($...) and prototype pollution keys.
 */
export function stripMongoOperators(value) {
    if (Array.isArray(value)) {
        return value.map(stripMongoOperators);
    }

    if (value && typeof value === "object") {
        const clean = {};
        for (const [key, val] of Object.entries(value)) {
            if (
                key.startsWith("$") ||
                key.includes(".") ||
                key === "__proto__" ||
                key === "constructor" ||
                key === "prototype"
            ) {
                continue;
            }
            clean[key] = stripMongoOperators(val);
        }
        return clean;
    }

    return value;
}
