/**
 * Normalizes Pakistani phone numbers to a consistent 11-digit local format (e.g., 03001234567)
 * @param {string} phone - The raw phone number string
 * @returns {string} - The normalized phone number
 */
export const normalizePhone = (phone) => {
    if (!phone) return '';

    // Remove all non-digits
    let digits = phone.replace(/\D/g, '');

    // Handle various formats:
    // 1. +9203001234567 -> 03001234567 (13 digits after + removal -> 9203...)
    // 2. +923001234567 -> 03001234567 (12 digits after + removal -> 923...)
    // 3. 9203001234567 -> 03001234567 (13 digits -> 9203...)
    // 4. 923001234567 -> 03001234567 (12 digits -> 923...)
    // 5. 03001234567 -> 03001234567 (11 digits)
    // 6. 3001234567 -> 03001234567 (10 digits)

    if (digits.startsWith('92')) {
        digits = digits.substring(2);
    }

    // If it starts with 0 now, it's likely already correct (e.g. 0300...)
    if (digits.startsWith('0')) {
        return digits;
    }

    // If it doesn't start with 0, add it (e.g. 300... -> 0300...)
    return '0' + digits;
};
