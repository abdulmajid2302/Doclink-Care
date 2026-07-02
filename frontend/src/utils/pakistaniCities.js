export const PAKISTANI_CITIES = [
    'Abbottabad', 'Ahmedpur East', 'Arif Wala', 'Attock', 'Badin', 'Bagh', 'Bahawalnagar',
    'Bahawalpur', 'Bannu', 'Battagram', 'Bhalwal', 'Bhimber', 'Burewala', 'Chakwal',
    'Charsadda', 'Chichawatni', 'Chiniot', 'Chishtian', 'Chitral', 'Dadu', 'Daska',
    'Depalpur', 'Dera Ghazi Khan', 'Dera Ismail Khan', 'Dina', 'Dipalpur', 'Faisalabad',
    'Fateh Jang', 'Ghotki', 'Gilgit', 'Gojra', 'Gujar Khan', 'Gujranwala', 'Gujrat',
    'Hafizabad', 'Hangu', 'Haripur', 'Hasilpur', 'Havelian', 'Hub', 'Hyderabad',
    'Islamabad', 'Jacobabad', 'Jampur', 'Jamshoro', 'Jaranwala', 'Jatoi', 'Jhang',
    'Jhelum', 'Kabirwala', 'Kamalia', 'Kamoke', 'Kandhkot', 'Kandiaro', 'Karachi',
    'Karak', 'Kasur', 'Khanewal', 'Khanpur', 'Kharian', 'Khipro', 'Khushab', 'Khuzdar',
    'Kohat', 'Kot Addu', 'Kotri', 'Lahore', 'Lakki Marwat', 'Lalamusa', 'Larkana',
    'Layyah', 'Lodhran', 'Loralai', 'Mailsi', 'Mandi Bahauddin', 'Mansehra', 'Mardan',
    'Matiari', 'Mian Channu', 'Mianwali', 'Mingora', 'Mirpur', 'Mirpur Khas', 'Multan',
    'Muzaffarabad', 'Muzaffargarh', 'Nankana Sahib', 'Narowal', 'Nawabshah', 'Nowshera',
    'Okara', 'Pakpattan', 'Peshawar', 'Quetta', 'Rahim Yar Khan', 'Rajanpur', 'Rawalpindi',
    'Rawalakot', 'Sadiqabad', 'Sahiwal', 'Sargodha', 'Shahdadpur', 'Shahkot', 'Sheikhupura',
    'Shikarpur', 'Sialkot', 'Skardu', 'Sukkur', 'Swabi', 'Swat', 'Talagang', 'Tando Adam',
    'Tando Allahyar', 'Taxila', 'Thatta', 'Toba Tek Singh', 'Turbat', 'Umerkot', 'Vehari',
    'Wah Cantt', 'Wazirabad'
].sort((a, b) => a.localeCompare(b));

export const matchPakistaniCity = (input) => {
    if (!input) return '';
    const trimmed = String(input).trim();
    const lower = trimmed.toLowerCase();

    const exact = PAKISTANI_CITIES.find((c) => c.toLowerCase() === lower);
    if (exact) return exact;

    const partial = PAKISTANI_CITIES.find(
        (c) => lower.includes(c.toLowerCase()) || c.toLowerCase().includes(lower)
    );
    return partial || trimmed;
};

export const isKnownPakistaniCity = (city) => {
    const matched = matchPakistaniCity(city);
    if (!matched) return false;
    return PAKISTANI_CITIES.some((c) => c.toLowerCase() === matched.toLowerCase());
};

export const filterPakistaniCities = (query, limit = 50) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return PAKISTANI_CITIES.slice(0, limit);

    return PAKISTANI_CITIES.filter((city) => city.toLowerCase().includes(q)).slice(0, limit);
};
