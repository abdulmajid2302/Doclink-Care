import { useCallback } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import ur from './ur.json';
import sd from './sd.json';
import { WEB_UR, WEB_SD } from './webStrings';
import { PORTAL_UR, PORTAL_SD } from './webStringsPortal';

// Urdu / Sindhi text keyed by the English text. `ur.json` and `sd.json` are
// generated from the app's tables (one wording for app and web); `webStrings`
// adds text that only the website shows.
const TABLES = {
    ur: { ...ur, ...WEB_UR, ...PORTAL_UR },
    sd: { ...sd, ...WEB_SD, ...PORTAL_SD },
};

// Case-insensitive copies ("MORNING" finds "Morning").
const LOWER = Object.fromEntries(Object.entries(TABLES).map(([lang, table]) => [
    lang, Object.fromEntries(Object.entries(table).map(([k, v]) => [k.toLowerCase(), v])),
]));
const pick = (lang, english) => TABLES[lang][english] ?? LOWER[lang][String(english).toLowerCase()];

/** English text in the current language (Sindhi falls back to Urdu, then English). */
export const translateText = (lang, english, values) => {
    let out = english;
    if (lang === 'ur') out = pick('ur', english) ?? english;
    if (lang === 'sd') out = pick('sd', english) ?? pick('ur', english) ?? english;
    if (values) Object.entries(values).forEach(([k, v]) => { out = out.split(`{${k}}`).join(String(v ?? '')); });
    return out;
};

/**
 * `const { t, lang, isRTL } = useT();` then `t('Sign in')` or
 * `t('Specialists in {city}', { city })`.
 */
export const useT = () => {
    const ctx = useTranslation();
    const lang = ctx?.language || 'en';
    const t = useCallback((english, values) => translateText(lang, english, values), [lang]);
    return { t, lang, isRTL: lang === 'ur' || lang === 'sd' };
};

export default useT;
