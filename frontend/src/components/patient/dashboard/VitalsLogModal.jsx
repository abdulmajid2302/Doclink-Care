import { useState } from 'react';
import { useTranslation } from '../../../contexts/TranslationContext';
import { Activity, X, AlertCircle, ArrowRight } from 'lucide-react';

const translations = {
    en: {
        record: "Record",
        healthGuard: "Health Guard Active",
        recentReading: "Recent Reading:",
        saveAnalytics: "Save Analytics",
        aiAnalyzing: "AI will analyze results for risk factors",
        types: {
            bp: { title: 'Blood Pressure', hint: 'Normal: 120/80' },
            sugar: { title: 'Blood Sugar', hint: 'Normal skip-fast: 70-100' },
            heart: { title: 'Heart Rate', hint: 'Normal: 60-100' }
        }
    },
    ur: {
        record: "درج کریں",
        healthGuard: "صحت کی نگرانی فعال ہے",
        recentReading: "حالیہ ریکارڈ:",
        saveAnalytics: "محفوظ کریں",
        aiAnalyzing: "اے آئی نتائج کا تجزیہ کرے گا",
        types: {
            bp: { title: 'بلڈ پریشر', hint: 'نارمل: 120/80' },
            sugar: { title: 'بلڈ شوگر', hint: 'نارمل: 70-100' },
            heart: { title: 'دل کی دھڑکن', hint: 'نارمل: 60-100' }
        }
    },
    sd: {
        record: "درج ڪريو",
        healthGuard: "صحت جي نگراني فعال آهي",
        recentReading: "تازو رڪارڊ:",
        saveAnalytics: "محفوظ ڪريو",
        aiAnalyzing: "اي آئي نتيجن جو جائزو وٺندو",
        types: {
            bp: { title: 'بلڊ پريشر', hint: 'نارمل: 120/80' },
            sugar: { title: 'بلڊ شوگر', hint: 'نارمل: 70-100' },
            heart: { title: 'دل جي رفتار', hint: 'نارمل: 60-100' }
        }
    }
};

const VitalsLogModal = ({ isOpen, onClose, onSave, type, lastValue }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [value, setValue] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    if (!isOpen) return null;

    const getInfo = () => {
        const typeInfo = t.types[type] || { title: 'Vitals', hint: '' };
        switch (type) {
            case 'bp':
                return {
                    title: typeInfo.title,
                    unit: 'mmHg',
                    hint: typeInfo.hint,
                    color: 'orange'
                };
            case 'sugar':
                return {
                    title: typeInfo.title,
                    unit: 'mg/dL',
                    hint: typeInfo.hint,
                    color: 'emerald'
                };
            case 'heart':
                return {
                    title: typeInfo.title,
                    unit: 'BPM',
                    hint: typeInfo.hint,
                    color: 'rose'
                };
            default:
                return { title: typeInfo.title, unit: '', hint: typeInfo.hint, color: 'blue' };
        }
    };

    const info = getInfo();

    const handleSave = () => {
        if (!value) return;
        setIsSaving(true);
        // Simulate API delay
        setTimeout(() => {
            onSave(type, value);
            setIsSaving(false);
            onClose();
            setValue('');
        }, 800);
    };

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-6 overflow-hidden">
            {/* Glass Backdrop */}
            <div
                className="absolute inset-0 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-300"
                onClick={onClose}
            />

            {/* Modal Card */}
            <div className={`relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 ${isRTL ? 'text-right local-font' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
                {/* Animated Accent Bar */}
                <div className={`h-2 w-full bg-${info.color}-500`} />

                <div className="p-8 md:p-10">
                    {/* Header */}
                    <div className={`flex justify-between items-start mb-8 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="space-y-1">
                            <div className={`h-12 w-12 rounded-2xl bg-${info.color}-500/10 text-${info.color}-500 flex items-center justify-center mb-4`}>
                                <Activity className="w-6 h-6" />
                            </div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t.record} {info.title}</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">{t.healthGuard}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                        >
                            <X className="w-5 h-5 text-slate-400" />
                        </button>
                    </div>

                    {/* Input Section */}
                    <div className="space-y-6">
                        <div className="relative group">
                            <input
                                type="text"
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                                placeholder={`e.g. ${info.hint.split(': ')[1]}`}
                                className="w-full bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-5 text-xl font-black text-slate-900 dark:text-white outline-none focus:border-[#38b6ff] transition-all"
                                autoFocus
                            />
                            <div className="absolute right-6 top-1/2 -translate-y-1/2 text-sm font-black text-slate-300 uppercase tracking-widest">
                                {info.unit}
                            </div>
                        </div>

                        <div className={`flex items-center gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <AlertCircle className="w-5 h-5 text-blue-500 shrink-0" />
                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed uppercase tracking-wide">
                                {t.recentReading} <span className="text-slate-900 dark:text-white ml-1 font-black">{lastValue} {info.unit}</span>
                            </p>
                        </div>
                    </div>

                    {/* Action Footer */}
                    <div className="mt-10">
                        <button
                            onClick={handleSave}
                            disabled={!value || isSaving}
                            className={`w-full group relative flex items-center justify-center gap-2 py-5 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs shadow-xl shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none overflow-hidden`}
                        >
                            {isSaving ? (
                                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <span>{t.saveAnalytics}</span>
                                    <ArrowRight className={`w-4 h-4 group-hover:translate-x-1 transition-transform ${isRTL ? 'rotate-180 group-hover:-translate-x-1' : ''}`} />
                                </div>
                            )}
                            {/* Shimmer Effect */}
                            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                        </button>
                        <p className="mt-4 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {t.aiAnalyzing}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VitalsLogModal;
