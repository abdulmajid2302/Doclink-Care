const TIER1_CITIES = ['Karachi', 'Lahore', 'Islamabad'];
const TIER2_CITIES = [
    'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad',
    'Sialkot', 'Gujranwala', 'Abbottabad', 'Sargodha', 'Bahawalpur'
];

const normalizeCity = (city) => String(city || '').trim().toLowerCase();

export const getSuggestedConsultationFee = (city) => {
    const normalized = normalizeCity(city);
    if (!normalized) return 2000;

    if (TIER1_CITIES.some((c) => normalized === c.toLowerCase() || normalized.includes(c.toLowerCase()))) {
        return 3500;
    }
    if (TIER2_CITIES.some((c) => normalized === c.toLowerCase() || normalized.includes(c.toLowerCase()))) {
        return 2500;
    }
    return 1500;
};

/** Digits-only fee string; empty if invalid/zero */
export const sanitizeFeeInput = (value) => {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (!digits) return '';
    const num = parseInt(digits, 10);
    return num > 0 ? String(num) : '';
};

export const isValidConsultationFee = (value) => {
    const num = parseInt(sanitizeFeeInput(value), 10);
    return !Number.isNaN(num) && num >= 100 && num <= 500000;
};
