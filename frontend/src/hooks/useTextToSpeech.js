import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

// Urdu, Sindhi, Persian, Arabic letters.
const ARABIC_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿ]/;
// Letters only Sindhi uses.
const SINDHI_LETTERS = /[ڪڳٻڄڃڏڌڊٽٺٿڀڦڻڱ]/;

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// ── Urdu / Sindhi audio from the server ────────────────────────────────
// Very few phones or computers have an Urdu voice and almost none a Sindhi
// one, so these are spoken by the server. Audio is kept and reused, and a
// request for the same text is only made once.
const audioCache = new Map(); // key -> blob URL
const inFlight = new Map(); // key -> Promise<blob URL>
const AUDIO_CACHE_MAX = 60;

const cacheKey = (text, lang) => `${lang}|${text}`;

const fetchSpeech = (text, lang) => {
    const key = cacheKey(text, lang);
    if (audioCache.has(key)) return Promise.resolve(audioCache.get(key));
    if (inFlight.has(key)) return inFlight.get(key);
    const p = axios
        .post(`${API}/api/patient/ai/speech`, { text: text.replace(/[*#_`~]/g, ''), lang }, { responseType: 'blob', timeout: 30000 })
        .then((res) => {
            const url = URL.createObjectURL(res.data);
            audioCache.set(key, url);
            if (audioCache.size > AUDIO_CACHE_MAX) {
                const [oldKey, oldUrl] = audioCache.entries().next().value;
                audioCache.delete(oldKey);
                URL.revokeObjectURL(oldUrl);
            }
            return url;
        })
        .finally(() => inFlight.delete(key));
    inFlight.set(key, p);
    return p;
};

// ── One audio player, unlocked by a tap ────────────────────────────────
// iPhone and iPad only play sound that a tap started. Server audio arrives
// later, so the player is "unlocked" with a short silent sound during the
// tap and the same player is reused for everything after.
let player = null;
let unlocked = false;

const silentWav = () => {
    const samples = 800; // 0.1 s at 8 kHz
    const buf = new ArrayBuffer(44 + samples);
    const v = new DataView(buf);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + samples, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, 'data'); v.setUint32(40, samples, true);
    for (let i = 0; i < samples; i += 1) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
};

const getPlayer = () => {
    if (!player && typeof Audio !== 'undefined') {
        player = new Audio();
        player.preload = 'auto';
    }
    return player;
};

/** Call inside a tap or key press, before anything is read. */
export const unlockAudio = () => {
    const p = getPlayer();
    if (!p || unlocked) return;
    unlocked = true;
    try {
        p.src = silentWav();
        p.play().catch(() => { unlocked = false; });
    } catch {
        unlocked = false;
    }
};

const hasSpeech = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** 'sd' for Sindhi letters, 'ur' for other Arabic script, else 'en'. */
export const detectSpeechLang = (text, siteLang) => {
    if (!ARABIC_SCRIPT.test(text)) return 'en';
    if (SINDHI_LETTERS.test(text) || siteLang === 'sd') return 'sd';
    return 'ur';
};

/**
 * `speak(text, { rate, lang })` resolves when the text has been read, was
 * stopped, or could not be read (then `voiceError` says so).
 * `rate`: 0.75 slow, 1 normal, 1.25 fast. `lang`: the site language.
 */
const useTextToSpeech = () => {
    const [voices, setVoices] = useState([]);
    const [isPremiumLoading, setIsPremiumLoading] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceError, setVoiceError] = useState(null); // { lang, at }
    const runIdRef = useRef(0);
    const finishRef = useRef(null);

    useEffect(() => {
        if (!hasSpeech()) return undefined;
        const load = () => setVoices(window.speechSynthesis.getVoices());
        load();
        window.speechSynthesis.addEventListener?.('voiceschanged', load);
        return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load);
    }, []);

    const stop = useCallback(() => {
        runIdRef.current += 1;
        if (hasSpeech()) window.speechSynthesis.cancel();
        const p = getPlayer();
        if (p && !p.paused) p.pause();
        setIsPremiumLoading(false);
        setIsSpeaking(false);
        const finish = finishRef.current;
        finishRef.current = null;
        if (finish) finish();
    }, []);

    useEffect(() => () => stop(), [stop]);

    const deviceVoice = useCallback((speechLang) => {
        const prefer = { sd: ['sd', 'ur'], ur: ['ur'], en: ['en'] }[speechLang];
        for (const code of prefer) {
            const v = speechLang === 'en'
                ? voices.find((x) => x.lang === 'en-US' && /google|natural|online/i.test(x.name)) || voices.find((x) => x.lang?.startsWith('en'))
                : voices.find((x) => x.lang?.toLowerCase().startsWith(code));
            if (v) return v;
        }
        return null;
    }, [voices]);

    /** Fetch the audio for a part in advance (next part while this one plays). */
    const prefetch = useCallback((text, siteLang) => {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        const speechLang = detectSpeechLang(clean, siteLang);
        if (clean && speechLang !== 'en') fetchSpeech(clean, speechLang).catch(() => {});
    }, []);

    const speak = useCallback((rawText, { rate = 1, lang = 'en' } = {}) => {
        const text = String(rawText || '').replace(/\s+/g, ' ').trim();
        stop();
        if (!text) return Promise.resolve();

        const runId = runIdRef.current;
        const speechLang = detectSpeechLang(text, lang);
        setIsSpeaking(true);

        return new Promise((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                if (finishRef.current === finish) finishRef.current = null;
                if (runIdRef.current === runId) {
                    setIsSpeaking(false);
                    setIsPremiumLoading(false);
                }
                resolve();
            };
            finishRef.current = finish;

            // The device's own voice. For Urdu/Sindhi only when the device has
            // one: an English voice reading Urdu letters says nothing useful.
            const readWithDeviceVoice = () => {
                if (runIdRef.current !== runId) return finish();
                const voice = deviceVoice(speechLang);
                if (!hasSpeech() || (speechLang !== 'en' && !voice)) {
                    setVoiceError({ lang: speechLang, at: Date.now() });
                    return finish();
                }
                const u = new SpeechSynthesisUtterance(text);
                if (voice) {
                    u.voice = voice;
                    u.lang = voice.lang;
                } else {
                    u.lang = 'en-US';
                }
                u.rate = rate * (speechLang === 'en' ? 1 : 0.9);
                u.onend = finish;
                u.onerror = finish;
                window.speechSynthesis.speak(u);
            };

            if (speechLang === 'en') return readWithDeviceVoice();

            const p = getPlayer();
            if (!p) return readWithDeviceVoice();

            setIsPremiumLoading(!audioCache.has(cacheKey(text, speechLang)));
            fetchSpeech(text, speechLang)
                .then((url) => {
                    if (runIdRef.current !== runId) return finish();
                    setIsPremiumLoading(false);
                    setVoiceError(null);
                    p.onended = finish;
                    p.onerror = () => readWithDeviceVoice();
                    p.src = url;
                    p.playbackRate = rate; // speed without changing the pitch
                    p.play().catch(() => readWithDeviceVoice());
                })
                .catch(() => {
                    if (runIdRef.current !== runId) return finish();
                    setIsPremiumLoading(false);
                    readWithDeviceVoice();
                });
        });
    }, [deviceVoice, stop]);

    return { speak, stop, prefetch, isPremiumLoading, isSpeaking, voiceError };
};

export default useTextToSpeech;
