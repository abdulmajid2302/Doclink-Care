import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AlertCircle, ArrowUpCircle, BellRing, CheckCircle2, Clock, Hourglass, Loader2,
    LogIn, Megaphone, PlayCircle, RefreshCw, RotateCcw, Search, Stethoscope, Ticket,
    TimerReset, UserX, Users, Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import { getErrorMessage } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

/**
 * Live smart queue — one line for walk-ins and online bookings.
 *
 * Shared by the doctor (Live Queue page) and the clinic assistant. The
 * assistant checks patients in (they get a token), calls the next patient and
 * marks no-shows; the doctor starts and finishes consultations. Patients see
 * their own token and live wait on their phone. Everything refreshes in real
 * time over the socket, with a 30-second fallback poll.
 *
 * Props:
 *   role: 'doctor' | 'assistant'
 *   clinics: optional list of clinic names (multi-clinic doctors)
 */
const STATUS = {
    in_consultation: { label: 'With doctor', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
    called: { label: 'Called', chip: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
    waiting: { label: 'Waiting', chip: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-400' },
    done: { label: 'Done', chip: 'bg-slate-50 text-slate-500 border-slate-200', dot: 'bg-slate-400' },
    no_show: { label: 'No-show', chip: 'bg-rose-50 text-rose-600 border-rose-200', dot: 'bg-rose-400' },
    skipped: { label: 'Removed', chip: 'bg-slate-50 text-slate-400 border-slate-200', dot: 'bg-slate-300' },
};

const formatWait = (minutes) => {
    if (minutes === null || minutes === undefined) return '—';
    if (minutes <= 0) return 'Now';
    if (minutes < 60) return `~${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `~${h}h${m ? ` ${m}m` : ''}`;
};

const formatClock = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });
};

const StatTile = ({ icon: Icon, label, value, tone }) => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center gap-3 shadow-sm">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
            <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums leading-none">{value}</p>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1 truncate">{label}</p>
        </div>
    </div>
);

const LiveQueueBoard = ({ role = 'assistant', clinics = [] }) => {
    const { t } = useT();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [calling, setCalling] = useState(false);
    const [clinic, setClinic] = useState('');
    const [search, setSearch] = useState('');
    const [showFinished, setShowFinished] = useState(false);
    const lastLoad = useRef(0);

    const isAssistant = role === 'assistant';

    const load = useCallback(async ({ quiet = false } = {}) => {
        if (!quiet) setLoading(true);
        try {
            const qs = clinic ? `?clinicName=${encodeURIComponent(clinic)}` : '';
            const res = await api(`/api/clinic/queue${qs}`);
            setData(res.data);
            setError(null);
            lastLoad.current = Date.now();
        } catch (err) {
            setError(getErrorMessage(err, t('Could not load the queue.')));
        } finally {
            setLoading(false);
        }
    }, [clinic]);

    useEffect(() => {
        load();
    }, [load]);

    // Live updates: the server tells every screen watching this queue to refresh.
    useEffect(() => {
        const onUpdate = () => {
            // Collapse bursts of events into one fetch.
            if (Date.now() - lastLoad.current < 400) return;
            load({ quiet: true });
        };
        socket.on('queue:updated', onUpdate);
        const poll = setInterval(() => load({ quiet: true }), 30000);
        return () => {
            socket.off('queue:updated', onUpdate);
            clearInterval(poll);
        };
    }, [load]);

    const act = async (id, action, successText) => {
        setBusyId(id);
        try {
            await api(`/api/clinic/queue/${id}`, { method: 'PUT', body: { action } });
            if (successText) toast.success(successText);
            await load({ quiet: true });
        } catch (err) {
            toast.error(getErrorMessage(err, t('Could not update the queue.')));
        } finally {
            setBusyId(null);
        }
    };

    const checkIn = async (appointment) => {
        setBusyId(appointment._id);
        try {
            const res = await api(`/api/clinic/queue/${appointment._id}/check-in`, { method: 'POST' });
            toast.success(res.message || 'Checked in');
            await load({ quiet: true });
        } catch (err) {
            toast.error(getErrorMessage(err, t('Could not check the patient in.')));
        } finally {
            setBusyId(null);
        }
    };

    const confirmAndCheckIn = async (appointment) => {
        setBusyId(appointment._id);
        try {
            const path = isAssistant
                ? `/api/clinic/assistant/appointments/${appointment._id}/status`
                : `/api/doctor/appointments/${appointment._id}/status`;
            await api(path, { method: 'PUT', body: { status: 'confirmed' } });
            const res = await api(`/api/clinic/queue/${appointment._id}/check-in`, { method: 'POST' });
            toast.success(res.message || 'Confirmed and checked in');
            await load({ quiet: true });
        } catch (err) {
            toast.error(getErrorMessage(err, t('Could not check the patient in.')));
        } finally {
            setBusyId(null);
        }
    };

    const callNext = async () => {
        setCalling(true);
        try {
            const res = await api('/api/clinic/queue/call-next', {
                method: 'POST',
                body: clinic ? { clinicName: clinic } : {},
            });
            toast.success(res.message || 'Next patient called');
            await load({ quiet: true });
        } catch (err) {
            toast.error(getErrorMessage(err, t('Could not call the next patient.')));
        } finally {
            setCalling(false);
        }
    };

    const matches = useCallback((a) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
            (a.patientName || '').toLowerCase().includes(q) ||
            (a.patientPhone || '').includes(q) ||
            String(a.queue?.token || '') === q
        );
    }, [search]);

    const { active, finished, notCheckedIn } = useMemo(() => {
        const entries = data?.entries || [];
        return {
            active: entries.filter((e) => ['in_consultation', 'called', 'waiting'].includes(e.queue.status) && matches(e)),
            finished: entries.filter((e) => ['done', 'no_show', 'skipped'].includes(e.queue.status) && matches(e)),
            notCheckedIn: (data?.notCheckedIn || []).filter(matches),
        };
    }, [data, matches]);

    const stats = data?.stats;
    const serving = (data?.entries || []).find((e) => e.queue.status === 'in_consultation')
        || (data?.entries || []).find((e) => e.queue.status === 'called');

    if (loading && !data) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#38b6ff]" />
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{t('Loading live queue')}</p>
            </div>
        );
    }

    if (error && !data) {
        return (
            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800">
                <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
                <p className="font-black text-slate-900 dark:text-white">{t('Queue unavailable')}</p>
                <p className="text-sm text-slate-500 mt-1">{error}</p>
                <button onClick={() => load()} className="mt-5 px-5 py-2.5 rounded-xl bg-[#38b6ff] text-white text-xs font-black uppercase tracking-widest">
                    {t('Try again')}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Now serving + primary action */}
            <div className="relative overflow-hidden rounded-[2rem] bg-[#0f172a] text-white p-6 md:p-8 shadow-xl">
                <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#38b6ff]/20 blur-3xl pointer-events-none" />
                <div className="relative flex flex-col lg:flex-row lg:items-center gap-6">
                    <div className="flex items-center gap-5 flex-1 min-w-0">
                        <div className="w-24 h-24 md:w-28 md:h-28 rounded-3xl bg-white/10 border border-white/10 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#7ed957]">{t('Now serving')}</span>
                            <span className="text-4xl md:text-5xl font-black tabular-nums leading-none mt-1">
                                {stats?.nowServingToken ?? '—'}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                Live queue · {data?.date}
                                {data?.clinicName ? ` · ${data.clinicName}` : ''}
                            </p>
                            <h2 className="text-2xl md:text-3xl font-black tracking-tight truncate mt-1">
                                {serving ? serving.patientName : 'No one with the doctor'}
                            </h2>
                            <p className="text-sm text-slate-400 font-semibold mt-1">
                                {serving
                                    ? `${STATUS[serving.queue.status].label}${serving.queue.startedAt ? ` since ${formatClock(serving.queue.startedAt)}` : ''}`
                                    : `${stats?.waiting || 0} waiting · average ${stats?.averageConsultMinutes || 0} min per patient`}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                        <button
                            onClick={callNext}
                            disabled={calling || !stats?.waiting}
                            className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#38b6ff] hover:bg-[#2a9de6] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-[#38b6ff]/30 transition-all active:scale-95"
                        >
                            {calling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
                            Call next patient
                        </button>
                        <button
                            onClick={() => load()}
                            className="flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-black uppercase tracking-widest text-xs transition-all"
                            title={t('Refresh')}
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <StatTile icon={Hourglass} label="Waiting" value={stats?.waiting ?? 0} tone="bg-amber-50 text-amber-600" />
                <StatTile icon={Stethoscope} label="With doctor" value={(stats?.inConsultation ?? 0) + (stats?.called ?? 0)} tone="bg-emerald-50 text-emerald-600" />
                <StatTile icon={CheckCircle2} label="Seen today" value={stats?.done ?? 0} tone="bg-sky-50 text-sky-600" />
                <StatTile icon={LogIn} label="Not arrived" value={stats?.notCheckedIn ?? 0} tone="bg-violet-50 text-violet-600" />
                <StatTile icon={TimerReset} label="Clears in" value={formatWait(stats?.estimatedClearMinutes ?? 0)} tone="bg-slate-100 text-slate-600" />
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('Search name, phone or token')}
                        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold outline-none focus:border-[#38b6ff]"
                    />
                </div>
                {clinics.length > 1 && (
                    <select
                        value={clinic}
                        onChange={(e) => setClinic(e.target.value)}
                        className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-bold outline-none"
                    >
                        <option value="">{t('All clinics')}</option>
                        {clinics.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* The line */}
                <section className="xl:col-span-2 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Ticket className="w-4 h-4 text-[#38b6ff]" /> In the queue ({active.length})
                    </h3>
                    {active.length === 0 ? (
                        <div className="text-center py-14 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">{t('Queue is empty')}</p>
                            <p className="text-xs text-slate-400 mt-1">{t('Check patients in as they arrive to give them a token.')}</p>
                        </div>
                    ) : active.map((e) => {
                        const s = STATUS[e.queue.status];
                        const busy = busyId === e._id;
                        return (
                            <div
                                key={e._id}
                                className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border shadow-sm transition-all ${
                                    e.queue.status === 'in_consultation' ? 'border-emerald-300 ring-2 ring-emerald-100' :
                                    e.queue.status === 'called' ? 'border-sky-300 ring-2 ring-sky-100' : 'border-slate-100 dark:border-slate-800'
                                }`}
                            >
                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                    <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center shrink-0">
                                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">{t('Token')}</span>
                                        <span className="text-xl font-black tabular-nums text-slate-900 dark:text-white leading-none">{e.queue.token}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-black text-slate-900 dark:text-white truncate">{e.patientName}</p>
                                            {e.queue.priority > 0 && (
                                                <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                                                    <Zap className="w-3 h-3" /> {t('Urgent')}
                                                </span>
                                            )}
                                            {e.bookedVia === 'patient' && (
                                                <span className="text-[9px] font-black uppercase tracking-widest text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">{t('Online')}</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 font-semibold mt-0.5 truncate">
                                            {[e.patientPhone, e.preferredTime && `Booked ${e.preferredTime}`, `In ${formatClock(e.queue.checkedInAt)}`]
                                                .filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                                    <span className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border ${s.chip}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} /> {s.label}
                                    </span>
                                    {e.queue.status === 'waiting' && (
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                                            #{e.queue.position} · {formatWait(e.queue.estimatedWaitMinutes)}
                                        </span>
                                    )}
                                    {busy ? (
                                        <Loader2 className="w-5 h-5 animate-spin text-[#38b6ff]" />
                                    ) : (
                                        <>
                                            {['waiting', 'called'].includes(e.queue.status) && (
                                                <QueueButton icon={PlayCircle} label="Start" tone="emerald" onClick={() => act(e._id, 'start', `Token ${e.queue.token} is with the doctor`)} />
                                            )}
                                            {e.queue.status === 'in_consultation' && (
                                                <QueueButton icon={CheckCircle2} label="Finish" tone="sky" onClick={() => act(e._id, 'finish', `Token ${e.queue.token} finished`)} />
                                            )}
                                            {e.queue.status === 'waiting' && (
                                                <QueueButton
                                                    icon={ArrowUpCircle}
                                                    label={e.queue.priority > 0 ? 'Normal' : 'Urgent'}
                                                    tone="rose"
                                                    onClick={() => act(e._id, e.queue.priority > 0 ? 'normal' : 'urgent')}
                                                />
                                            )}
                                            {['waiting', 'called'].includes(e.queue.status) && (
                                                <QueueButton icon={UserX} label="No-show" tone="slate" onClick={() => act(e._id, 'no_show', `Token ${e.queue.token} marked no-show`)} />
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {finished.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setShowFinished((v) => !v)}
                                className="text-xs font-black uppercase tracking-widest text-slate-500 hover:text-[#38b6ff]"
                            >
                                {showFinished ? 'Hide' : 'Show'} finished ({finished.length})
                            </button>
                            {showFinished && (
                                <div className="mt-3 space-y-2">
                                    {finished.map((e) => (
                                        <div key={e._id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                                            <span className="w-10 text-center text-sm font-black tabular-nums text-slate-500">{e.queue.token}</span>
                                            <span className="flex-1 text-sm font-bold text-slate-600 dark:text-slate-300 truncate">{e.patientName}</span>
                                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${STATUS[e.queue.status].chip}`}>
                                                {STATUS[e.queue.status].label}
                                            </span>
                                            {['no_show', 'skipped'].includes(e.queue.status) && (
                                                <button
                                                    onClick={() => act(e._id, 'requeue', `Token ${e.queue.token} back in the queue`)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#38b6ff] hover:bg-white"
                                                    title={t('Put back in the queue')}
                                                >
                                                    <RotateCcw className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {/* Booked today but not here yet */}
                <section className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-violet-500" /> Booked, not arrived ({notCheckedIn.length})
                    </h3>
                    {notCheckedIn.length === 0 ? (
                        <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800">
                            <p className="text-xs font-bold text-slate-400">{t('Everyone booked for today has arrived.')}</p>
                        </div>
                    ) : notCheckedIn.map((a) => (
                        <div key={a._id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-black text-slate-900 dark:text-white truncate">{a.patientName}</p>
                                    <p className="text-xs text-slate-500 font-semibold mt-0.5">
                                        {[a.preferredTime, a.patientPhone].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${
                                    a.status === 'pending' ? 'bg-amber-50 text-amber-600' : 'bg-sky-50 text-sky-600'
                                }`}>
                                    {a.status}
                                </span>
                            </div>
                            <button
                                disabled={busyId === a._id}
                                onClick={() => (a.status === 'pending' ? confirmAndCheckIn(a) : checkIn(a))}
                                className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0f172a] hover:bg-slate-800 disabled:opacity-50 text-white text-[10px] font-black uppercase tracking-widest transition-all"
                            >
                                {busyId === a._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellRing className="w-3.5 h-3.5" />}
                                {a.status === 'pending' ? 'Confirm & check in' : 'Arrived — give token'}
                            </button>
                        </div>
                    ))}
                </section>
            </div>
        </div>
    );
};

const TONES = {
    emerald: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    sky: 'bg-[#38b6ff] hover:bg-[#2a9de6] text-white',
    rose: 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200',
    slate: 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const QueueButton = ({ icon: Icon, label, tone, onClick }) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 ${TONES[tone]}`}
    >
        <Icon className="w-3.5 h-3.5" /> {label}
    </button>
);

export default LiveQueueBoard;
