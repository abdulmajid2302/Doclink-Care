import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    Brain,
    Search,
    RefreshCw,
    MessageSquare,
    HelpCircle,
    Stethoscope,
    ChevronRight,
    Sparkles,
    User,
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

/**
 * Clinical Memory — natural-language search over the doctor's own past
 * cases: consultation diagnoses & prescriptions, chat medical replies and
 * question-board answers.
 */

const KIND_META = {
    encounter: { Icon: Stethoscope, label: 'Encounter', chip: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30', route: '/doctor/appointments' },
    chat: { Icon: MessageSquare, label: 'Chat', chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20', route: '/doctor/chats' },
    answer: { Icon: HelpCircle, label: 'Answer', chip: 'bg-amber-50 text-amber-600 border-amber-200', route: '/doctor/questions' },
};

const EXAMPLES = ['chest pain', 'diabetes hypertension', 'dengue platelet', 'appendicitis'];

const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatDate = (d, lang = 'en') => {
    if (!d) return '';
    try {
        return new Date(d).toLocaleDateString(lang === 'en' ? 'en-PK' : lang, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return String(d).slice(0, 10);
    }
};

/** Wrap matched terms in <mark> without ever using dangerouslySetInnerHTML. */
const Highlighted = ({ text, terms }) => {
    if (!text) return null;
    if (!terms?.length) return <>{text}</>;
    const pattern = terms.map(escapeRx).join('|');
    const parts = String(text).split(new RegExp(`(${pattern})`, 'gi'));
    const isMatch = new RegExp(`^(?:${pattern})$`, 'i');
    return (
        <>
            {parts.map((part, i) =>
                isMatch.test(part) ? (
                    <mark key={i} className="bg-[#7ed957]/30 text-inherit rounded px-0.5">
                        {part}
                    </mark>
                ) : (
                    <span key={i}>{part}</span>
                )
            )}
        </>
    );
};

const DoctorMemory = () => {
    const { t, lang, isRTL } = useT();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(null);
    const [query, setQuery] = useState('');
    const [submitted, setSubmitted] = useState('');
    const [results, setResults] = useState([]);
    const [terms, setTerms] = useState([]);
    const [counts, setCounts] = useState({ encounters: 0, chats: 0, answers: 0 });
    const [mode, setMode] = useState('recent');
    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);

    const runSearch = async (q) => {
        setSearching(true);
        try {
            const qs = q ? `?q=${encodeURIComponent(q)}` : '';
            const res = await api(`/api/doctor/case-search${qs}`);
            if (res.success) {
                setResults(res.data?.results || []);
                setTerms(res.data?.terms || []);
                setCounts(res.data?.counts || {});
                setMode(res.data?.mode || 'search');
                setSubmitted(q);
            }
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not search your case history.'));
        } finally {
            setLoading(false);
            setSearching(false);
        }
    };

    useEffect(() => {
        runSearch('');
        api('/api/doctor/profile')
            .then((res) => setDoctor(res?.data || res?.profile || res?.doctor || null))
            .catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onSubmit = (e) => {
        e.preventDefault();
        runSearch(query.trim());
    };

    const openResult = (r) => {
        const meta = KIND_META[r.kind] || KIND_META.encounter;
        navigate(meta.route);
    };

    return (
        <DoctorDashboardLayout
            activePage="memory"
            doctor={doctor || { name: '...' }}
            onNavigate={(page) => {
                if (page === 'memory') navigate('/doctor/memory');
            }}
        >
            <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
                {/* Header */}
                <div className="relative overflow-hidden rounded-[1.75rem] bg-[#38b6ff] text-white p-6 sm:p-8">
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
                                <Brain className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">
                                    {t('Clinical Memory')}
                                </h1>
                                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70 mt-1.5">
                                    {t('Search your past cases in plain language')}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                                <p className="text-lg font-black leading-none">
                                    {counts.encounters + counts.chats + counts.answers || 0}
                                </p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">
                                    {mode === 'recent' ? t('Recent cases') : t('Matches')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => runSearch(submitted)}
                                disabled={searching}
                                className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all disabled:opacity-60"
                            >
                                <RefreshCw className={`w-4 h-4 ${searching ? 'animate-spin' : ''}`} /> {t('Refresh')}
                            </button>
                        </div>
                    </div>
                    <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 blur-2xl rounded-full" />
                    <div className="absolute -bottom-20 -left-10 w-56 h-56 bg-[#7ed957]/25 blur-2xl rounded-full" />
                </div>

                {/* Search */}
                <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
                    <div className="relative">
                        <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" style={{ width: 18, height: 18 }} />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('Describe the case — e.g. "young patient with chest pain and troponin rise"')}
                            className="w-full pl-11 pr-28 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] focus:bg-white transition-all"
                            maxLength={300}
                        />
                        <button
                            type="submit"
                            disabled={searching}
                            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2a9de6] disabled:opacity-60 text-white text-[10px] font-black uppercase tracking-widest shadow-md shadow-blue-500/25 active:scale-95 transition-all"
                        >
                            {searching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                            {t('Search')}
                        </button>
                    </div>
                    <div className="flex items-center gap-2 mt-3 overflow-x-auto no-scrollbar">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 shrink-0">
                            {t('Try')}
                        </span>
                        {EXAMPLES.map((ex) => (
                            <button
                                key={ex}
                                type="button"
                                onClick={() => {
                                    setQuery(ex);
                                    runSearch(ex);
                                }}
                                className="shrink-0 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-[#7ed957]/10 text-[#4e9e2f] border border-[#7ed957]/30 hover:bg-[#7ed957]/20 transition-all"
                            >
                                {ex}
                            </button>
                        ))}
                    </div>
                </form>

                {/* Results header */}
                {!loading && (
                    <div className="flex items-center gap-2 px-1">
                        <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            {mode === 'recent'
                                ? t('Your recent case history')
                                : t('{n} matches for “{q}”').replace('{n}', results.length).replace('{q}', submitted)}
                        </h2>
                        <span className="flex-1 h-px bg-slate-100" />
                        {terms.length > 0 && (
                            <span className="text-[9px] font-bold text-slate-400">
                                {t('Terms')}: {terms.join(', ')}
                            </span>
                        )}
                    </div>
                )}

                {/* Results */}
                {loading || searching ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-100 animate-pulse" />
                        ))}
                    </div>
                ) : results.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#38b6ff]/10 text-[#1a8fd4] flex items-center justify-center mx-auto mb-4">
                            <Brain className="w-7 h-7" />
                        </div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">{t('Nothing matched')}</h3>
                        <p className="text-xs font-bold text-slate-400 mt-2 max-w-md mx-auto">
                            {t('Try fewer words, a diagnosis name, a medicine, or a symptom — e.g. "dengue", "metformin", "chest pain".')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {results.map((r) => {
                            const meta = KIND_META[r.kind] || KIND_META.encounter;
                            const Icon = meta.Icon;
                            return (
                                <button
                                    key={`${r.kind}-${r.refId}-${r.date}`}
                                    type="button"
                                    onClick={() => openResult(r)}
                                    className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:shadow-md hover:border-slate-300 transition-all group"
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.chip}`}>
                                            <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${meta.chip}`}>
                                                    {t(meta.label)}
                                                </span>
                                                {r.patientName && (
                                                    <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                                        <User className="w-2.5 h-2.5" /> {r.patientName}
                                                    </span>
                                                )}
                                                <span className="text-[9px] font-bold text-slate-400 ml-auto shrink-0">
                                                    {formatDate(r.date, lang)}
                                                </span>
                                            </div>
                                            <p className="text-sm font-black text-slate-800 mt-1.5 leading-snug">
                                                <Highlighted text={r.title} terms={r.matchedTerms} />
                                            </p>
                                            {r.snippet && (
                                                <p className="text-xs font-bold text-slate-500 mt-1 line-clamp-2">
                                                    <Highlighted text={r.snippet} terms={r.matchedTerms} />
                                                </p>
                                            )}
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#38b6ff] group-hover:translate-x-0.5 transition-all shrink-0" />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorMemory;
