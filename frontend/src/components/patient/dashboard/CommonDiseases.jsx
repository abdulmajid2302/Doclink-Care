import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search, Stethoscope, X } from 'lucide-react';
import { COMMON_DISEASES, diseaseImage } from '../../../data/commonDiseases';
import { useT } from '../../../i18n/useT';

// One-tap searches for the most common reasons people look things up.
const POPULAR_SEARCHES = ['fever', 'cough', 'headache', 'blood pressure'];

/**
 * Simple, calm "Common Diseases" browser for patients.
 * Tap any card to view common signs, when to see a doctor, and jump straight
 * to the right specialist. General information only — never a diagnosis.
 */
const DiseaseCard = ({ d, L, t, onOpen, className = '' }) => (
    <button
        type="button"
        onClick={() => onOpen(d)}
        className={`group text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-lg hover:border-[#9bd86e] dark:hover:border-[#7ed957] transition-all duration-500 flex flex-col ${className}`}
    >
            <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                <img
                    src={diseaseImage(d)}
                    alt={d.name}
                    loading="lazy"
                    decoding="async"
                    width={440}
                    height={275}
                    className="w-full h-full object-cover will-change-transform transition-transform duration-[1100ms] ease-out group-hover:scale-[1.08]"
                />
            </div>
                    <div className="p-3.5 flex flex-col flex-1">
                        <p className="font-bold text-sm text-slate-800 dark:text-white leading-snug line-clamp-1">
                            {L(d).name}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-400 truncate mt-0.5" dir="auto">
                            {L(d).sub}
                        </p>
                        {L(d).symptoms?.[0] && (
                            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 truncate" dir="auto">
                                {L(d).symptoms[0]}
                            </p>
                        )}
                        <div className="mt-auto pt-2.5">
                            <span className="inline-block max-w-full truncate px-2.5 py-0.5 rounded-full bg-[#ebf8dc] dark:bg-[#7ed957]/15 border border-[#cce9b5] dark:border-[#7ed957]/30 text-[10px] font-bold text-[#4e9e2f] dark:text-[#7ed957]">
                                {t(d.specialty)}
                            </span>
                        </div>
                    </div>
                </button>
                );

                const CommonDiseases = ({onFindDoctors, isRTL = false}) => {
    const {t, lang} = useT();
                const [showAll, setShowAll] = useState(false);
                const [query, setQuery] = useState('');
                const [system, setSystem] = useState('All');
                const [open, setOpen] = useState(null);

    const systems = useMemo(() => ['All', ...new Set(COMMON_DISEASES.map((d) => d.system))], []);
    const L = (d) =>
                lang === 'ur' || lang === 'sd'
                ? {...d, ...d[lang], sub: d.name }
                : {...d, sub: d.urdu };

    const systemLabel = (sys) => {
        if (sys === 'All') return t('All');
        const match = COMMON_DISEASES.find((x) => x.system === sys);
                return match ? L(match).system : sys;
    };

                const q = query.trim().toLowerCase();
                const filtered = useMemo(
        () =>
                COMMON_DISEASES.filter(
                (d) =>
                (system === 'All' || d.system === system) &&
                (!q ||
                [
                d.name,
                d.urdu,
                d.specialty,
                d.system,
                ...(d.symptoms || []),
                d.ur?.name,
                d.sd?.name,
                ...(d.ur?.symptoms || []),
                ...(d.sd?.symptoms || []),
                ]
                .filter(Boolean)
                            .some((s) => String(s).toLowerCase().includes(q)))
                ),
                [system, q]
                );

                const isFiltering = Boolean(q) || system !== 'All';
                const visible = isFiltering || showAll ? filtered : filtered.slice(0, 8);

    const clearFilters = () => {
                    setQuery('');
                setSystem('All');
    };

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setOpen(null);
        };
                window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

                return (
                <section className="space-y-4" dir={isRTL ? 'rtl' : 'ltr'} aria-labelledby="common-diseases-title">
                    {/* Simple, calm header */}
                    <div className={`flex flex-wrap items-end justify-between gap-3 ${isRTL ? 'text-right' : ''}`}>
                        <div>
                            <h3
                                id="common-diseases-title"
                                className="scroll-mt-32 text-xl sm:text-2xl font-black text-slate-800 dark:text-white tracking-tight"
                            >
                                {t('Common')} <span className="text-[#4e9e2f] dark:text-[#7ed957]">{t('Diseases')}</span>
                            </h3>
                            <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                {t('Tap a condition to see its signs and find the right specialist.')}
                            </p>
                        </div>

                        {isFiltering ? (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
                            >
                                <X className="w-3.5 h-3.5" />
                                {t('Clear')}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowAll((v) => !v)}
                                className="px-4 py-2 rounded-xl bg-[#ebf8dc] hover:bg-[#d1eea9] dark:bg-[#7ed957]/15 border border-[#b8e392] dark:border-[#7ed957]/40 text-[#2c5e19] dark:text-[#7ed957] text-xs font-bold transition-colors"
                            >
                                {showAll ? t('Show fewer') : t('See all {n}', { n: COMMON_DISEASES.length })}
                            </button>
                        )}
                    </div>

                    {/* Clean search + quick chips */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 space-y-3 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder={t('Search a disease or symptom (e.g. fever, cough)')}
                                    aria-label={t('Search diseases')}
                                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm text-slate-800 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#7ed957] transition-colors"
                                />
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery('')}
                                        aria-label={t('Clear')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition-colors"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                {POPULAR_SEARCHES.map((s) => {
                                    const active = query.trim().toLowerCase() === s;
                                    return (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => {
                                                setQuery(active ? '' : s);
                                                setSystem('All');
                                            }}
                                            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${active
                                                    ? 'bg-[#dff4c5] border-[#9bd86e] text-[#2c5e19]'
                                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#9bd86e] hover:text-[#4e9e2f]'
                                                }`}
                                        >
                                            {t(s)}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Simple body-system filter row */}
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                            {systems.map((s) => {
                                const active = system === s;
                                return (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => setSystem(s)}
                                        className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${active
                                                ? 'bg-slate-800 dark:bg-[#38b6ff] text-white border-slate-800 dark:border-[#38b6ff]'
                                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 hover:text-slate-700'
                                            }`}
                                    >
                                        {systemLabel(s)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Results */}
                    {filtered.length === 0 ? (
                        <div className="py-10 px-4 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                                {t('No condition matches. Try another word.')}
                            </p>
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-3 px-4 py-2 rounded-xl bg-[#ebf8dc] border border-[#b8e392] text-[#2c5e19] text-xs font-bold hover:bg-[#d1eea9] transition-colors"
                            >
                                {t('Show all')}
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Phone: smooth horizontal swipe */}
                            {!showAll && !isFiltering && (
                                <div className="sm:hidden relative -mx-4 px-4">
                                    <div
                                        className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none]"
                                        aria-label={t('Common diseases')}
                                    >
                                        {filtered.map((d) => (
                                            <DiseaseCard
                                                key={d.id}
                                                d={d}
                                                L={L}
                                                t={t}
                                                onOpen={setOpen}
                                                className="snap-start shrink-0 w-52"
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Tablet / Desktop: balanced 4-column grid (8 cards by default, all when expanded/filtered) */}
                            <div
                                className={`${!showAll && !isFiltering ? 'hidden sm:grid' : 'grid'
                        } grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4`}
                    >
                            {visible.map((d) => (
                                <DiseaseCard key={d.id} d={d} L={L} t={t} onOpen={setOpen} />
                            ))}
                        </div>
                </>
            )}

                {/* Simple, compact detail popup */}
                {open && (
                    <div
                        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4"
                        onClick={() => setOpen(null)}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="disease-dialog-title"
                    >
                        <div
                            className="w-full sm:max-w-md max-h-[88vh] flex flex-col overflow-hidden bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="relative h-40 sm:h-44 bg-slate-100 dark:bg-slate-800 shrink-0">
                                <img src={diseaseImage(open)} alt={open.name} className="w-full h-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => setOpen(null)}
                                    aria-label={t('Close')}
                                    className="absolute top-3 right-3 p-2 rounded-full bg-white/95 text-slate-700 shadow-sm hover:bg-white transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 space-y-4">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#4e9e2f]">
                                        {L(open).system}
                                    </p>
                                    <h4 id="disease-dialog-title" className="text-xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                                        {L(open).name}
                                    </h4>
                                    <p className="text-sm text-slate-500 dark:text-slate-400" dir="auto">
                                        {L(open).sub}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                                        {t('Common signs')}
                                    </p>
                                    <ul className="space-y-1.5">
                                        {L(open).symptoms.map((s) => (
                                            <li key={s} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                                                <CheckCircle2 className="w-4 h-4 text-[#7ed957] shrink-0 mt-0.5" />
                                                <span>{s}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-900/20 border border-amber-200/80 dark:border-amber-800 p-3.5 flex gap-2.5">
                                    <Stethoscope className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                                            {t('When to see a doctor')}
                                        </p>
                                        <p className="text-xs text-amber-900/90 dark:text-amber-200 leading-relaxed mt-0.5">
                                            {L(open).seeDoctor}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="shrink-0 p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const d = open;
                                        setOpen(null);
                                        onFindDoctors?.(d);
                                    }}
                                    className="w-full py-3 rounded-xl bg-[#dff4c5] hover:bg-[#d1eea9] border border-[#9bd86e] text-[#2c5e19] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                                >
                                    <Search className="w-4 h-4" />
                                    {t('Find a {specialty} doctor', { specialty: t(open.specialty) })}
                                </button>
                                <p className="text-center text-[11px] text-slate-400">
                                    {t('General information only, not a diagnosis. In an emergency call 1122.')}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </section>
            );
};

            export default CommonDiseases;
