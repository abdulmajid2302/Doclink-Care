import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Activity,
    AlertCircle,
    Bot,
    Calendar,
    CalendarDays,
    CalendarPlus,
    CheckCircle2,
    ChevronRight,
    Clock,
    FileText,
    HeartPulse,
    Loader2,
    MessageCircle,
    MessagesSquare,
    PhoneCall,
    Search,
    Share2,
    ShieldCheck,
    Sparkles,
    Star,
    Stethoscope,
    Upload,
    UserPlus,
} from 'lucide-react';
import DoctorListCard, { useNextSlots } from './DoctorListCard';
import CommonDiseases from './CommonDiseases';
import QueueStatusCard from '../QueueStatusCard';
import api from '../../../utils/api';
import { useT } from '../../../i18n/useT';
import { translateName, translateSpecialty } from '../../../utils/doctorL10n';

/**
 * PatientHomeDashboard — the patient's desktop-first dashboard.
 *
 * Large-screen layout: a hero "next visit" card with a grouped stats stack
 * (one focal point instead of four stretched KPI boxes), a week agenda
 * strip, then a main column (quick actions, doctor discovery) and a right
 * rail (needs attention, recent activity), followed by the common-disease
 * finder. Deliberately one section per idea — appointments live in the
 * hero + week strip, records in the stats + passport, doctors in the
 * discovery panel — so the page stays short and scannable. Palette is
 * limited to blue + green with amber reserved for things that need
 * attention.
 */

const TONE = {
    blue: { chip: 'bg-[#e8f4fc] text-[#0369a1] border border-[#bae6fd]', bar: 'bg-[#38b6ff]' },
    green: { chip: 'bg-[#e7f6ec] text-[#15803d] border border-[#bbf7d0]', bar: 'bg-[#22c55e]' },
    amber: { chip: 'bg-amber-50 text-amber-700 border border-amber-200/80', bar: 'bg-amber-400' },
};

const STATUS_PILL = {
    pending: 'bg-amber-50 text-amber-600 ring-amber-200',
    confirmed: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
    completed: 'bg-blue-50 text-blue-600 ring-blue-200',
    cancelled: 'bg-red-50 text-red-600 ring-red-200',
};

const OPEN_ITEM_META = {
    appointment_pending: { Icon: Clock, tone: 'amber', target: 'appointments' },
    upcoming_appointment: { Icon: Calendar, tone: 'blue', target: 'appointments' },
    feedback_due: { Icon: Star, tone: 'green', target: 'appointments' },
    unread_reply: { Icon: MessageCircle, tone: 'blue', target: 'chat' },
    access_request: { Icon: ShieldCheck, tone: 'green', target: 'passport-sharing' },
};

const TIMELINE_META = {
    appointment: { Icon: Calendar, tone: 'blue' },
    record: { Icon: FileText, tone: 'green' },
    chat: { Icon: MessageCircle, tone: 'blue' },
};

const RECORD_TYPE_LABEL = {
    lab: 'Lab',
    radiology: 'Radiology',
    prescription: 'Prescription',
    discharge: 'Discharge',
    vaccination: 'Vaccination',
    vitals: 'Vitals',
    other: 'Other',
};

const formatDate = (value, lang) => {
    if (!value) return '';
    try {
        return new Date(value).toLocaleDateString(
            lang === 'ur' ? 'ur-PK' : lang === 'sd' ? 'sd-PK' : 'en-GB',
            { weekday: 'short', day: 'numeric', month: 'short' }
        );
    } catch {
        return String(value).slice(0, 10);
    }
};

const formatTime = (value) => {
    const m = String(value || '').match(/(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/);
    if (!m) return value || '';
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = m[3] ? m[3].toUpperCase() : h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${min} ${ap}`;
};

/** 'YYYY-MM-DD' for a date value, or '' when invalid. */
const dayKey = (value) => {
    const d = new Date(value);
    if (value == null || value === '' || Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const Panel = ({ Icon, title, hint, action, onAction, tone = 'blue', children, className = '' }) => (
    <section className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}>
        <header className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center gap-2.5">
            {Icon && (
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TONE[tone].chip}`}>
                    <Icon className="w-4 h-4" />
                </span>
            )}
            <div className="min-w-0">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-600">{title}</h2>
                {hint && (
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5 truncate">{hint}</p>
                )}
            </div>
            {action && (
                <button
                    type="button"
                    onClick={onAction}
                    className="ml-auto inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] hover:underline shrink-0"
                >
                    {action} <ChevronRight className="w-3 h-3" />
                </button>
            )}
        </header>
        {children}
    </section>
);

