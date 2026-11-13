/**
 * Turns user text into a literal regex pattern so search boxes cannot inject
 * regex syntax (e.g. "(a+)+$" that freezes the server). Also caps the length.
 */
export const escapeRegex = (value, maxLength = 100) =>
    String(value ?? '')
        .slice(0, maxLength)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default escapeRegex;
