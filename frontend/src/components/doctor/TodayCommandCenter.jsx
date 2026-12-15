import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    AlertTriangle, Check, ChevronRight, CircleHelp, Clock, Inbox, ListOrdered, Loader2, MessageCircle, X
} from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';

const translations = {
    en: {
        title: "Today at a glance",
        liveQueue: "Live Queue",
        nowServing: "Now serving",
        waiting: "waiting",
        seen: "seen",
        minLeft: "min left",
        nobody: "Nobody waiting right now",
        notArrived: "booked, not arrived yet",
        openQueue: "Open live queue",
        requests: "Waiting for your decision",
        noRequests: "No requests waiting. You're all caught up.",
        accept: "Accept",
        decline: "Decline",
        reasonPh: "Reason for the patient (optional)",
        confirmDecline: "Decline request",
        keep: "Keep",
        schedule: "Today's schedule",
        noSchedule: "No confirmed visits today.",
        urgent: "Urgent",
        clinicBooking: "Clinic booking",
        inbox: "Inbox",
        unreadChats: "Unread chat messages",
        openQuestions: "Open patient questions",
        openInbox: "Open full inbox",
        viewAll: "View all",
        accepted: "Appointment confirmed",
        declined: "Request declined",
    },
    ur: {
        title: "آج کا خلاصہ",
        liveQueue: "لائیو قطار",
        nowServing: "اب باری",
        waiting: "انتظار میں",
        seen: "دیکھے گئے",
        minLeft: "منٹ باقی",
        nobody: "ابھی کوئی انتظار میں نہیں",
        notArrived: "بک ہیں، ابھی نہیں پہنچے",
        openQueue: "لائیو قطار کھولیں",
        requests: "آپ کے فیصلے کے منتظر",
        noRequests: "کوئی درخواست باقی نہیں۔",
        accept: "قبول کریں",
        decline: "مسترد کریں",
        reasonPh: "مریض کے لیے وجہ (اختیاری)",
        confirmDecline: "درخواست مسترد کریں",
        keep: "رہنے دیں",
        schedule: "آج کا شیڈول",
        noSchedule: "آج کوئی تصدیق شدہ ملاقات نہیں۔",
        urgent: "فوری",
        clinicBooking: "کلینک بکنگ",
        inbox: "ان باکس",
        unreadChats: "نہ پڑھے گئے پیغامات",
        openQuestions: "مریضوں کے کھلے سوالات",
        openInbox: "مکمل ان باکس کھولیں",
        viewAll: "سب دیکھیں",
        accepted: "ملاقات کی تصدیق ہو گئی",
        declined: "درخواست مسترد کر دی گئی",
    },
    sd: {
        title: "اڄ جو خلاصو",
        liveQueue: "لائيو قطار",
        nowServing: "هاڻي واري",
        waiting: "انتظار ۾",
        seen: "ڏٺا ويا",
        minLeft: "منٽ باقي",
        nobody: "هن وقت ڪو به انتظار ۾ ناهي",
        notArrived: "بڪ ٿيل، اڃا نه پهتا",
        openQueue: "لائيو قطار کوليو",
        requests: "توهان جي فيصلي جا منتظر",
        noRequests: "ڪا به درخواست باقي ناهي.",
        accept: "قبول ڪريو",
        decline: "رد ڪريو",
        reasonPh: "مريض لاءِ سبب (اختياري)",
        confirmDecline: "درخواست رد ڪريو",
        keep: "رهڻ ڏيو",
        schedule: "اڄ جو شيڊول",
        noSchedule: "اڄ ڪا به تصديق ٿيل ملاقات ناهي.",
        urgent: "فوري",
        clinicBooking: "ڪلينڪ بڪنگ",
        inbox: "ان باڪس",
        unreadChats: "اڻ پڙهيل پيغام",
        openQuestions: "مريضن جا کليل سوال",
        openInbox: "مڪمل ان باڪس کوليو",
        viewAll: "سڀ ڏسو",
        accepted: "ملاقات جي تصديق ٿي وئي",
        declined: "درخواست رد ڪئي وئي",
    },
};

/** True when a stored appointment day (UTC midnight) is today's date here. */
const isToday = (value) => {
    if (!value) return false;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return false;
    const now = new Date();
    return d.getUTCFullYear() === now.getFullYear() && d.getUTCMonth() === now.getMonth() && d.getUTCDate() === now.getDate();
};

