import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    AlertTriangle, ArrowLeft, Loader2, MessageSquare, Search, ShieldCheck, Star, Stethoscope, Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import { getErrorMessage } from '../../utils/toastMessages';
import DoctorAvatar from '../../components/doctor/DoctorAvatar';
import PatientChatDrawer from '../../components/patient/PatientChatDrawer';
import LanguageSelector from '../../components/common/LanguageSelector';
import { useT } from '../../i18n/useT';

const doctorName = (name = '') => `Dr. ${String(name).replace(/^(Dr\.?\s*|Doctor\s+)+/i, '').trim()}`;

/**
 * Chat with a Doctor — a page of its own.
 *
 * Left: every verified doctor (search by name, specialty or city, filter by
 * specialty) and the patient's existing conversations. Pick one to open the
 * private 1:1 chat on the right (full screen on a phone). Doctors only ever
 * see the patient's age and gender.
 */
const PatientChatPage = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const location = useLocation();
    const params = new URLSearchParams(location.search);

    const [tab, setTab] = useState(params.get('thread') ? 'chats' : 'doctors');
    const [doctors, setDoctors] = useState([]);
    const [threads, setThreads] = useState([]);
    const [loadingDoctors, setLoadingDoctors] = useState(true);
    const [loadingThreads, setLoadingThreads] = useState(true);
    const [doctorsError, setDoctorsError] = useState(null);
    const [search, setSearch] = useState('');
    const [specialty, setSpecialty] = useState('all');
    // The open conversation: { doctorId } for a new/any chat, { threadId } for an existing one.
    const [active, setActive] = useState(() => {
        if (params.get('doctor')) return { doctorId: params.get('doctor') };
        if (params.get('thread')) return { threadId: params.get('thread') };
        return null;
    });

    const loadDoctors = useCallback(async () => {
        setLoadingDoctors(true);
        try {
            const res = await api('/api/doctor/approved');
            setDoctors(Array.isArray(res?.data) ? res.data : []);
            setDoctorsError(null);
        } catch (err) {
            setDoctorsError(getErrorMessage(err, t('Could not load doctors.')));
        } finally {
            setLoadingDoctors(false);
        }
    }, []);

    const loadThreads = useCallback(async () => {
        try {
            const res = await api('/api/patient/chats');
            setThreads(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error(getErrorMessage(err, t('Could not load your chats.')));
        } finally {
            setLoadingThreads(false);
        }
    }, []);

    useEffect(() => {
        loadDoctors();
        loadThreads();
    }, [loadDoctors, loadThreads]);

    useEffect(() => {
        const refresh = () => loadThreads();
        socket.on('chat:message', refresh);
        socket.on('chat:threadUpdated', refresh);
        socket.on('chat:closed', refresh);
        return () => {
            socket.off('chat:message', refresh);
            socket.off('chat:threadUpdated', refresh);
            socket.off('chat:closed', refresh);
        };
    }, [loadThreads]);

    const specialties = useMemo(() => {
        const set = new Set(doctors.map((d) => d.specialization || d.specialty).filter(Boolean));
        return ['all', ...[...set].sort((a, b) => a.localeCompare(b))];
    }, [doctors]);

    const filteredDoctors = useMemo(() => {
        const q = search.trim().toLowerCase();
        return doctors.filter((d) => {
            const spec = d.specialization || d.specialty || '';
            if (specialty !== 'all' && spec !== specialty) return false;
            if (!q) return true;
            return [d.name, spec, d.city, d.clinicName].some((v) => String(v || '').toLowerCase().includes(q));
        });
    }, [doctors, search, specialty]);

    const threadByDoctor = useMemo(() => {
        const map = new Map();
        for (const t of threads) if (t.doctor?.id || t.doctor?._id) map.set(String(t.doctor.id || t.doctor._id), t);
        return map;
    }, [threads]);

    const unreadTotal = threads.reduce((sum, t) => sum + (t.unreadCount || 0), 0);

    const openDoctor = (doctor) => {
        const id = String(doctor._id || doctor.id);
        const existing = threadByDoctor.get(id);
        setActive(existing ? { threadId: existing.threadId } : { doctorId: id });
        navigate(existing ? `/patient/chat?thread=${existing.threadId}` : `/patient/chat?doctor=${id}`, { replace: true });
    };

    const openThread = (thread) => {
        setActive({ threadId: thread.threadId });
        navigate(`/patient/chat?thread=${thread.threadId}`, { replace: true });
    };

    const closeChat = () => {
        setActive(null);
        navigate('/patient/chat', { replace: true });
        loadThreads();
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            {/* Header */}
            <header className="sticky top-14 sm:top-16 lg:top-0 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-100 dark:border-slate-800">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-3">
                    <button
                        onClick={() => navigate('/patient')}
                        className="p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                        aria-label={t('Back to home')}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight uppercase leading-tight">{t('Chat with a Doctor')}</h1>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> {t("Identity hidden · only age & gender shared")}
                        </p>
                    </div>
                    <div className="ml-auto shrink-0">
                        <LanguageSelector />
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-5">
                {/* Directory + conversations (hidden on phones while a chat is open) */}
                <aside className={`${active ? 'hidden lg:flex' : 'flex'} flex-col gap-4 min-h-0`}>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                        {[
                            { key: 'doctors', label: 'Find a doctor', icon: Stethoscope },
                            { key: 'chats', label: `My chats${unreadTotal ? ` (${unreadTotal})` : ''}`, icon: MessageSquare },
                        ].map(({ key, label, icon: Icon }) => (
                            <button
                                key={key}
                                onClick={() => setTab(key)}
                                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                                    tab === key ? 'bg-[#38b6ff] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                <Icon className="w-4 h-4" /> {label}
                            </button>
                        ))}
                    </div>

                    {tab === 'doctors' ? (
                        <>
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                <input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t('Search name, specialty or city')}
                                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold outline-none focus:border-[#38b6ff]"
                                />
                            </div>
                            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                                {specialties.map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => setSpecialty(s)}
                                        className={`shrink-0 px-3.5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${
                                            specialty === s
                                                ? 'bg-slate-900 text-white border-slate-900'
                                                : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'
                                        }`}
                                    >
                                        {s === 'all' ? 'All specialties' : s}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-2.5 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto pr-1">
                                {loadingDoctors ? (
                                    <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                                ) : doctorsError ? (
                                    <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100">
                                        <AlertTriangle className="w-7 h-7 text-rose-500 mx-auto mb-2" />
                                        <p className="text-sm text-slate-500">{doctorsError}</p>
                                        <button onClick={loadDoctors} className="mt-3 text-xs font-black uppercase tracking-widest text-[#38b6ff]">{t('Try again')}</button>
                                    </div>
                                ) : filteredDoctors.length === 0 ? (
                                    <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200">
                                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">{t('No doctors found')}</p>
                                    </div>
                                ) : filteredDoctors.map((d) => {
                                    const id = String(d._id || d.id);
                                    const existing = threadByDoctor.get(id);
                                    const selected = active?.doctorId === id || (existing && active?.threadId === existing.threadId);
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => openDoctor(d)}
                                            className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all bg-white dark:bg-slate-900 ${
                                                selected ? 'border-[#38b6ff] ring-2 ring-[#38b6ff]/20' : 'border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/40'
                                            }`}
                                        >
                                            <DoctorAvatar doctor={d} size="md" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-black text-slate-900 dark:text-white truncate">{doctorName(d.name)}</p>
                                                <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wide truncate">{d.specialization || d.specialty}</p>
                                                <p className="text-[10px] font-semibold text-slate-400 truncate flex items-center gap-1.5">
                                                    {d.city}
                                                    {Number(d.rating) > 0 && (
                                                        <span className="flex items-center gap-0.5 text-amber-500"><Star className="w-3 h-3 fill-amber-500" />{Number(d.rating).toFixed(1)}</span>
                                                    )}
                                                </p>
                                            </div>
                                            <span className={`shrink-0 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                                                existing ? 'bg-slate-100 text-slate-600' : 'bg-[#38b6ff] text-white'
                                            }`}>
                                                {existing ? (existing.unreadCount ? `${existing.unreadCount} new` : 'Open') : 'Chat'}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="space-y-2.5 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto pr-1">
                            {loadingThreads ? (
                                <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                            ) : threads.length === 0 ? (
                                <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200">
                                    <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                    <p className="text-sm font-black text-slate-400 uppercase tracking-widest">{t('No chats yet')}</p>
                                    <button onClick={() => setTab('doctors')} className="mt-3 text-xs font-black uppercase tracking-widest text-[#38b6ff]">{t('Find a doctor')}</button>
                                </div>
                            ) : threads.map((t) => (
                                <button
                                    key={t.threadId}
                                    onClick={() => openThread(t)}
                                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left bg-white dark:bg-slate-900 transition-all ${
                                        active?.threadId === t.threadId ? 'border-[#38b6ff] ring-2 ring-[#38b6ff]/20' : 'border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/40'
                                    }`}
                                >
                                    <DoctorAvatar doctor={t.doctor} size="md" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-black text-slate-900 dark:text-white truncate">{doctorName(t.doctor?.name)}</p>
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {t.lastMessageAt ? new Date(t.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                            </span>
                                        </div>
                                        <p className={`text-xs truncate ${t.unreadCount ? 'font-bold text-slate-700 dark:text-slate-200' : 'text-slate-400'}`}>
                                            {t.status === 'closed' ? 'Chat closed · ' : ''}{t.lastMessagePreview || 'No messages yet'}
                                        </p>
                                    </div>
                                    {t.unreadCount > 0 && (
                                        <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-[#38b6ff] text-white text-[10px] font-black flex items-center justify-center">{t.unreadCount}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </aside>

                {/* Conversation */}
                <section className={`${active ? 'block' : 'hidden lg:block'} h-[calc(100vh-110px)] lg:h-[calc(100vh-120px)]`}>
                    {active ? (
                        <PatientChatDrawer
                            key={active.threadId || active.doctorId}
                            embedded
                            isOpen
                            onClose={closeChat}
                            doctorId={active.doctorId}
                            initialThreadId={active.threadId}
                        />
                    ) : (
                        <div className="h-full rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 flex flex-col items-center justify-center text-center px-8">
                            <div className="w-16 h-16 rounded-3xl bg-[#38b6ff]/10 flex items-center justify-center mb-4">
                                <MessageSquare className="w-8 h-8 text-[#38b6ff]" />
                            </div>
                            <p className="text-lg font-black text-slate-900 dark:text-white">{t('Choose a doctor to start')}</p>
                            <p className="text-sm text-slate-500 mt-1 max-w-sm">
                                {t('Pick any verified doctor from the list. Your messages are private and the doctor sees only your age and gender.')}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default PatientChatPage;
