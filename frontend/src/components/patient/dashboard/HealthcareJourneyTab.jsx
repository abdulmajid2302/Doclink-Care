import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Route,
  Calendar,
  FileText,
  MessageCircle,
  AlertCircle,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Inbox,
  RefreshCw,
  ChevronRight,
  Sparkles,
  Star,
} from 'lucide-react';
import api from '../../../utils/api';
import { useT } from '../../../i18n/useT';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../../utils/toastMessages';

/**
 * Healthcare Journey — one chronological story of the patient's care:
 * appointments, records and doctor chats in a single timeline, plus the
 * open items that still need the patient's attention.
 */

const KIND_META = {
  appointment: { Icon: Calendar, tone: 'blue' },
  record: { Icon: FileText, tone: 'green' },
  chat: { Icon: MessageCircle, tone: 'slate' },
};

const APPT_TONE = {
  pending: { dot: 'bg-amber-400', ring: 'border-amber-200', bg: 'bg-amber-50', text: 'text-amber-600', label: 'Pending' },
  confirmed: { dot: 'bg-[#38b6ff]', ring: 'border-[#38b6ff]/30', bg: 'bg-[#38b6ff]/10', text: 'text-[#1a8fd4]', label: 'Confirmed' },
  completed: { dot: 'bg-[#7ed957]', ring: 'border-[#7ed957]/40', bg: 'bg-[#7ed957]/15', text: 'text-[#4e9e2f]', label: 'Completed' },
  cancelled: { dot: 'bg-red-400', ring: 'border-red-200', bg: 'bg-red-50', text: 'text-red-500', label: 'Cancelled' },
};

const OPEN_ITEM_META = {
  appointment_pending: { Icon: Clock, tone: 'amber', action: 'appointments' },
  upcoming_appointment: { Icon: Calendar, tone: 'blue', action: 'appointments' },
  feedback_due: { Icon: Star, tone: 'green', action: 'appointments' },
  unread_reply: { Icon: MessageCircle, tone: 'blue', action: 'chat' },
  access_request: { Icon: ShieldCheck, tone: 'green', action: 'passport-sharing' },
};

const TONE_STYLES = {
  amber: { icon: 'bg-amber-50 text-amber-500 border-amber-200', chip: 'bg-amber-50 text-amber-600 border-amber-200' },
  blue: { icon: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20', chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20' },
  green: { icon: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30', chip: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30' },
};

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

