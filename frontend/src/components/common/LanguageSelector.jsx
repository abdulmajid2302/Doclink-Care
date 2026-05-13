import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from '../../contexts/TranslationContext';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LanguageSelector = () => {
    const { language, setLanguage } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const languages = [
        { code: 'en', name: 'English', native: 'English' },
        { code: 'ur', name: 'Urdu', native: 'اردو' },
        { code: 'sd', name: 'Sindhi', native: 'سنڌي' }
    ];

    const activeLang = languages.find(l => l.code === language) || languages[0];

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-[#38b6ff]/5 hover:border-[#38b6ff]/30 transition-all duration-300 shadow-sm group"
            >
                <Globe className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-[#38b6ff] transition-colors ${isOpen ? 'rotate-12' : ''}`} />
                <span className="text-[10px] sm:text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">{activeLang.code}</span>
                <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover:text-[#38b6ff] transition-all duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute top-full mt-2 right-0 w-36 sm:w-44 bg-white dark:bg-slate-900 rounded-[1.25rem] shadow-2xl border border-slate-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in-95 duration-200 z-[110] overflow-hidden">
                    {languages.map((lang) => (
                        <button
                            key={lang.code}
                            onClick={() => { setLanguage(lang.code); setIsOpen(false); }}
                            className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${language === lang.code
                                ? 'text-[#38b6ff] bg-[#38b6ff]/5'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff]'
                                }`}
                        >
                            <div className="flex flex-col items-start leading-tight">
                                <span className="font-black uppercase tracking-widest text-[9px] opacity-60 mb-0.5">{lang.name}</span>
                                <span>{lang.native}</span>
                            </div>
                            {language === lang.code && <Check className="w-3.5 h-3.5 animate-in slide-in-from-right-2 duration-300" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LanguageSelector;
