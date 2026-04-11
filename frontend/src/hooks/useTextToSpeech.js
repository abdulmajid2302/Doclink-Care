import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const useTextToSpeech = () => {
    const [voices, setVoices] = useState([]);
    const [isPremiumLoading, setIsPremiumLoading] = useState(false);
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
    }, []);

    const speak = useCallback(async (text) => {
        if (!text) return;

        // Arabic-based scripts (Urdu, Sindhi, Persian, Arabic)
        const arabicScriptRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
        const isArabicBased = arabicScriptRegex.test(text);

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        // 1. Premium AI Voice Fallback (Specifically for Sindhi/Urdu or poor OS voices)
        // We use the server-side OpenAI TTS for high quality regional reading
        if (isArabicBased) {
            setIsPremiumLoading(true);
            try {
                const response = await axios.post(`${apiUrl}/api/patient/ai/speech`, { text }, { responseType: 'blob' });
                const audioUrl = URL.createObjectURL(response.data);
                const audio = new Audio(audioUrl);
                audio.play();
                setIsPremiumLoading(false);
                return; // Exit after successful premium playback
            } catch (error) {
                console.error("Premium TTS failed, falling back to OS:", error);
                setIsPremiumLoading(false);
                // Continue to native fallback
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
    }, [voices, apiUrl]);

    const stop = useCallback(() => {
        window.speechSynthesis.cancel();
    }, []);

    return { speak, stop, isPremiumLoading };
};

export default useTextToSpeech;
