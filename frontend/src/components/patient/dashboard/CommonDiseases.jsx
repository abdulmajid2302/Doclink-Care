import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search, Stethoscope, X } from 'lucide-react';
import { COMMON_DISEASES, diseaseImage } from '../../../data/commonDiseases';

/**
 * "Common Diseases" — shown on the patient home right after Elite
 * Specialists. Picture cards for common conditions; a card opens the usual
 * signs, when to see a doctor, and a button to find the right specialist.
 * General information only, never a diagnosis.
 */
const CommonDiseases = ({ onFindDoctors, isRTL = false }) => {
    const [showAll, setShowAll] = useState(false);
    const [query, setQuery] = useState('');
    const [system, setSystem] = useState('All');
    const [open, setOpen] = useState(null);

    const systems = useMemo(() => ['All', ...new Set(COMMON_DISEASES.map((d) => d.system))], []);
    const q = query.trim().toLowerCase();
    const filtered = COMMON_DISEASES.filter((d) =>
        (system === 'All' || d.system === system) &&
        (!q || d.name.toLowerCase().includes(q) || d.urdu.includes(query.trim()) ||
            d.specialty.toLowerCase().includes(q) || d.symptoms.some((s) => s.toLowerCase().includes(q))));
    const visible = filtered;

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && setOpen(null);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <section className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'} aria-labelledby="common-diseases-title">
            <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${isRTL ? 'text-right' : ''}`}>
                <div>
                    <h3 id="common-diseases-title" className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none uppercase">
                        Common <span className="text-[#38b6ff]">Diseases</span>
                    </h3>
                    <p className="mt-2 text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium">
                        Tap a condition to see its signs and find the right specialist.
                    </p>
                </div>
                <button
                    onClick={() => setShowAll((v) => !v)}
                    className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#38b6ff] text-white text-xs font-black uppercase tracking-widest hover:opacity-90"
                >
                    {showAll ? 'Show fewer' : `See all ${COMMON_DISEASES.length}`}
                </button>
            </div>

            {showAll && (
                <div className="space-y-3">
                    <div className="relative max-w-xl">
                        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search a disease or symptom (e.g. fever, cough)"
                            aria-label="Search diseases"
                            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:border-[#38b6ff]"
                        />
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {systems.map((s) => (
                            <button
                                key={s}
                                onClick={() => setSystem(s)}
                                className={`shrink-0 px-4 py-2 rounded-full text-xs font-black ${system === s ? 'bg-slate-900 text-white dark:bg-[#38b6ff]' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {!showAll ? (
                /* Swipe sideways through every condition */
                <div className="relative">
                    <div className="flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:thin]" aria-label="Common diseases" role="list">
                        {COMMON_DISEASES.map((d) => (
                        <button
                            role="listitem"
                            key={d.id}
                            onClick={() => setOpen(d)}
                            className="snap-start shrink-0 w-40 sm:w-48 group text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all"
                        >
                            <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                                <img
                                    src={diseaseImage(d)}
                                    alt={d.name}
                                    loading="lazy"
                                    decoding="async"
                                    width={320}
                                    height={240}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            </div>
                            <div className="p-3">
                                <p className="font-black text-sm text-slate-900 dark:text-white leading-tight truncate">{d.name}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate" dir="rtl">{d.urdu}</p>
                                <span className="mt-2 inline-block max-w-full truncate px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-900/30 text-[10px] font-black text-[#38b6ff]">
                                    {d.specialty}
                                </span>
                            </div>
                        </button>
                        ))}
                    </div>
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-slate-50 dark:from-slate-950 to-transparent hidden md:block" />
                </div>
            ) : visible.length === 0 ? (
                <p className="py-10 text-center text-sm font-bold text-slate-400">No condition matches. Try another word.</p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 md:gap-4">
                    {visible.map((d) => (
                        <button
                            key={d.id}
                            onClick={() => setOpen(d)}
                            className="group text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all"
                        >
                            <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                                <img
                                    src={diseaseImage(d)}
                                    alt={d.name}
                                    loading="lazy"
                                    decoding="async"
                                    width={320}
                                    height={240}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            </div>
                            <div className="p-3">
                                <p className="font-black text-sm text-slate-900 dark:text-white leading-tight truncate">{d.name}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate" dir="rtl">{d.urdu}</p>
                                <span className="mt-2 inline-block max-w-full truncate px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-900/30 text-[10px] font-black text-[#38b6ff]">
                                    {d.specialty}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {open && (
                <div className="fixed inset-0 z-[100000] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-labelledby="disease-dialog-title">
                    <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <div className="relative h-40 sm:h-52 bg-slate-100">
                            <img src={diseaseImage(open)} alt={open.name} className="w-full h-full object-cover" />
                            <button onClick={() => setOpen(null)} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-slate-700 shadow">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-5">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{open.system}</p>
                                <h4 id="disease-dialog-title" className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{open.name}</h4>
                                <p className="text-base text-slate-500" dir="rtl">{open.urdu}</p>
                            </div>
                            <div>
                                <p className="font-black text-slate-900 dark:text-white mb-2">Common signs</p>
                                <ul className="space-y-1.5">
                                    {open.symptoms.map((s) => (
                                        <li key={s} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-[#38b6ff] shrink-0" /> {s}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex gap-3">
                                <Stethoscope className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-black text-amber-800 dark:text-amber-300">When to see a doctor</p>
                                    <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">{open.seeDoctor}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { const d = open; setOpen(null); onFindDoctors?.(d); }}
                                className="w-full py-4 rounded-2xl bg-[#38b6ff] text-white font-black uppercase tracking-widest text-sm hover:bg-sky-500 inline-flex items-center justify-center gap-2"
                            >
                                <Search className="w-4 h-4" /> Find a {open.specialty} doctor
                            </button>
                            <p className="text-center text-xs text-slate-400">General information only, not a diagnosis. In an emergency call 1122.</p>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default CommonDiseases;
