import { matchPakistaniCity } from './pakistaniCities';

const STORAGE_KEY = 'doclink_user_location';
const GEO_BLOCKED_KEY = 'doclink_geo_blocked';

export const DEFAULT_CITY = 'Karachi';

/** Approximate center coordinates for nearby filtering when GPS is unavailable */
const CITY_COORDS = {
    Karachi: { lat: 24.8607, lng: 67.0011 },
    Lahore: { lat: 31.5204, lng: 74.3587 },
    Islamabad: { lat: 33.6844, lng: 73.0479 },
    Rawalpindi: { lat: 33.5651, lng: 73.0169 },
    Faisalabad: { lat: 31.4504, lng: 73.135 },
    Multan: { lat: 30.1575, lng: 71.5249 },
    Peshawar: { lat: 34.0151, lng: 71.5249 },
    Quetta: { lat: 30.1798, lng: 66.975 },
    Hyderabad: { lat: 25.396, lng: 68.3578 },
    Gujranwala: { lat: 32.1877, lng: 74.1945 },
    Sialkot: { lat: 32.4945, lng: 74.5229 },
    Abbottabad: { lat: 34.1688, lng: 73.2215 },
};

export const getCityCoords = (city) => {
    const matched = matchPakistaniCity(city) || DEFAULT_CITY;
    return CITY_COORDS[matched] || CITY_COORDS[DEFAULT_CITY];
};

export const getFallbackCity = (profileCity) => matchPakistaniCity(profileCity) || DEFAULT_CITY;

export const getSavedLocation = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data?.city) return null;
        return data;
    } catch {
        return null;
    }
};

export const saveLocation = ({ lat, lng, city }) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            lat,
            lng,
            city: matchPakistaniCity(city) || city,
            savedAt: Date.now(),
        }));
    } catch {
        // ignore quota errors
    }
};

export const isGeoBlocked = () => sessionStorage.getItem(GEO_BLOCKED_KEY) === '1';

export const markGeoBlocked = () => {
    sessionStorage.setItem(GEO_BLOCKED_KEY, '1');
};

export const clearGeoBlocked = () => {
    sessionStorage.removeItem(GEO_BLOCKED_KEY);
};

export const reverseGeocodeCity = async (lat, lng) => {
    const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    const data = await res.json();
    return data.city || data.locality || data.principalSubdivision || DEFAULT_CITY;
};

export const requestGeolocation = (options = {}) => {
    const {
        enableHighAccuracy = false,
        timeout = 10000,
        maximumAge = 600000,
    } = options;

    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('unsupported'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => reject(err),
            { enableHighAccuracy, timeout, maximumAge }
        );
    });
};

/**
 * Resolve user location: cache → GPS (silent) → profile city / Karachi fallback.
 * Never throws; always returns { lat, lng, city, status, source }.
 */
export const resolveUserLocation = async ({ profileCity, forceGps = false } = {}) => {
    const saved = getSavedLocation();
    if (saved?.lat && saved?.lng && saved?.city && !forceGps) {
        return {
            lat: saved.lat,
            lng: saved.lng,
            city: saved.city,
            status: 'found',
            source: 'cache',
        };
    }

    if (!forceGps && isGeoBlocked()) {
        const city = getFallbackCity(profileCity);
        const coords = getCityCoords(city);
        return { ...coords, city, status: 'fallback', source: 'blocked' };
    }

    try {
        const coords = await requestGeolocation({
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 300000,
        });
        const rawCity = await reverseGeocodeCity(coords.lat, coords.lng);
        const city = matchPakistaniCity(rawCity) || getFallbackCity(profileCity);
        saveLocation({ ...coords, city });
        clearGeoBlocked();
        return { ...coords, city, status: 'found', source: 'gps' };
    } catch {
        markGeoBlocked();
        const city = getFallbackCity(profileCity);
        const coords = getCityCoords(city);
        return { ...coords, city, status: 'fallback', source: 'blocked' };
    }
};
