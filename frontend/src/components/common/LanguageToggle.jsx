import { Globe } from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';

const LANGS = [
    { code: 'en', label: 'EN' },
    { code: 'ur', label: 'اردو' },
    { code: 'sd', label: 'سنڌي' },
];

/** English / اردو / سنڌي switcher (saved for the whole site and the app). */
const LanguageToggle = ({ className = '' }) => {
    const { language, setLanguage } = useTranslation();
    const active = LANGS.some((l) => l.code === language) ? language : 'en';
    return (
        <div
            role="group"
            aria-label="Language"
            data-testid="language-toggle"
            className={`inline-flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 ${className}`}
        >
            <Globe className="w-3.5 h-3.5 text-slate-400 mx-1 shrink-0" aria-hidden="true" />
            {LANGS.map((l) => (
                <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    aria-pressed={active === l.code}
                    className={`px-2 py-1 rounded-lg text-[11px] font-black transition-colors ${active === l.code ? 'bg-white dark:bg-slate-900 text-[#0369a1] dark:text-sky-300 shadow-sm' : 'text-slate-500 hover:text-[#0369a1]'}`}
                >
                    {l.label}
                </button>
            ))}
        </div>
    );
};

export default LanguageToggle;
