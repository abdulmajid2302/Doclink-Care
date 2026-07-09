/**
 * Doctor display name helpers.
 * Users enter their name without a title; the app stores it as "Dr. {name}".
 */

/**
 * Remove title prefixes only: "Dr ", "Dr.", "Doctor ".
 * Does NOT strip names that merely start with those letters (e.g. Drake, Drew).
 */
export const stripDoctorPrefix = (name) => {
    if (!name || typeof name !== 'string') return '';
    let cleaned = name.trim();
    let previous;
    do {
        previous = cleaned;
        // Title must be followed by "." and/or whitespace — never eat "Drake"
        cleaned = cleaned.replace(/^(?:doctor\s+|dr\.\s*|dr\s+)/i, '').trim();
    } while (cleaned !== previous);
    // Typed only the title with no real name
    if (/^(?:dr\.?|doctor)$/i.test(cleaned)) return '';
    return cleaned;
};

/** Format for storage/display: "Dr. Ahmed Khan" */
export const formatDoctorName = (name) => {
    const base = stripDoctorPrefix(name);
    if (!base) return '';
    return `Dr. ${base}`;
};

/** Validation error message, or null if valid. */
export const getDoctorNameError = (name) => {
    const base = stripDoctorPrefix(name);
    if (!base) {
        return 'Please enter your full name. Do not enter only "Dr." — type your actual name.';
    }
    if (base.length < 2) {
        return 'Full name must be at least 2 characters';
    }
    if (!/[a-zA-Z\u0600-\u06FF]/.test(base)) {
        return 'Please enter a valid name';
    }
    return null;
};