/** Minutes since midnight for "10:30 AM" / "14:00"; unknown sorts last. */
const minutesOf = (time = '') => {
    const m = String(time).match(/(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/);
    if (!m) return 24 * 60;
    let h = Number(m[1]);
    const ap = (m[3] || '').toLowerCase();
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    return h * 60 + Number(m[2]);
};

const patientName = (a) => a.patientName || a.patientId?.name || 'Patient';
const timeOf = (a) => a.appointmentTime || a.preferredTime || '';
const dayOf = (a) => a.appointmentDate || a.preferredDate;

const Card = ({ children, className = '' }) => (
    <div className={`bg-white dark:bg-slate-900 rounded-[2rem] p-6 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-slate-100 dark:border-slate-800 ${className}`}>
        {children}
    </div>
);

const Label = ({ children, action }) => (
    <div className="flex items-center justify-between mb-4">
        <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400">{children}</h3>
        {action}
    </div>
);

/**
 * The doctor's day on one screen: the live queue, requests that need a
 * decision (accept / decline right here), today's confirmed schedule in time
 * order, and what is waiting in the inbox. Refreshes live over the socket.
 */
const TodayCommandCenter = ({ language = 'en', isLocal = false, onChanged }) => {
    const navigate = useNavigate();
    const t = translations[language] || translations.en;

    const [appointments, setAppointments] = useState([]);
    const [queue, setQueue] = useState(null);
    const [unread, setUnread] = useState(0);
    const [openQuestions, setOpenQuestions] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [declining, setDeclining] = useState(null);
    const [reason, setReason] = useState('');
    const lastLoad = useRef(0);

    const load = useCallback(async () => {
        lastLoad.current = Date.now();
        const [appts, q, chats, questions] = await Promise.allSettled([
            api('/api/doctor/appointments'),
            api('/api/clinic/queue'),
            api('/api/doctor/chats'),
            api('/api/doctor/questions'),
        ]);
        if (appts.status === 'fulfilled' && Array.isArray(appts.value?.data)) setAppointments(appts.value.data);
        if (q.status === 'fulfilled') setQueue(q.value?.data || null);
        if (chats.status === 'fulfilled' && Array.isArray(chats.value?.data)) {
            setUnread(chats.value.data.reduce((s, c) => s + (c.unreadCount || 0), 0));
        }
        if (questions.status === 'fulfilled' && Array.isArray(questions.value?.data)) {
            setOpenQuestions(questions.value.data.length);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        const refresh = () => {
            if (Date.now() - lastLoad.current < 400) return;
            load();
        };
        const events = ['queue:updated', 'chat:message', 'chat:threadUpdated'];
        events.forEach((e) => socket.on(e, refresh));
        const poll = setInterval(load, 60000);
        return () => {
            events.forEach((e) => socket.off(e, refresh));
            clearInterval(poll);
        };
    }, [load]);

    const decide = async (appointment, status) => {
        setBusyId(appointment._id);
        try {
            await api(`/api/doctor/appointments/${appointment._id}/status`, {
                method: 'PUT',
                body: {
                    status,
                    ...(status === 'rejected' ? { cancellationReason: reason.trim() || 'Doctor unavailable' } : {}),
                },
            });
            toast.success(status === 'confirmed' ? t.accepted : t.declined);
            setDeclining(null);
            setReason('');
            await load();
            onChanged?.();
        } catch (err) {
            toast.error(err?.message || 'Could not update the appointment.');
        } finally {
            setBusyId(null);
        }
    };

    const pending = appointments.filter((a) => a.status === 'pending');
    const today = appointments
        .filter((a) => a.status === 'confirmed' && isToday(dayOf(a)))
        .sort((x, y) => minutesOf(timeOf(x)) - minutesOf(timeOf(y)));
    const stats = queue?.stats || {};

    if (loading) {
        return (
            <Card className="flex items-center justify-center min-h-[160px]">
                <Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" />
            </Card>
        );
    }

    return (
        <section className={`space-y-6 ${isLocal ? 'text-right' : 'text-left'}`} dir={isLocal ? 'rtl' : 'ltr'}>
            <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">{t.title}</h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Live queue */}
                <button
                    onClick={() => navigate('/doctor/queue')}
                    className="text-left bg-slate-900 rounded-[2rem] p-6 text-white relative overflow-hidden group hover:shadow-2xl transition-all"
                >
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#7ed957]/20 rounded-full blur-3xl" />
                    <div className="relative">
                        <p className="text-[11px] font-black uppercase tracking-widest text-[#7ed957] flex items-center gap-2">
                            <ListOrdered className="w-4 h-4" /> {t.liveQueue}
                        </p>
                        <div className="mt-4 flex items-end gap-4">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t.nowServing}</p>
                                <p className="text-5xl font-black leading-none mt-1">{stats.nowServingToken ? `#${stats.nowServingToken}` : '—'}</p>
                            </div>
                            <div className="pb-1 text-sm font-bold text-slate-300">
                                {(stats.waiting || 0) === 0 && (stats.inConsultation || 0) === 0
                                    ? (stats.notCheckedIn ? `${stats.notCheckedIn} ${t.notArrived}` : t.nobody)
                                    : `${stats.waiting || 0} ${t.waiting} · ${stats.done || 0} ${t.seen}${stats.estimatedClearMinutes ? ` · ~${stats.estimatedClearMinutes} ${t.minLeft}` : ''}`}
                            </div>
                        </div>
                        <p className="mt-5 inline-flex items-center gap-1 text-xs font-black uppercase tracking-widest text-white/80 group-hover:text-white">
                            {t.openQueue} <ChevronRight className="w-4 h-4" />
                        </p>
                    </div>
                </button>

                {/* Requests */}
                <Card className="lg:col-span-2">
                    <Label
                        action={pending.length > 4 && (
                            <button onClick={() => navigate('/doctor/appointments')} className="text-xs font-black text-[#38b6ff]">
                                {t.viewAll}
                            </button>
                        )}
                    >
                        {t.requests} ({pending.length})
                    </Label>
                    {pending.length === 0 ? (
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 py-4">{t.noRequests}</p>
                    ) : (
                        <ul className="space-y-3">
                            {pending.slice(0, 4).map((a) => (
                                <li key={a._id} className={`rounded-2xl border p-4 ${a.isUrgent ? 'border-red-200 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20' : 'border-slate-100 dark:border-slate-800'}`}>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="flex-1 min-w-[10rem]">
                                            <p className="font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                                {patientName(a)}
                                                {a.isUrgent && (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-red-500">
                                                        <AlertTriangle className="w-3 h-3" /> {t.urgent}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                                <Clock className="w-3 h-3" />
                                                {[dayOf(a) ? new Date(dayOf(a)).toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'short' }) : '', timeOf(a)].filter(Boolean).join(' · ')}
                                                {a.notes ? ` · ${a.notes}` : ''}
                                            </p>
                                        </div>
                                        {busyId === a._id ? (
                                            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                                        ) : declining !== a._id && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => { setDeclining(a._id); setReason(''); }}
                                                    className="px-4 py-2 rounded-xl border border-red-200 text-red-500 text-xs font-black hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30 inline-flex items-center gap-1"
                                                >
                                                    <X className="w-3.5 h-3.5" /> {t.decline}
                                                </button>
                                                <button
                                                    onClick={() => decide(a, 'confirmed')}
                                                    className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-black hover:bg-emerald-600 inline-flex items-center gap-1"
                                                >
                                                    <Check className="w-3.5 h-3.5" /> {t.accept}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    {declining === a._id && busyId !== a._id && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <input
                                                autoFocus
                                                value={reason}
                                                maxLength={300}
                                                onChange={(e) => setReason(e.target.value)}
                                                placeholder={t.reasonPh}
                                                className="flex-1 min-w-[12rem] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-[#38b6ff]"
                                            />
                                            <button onClick={() => setDeclining(null)} className="px-4 py-2 rounded-xl text-xs font-black text-slate-500">
                                                {t.keep}
                                            </button>
                                            <button onClick={() => decide(a, 'rejected')} className="px-4 py-2 rounded-xl bg-red-500 text-white text-xs font-black hover:bg-red-600">
                                                {t.confirmDecline}
                                            </button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Today's schedule */}
                <Card className="lg:col-span-2">
                    <Label>{t.schedule} ({today.length})</Label>
                    {today.length === 0 ? (
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 py-4">{t.noSchedule}</p>
                    ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {today.map((a) => (
                                <li key={a._id} className="flex items-center gap-4 py-3">
                                    <span className="w-20 shrink-0 text-center rounded-xl bg-slate-50 dark:bg-slate-800 py-1.5 text-xs font-black text-slate-900 dark:text-slate-100">
                                        {timeOf(a) || '—'}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-black text-slate-900 dark:text-slate-100 truncate">{patientName(a)}</p>
                                        <p className={`text-xs font-bold truncate ${a.isUrgent ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                                            {[a.isUrgent && t.urgent, a.bookedVia === 'clinic_assistant' && t.clinicBooking, a.clinicName].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                {/* Inbox */}
                <Card>
                    <Label>{t.inbox}</Label>
                    <div className="space-y-3">
                        {[
                            { icon: MessageCircle, label: t.unreadChats, count: unread, color: 'bg-[#38b6ff]', to: '/doctor/chats' },
                            { icon: CircleHelp, label: t.openQuestions, count: openQuestions, color: 'bg-violet-500', to: '/doctor/questions' },
                        ].map(({ icon: Icon, label, count, color, to }) => (
                            <button
                                key={to}
                                onClick={() => navigate(to)}
                                className="w-full flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
                            >
                                <Icon className="w-5 h-5 text-slate-500" />
                                <span className="flex-1 text-left text-sm font-black text-slate-900 dark:text-slate-100">{label}</span>
                                <span className={`min-w-[1.75rem] px-2 py-0.5 rounded-full text-xs font-black ${count > 0 ? `${color} text-white` : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                    {count}
                                </span>
                            </button>
                        ))}
                        <button
                            onClick={() => navigate('/doctor/inbox')}
                            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-3 text-xs font-black uppercase tracking-widest text-[#1a8fd4] hover:bg-[#38b6ff]/5 transition-colors"
                        >
                            <Inbox className="w-4 h-4" /> {t.openInbox || 'Open full inbox'}
                        </button>
                    </div>
                </Card>
            </div>
        </section>
    );
};

export default TodayCommandCenter;
