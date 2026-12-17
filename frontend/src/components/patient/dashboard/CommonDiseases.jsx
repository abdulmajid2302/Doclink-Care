import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search, Stethoscope, X } from 'lucide-react';
import { COMMON_DISEASES, diseaseImage } from '../../../data/commonDiseases';
import { useT } from '../../../i18n/useT';

// One-tap searches for the most common reasons people look things up.
const POPULAR_SEARCHES = ['fever', 'cough', 'headache', 'blood pressure'];

/**
 * "Common Diseases" — on the patient home, right above the top-rated
 * doctors strip. Big picture cards for common conditions; a card opens the
 * usual signs, when to see a doctor, and a button to find the right
 * specialist. General information only, never a diagnosis.
 */
const DiseaseCard = ({ d, L, t, onOpen, className = '' }) => (
    <button
        type="button"
        onClick={() => onOpen(d)}
        className={`group text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-sky-300 dark:hover:border-sky-700 transition-all ${className}`}
    >
        <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
            <img
                src={diseaseImage(d)}
                alt={d.name}
                loading="lazy"
                decoding="async"
                width={400}
                height={300}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
        </div>
        <div className="p-3">
            <p className="font-black text-sm text-slate-900 dark:text-white leading-tight line-clamp-2">{L(d).name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5" dir="auto">{L(d).sub}</p>
            {L(d).symptoms?.[0] && (
                <p className="mt-1.5 text-[11px] font-bold text-slate-400 truncate" dir="auto">
                    {L(d).symptoms[0]}
                    {L(d).symptoms.length > 1 && (
                        <span className="text-[#38b6ff]"> · {t('{n} more', { n: L(d).symptoms.length - 1 })}</span>
                    )}
                </p>
            )}
            <span className="mt-2 inline-block max-w-full truncate px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-900/30 text-[10px] font-black text-[#38b6ff]">
                {t(d.specialty)}
            </span>
        </div>
    </button>
);

const CommonDiseases = ({ onFindDoctors, isRTL = false }) => {
    const { t, lang } = useT();
    const [showAll, setShowAll] = useState(false);
    const [query, setQuery] = useState('');
    const [system, setSystem] = useState('All');
    const [open, setOpen] = useState(null);

    const systems = useMemo(() => ['All', ...new Set(COMMON_DISEASES.map((d) => d.system))], []);
    // The disease in the chosen language (English / Urdu / Sindhi).
    const L = (d) => (lang === 'ur' || lang === 'sd') ? { ...d, ...d[lang], sub: d.name } : { ...d, sub: d.urdu };
    const systemLabel = (sys) => { const d = COMMON_DISEASES.find((x) => x.system === sys); return sys === 'All' ? t('All') : (d ? L(d).system : sys); };
    const q = query.trim().toLowerCase();
    const filtered = COMMON_DISEASES.filter((d) =>
        (system === 'All' || d.system === system) &&
        (!q || [d.name, d.urdu, d.specialty, ...d.symptoms, d.ur.name, d.sd.name, ...d.ur.symptoms, ...d.sd.symptoms]
            .some((s) => String(s).toLowerCase().includes(q))));
    // First view: exactly two lines of conditions (6 across on lg+ screens);
    // searching or "See all" shows every match.
    const isFiltering = Boolean(query.trim()) || system !== 'All';
    const visible = isFiltering || showAll ? filtered : filtered.slice(0, 12);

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
                    <h3 id="common-diseases-title" className="scroll-mt-32 text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none uppercase">
                        {t('Common')} <span className="text-[#38b6ff]">{t('Diseases')}</span>
                    </h3>
                    <p className="mt-2 text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium">
                        {t('Tap a condition to see its signs and find the right specialist.')}
                    </p>
                </div>
                {!isFiltering && (
                    <button
                        onClick={() => setShowAll((v) => !v)}
                        className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#38b6ff] text-white text-xs font-black uppercase tracking-widest hover:opacity-90"
                    >
                        {showAll ? t('Show fewer') : t('See all {n}', { n: COMMON_DISEASES.length })}
                    </button>
                )}
            </div>

            {/* Search + filters are always visible — finding a condition is one keystroke away */}
            <div className="space-y-3">
                <div className="relative max-w-xl">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('Search a disease or symptom (e.g. fever, cough)')}
                        aria-label={t('Search diseases')}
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
                            {systemLabel(s)}
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('Popular')}</span>
                    {POPULAR_SEARCHES.map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => { setQuery(s); setSystem('All'); }}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-black transition-colors ${
                                query === s
                                    ? 'bg-[#38b6ff] text-white'
                                    : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700 hover:border-[#38b6ff]/50 hover:text-[#38b6ff]'
                            }`}
                        >
                            {t(s)}
                        </button>
                    ))}
                </div>
            </div>

            {filtered.length === 0 ? (
                <p className="py-10 text-center text-sm font-bold text-slate-400">{t('No condition matches. Try another word.')}</p>
            ) : (
                <>
                    {/* Phone browsing: one swipe through every condition */}
                    {!showAll && !isFiltering && (
                        <div className="sm:hidden relative -mx-4 px-4">
                            <div
                                className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:thin]"
                                aria-label={t('Common diseases')}
                            >
                                {filtered.map((d) => (
                                    <DiseaseCard
                                        key={d.id}
                                        d={d}
                                        L={L}
                                        t={t}
                                        onOpen={setOpen}
                                        className="snap-start shrink-0 w-48"
                                    />
                                ))}
                            </div>
                            <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-slate-50 dark:from-slate-950 to-transparent" />
                        </div>
                    )}
                    {/* Larger screens: a full grid — 24 in the first view, every match when searching */}
                    <div className={`${!showAll && !isFiltering ? 'hidden sm:grid' : 'grid'} grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4`}>
                        {visible.map((d) => (
                            <DiseaseCard key={d.id} d={d} L={L} t={t} onOpen={setOpen} />
                        ))}
                    </div>
                </>
            )}

            {open && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-labelledby="disease-dialog-title">
                    <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <div className="relative h-48 sm:h-64 bg-slate-100">
                            <img src={diseaseImage(open)} alt={open.name} className="w-full h-full object-cover" />
                            <button onClick={() => setOpen(null)} aria-label={t('Close')} className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-slate-700 shadow">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-5">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{L(open).system}</p>
                                <h4 id="disease-dialog-title" className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{L(open).name}</h4>
                                <p className="text-base text-slate-500" dir="auto">{L(open).sub}</p>
                            </div>
                            <div>
                                <p className="font-black text-slate-900 dark:text-white mb-2">{t('Common signs')}</p>
                                <ul className="space-y-1.5">
                                    {L(open).symptoms.map((s) => (
                                        <li key={s} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-[#38b6ff] shrink-0" /> {s}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex gap-3">
                                <Stethoscope className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-black text-amber-800 dark:text-amber-300">{t('When to see a doctor')}</p>
                                    <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">{L(open).seeDoctor}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { const d = open; setOpen(null); onFindDoctors?.(d); }}
                                className="w-full py-4 rounded-2xl bg-[#38b6ff] text-white font-black uppercase tracking-widest text-sm hover:bg-sky-500 inline-flex items-center justify-center gap-2"
                            >
                                <Search className="w-4 h-4" /> {t('Find a {specialty} doctor', { specialty: t(open.specialty) })}
                            </button>
                            <p className="text-center text-xs text-slate-400">{t('General information only, not a diagnosis. In an emergency call 1122.')}</p>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default CommonDiseases;
