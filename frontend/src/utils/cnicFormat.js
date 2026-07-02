/** Pakistani CNIC: 5 digits - 7 digits - 1 check digit (13 total) */
export const parseCnicDigits = (value) => String(value || '').replace(/\D/g, '').slice(0, 13);

export const formatCnicDisplay = (value) => {
    const digits = parseCnicDigits(value);
    if (digits.length <= 5) return digits;
    if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
};

export const isValidCnic = (value) => parseCnicDigits(value).length === 13;
