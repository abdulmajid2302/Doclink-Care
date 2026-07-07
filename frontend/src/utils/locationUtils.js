import { PAKISTANI_CITIES } from './pakistaniCities';

const STORAGE_KEY = 'doclink_user_location_v2';
const GEO_BLOCKED_KEY = 'doclink_geo_blocked';
const CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours
const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export const DEFAULT_CITY = 'Karachi';

/** Major Pakistani city centers for nearest-city detection */
const PK_CITY_COORDS = {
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
    Abbottabad: { lat: 34.1463, lng: 73.2117 },
    Bahawalpur: { lat: 29.3956, lng: 71.6836 },
    Sargodha: { lat: 32.0836, lng: 72.6711 },
    Sukkur: { lat: 27.7052, lng: 68.8594 },
    Larkana: { lat: 27.559, lng: 68.212 },
    Sheikhupura: { lat: 31.7131, lng: 73.9783 },
    Jhang: { lat: 31.2682, lng: 72.3181 },
    Gujrat: { lat: 32.5742, lng: 74.0754 },
    Kasur: { lat: 31.1156, lng: 74.4466 },
    Mardan: { lat: 34.1989, lng: 72.0451 },
    Mingora: { lat: 34.7717, lng: 72.3601 },
    Nawabshah: { lat: 26.2442, lng: 68.41 },
    Okara: { lat: 30.8081, lng: 73.4458 },
    Sahiwal: { lat: 30.6656, lng: 73.1019 },
    'Rahim Yar Khan': { lat: 28.4202, lng: 70.2952 },
    Wah: { lat: 33.7712, lng: 72.7448 },
    'Wah Cantt': { lat: 33.7712, lng: 72.7448 },
    Taxila: { lat: 33.7461, lng: 72.8397 },
    Mansehra: { lat: 34.3339, lng: 73.2015 },
    Mirpur: { lat: 33.1478, lng: 73.7519 },
    Muzaffarabad: { lat: 34.37, lng: 73.4711 },
    Gilgit: { lat: 35.9208, lng: 74.3144 },
    'Dera Ghazi Khan': { lat: 30.0561, lng: 70.6348 },
    Kohat: { lat: 33.5869, lng: 71.4422 },
    Bannu: { lat: 32.9864, lng: 70.6047 },
};

const toRad = (deg) => (deg * Math.PI) / 180;

