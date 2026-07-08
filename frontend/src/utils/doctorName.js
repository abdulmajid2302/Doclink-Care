/**
 * Doctor display name helpers.
 * Users enter their name without a title; the app stores it as "Dr. {name}".
 */

/** Remove Dr / Dr. / DR / Doctor prefixes (any case), including repeated ones. */
export const stripDoctorPrefix = (name) => {
    if (!name || typeof name !== 'string') return '';
    let cleaned = name.trim();
    let previous;
    do {
        previous = cleaned;
        cleaned = cleaned.replace(/^(dr\.?\s*|doctor\s*)+/i, '').trim();
    } while (cleaned !== previous);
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
