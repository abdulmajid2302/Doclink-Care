import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Activity,
    AlertCircle,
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
    Route as RouteIcon,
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
import TopRatedDoctors from './TopRatedDoctors';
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
 * strip, then a main column (quick actions, upcoming visits, doctor
 * discovery) and a right rail (health snapshot, needs attention, recent
 * activity). Palette is deliberately limited to blue + green with amber
 * reserved for things that need attention.
 */

const TONE = {
    blue: { chip: 'bg-[#38b6ff]/10 text-[#1a8fd4]', bar: 'bg-[#38b6ff]' },
    green: { chip: 'bg-[#7ed957]/15 text-[#4e9e2f]', bar: 'bg-[#7ed957]' },
    amber: { chip: 'bg-amber-50 text-amber-600', bar: 'bg-amber-400' },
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
 * Dominant first choice — the one action most patients came here for.
 * A single obvious entry point beats six equal options (choice overload).
 */
const PrimaryAction = ({ Icon, title, desc, cta, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className="w-full flex items-center gap-3.5 rounded-xl bg-[#7ed957] hover:bg-[#75d24e] p-4 text-left shadow-md shadow-green-500/20 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e9e2f] focus-visible:ring-offset-2"
    >
        <span className="w-11 h-11 rounded-xl bg-white/45 flex items-center justify-center shrink-0 text-[#173d0e]">
            <Icon className="w-6 h-6" />
        </span>
        <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-black text-[#123008] leading-tight">{title}</span>
            <span className="block text-xs font-bold text-[#123008]/75 mt-0.5">{desc}</span>
        </span>
        <span className="hidden sm:inline-block shrink-0 px-3 py-1.5 rounded-lg bg-[#123008] text-[#7ed957] text-[9px] font-black uppercase tracking-widest">
            {cta}
        </span>
    </button>
);

/**
 * One action per row — a vertical list scans faster than a grid of cards
 * and each row states plainly what will happen when you tap it.
 */
const ActionRow = ({ Icon, tone, title, desc, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left hover:bg-[#f4faff] transition-colors group focus-visible:outline-none focus-visible:bg-[#f4faff]"
    >
        <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${TONE[tone].chip}`}>
            <Icon className="w-4 h-4" />
        </span>
        <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-slate-800 truncate">{title}</span>
            <span className="block text-[11px] font-medium text-slate-400 truncate mt-0.5">{desc}</span>
        </span>
        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#1a8fd4] group-hover:translate-x-0.5 transition-all shrink-0" />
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

    // One obvious primary + grouped, plainly-named actions.
    // Labels say what the PATIENT wants to do, not what the system feature is.
    const primaryAction = {
        Icon: Sparkles,
        title: t('Ask about symptoms'),
        desc: t('Instant guidance, any time'),
        cta: t('Start'),
        onClick: onOpenAI,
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

    // Two labelled groups so the eye picks a group first, then a row —
    // chunking keeps a longer list from feeling like a wall of choices.
    const actionGroups = isLoggedIn
        ? [
            {
                label: t('Get care'),
                actions: [
                    { Icon: MessageCircle, tone: 'blue', title: t('Doctor chat'), desc: t('Private 1-on-1 messaging'), onClick: () => onNavigate?.('chat') },
                    { Icon: MessagesSquare, tone: 'blue', title: t('Ask doctors'), desc: t('Post a question, doctors answer'), onClick: () => onNavigate?.('ask') },
                    { Icon: Stethoscope, tone: 'blue', title: t('Find a doctor'), desc: t('Search by specialty & city'), onClick: () => onNavigate?.('doctors') },
                    { Icon: Star, tone: 'amber', title: t('Top rated'), desc: t('Highest rated on DocLink'), onClick: () => onNavigate?.('top-rated') },
                ],
            },
            {
                label: t('My health'),
                actions: [
                    { Icon: Calendar, tone: 'blue', title: t('My appointments'), desc: t('View upcoming & past visits'), onClick: () => onNavigate?.('appointments') },
                    { Icon: Upload, tone: 'green', title: t('Upload a report'), desc: t('Add lab results & prescriptions'), onClick: uploadReport },
                    { Icon: Share2, tone: 'green', title: t('Share records'), desc: t('Grant or revoke doctor access'), onClick: shareRecords },
                    { Icon: HeartPulse, tone: 'green', title: t('Health passport'), desc: t('Your reports — you control access'), onClick: () => onNavigate?.('passport') },
                    { Icon: RouteIcon, tone: 'green', title: t('Health journey'), desc: t('Appointments, chats & records'), onClick: () => onNavigate?.('journey') },
                ],
            },
        ]
        : [
            {
                label: t('Get care'),
                actions: [
                    { Icon: Stethoscope, tone: 'blue', title: t('Find a doctor'), desc: t('Search by specialty & city'), onClick: () => onNavigate?.('doctors') },
                    { Icon: MessagesSquare, tone: 'blue', title: t('Ask doctors'), desc: t('Post a question, doctors answer'), onClick: () => onNavigate?.('ask') },
                    { Icon: Star, tone: 'amber', title: t('Top rated'), desc: t('Highest rated on DocLink'), onClick: () => onNavigate?.('top-rated') },
                ],
            },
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
                                            ? t('Find a verified doctor and book a time that suits you.')
                                            : t('AI guidance, verified doctors and your records — all in one account.')}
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
                            label={t('Health records')}
                            loading={healthLoading && !stats}
                            value={stats?.records ?? 0}
                            sub={
                                byType.length
                                    ? byType.map(([type]) => t(RECORD_TYPE_LABEL[type] || type)).join(' · ')
                                    : t('Add your first record')
                            }
                            onClick={() => onNavigate?.('passport')}
                        />
                        <StatRow
                            Icon={AlertCircle}
                            tone="amber"
                            label={t('Needs attention')}
                            loading={healthLoading && !stats}
                            value={stats?.openActions ?? 0}
                            sub={openItems[0]?.title || t('Nothing waiting for you')}
                            onClick={() => onNavigate?.('journey')}
                        />
                        <StatRow
                            Icon={ShieldCheck}
                            tone="blue"
                            label={t('Shared with doctors')}
                            loading={healthLoading && !stats}
                            value={stats?.activeShares ?? 0}
                            sub={
                                stats?.activeShares
                                    ? t('Doctors can view shared records')
                                    : t('You control who sees records')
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
                            {t('Your week')}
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 xl:gap-6 items-start">
                {/* Left / main column */}
                <div className="lg:col-span-2 space-y-4 sm:space-y-5 min-w-0">
                    {/* Quick actions — one clear first choice, grouped lists, emergency always in reach */}
                    <Panel
                        Icon={Sparkles}
                        title={t('Quick actions')}
                        tone="green"
                        hint={t('Everything is one tap away')}
                    >
                        <div className="p-3 sm:p-4 space-y-3">
                            <PrimaryAction {...primaryAction} />

                            {/* Labelled groups: pick a group first, then a row */}
                            <div className={`grid gap-3 ${isLoggedIn ? 'sm:grid-cols-2' : ''}`}>
                                {actionGroups.map((group) => (
                                    <div key={group.label}>
                                        <p className="px-1 mb-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400">
                                            {group.label}
                                        </p>
                                        <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                                            {group.actions.map((a) => (
                                                <ActionRow key={a.title} {...a} />
                                            ))}
                                        </div>
                                    </div>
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
                                        {t('Ambulance & emergency, any time')}
                                    </span>
                                </span>
                                <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                            </a>
                        </div>
                    </Panel>

                    {/* Upcoming appointments */}
                    <Panel
                        Icon={Calendar}
                        title={t('Upcoming appointments')}
                        action={t('View all')}
                        onAction={() => onNavigate?.('appointments')}
                    >
                        {appointmentsLoading && upcoming.length === 0 ? (
                            <div className="p-4 space-y-2">
                                {[1, 2].map((i) => (
                                    <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
                                ))}
                            </div>
                        ) : upcoming.length === 0 ? (
                            <div className="px-5 py-8 text-center">
                                <span className="w-12 h-12 rounded-2xl bg-[#38b6ff]/10 text-[#1a8fd4] flex items-center justify-center mx-auto mb-3">
                                    <CalendarPlus className="w-6 h-6" />
                                </span>
                                <p className="text-sm font-black text-slate-700">{t('No upcoming visits')}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 max-w-xs mx-auto">
                                    {t('Find a verified doctor and book a time that suits you.')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('doctors')}
                                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] text-white text-[10px] font-black uppercase tracking-widest shadow-md shadow-green-500/25 active:scale-95 transition-all"
                                >
                                    <Search className="w-3.5 h-3.5" /> {t('Find a doctor')}
                                </button>
                            </div>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {upcoming.slice(0, 3).map((appt) => {
                                    const date = new Date(appt.appointmentDate || appt.preferredDate);
                                    const name = appt.doctorName || appt.doctorId?.name || t('Doctor');
                                    return (
                                        <li key={appt._id || `${name}-${appt.appointmentDate}`}>
                                            <button
                                                type="button"
                                                onClick={() => onNavigate?.('appointments')}
                                                className="w-full text-left px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-slate-50 transition-colors group"
                                            >
                                                <span className="w-12 shrink-0 text-center rounded-xl bg-slate-50 border border-slate-200 py-1.5 group-hover:border-[#38b6ff]/40 transition-colors">
                                                    <span className="block text-lg font-black text-slate-800 leading-none">
                                                        {date.getDate()}
                                                    </span>
                                                    <span className="block text-[8px] font-black uppercase tracking-widest text-slate-400 mt-0.5">
                                                        {date.toLocaleDateString('en-GB', { month: 'short' })}
                                                    </span>
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-sm font-black text-slate-800 truncate">
                                                        {t('Dr.')} {translateName(String(name).replace(/^(Dr\.|Dr)\s*/i, ''), lang)}
                                                    </span>
                                                    <span className="block text-[10px] font-bold text-slate-400 truncate mt-0.5">
                                                        {[
                                                            formatTime(appt.appointmentTime || appt.preferredTime),
                                                            translateSpecialty(appt.specialization || appt.doctorId?.specialty, lang),
                                                            appt.clinicName,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </span>
                                                </span>
                                                <span
                                                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ring-1 ring-inset ${
                                                        STATUS_PILL[appt.status] || STATUS_PILL.pending
                                                    }`}
                                                >
                                                    {t(appt.status === 'confirmed' ? 'Confirmed' : appt.status === 'pending' ? 'Requested' : appt.status)}
                                                </span>
                                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#38b6ff] transition-colors shrink-0" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Panel>

                    {/* Find a doctor */}
                    <Panel
                        Icon={Stethoscope}
                        title={t('Find a doctor')}
                        action={t('View all')}
                        onAction={() => onNavigate?.('doctors')}
                    >
                        <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                            {loading && featured.length === 0
                                ? [1, 2, 3].map((i) => (
                                    <div key={i} className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
                                ))
                                : featured.map((doc) => (
                                    <DoctorListCard
                                        key={doc.id || doc._id}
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
                                ))}
                        </div>
                    </Panel>
                </div>

                {/* Right rail */}
                <div className="space-y-4 sm:space-y-5 min-w-0">
                    {/* Live clinic queue — only renders once checked in today */}
                    {isLoggedIn && todayConfirmed && (
                        <QueueStatusCard appointmentId={todayConfirmed._id} />
                    )}

                    {/* Health snapshot */}
                    <Panel
                        Icon={HeartPulse}
                        title={t('Health snapshot')}
                        tone="green"
                        action={isLoggedIn ? t('Open') : undefined}
                        onAction={isLoggedIn ? () => onNavigate?.('passport') : undefined}
                    >
                        {!isLoggedIn ? (
                            <div className="px-5 py-6 text-center">
                                <span className="w-12 h-12 rounded-2xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center mx-auto mb-3">
                                    <HeartPulse className="w-6 h-6" />
                                </span>
                                <p className="text-sm font-black text-slate-700">{t('Your medical data passport')}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1">
                                    {t('Keep every report in one place and decide which doctor can see it.')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('signup')}
                                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2a9de6] text-white text-[10px] font-black uppercase tracking-widest shadow-md shadow-blue-500/25 active:scale-95 transition-all"
                                >
                                    <UserPlus className="w-3.5 h-3.5" /> {t('Create account')}
                                </button>
                            </div>
                        ) : healthLoading && !recordStats ? (
                            <div className="p-4 space-y-2">
                                <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
                                <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
                            </div>
                        ) : (
                            <>
                                <div className="px-5 pt-4 pb-3 flex items-end gap-2">
                                    <span className="text-3xl font-black text-slate-800 leading-none">
                                        {recordStats?.total ?? stats?.records ?? 0}
                                    </span>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-0.5">
                                        {t('records stored')}
                                    </span>
                                </div>
                                {byType.length > 0 ? (
                                    <div className="px-5 pb-4 space-y-2.5">
                                        {byType.map(([type, count]) => (
                                            <div key={type}>
                                                <div className="flex items-center justify-between text-[10px] font-black mb-1">
                                                    <span className="text-slate-500 uppercase tracking-widest">
                                                        {t(RECORD_TYPE_LABEL[type] || type)}
                                                    </span>
                                                    <span className="text-slate-400">{count}</span>
                                                </div>
                                                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${TONE.green.bar}`}
                                                        style={{ width: `${Math.max(8, Math.round((count / maxType) * 100))}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="px-5 pb-4 text-xs font-bold text-slate-400">
                                        {t('No records yet — upload a report or let a doctor add one.')}
                                    </p>
                                )}
                                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#4e9e2f]">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> {t('Patient controlled')}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate?.('passport')}
                                        className="text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] hover:underline"
                                    >
                                        {t('Open passport')}
                                    </button>
                                </div>
                            </>
                        )}
                    </Panel>

                    {/* Needs attention */}
                    {isLoggedIn && (
                        <Panel
                            Icon={AlertCircle}
                            title={t('Needs attention')}
                            tone="amber"
                            action={t('Journey')}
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
                                        {t('Nothing needs your attention right now.')}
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
                            title={t('Recent activity')}
                            action={t('View journey')}
                            onAction={() => onNavigate?.('journey')}
                        >
                            {healthLoading && timeline.length === 0 ? (
                                <div className="p-4 space-y-2">
                                    <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
                                    <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
                                </div>
                            ) : timeline.length === 0 ? (
                                <p className="px-5 py-6 text-center text-xs font-bold text-slate-400">
                                    {t('Your appointments, records and chats will appear here.')}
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
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('Loading your health summary')}
                        </div>
                    )}
                </div>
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

            {eliteList.length > 0 && (
                <div className="pt-1">
                    <TopRatedDoctors
                        doctors={eliteList}
                        title={t('Top-rated doctors')}
                        subtitle={t('Rated highest by patients on DocLink')}
                        getName={doctorName}
                        getSpecialty={(doc) => translateSpecialty(doc.specialty || doc.specialization, lang)}
                        nextSlots={nextSlots}
                        slotsLoading={slotsLoading}
                        lang={lang}
                        isRTL={isRTL}
                        onViewProfile={onViewProfile}
                        onBook={(doc) => onBookAppointment?.(doc)}
                        onBookAt={(doc, date, time) => onBookAppointment?.(doc, false, { date, time })}
                        onUrgentBook={(doc) => onBookAppointment?.(doc, true)}
                    />
                </div>
            )}
        </div>
    );
};

export default PatientHomeDashboard;