const formatDayLabel = (d, lang = 'en') => {
  if (!d) return '';
  try {
    const date = new Date(d);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (sameDay(date, today)) return 'Today';
    if (sameDay(date, yesterday)) return 'Yesterday';
    return date.toLocaleDateString(lang === 'en' ? 'en-PK' : lang, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return String(d).slice(0, 10);
  }
};

const HealthcareJourneyTab = () => {
  const { t, lang, isRTL } = useT();
  const navigate = useNavigate();

  const [data, setData] = useState({ timeline: [], openItems: [], stats: null });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [doneIds, setDoneIds] = useState([]); // open items dismissed locally after acting

  const fetchJourney = useCallback(async (quiet = false) => {
    try {
      if (quiet) setRefreshing(true);
      else setLoading(true);
      const res = await api('/api/patient/journey');
      if (res.success && res.data) {
        setData({
          timeline: res.data.timeline || [],
          openItems: res.data.openItems || [],
          stats: res.data.stats || null,
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load your healthcare journey.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchJourney();
  }, [fetchJourney]);

  /* ── Open item actions ─────────────────────────────── */

  const actOn = (item) => {
    const meta = OPEN_ITEM_META[item.type] || { action: 'appointments' };
    setDoneIds((prev) => (prev.includes(item.refId) ? prev : [...prev, item.refId]));

    if (meta.action === 'passport-sharing') {
      // Ask the passport page to open on its Sharing sub-tab (works whether
      // it is already mounted or mounts right after navigation).
      try {
        sessionStorage.setItem('passport:openTab', 'sharing');
      } catch {
        /* ignore */
      }
      navigate('/patient#passport');
      window.dispatchEvent(new Event('openPassportSharing'));
      return;
    }
    if (meta.action === 'chat') {
      navigate('/patient/chat');
      return;
    }
    navigate('/patient#appointments');
  };

  /* ── Derived ───────────────────────────────────────── */

  const openItems = data.openItems.filter((i) => !doneIds.includes(i.refId));
  const stats = data.stats || { records: 0, appointments: {}, activeShares: 0, openActions: 0 };

  // Group the timeline by day so it reads like a journal.
  const groups = [];
  let currentKey = null;
  for (const item of data.timeline) {
    const key = new Date(item.date || 0).toDateString();
    if (key !== currentKey) {
      currentKey = key;
      groups.push({ key, date: item.date, items: [] });
    }
    groups[groups.length - 1].items.push(item);
  }

  const statCards = [
    { label: t('Records'), value: stats.records || 0, Icon: FileText, tone: 'blue' },
    {
      label: t('Appointments'),
      value: stats.appointments?.total || 0,
      sub: stats.appointments?.completed ? `${stats.appointments.completed} ${t('completed')}` : null,
      Icon: Calendar,
      tone: 'green',
    },
    { label: t('Active shares'), value: stats.activeShares || 0, Icon: ShieldCheck, tone: 'green' },
    { label: t('Open actions'), value: openItems.length, Icon: AlertCircle, tone: 'amber' },
  ];

  const renderTimelineItem = (item) => {
    const kindMeta = KIND_META[item.kind] || KIND_META.chat;
    const apptTone = item.kind === 'appointment' ? APPT_TONE[item.status] : null;
    const dotColor = apptTone
      ? apptTone.dot
      : item.kind === 'record'
        ? 'bg-[#7ed957]'
        : 'bg-slate-400';
    const Icon = kindMeta.Icon;

    return (
      <div key={`${item.kind}-${item.id}`} className="relative flex gap-4 pb-6 last:pb-0 group">
        {/* Rail */}
        <div className="absolute left-[19px] top-10 bottom-0 w-px bg-slate-200 group-last:hidden" aria-hidden="true" />
        {/* Dot */}
        <div
          className={`relative z-10 w-10 h-10 rounded-full border-2 border-white shadow-sm flex items-center justify-center shrink-0 ${
            item.kind === 'appointment' && apptTone ? `${apptTone.bg} ${apptTone.ring}` : 'bg-white border-slate-200'
          }`}
        >
          <span className={`absolute -right-0.5 -top-0.5 w-2.5 h-2.5 rounded-full ${dotColor} border-2 border-white`} />
          <Icon
            className={`w-4 h-4 ${
              item.kind === 'record'
                ? 'text-[#4e9e2f]'
                : item.kind === 'appointment'
                  ? 'text-[#1a8fd4]'
                  : 'text-slate-500'
            }`}
          />
        </div>

        {/* Card */}
        <div className="flex-1 min-w-0 bg-white border border-slate-200 rounded-2xl px-4 py-3.5 hover:shadow-md hover:border-slate-300 transition-all -mt-0.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                  {item.kind === 'appointment' ? t('Visit') : item.kind === 'record' ? t('Record') : t('Chat')}
                </span>
                {apptTone && (
                  <span
                    className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${apptTone.bg} ${apptTone.text} ${apptTone.ring}`}
                  >
                    {t(apptTone.label)}
                  </span>
                )}
                {item.kind === 'record' && item.meta?.type && (
                  <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border bg-[#7ed957]/10 text-[#4e9e2f] border-[#7ed957]/30">
                    {item.meta.type}
                  </span>
                )}
              </div>
              <p className="text-sm font-black text-slate-800 mt-1 leading-snug">{item.title}</p>
              {item.meta?.preview && (
                <p className="text-xs font-bold text-slate-400 mt-1 line-clamp-2">{item.meta.preview}</p>
              )}
              {!item.meta?.preview && (item.meta?.source || item.meta?.clinicName) && (
                <p className="text-[11px] font-bold text-slate-400 mt-1 truncate">
                  {item.meta.source || item.meta.clinicName}
                </p>
              )}
              {item.kind === 'record' && (
                <button
                  type="button"
                  onClick={() => {
                    try { sessionStorage.setItem('passport:openTab', 'sharing'); } catch { /* ignore */ }
                    navigate('/patient#passport');
                  }}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e7f6ec] hover:bg-[#d7f0df] border border-[#b2e2c2] text-[#15803d] text-[10px] font-black uppercase tracking-wider transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> {t('Share with Doctor')}
                </button>
              )}
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 shrink-0 pt-0.5">
              {formatDate(item.date, lang)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  /* ── Render ────────────────────────────────────────── */

  return (
    <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Simple, calm clinical header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#effaf3] via-white to-[#f2f9ff] border border-[#d6ecdd] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#e5f6ea] border border-[#b8e4c7] text-[#15803d] flex items-center justify-center shrink-0">
              <Route className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight leading-tight">
                {t('Health Journey')}
              </h1>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {t('Your complete care history in one timeline — visits, lab reports, chats, and reminders.')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-white border border-slate-200/80 px-3.5 py-2 text-center min-w-[70px]">
              <p className="text-base font-black text-slate-800 leading-none">{data.timeline.length || 0}</p>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">{t('Events')}</p>
            </div>
            <button
              type="button"
              onClick={() => fetchJourney(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold active:scale-95 transition-all disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> {t('Refresh')}
            </button>
          </div>
        </div>

        {/* Clear legend so first-time users immediately know what appears below */}
        <div className="mt-4 pt-3.5 border-t border-slate-200/60 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            {t('What you see here:')}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-sky-100 text-[#0369a1]">
            <Calendar className="w-3 h-3" /> {t('Doctor Visits')}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-emerald-100 text-[#15803d]">
            <FileText className="w-3 h-3" /> {t('Uploaded Reports')}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600">
            <MessageCircle className="w-3 h-3" /> {t('Doctor Chats')}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-amber-100 text-amber-700">
            <Clock className="w-3 h-3" /> {t('Pending Reminders')}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  card.tone === 'blue'
                    ? 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20'
                    : card.tone === 'green'
                      ? 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30'
                      : 'bg-amber-50 text-amber-500 border-amber-200'
                }`}
              >
                <card.Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-black leading-none text-slate-800">{card.value}</p>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mt-1 truncate">
                  {card.label}
                </p>
              </div>
            </div>
            {card.sub && (
              <p className="text-[10px] font-bold text-[#4e9e2f] mt-2">{card.sub}</p>
            )}
          </div>
        ))}
      </div>

      {/* Needs attention */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-50 animate-pulse" />
          ))}
        </div>
      ) : openItems.length > 0 ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 bg-amber-50/60">
            <Inbox className="w-4 h-4 text-amber-500" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">
              {t('Needs your attention')}
            </h3>
            <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-white text-[9px] font-black flex items-center justify-center">
              {openItems.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {openItems.map((item) => {
              const meta = OPEN_ITEM_META[item.type] || OPEN_ITEM_META.appointment_pending;
              const tone = TONE_STYLES[meta.tone] || TONE_STYLES.blue;
              return (
                <div key={`${item.type}-${item.refId}`} className="p-4 sm:p-5 flex items-center gap-3.5">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tone.icon}`}>
                    <meta.Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 truncate">{item.title}</p>
                    <p className="text-xs font-bold text-slate-500 mt-0.5 line-clamp-2">{item.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => actOn(item)}
                    className={`flex items-center gap-1 shrink-0 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all ${
                      meta.tone === 'amber'
                        ? 'bg-amber-400 hover:bg-amber-500 text-white shadow-md shadow-amber-400/25'
                        : 'bg-[#38b6ff] hover:bg-[#2a9de6] text-white shadow-md shadow-blue-500/25'
                    }`}
                  >
                    {t('Open')} <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl bg-white border border-dashed border-[#7ed957]/50 p-6 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-700">{t('All caught up')}</p>
            <p className="text-xs font-bold text-slate-400 mt-1">
              {t('No pending appointments, access requests or unread replies.')}
            </p>
          </div>
        </div>
      )}

      {/* Timeline */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-5">
          <Sparkles className="w-4 h-4 text-[#4e9e2f]" />
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">{t('Your story so far')}</h3>
        </div>

        {loading ? (
          <div className="space-y-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-100 animate-pulse shrink-0" />
                <div className="flex-1 h-16 rounded-2xl bg-slate-50 animate-pulse" />
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="py-10 text-center">
            <Route className="w-8 h-8 mx-auto text-slate-300 mb-3" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">{t('Your journey starts here')}</p>
            <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm mx-auto">
              {t('Book a consultation or add a record to your passport — it will appear on this timeline.')}
            </p>
            <button
              type="button"
              onClick={() => navigate('/patient#doctors')}
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#38b6ff] text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/25 active:scale-95 transition-all"
            >
              {t('Find a doctor')} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div>
            {groups.map((group) => (
              <div key={group.key} className="mb-6 last:mb-0">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
                    {formatDayLabel(group.date, lang)}
                  </span>
                  <span className="flex-1 h-px bg-slate-100" />
                </div>
                {group.items.map(renderTimelineItem)}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default HealthcareJourneyTab;
