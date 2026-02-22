import React from 'react';
import { useTranslation } from '../../contexts/TranslationContext';

const LanguageSelector = () => {
    const { language, setLanguage } = useTranslation();

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'ur', name: 'اردو' },
        { code: 'sd', name: 'سنڌي' }
    ];

    return (
        <div className="flex items-center gap-0.5 sm:gap-1 bg-white/10 dark:bg-slate-800/50 backdrop-blur-md border border-slate-200 dark:border-slate-700/50 p-0.5 sm:p-1 rounded-lg sm:rounded-2xl shadow-sm">
            {languages.map((lang) => (
                <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-xl text-[9px] min-[400px]:text-[10px] md:text-sm font-black transition-all duration-300 ${language === lang.code
                        ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-500/20 sm:scale-105'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                        }`}
                >
                    {lang.name}
                </button>
            ))}
        </div>
    );
};

export default LanguageSelector;