export const haversineKm = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/** Match geocoder output to a known Pakistani city (strict — avoids wrong partial matches). */
export const resolveCityName = (input) => {
    if (!input) return '';
    const cleaned = String(input)
        .replace(/\s+(district|division|tehsil|city|cantt|township)$/i, '')
        .replace(/\s+cantonment$/i, '')
        .trim();
    const lower = cleaned.toLowerCase();

    const exact = PAKISTANI_CITIES.find((c) => c.toLowerCase() === lower);
    if (exact) return exact;

    for (const city of PAKISTANI_CITIES) {
        const cityLower = city.toLowerCase();
        if (lower === cityLower) return city;
        const re = new RegExp(`\\b${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(cleaned)) return city;
    }

    return '';
};

export const findNearestPakistaniCity = (lat, lng) => {
    let nearestCity = DEFAULT_CITY;
    let minDistance = Infinity;

    for (const [city, coords] of Object.entries(PK_CITY_COORDS)) {
        const distanceKm = haversineKm(lat, lng, coords.lat, coords.lng);
        if (distanceKm < minDistance) {
            minDistance = distanceKm;
            nearestCity = city;
        }
    }

    return { city: nearestCity, distanceKm: minDistance };
};

export const getCityCoords = (city) => {
    const matched = resolveCityName(city) || DEFAULT_CITY;
    return PK_CITY_COORDS[matched] || PK_CITY_COORDS[DEFAULT_CITY];
};

export const getFallbackCity = (profileCity) => resolveCityName(profileCity) || DEFAULT_CITY;

export const getSavedLocation = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data?.city || !data?.lat || !data?.lng) return null;
        if (data.savedAt && Date.now() - data.savedAt > CACHE_MAX_AGE_MS) return null;
        return data;
    } catch {
        return null;
    }
};

export const saveLocation = ({ lat, lng, city }) => {
    try {
        const matched = resolveCityName(city) || city;
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            lat,
            lng,
            city: matched,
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

const reverseGeocodeGoogle = async (lat, lng) => {
    if (!GOOGLE_MAPS_KEY) return '';

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_KEY}&language=en`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK' || !data.results?.length) return '';

    for (const result of data.results) {
        const components = result.address_components || [];
        const priorityTypes = ['locality', 'postal_town', 'administrative_area_level_2', 'administrative_area_level_3'];

        for (const type of priorityTypes) {
            for (const component of components) {
                if (component.types.includes(type)) {
                    const matched = resolveCityName(component.long_name);
                    if (matched) return matched;
                }
            }
        }
    }

    return '';
};

const reverseGeocodeNominatim = async (lat, lng) => {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
    const res = await fetch(url, {
        headers: { 'Accept-Language': 'en' },
    });
    const data = await res.json();
    const address = data.address || {};
    const candidates = [
        address.city,
        address.town,
        address.municipality,
        address.county,
        address.state_district,
        address.suburb,
    ].filter(Boolean);

    for (const candidate of candidates) {
        const matched = resolveCityName(candidate);
        if (matched) return matched;
    }

    return '';
};

const reverseGeocodeBigDataCloud = async (lat, lng) => {
    const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    const data = await res.json();
    const candidates = [
        data.city,
        data.locality,
        data.localityInfo?.administrative?.[3]?.name,
    ].filter(Boolean);

    for (const candidate of candidates) {
        const matched = resolveCityName(candidate);
        if (matched) return matched;
    }

    return '';
};

/** Pick the best city label for GPS coordinates. */
export const resolveCityFromCoordinates = async (lat, lng) => {
    const nearest = findNearestPakistaniCity(lat, lng);

    let geocoded = '';
    try {
        geocoded = await reverseGeocodeGoogle(lat, lng);
        if (!geocoded) geocoded = await reverseGeocodeNominatim(lat, lng);
        if (!geocoded) geocoded = await reverseGeocodeBigDataCloud(lat, lng);
    } catch {
        geocoded = '';
    }

    if (geocoded) {
        const geocodeCenter = getCityCoords(geocoded);
        const distToGeocodedCity = haversineKm(lat, lng, geocodeCenter.lat, geocodeCenter.lng);

        // Geocoded name matches GPS well — use it
        if (distToGeocodedCity <= 45) return geocoded;

        // Geocoded name is far from GPS — prefer nearest major city
        if (nearest.distanceKm < distToGeocodedCity) return nearest.city;
        return geocoded;
    }

    return nearest.city;
};

export const requestGeolocation = (options = {}) => {
    const {
        enableHighAccuracy = true,
        timeout = 15000,
        maximumAge = 0,
    } = options;

    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(Object.assign(new Error('unsupported'), { code: 0 }));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
            }),
            (err) => reject(Object.assign(new Error(err.message || 'geolocation_failed'), { code: err.code })),
            { enableHighAccuracy, timeout, maximumAge }
        );
    });
};

const acquireGpsCoordinates = async ({ forceFresh = false } = {}) => {
    const maximumAge = forceFresh ? 0 : 60000;

    try {
        return await requestGeolocation({
            enableHighAccuracy: true,
            timeout: 12000,
            maximumAge,
        });
    } catch (firstError) {
        if (firstError?.code === 1) throw firstError;

        return requestGeolocation({
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: forceFresh ? 60000 : 300000,
        });
    }
};

export const resolveUserLocation = async ({ profileCity, forceGps = false } = {}) => {
    if (forceGps) {
        clearGeoBlocked();
    }

    if (!forceGps) {
        const saved = getSavedLocation();
        if (saved?.lat && saved?.lng && saved?.city) {
            return {
                lat: saved.lat,
                lng: saved.lng,
                city: saved.city,
                status: 'found',
                source: 'cache',
            };
        }
    }

    if (!forceGps && isGeoBlocked()) {
        const city = getFallbackCity(profileCity);
        const coords = getCityCoords(city);
        return { ...coords, city, status: 'fallback', source: 'blocked' };
    }

    try {
        const coords = await acquireGpsCoordinates({ forceFresh: forceGps });

        const city = await resolveCityFromCoordinates(coords.lat, coords.lng);
        saveLocation({ lat: coords.lat, lng: coords.lng, city });
        clearGeoBlocked();

        return {
            lat: coords.lat,
            lng: coords.lng,
            city,
            status: 'found',
            source: 'gps',
        };
    } catch (error) {
        if (error?.code === 1) {
            markGeoBlocked();
        }

        const city = getFallbackCity(profileCity);
        const coords = getCityCoords(city);
        return { ...coords, city, status: 'fallback', source: 'blocked' };
    }
};

// Backward-compatible export used elsewhere
export const matchPakistaniCity = resolveCityName;