/** One row of the grouped stats stack that sits beside the hero card. */
const StatRow = ({ Icon, tone, label, value, sub, onClick, loading }) => (
    <button
        type="button"
        onClick={onClick}
        className="w-full flex items-center gap-3.5 p-4 sm:px-5 text-left hover:bg-slate-50 transition-colors group"
    >
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONE[tone].chip}`}>
            <Icon className="w-5 h-5" />
        </span>
        <span className="min-w-0 flex-1">
            <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</span>
            <span className="block text-xs font-bold text-slate-500 truncate mt-1">{sub}</span>
        </span>
        {loading ? (
            <span className="h-7 w-12 rounded bg-slate-100 animate-pulse shrink-0" />
        ) : (
            <span className="text-2xl font-black text-slate-800 tabular-nums leading-none shrink-0">{value}</span>
        )}
        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#38b6ff] transition-all shrink-0" />
    </button>
);

/**
 * Big tap tile — the app-grid pattern every phone user already knows:
 * one icon, one short line of plain words, one tap. Built for thumbs:
 * big target, no jargon, nothing to decode.
 */
const QuickTile = ({ Icon, label, tone = 'green', onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-2 py-4 sm:py-5 min-h-[104px] text-center hover:border-emerald-300 hover:bg-[#f2fbf5] hover:shadow-sm active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2"
    >
        <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all group-hover:scale-105 ${TONE[tone].chip}`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </span>
        <span className="text-[12px] sm:text-[13px] font-bold text-slate-700 leading-tight">{label}</span>
    </button>
);

