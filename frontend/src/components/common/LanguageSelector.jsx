import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from '../../contexts/TranslationContext';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LanguageSelector = ({ compact = false }) => {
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
                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1.5 sm:py-2.5 bg-[#7ed957]/10 dark:bg-[#7ed957]/10 backdrop-blur-md border border-[#7ed957]/30 dark:border-[#7ed957]/30 rounded-xl sm:rounded-2xl hover:bg-[#7ed957]/15 hover:border-[#7ed957]/50 transition-all duration-300 shadow-sm group shrink-0"
            >
                <div className="p-0.5 sm:p-1 bg-[#7ed957] rounded-md sm:rounded-lg shadow-sm">
                    <Globe className={`w-3 h-3 sm:w-4 sm:h-4 text-[#123008] group-hover:rotate-[30deg] transition-all duration-500`} />
                </div>
                <div className={`flex flex-col items-start leading-none ml-1 ${compact ? 'hidden' : 'hidden lg:flex'}`}>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-0.5">Choose Language</span>
                    <span className="text-xs font-black text-[#4e9e2f] uppercase tracking-widest">{activeLang.native}</span>
                </div>
                <span className={`text-[10px] sm:text-xs font-black text-[#4e9e2f] uppercase tracking-widest ${compact ? '' : 'lg:hidden'}`}>{activeLang.code}</span>
                <ChevronDown className={`${compact ? 'block' : 'hidden lg:block'} w-3.5 h-3.5 text-[#4e9e2f] transition-all duration-500 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute top-full mt-3 right-0 w-44 sm:w-56 bg-white dark:bg-slate-900 rounded-[2rem] shadow-[0_20px_50px_rgba(126,217,87,0.25)] border border-[#7ed957]/20 dark:border-slate-800 py-3 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-300 z-[110] overflow-hidden">
                    <div className="px-5 py-2 border-b border-slate-50 dark:border-slate-800 mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Preference</span>
                    </div>
                    {languages.map((lang) => (
                        <button
                            key={lang.code}
                            onClick={() => { setLanguage(lang.code); setIsOpen(false); }}
                            className={`w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold transition-all ${language === lang.code
                                ? 'text-[#4e9e2f] bg-[#7ed957]/10 cursor-default'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#4e9e2f]'
                                }`}
                        >
                            <div className="flex flex-col items-start leading-tight">
                                <span className={`font-black uppercase tracking-widest text-[9px] mb-0.5 ${language === lang.code ? 'text-[#4e9e2f]' : 'text-slate-400'}`}>{lang.name}</span>
                                <span className={language === lang.code ? 'text-lg' : ''}>{lang.native}</span>
                            </div>
                            {language === lang.code && (
                                <div className="w-6 h-6 bg-[#7ed957] rounded-full flex items-center justify-center shadow-lg shadow-green-500/25">
                                    <Check className="w-3.5 h-3.5 text-[#123008]" />
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LanguageSelector;
