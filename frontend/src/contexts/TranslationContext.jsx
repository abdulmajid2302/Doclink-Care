import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const TranslationContext = createContext();

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const STORAGE_KEY = 'doclink_lang_preference';
const CACHE_KEY = 'doclink_translation_cache';

export const TranslationProvider = ({ children }) => {
    const [language, setLanguage] = useState('en');
    const [cache, setCache] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
        } catch {
            return {};
        }
    });

    useEffect(() => {
        // Disabled auto-persistence to prevent auto-Urdu on load
        // localStorage.setItem(STORAGE_KEY, language);

        // Remove previous language classes
        document.documentElement.classList.remove('lang-en', 'lang-ur', 'lang-sd');
        // Add current language class
        document.documentElement.classList.add(`lang-${language}`);

        // We don't force RTL anymore to prevent "rotating" the whole layout
        // document.documentElement.dir = (language === 'ur' || language === 'sd') ? 'rtl' : 'ltr';
    }, [language]);

    useEffect(() => {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    }, [cache]);

    const translate = async (text) => {
        if (!text || language === 'en') return text;

        const textToTranslate = String(text);
        const cacheId = `${language}_${textToTranslate}`;
        if (cache[cacheId]) return cache[cacheId];

        try {
            console.log(`[Translation] Translating "${textToTranslate}" to ${language}...`);
            const response = await axios.post(
                `https://translation.googleapis.com/language/translate/v2?key=${API_KEY}`,
                {
                    q: textToTranslate,
                    target: language,
                }
            );

            const translatedText = response.data.data.translations[0].translatedText;
            console.log(`[Translation] Success: "${translatedText}"`);

            setCache(prev => ({
                ...prev,
                [cacheId]: translatedText
            }));

            return translatedText;
        } catch (error) {
            console.error('[Translation] Error:', error.response?.data || error.message);
            return textToTranslate;
        }
    };

    return (
        <TranslationContext.Provider value={{ language, setLanguage, translate }}>
            {children}
        </TranslationContext.Provider>
    );
};

export const useTranslation = () => useContext(TranslationContext);

export const T = ({ children }) => {
    const { translate, language } = useTranslation();
    const [translated, setTranslated] = useState(children);

    useEffect(() => {
        let isMounted = true;

        if (language === 'en') {
            setTranslated(children);
            return;
        }

        if (!children) return;

        translate(children).then(res => {
            if (isMounted) setTranslated(res);
        });

        return () => { isMounted = false; };
    }, [children, language, translate]);

    const decodeEntities = (html) => {
        if (typeof html !== 'string') return html;
        const txt = document.createElement("textarea");
        txt.innerHTML = html;
        return txt.value;
    };

    return <>{decodeEntities(translated)}</>;
};