const PatientHomeDashboard = ({
    isLoggedIn,
    appointments = [],
    appointmentsLoading = false,
    doctors = [],
    loading = false,
    eliteDoctors = [],
    onBookAppointment,
    onViewProfile,
    onOpenAI,
    onNavigate,
    onDiseaseClick,
}) => {
    const { t, lang, isRTL } = useT();

    const [journey, setJourney] = useState(null);
    const [recordStats, setRecordStats] = useState(null);
    const [healthLoading, setHealthLoading] = useState(false);

    const loadHealth = useCallback(async () => {
        if (!isLoggedIn) return;
        setHealthLoading(true);
        try {
            const [j, r] = await Promise.all([
                api('/api/patient/journey'),
                api('/api/patient/records'),
            ]);
            if (j?.success) setJourney(j.data);
            if (r?.success) setRecordStats(r.data?.stats || null);
        } catch {
            // Dashboard still works without the health widgets.
        } finally {
            setHealthLoading(false);
        }
    }, [isLoggedIn]);

    useEffect(() => {
        loadHealth();
    }, [loadHealth]);

    const upcoming = useMemo(
        () =>
            (appointments || [])
                .filter((a) => a.status === 'pending' || a.status === 'confirmed')
                .map((a) => ({ ...a, _d: new Date(a.appointmentDate || a.preferredDate || 0) }))
                .filter((a) => !Number.isNaN(a._d.getTime()) && a._d.getTime() > Date.now() - 12 * 3600 * 1000)
                .sort((a, b) => a._d - b._d),
        [appointments]
    );

    const nextAppt = upcoming[0] || null;

    // ── Week agenda strip (derived locally, no extra API) ────
    const weekDays = useMemo(() => {
        const days = [];
        const base = new Date();
        base.setHours(0, 0, 0, 0);
        for (let i = 0; i < 7; i += 1) {
            const d = new Date(base.getTime() + i * 24 * 60 * 60 * 1000);
            days.push({
                key: dayKey(d),
                weekday: d.toLocaleDateString('en-GB', { weekday: 'short' }),
                dayNum: d.getDate(),
                isToday: i === 0,
            });
        }
        return days;
    }, []);

    const apptsByDay = useMemo(() => {
        const map = new Map();
        (appointments || []).forEach((a) => {
            if (a.status !== 'pending' && a.status !== 'confirmed') return;
            const key = dayKey(a.appointmentDate || a.preferredDate);
            if (!key) return;
            map.set(key, [...(map.get(key) || []), a]);
        });
        return map;
    }, [appointments]);

    // Confirmed visit happening today → show the live clinic queue.
    const todayConfirmed = useMemo(
        () =>
            upcoming.find(
                (a) =>
                    a.status === 'confirmed' &&
                    dayKey(a.appointmentDate || a.preferredDate) === weekDays[0]?.key
            ) || null,
        [upcoming, weekDays]
    );

    const stats = journey?.stats || null;
    const openItems = journey?.openItems || [];
    const timeline = journey?.timeline || [];

    const byType = useMemo(
        () =>
            Object.entries(recordStats?.byType || {})
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4),
        [recordStats]
    );
    const maxType = byType.length ? Math.max(...byType.map(([, n]) => n)) : 1;

    const featured = useMemo(() => (doctors || []).slice(0, 3), [doctors]);

    // One row of the highest-rated doctors, right on the home page.
    const ratedRow = useMemo(() => {
        const rated = (doctors || [])
            .filter((d) => Number(d.rating) > 0)
            .sort((a, b) => (Number(b.rating) - Number(a.rating)) || (Number(b.numReviews || 0) - Number(a.numReviews || 0)));
        return (rated.length ? rated : featured).slice(0, 3);
    }, [doctors, featured]);

    const eliteList = useMemo(() => {
        if (eliteDoctors?.length) return eliteDoctors.slice(0, 12);
        return (doctors || []).filter((d) => Number(d.rating) >= 4).slice(0, 12);
    }, [eliteDoctors, doctors]);

    const { slots: nextSlots, loading: slotsLoading } = useNextSlots([...eliteList, ...featured]);

    const doctorName = (doc) =>
        `${t('Dr.')} ${translateName(String(doc.name || '').replace(/^(Dr\.|Dr)\s*/i, ''), lang)}`;

    const openItem = (item) => {
        const meta = OPEN_ITEM_META[item.type] || OPEN_ITEM_META.appointment_pending;
        if (meta.target === 'passport-sharing') {
            try {
                sessionStorage.setItem('passport:openTab', 'sharing');
            } catch {
                // ignore storage failures
            }
            onNavigate?.('passport');
            window.dispatchEvent(new Event('openPassportSharing'));
            return;
        }
        onNavigate?.(meta.target);
    };

    // Straight into the passport's upload panel — same jump pattern the
    // journey page uses for sharing: sessionStorage covers the not-mounted
    // case, the event covers the already-mounted case.
    const uploadReport = () => {
        try {
            sessionStorage.setItem('passport:openTab', 'upload');
        } catch {
            // ignore storage failures
        }
        onNavigate?.('passport');
        window.dispatchEvent(new Event('openPassportUpload'));
    };

    const shareRecords = () => {
        try {
            sessionStorage.setItem('passport:openTab', 'sharing');
        } catch {
            // ignore storage failures
        }
        onNavigate?.('passport');
        window.dispatchEvent(new Event('openPassportSharing'));
    };

    // First thing on the menu: the AI symptom check, described in plain
    // words (it ASKS about how you feel) so a first-time user knows what
    // the box does before tapping it.
    const aiAction = {
        title: t('Ask about sickness'),
        desc: t('Answer a few questions about how you feel'),
        onClick: onOpenAI,
    };

    // The menu every phone user already knows: a grid of big, one-tap
    // tiles with two or three plain words — no groups, no jargon.
    const quickTiles = isLoggedIn
        ? [
            { Icon: Stethoscope, tone: 'blue', label: t('Find a doctor'), onClick: () => onNavigate?.('doctors') },
            { Icon: MessageCircle, tone: 'blue', label: t('Doctor chat'), onClick: () => onNavigate?.('chat') },
            { Icon: Calendar, tone: 'blue', label: t('My appointments'), onClick: () => onNavigate?.('appointments') },
            { Icon: HeartPulse, tone: 'green', label: t('My reports'), onClick: () => onNavigate?.('passport') },
            { Icon: Upload, tone: 'green', label: t('Add report'), onClick: uploadReport },
            { Icon: Share2, tone: 'green', label: t('Share reports'), onClick: shareRecords },
            { Icon: MessagesSquare, tone: 'blue', label: t('Ask doctors'), onClick: () => onNavigate?.('ask') },
            { Icon: Star, tone: 'blue', label: t('Best doctors'), onClick: () => onNavigate?.('top-rated') },
        ]
        : [
            { Icon: Stethoscope, tone: 'blue', label: t('Find a doctor'), onClick: () => onNavigate?.('doctors') },
            { Icon: MessagesSquare, tone: 'blue', label: t('Ask doctors'), onClick: () => onNavigate?.('ask') },
            { Icon: Star, tone: 'blue', label: t('Best doctors'), onClick: () => onNavigate?.('top-rated') },
        ];

    return (
        <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
            {/* ── Hero: next visit + grouped stats ─────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 xl:gap-5">
                {/* Hero card — the visual anchor of the dashboard */}
                <section
                    className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#12233c] to-[#16345a] text-white shadow-lg shadow-slate-900/10 ${
                        isLoggedIn ? 'lg:col-span-2' : 'lg:col-span-3'
                    }`}
                >
                    <span className="absolute -right-16 -top-20 w-64 h-64 rounded-full bg-[#38b6ff]/20 blur-3xl pointer-events-none" />
                    <span className="absolute -right-10 -bottom-24 w-56 h-56 rounded-full bg-[#7ed957]/15 blur-3xl pointer-events-none" />
                    <div className="relative p-5 sm:p-6 lg:p-7 flex flex-col md:flex-row md:items-center gap-5">
                        <div className="min-w-0 flex-1">
                            <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#7ed957]">
                                <Calendar className="w-3.5 h-3.5" />
                                {isLoggedIn ? t('Next appointment') : t('Welcome to DocLink')}
                            </span>
                            {nextAppt ? (
                                <>
                                    <h2 className="mt-2.5 text-xl sm:text-2xl font-black leading-tight truncate">
                                        {t('Dr.')}{' '}
                                        {translateName(
                                            String(nextAppt.doctorName || '').replace(/^(Dr\.|Dr)\s*/i, ''),
                                            lang
                                        )}
                                    </h2>
                                    <p className="text-sm font-medium text-slate-300 mt-1 truncate">
                                        {[
                                            translateSpecialty(nextAppt.specialization, lang),
                                            nextAppt.clinicName,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </p>
                                    <div className="mt-3.5 flex items-center gap-3 flex-wrap">
                                        <span className="text-sm font-black">
                                            {formatDate(nextAppt.appointmentDate || nextAppt.preferredDate, lang)}
                                        </span>
                                        <span className="text-sm font-bold text-slate-300">
                                            {formatTime(nextAppt.appointmentTime || nextAppt.preferredTime)}
                                        </span>
                                        <span
                                            className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ring-1 ring-inset ${
                                                nextAppt.status === 'confirmed'
                                                    ? 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30'
                                                    : 'bg-amber-400/15 text-amber-300 ring-amber-400/30'
                                            }`}
                                        >
                                            {t(nextAppt.status === 'confirmed' ? 'Confirmed' : 'Requested')}
                                        </span>
                                    </div>
                                </>
                            ) : appointmentsLoading ? (
                                <div className="mt-3 space-y-2">
                                    <div className="h-7 w-56 rounded bg-white/10 animate-pulse" />
                                    <div className="h-4 w-40 rounded bg-white/10 animate-pulse" />
                                </div>
                            ) : (
                                <>
                                    <h2 className="mt-2.5 text-xl sm:text-2xl font-black leading-tight">
                                        {isLoggedIn ? t('No visit booked') : t('See a doctor today')}
                                    </h2>
                                    <p className="text-sm font-medium text-slate-300 mt-1 max-w-lg">
                                        {isLoggedIn
                                            ? t('Find a doctor and book a time you like.')
                                            : t('Find a doctor, ask questions and keep your reports in one place.')}
                                    </p>
                                </>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2.5 shrink-0">
                            {nextAppt ? (
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('appointments')}
                                    className="px-5 py-3 rounded-xl bg-white text-slate-900 text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 active:scale-95 transition-all shadow-lg shadow-black/10"
                                >
                                    {t('View booking')}
                                </button>
                            ) : (
                                !isLoggedIn && (
                                    <button
                                        type="button"
                                        onClick={() => onNavigate?.('doctors')}
                                        className="px-5 py-3 rounded-xl bg-white text-slate-900 text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 active:scale-95 transition-all shadow-lg shadow-black/10"
                                    >
                                        {t('Find a doctor')}
                                    </button>
                                )
                            )}
                            <button
                                type="button"
                                onClick={() => onNavigate?.(isLoggedIn ? 'doctors' : 'signup')}
                                className="px-5 py-3 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] text-white text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg shadow-green-500/25"
                            >
                                {isLoggedIn ? t('Book a visit') : t('Get started')}
                            </button>
                        </div>
                    </div>
                </section>

                {/* Stats stack — grouped rows keep wide screens dense */}
                {isLoggedIn && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100 flex flex-col justify-center">
                        <StatRow
                            Icon={HeartPulse}
                            tone="green"
                            label={t('My reports')}
                            loading={healthLoading && !stats}
                            value={stats?.records ?? 0}
                            sub={
                                byType.length
                                    ? byType.map(([type]) => t(RECORD_TYPE_LABEL[type] || type)).join(' · ')
                                    : t('Add your first report')
                            }
                            onClick={() => onNavigate?.('passport')}
                        />
                        <StatRow
                            Icon={ShieldCheck}
                            tone="blue"
                            label={t('Shared with doctors')}
                            loading={healthLoading && !stats}
                            value={stats?.activeShares ?? 0}
                            sub={
                                stats?.activeShares
                                    ? t('Doctors you chose can see them')
                                    : t('You choose who sees them')
                            }
                            onClick={() => onNavigate?.('passport')}
                        />
                    </div>
                )}
            </div>

            {/* ── Week agenda strip ────────────────────────────── */}
            {isLoggedIn && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-4 py-3.5">
                    <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-600">
                            <CalendarDays className="w-4 h-4 text-[#1a8fd4]" />
                            {t('This week')}
                        </span>
                        <button
                            type="button"
                            onClick={() => onNavigate?.('appointments')}
                            className="text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] hover:underline inline-flex items-center gap-1"
                        >
                            {t('Calendar')} <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                        {weekDays.map((day) => {
                            const dayAppts = apptsByDay.get(day.key) || [];
                            const has = dayAppts.length > 0;
                            return (
                                <button
                                    key={day.key}
                                    type="button"
                                    disabled={!has}
                                    onClick={() => onNavigate?.('appointments')}
                                    className={`rounded-xl border p-1.5 sm:p-2 text-center transition-all ${
                                        has
                                            ? 'border-[#38b6ff]/40 bg-[#38b6ff]/5 hover:bg-[#38b6ff]/10 hover:-translate-y-0.5 shadow-sm'
                                            : 'border-slate-100 bg-slate-50/60 cursor-default'
                                    } ${day.isToday ? 'ring-2 ring-[#7ed957] ring-offset-1' : ''}`}
                                >
                                    <span
                                        className={`block text-[8px] font-black uppercase tracking-widest truncate ${
                                            has ? 'text-[#1a8fd4]' : 'text-slate-400'
                                        }`}
                                    >
                                        {day.isToday ? t('Today') : day.weekday}
                                    </span>
                                    <span
                                        className={`block text-base font-black leading-none mt-0.5 ${
                                            has ? 'text-slate-800' : 'text-slate-400'
                                        }`}
                                    >
                                        {day.dayNum}
                                    </span>
                                    <span className="flex items-center justify-center gap-0.5 h-3 mt-1">
                                        {dayAppts.slice(0, 3).map((a) => (
                                            <i key={a._id} className="w-1.5 h-1.5 rounded-full bg-[#7ed957]" />
                                        ))}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Main grid ───────────────────────────────────── */}
            {/* The right rail (queue / attention / activity) only exists for
                signed-in patients — without it the row must not reserve a
                dead empty column beside Quick actions. */}
            <div className={`grid grid-cols-1 gap-4 sm:gap-5 xl:gap-6 items-start ${isLoggedIn ? 'lg:grid-cols-3' : ''}`}>
                {/* Left / main column */}
                <div className={`space-y-4 sm:space-y-5 min-w-0 ${isLoggedIn ? 'lg:col-span-2' : ''}`}>
                    {/* Quick actions — one clear first choice, grouped lists, emergency always in reach */}
                    <Panel
                        Icon={Sparkles}
                        title={t('What do you need?')}
                        tone="green"
                        hint={t('Tap once to start')}
                    >
                        <div className="p-3 sm:p-4 space-y-3">
                            {/* AI symptom check first — robot icon, "AI" badge and
                                a plain line saying what happens, so anyone
                                understands it before they tap */}
                            <button
                                type="button"
                                onClick={aiAction.onClick}
                                className="w-full flex items-center gap-3 sm:gap-4 rounded-2xl bg-gradient-to-r from-[#dff5e6] via-[#e9f9ee] to-[#dff5e6] hover:from-[#d3f0dc] hover:to-[#d3f0dc] border border-[#b2e2c2] px-4 py-3.5 text-left shadow-sm shadow-emerald-900/5 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
                            >
                                <span className="w-12 h-12 rounded-xl bg-white/90 border border-[#b8e4c7] flex items-center justify-center shrink-0 shadow-xs">
                                    <Bot className="w-6 h-6 text-[#15803d]" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-2">
                                        <span className="text-[15px] font-black text-[#0f3d23] leading-tight">{aiAction.title}</span>
                                        <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#16a34a] text-white text-[9px] font-black uppercase tracking-widest">AI</span>
                                    </span>
                                    <span className="block text-xs font-semibold text-[#1e5635]/85 mt-0.5">{aiAction.desc}</span>
                                </span>
                                <ChevronRight className="w-5 h-5 text-[#15803d] shrink-0" />
                            </button>

                            {/* Big tap tiles — the grid every phone user knows:
                                one icon, one short label, one tap */}
                            <div className={`grid gap-2.5 sm:gap-3 ${isLoggedIn ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-3'}`}>
                                {quickTiles.map((tile) => (
                                    <QuickTile key={tile.label} {...tile} />
                                ))}
                            </div>

                            {/* Emergency — one tap to dial, never buried in a menu */}
                            <a
                                href="tel:1122"
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/30 active:scale-[0.99] transition-all group"
                            >
                                <span className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                                    <PhoneCall className="w-4 h-4" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[13px] font-black text-amber-800 dark:text-amber-300">
                                        {t('Emergency — call 1122')}
                                    </span>
                                    <span className="block text-[11px] font-bold text-amber-700 dark:text-amber-200/80 mt-0.5">
                                        {t('Call for ambulance, any time')}
                                    </span>
                                </span>
                                <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                            </a>
                        </div>
                    </Panel>

                    {/* Best doctors — one row, highest rated first */}
                    <Panel
                        Icon={Star}
                        title={t('Best doctors')}
                        action={t('See all')}
                        onAction={() => onNavigate?.('top-rated')}
                    >
                        <div className="p-3 sm:p-4 flex gap-3 overflow-x-auto no-scrollbar">
                            {loading && ratedRow.length === 0
                                ? [1, 2, 3].map((i) => (
                                    <div key={i} className="h-44 w-[240px] sm:w-[260px] shrink-0 rounded-2xl bg-slate-100 animate-pulse" />
                                ))
                                : ratedRow.map((doc) => (
                                    <div key={doc.id || doc._id} className="w-[240px] sm:w-[260px] shrink-0">
                                        <DoctorListCard
                                            doc={doc}
                                            name={doctorName(doc)}
                                            specialty={translateSpecialty(doc.specialty || doc.specialization, lang)}
                                            next={nextSlots[doc.id || doc._id]}
                                            slotsLoading={slotsLoading}
                                            lang={lang}
                                            isRTL={isRTL}
                                            onViewProfile={onViewProfile}
                                            onBook={() => onBookAppointment?.(doc)}
                                            onBookAt={(date, time) => onBookAppointment?.(doc, false, { date, time })}
                                            onUrgentBook={() => onBookAppointment?.(doc, true)}
                                        />
                                    </div>
                                ))}
                        </div>
                    </Panel>
                </div>

                {/* Right rail — signed-in only; never render an empty column */}
                {isLoggedIn && (
                <div className="space-y-4 sm:space-y-5 min-w-0">
                    {/* Live clinic queue — only renders once checked in today */}
                    {isLoggedIn && todayConfirmed && (
                        <QueueStatusCard appointmentId={todayConfirmed._id} />
                    )}

                    {/* Needs attention */}
                    {isLoggedIn && (
                        <Panel
                            Icon={AlertCircle}
                            title={t('To do')}
                            tone="amber"
                            action={t('Open')}
                            onAction={() => onNavigate?.('journey')}
                        >
                            {healthLoading && openItems.length === 0 ? (
                                <div className="p-4 space-y-2">
                                    <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                                    <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                                </div>
                            ) : openItems.length === 0 ? (
                                <div className="px-5 py-6 text-center">
                                    <span className="w-10 h-10 rounded-xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center mx-auto mb-2">
                                        <CheckCircle2 className="w-5 h-5" />
                                    </span>
                                    <p className="text-xs font-black text-slate-600">{t('All clear')}</p>
                                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                                        {t('Nothing to do right now.')}
                                    </p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-slate-100">
                                    {openItems.slice(0, 4).map((item) => {
                                        const meta = OPEN_ITEM_META[item.type] || OPEN_ITEM_META.appointment_pending;
                                        const Icon = meta.Icon;
                                        return (
                                            <li key={item.refId || `${item.type}-${item.title}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => openItem(item)}
                                                    className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors group"
                                                >
                                                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TONE[meta.tone].chip}`}>
                                                        <Icon className="w-4 h-4" />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-xs font-black text-slate-700 truncate">{item.title}</span>
                                                        <span className="block text-[10px] font-bold text-slate-400 line-clamp-2 mt-0.5">
                                                            {item.detail}
                                                        </span>
                                                    </span>
                                                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#38b6ff] transition-colors shrink-0 mt-1" />
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </Panel>
                    )}

                    {/* Recent activity */}
                    {isLoggedIn && (
                        <Panel
                            Icon={Activity}
                            title={t('Recent updates')}
                            action={t('See all')}
                            onAction={() => onNavigate?.('journey')}
                        >
                            {healthLoading && timeline.length === 0 ? (
                                <div className="p-4 space-y-2">
                                    <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
                                    <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
                                </div>
                            ) : timeline.length === 0 ? (
                                <p className="px-5 py-6 text-center text-xs font-bold text-slate-400">
                                    {t('Your visits, reports and chats will appear here.')}
                                </p>
                            ) : (
                                <ul className="divide-y divide-slate-100">
                                    {timeline.slice(0, 4).map((item) => {
                                        const meta = TIMELINE_META[item.kind] || TIMELINE_META.record;
                                        const Icon = meta.Icon;
                                        return (
                                            <li key={`${item.kind}-${item.id}`} className="px-4 py-2.5 flex items-center gap-3">
                                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TONE[meta.tone].chip}`}>
                                                    <Icon className="w-3.5 h-3.5" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-[11px] font-black text-slate-700 truncate">{item.title}</span>
                                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                                        {formatDate(item.date, lang)}
                                                    </span>
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </Panel>
                    )}

                    {/* Loader for the rail while health data arrives (logged in only) */}
                    {isLoggedIn && healthLoading && !journey && (
                        <div className="flex items-center justify-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('Loading your reports')}
                        </div>
                    )}
                </div>
                )}
            </div>

            {/* ── Discovery: conditions first, then top-rated ──── */}
            {onDiseaseClick && (
                <div className="pt-1">
                    <CommonDiseases
                        isRTL={isRTL}
                        onFindDoctors={(d) => onDiseaseClick({ name: d.name, searchTerm: d.specialty, id: d.id })}
                    />
                </div>
            )}
        </div>
    );
};

export default PatientHomeDashboard;
