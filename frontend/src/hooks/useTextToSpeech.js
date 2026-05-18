import { useCallback, useEffect, useState, useRef } from 'react';
import axios from 'axios';

const useTextToSpeech = () => {
    const [voices, setVoices] = useState([]);
    const [isPremiumLoading, setIsPremiumLoading] = useState(false);
    const audioRef = useRef(null); // Track the active AI Audio instance
    const fetchIdRef = useRef(0); // Track fetch sessions to avoid race conditions
    const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");

    useEffect(() => {
        const loadVoices = () => {
            const availableVoices = window.speechSynthesis.getVoices();
            setVoices(availableVoices);
        };

        loadVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }

        return () => {
            stop(); // Cleanup on unmount
        };
    }, []);

    const stop = useCallback(() => {
        // 1. Stop Native OS Voice
        window.speechSynthesis.cancel();

        // 2. Stop Premium AI Voice
        fetchIdRef.current = Date.now(); // Cancel any pending fetches
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = "";
            audioRef.current = null;
        }
        setIsPremiumLoading(false);
    }, []);

    const speak = useCallback(async (text) => {
        if (!text) return;

        // Stop EVERYTHING before starting new speech
        stop();

        // Arabic-based scripts (Urdu, Sindhi, Persian, Arabic)
        const arabicScriptRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
        const isArabicBased = arabicScriptRegex.test(text);

        const currentFetchId = fetchIdRef.current;

        // 1. Premium AI Voice (Specifically for Sindhi/Urdu)
        if (isArabicBased) {
            setIsPremiumLoading(true);
            try {
                const response = await axios.post(`${apiUrl}/api/patient/ai/speech`,
                    { text: text.replace(/[*#_`~]/g, '') },
                    { responseType: 'blob' }
                );

                // If a new request was started while this one was fetching, ABORT
                if (fetchIdRef.current !== currentFetchId) {
                    setIsPremiumLoading(false);
                    return;
                }

                const audioUrl = URL.createObjectURL(response.data);
                const audio = new Audio(audioUrl);
                audioRef.current = audio;

                audio.onended = () => {
                    URL.revokeObjectURL(audioUrl);
                    if (audioRef.current === audio) setIsPremiumLoading(false);
                };

                await audio.play();
                setIsPremiumLoading(false);
                return;
            } catch (error) {
                console.error("Premium TTS failed, falling back to OS:", error);
                setIsPremiumLoading(false);
            }
        }

        // 2. Native OS Voice Fallback
        const utterance = new SpeechSynthesisUtterance(text);
        let selectedVoice = null;

        if (isArabicBased) {
            selectedVoice = voices.find(v => v.lang.startsWith('ur')) ||
                voices.find(v => v.lang.startsWith('hi')) ||
                voices.find(v => v.lang.startsWith('ar'));
        } else {
            selectedVoice = voices.find(v => v.name.includes('Google') && v.lang.includes('en-US')) ||
                voices.find(v => v.lang.startsWith('en')) ||
                voices[0];
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice;
            utterance.lang = selectedVoice.lang;
        }

        utterance.rate = isArabicBased ? 0.9 : 1.0;
        window.speechSynthesis.speak(utterance);
    }, [voices, apiUrl, stop]);

    return { speak, stop, isPremiumLoading };
};

export default useTextToSpeech;
