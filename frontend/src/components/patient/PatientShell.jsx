import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Star,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  History,
  HeartPulse,
  MessageSquare,
  Phone,
  Route as RouteIcon,
  Sparkles,
  Bot,
  User,
  LogOut,
  LogIn,
  Stethoscope,
} from 'lucide-react';
import PatientNavbar from './PatientNavbar';
import PatientMobileTabBar from './PatientMobileTabBar';
import { getStoredAuth, clearAuthStorage } from '../../utils/authStorage';
import { useTranslation } from '../../contexts/TranslationContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  beginLogoutOnce,
  showLogoutConfirmToast,
  showLogoutSuccessToast,
} from '../../utils/toastMessages';
import { getProfileImageUrl } from '../../utils/imageUrl';
import logo from '../../assets/logo.png';

/**
 * PatientShell — persistent app-shell layout for every patient page.
 *
 * Desktop (lg+): fixed left sidebar (brand, sections, account) + content area.
 * Mobile: sticky top navbar (PatientNavbar) + fixed bottom tab bar.
 * All patient routes render inside <Outlet />.
 */

const translations = {
  en: {
    workspace: 'Patient Workspace',
    discover: 'Discover',
    myHealth: 'My Health',
    consult: 'Consult',
    account: 'Account',
    home: 'Home',
    doctors: 'Find Doctors',
    elite: 'Elite Doctors',
    eliteMobile: 'Elite',
    appointments: 'Appointments',
    passport: 'Health Passport',
    journey: 'Health Journey',
    chat: 'Doctor Chat',
    ask: 'Ask Doctors',
    askAI: 'Ask AI',
    aiHistory: 'AI History',
    commonDiseases: 'Common Diseases',
    profile: 'Profile',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    joinDoctor: 'Join as Doctor',
    patient: 'Patient',
    verifiedAccount: 'Verified Account',
    logout: 'Logout',
    logoutConfirm: 'Do you really want to logout,',
    cancel: 'Cancel',
    sessionTerminated: 'Logged out successfully',
    navigation: 'Navigation',
    bookVisit: 'Book appointment',
    nextVisit: 'Next visit',
    noVisit: 'No visit booked',
    findDoctor: 'Find a doctor',
    doctorVisit: 'Doctor visit',
    confirmed: 'Confirmed',
    requested: 'Requested',
    emergency: 'Emergency?',
    callRescue: 'Call Rescue 1122',
    promoTitle: 'Your health in one place',
    promo1: 'AI triage & instant guidance',
    promo2: 'Personal medical data passport',
    promo3: 'Chat with verified doctors',
  },
  ur: {
    workspace: 'مریض ورک اسپیس',
    discover: 'دریافت',
    myHealth: 'میری صحت',
    consult: 'مشورہ',
    account: 'اکاؤنٹ',
    home: 'ہوم',
    doctors: 'ڈاکٹرز تلاش کریں',
    elite: 'بہترین ڈاکٹرز',
    eliteMobile: 'بہترین',
    appointments: 'اپوائنٹمنٹس',
    passport: 'طبی پاسپورٹ',
    journey: 'صحت کا سفر',
    chat: 'ڈاکٹر چیٹ',
    ask: 'ڈاکٹر سے پوچھیں',
    askAI: 'AI سے پوچھیں',
    aiHistory: 'AI ہسٹری',
    commonDiseases: 'عام بیماریاں',
    profile: 'پروفائل',
    signIn: 'سائن ان',
    signUp: 'سائن اپ',
    joinDoctor: 'ڈاکٹر کے طور پر شامل ہوں',
    patient: 'مریض',
    verifiedAccount: 'تصدیق شدہ اکاؤنٹ',
    logout: 'لاگ آؤٹ',
    logoutConfirm: 'کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں،',
    cancel: 'منسوخ',
    sessionTerminated: 'کامیابی سے لاگ آؤٹ ہو گیا',
    navigation: 'نیویگیشن',
    bookVisit: 'اپائنٹمنٹ بک کریں',
    nextVisit: 'اگلی وزٹ',
    noVisit: 'کوئی وزٹ بک نہیں',
    findDoctor: 'ڈاکٹر تلاش کریں',
    doctorVisit: 'ڈاکٹر کی وزٹ',
    confirmed: 'تصدیق شدہ',
    requested: 'درخواست',
    emergency: 'ایمرجنسی؟',
    callRescue: 'ریسکیو 1122 کو کال کریں',
    promoTitle: 'آپ کی صحت ایک جگہ',
    promo1: 'AI ٹرائیج اور فوری رہنمائی',
    promo2: 'ذاتی طبی ڈیٹا پاسپورٹ',
    promo3: 'تصدیق شدہ ڈاکٹروں سے چیٹ',
  },
  sd: {
    workspace: 'مريض ورڪ اسپيس',
    discover: 'درسيو',
    myHealth: 'منهنجي صحت',
    consult: 'مشورو',
    account: 'اڪائونٽ',
    home: 'هوم',
    doctors: 'ڊاڪٽر ڳوليو',
    elite: 'بهترين ڊاڪٽر',
    eliteMobile: 'بهترين',
    appointments: 'اپائنٽمينٽس',
    passport: 'طبي پاسپورٽ',
    journey: 'صحت جو سفر',
    chat: 'ڊاڪٽر چيٽ',
    ask: 'ڊاڪٽر کان پڇو',
    askAI: 'AI کان پڇو',
    aiHistory: 'AI هسٽري',
    commonDiseases: 'عام بيماريون',
    profile: 'پروفائل',
    signIn: 'سائن ان',
    signUp: 'سائن اپ',
    joinDoctor: 'ڊاڪٽر طور شامل ٿيو',
    patient: 'مريض',
    verifiedAccount: 'تصديق ٿيل اڪائونٽ',
    logout: 'لاگ آئوٽ',
    logoutConfirm: 'ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا،',
    cancel: 'رد ڪريو',
    sessionTerminated: 'ڪاميابيءَ سان لاگ آئوٽ ٿي ويو',
    navigation: 'نيويگيشن',
    bookVisit: 'اپائينٽمنٽ بڪ ڪريو',
    nextVisit: 'اڳيون وزٽ',
    noVisit: 'ڪنهن وزٽ جو بڪ ناهي',
    findDoctor: 'ڊاڪٽر ڳوليو',
    doctorVisit: 'ڊاڪٽر جي وزٽ',
    confirmed: 'تصديق ٿيل',
    requested: 'درخواست',
    emergency: 'ايمرجنسي؟',
    callRescue: 'ريسڪيو 1122 کي فون ڪريو',
    promoTitle: 'توهانجي صحت هڪ ٿڌي',
    promo1: 'AI ٽرائيج ۽ فوري رهنمائي',
    promo2: 'ذاتي طبي ڊيٽا پاسپورٽ',
    promo3: 'تصديق ٿيل ڊاڪٽرن سان چيٽ',
  },
};

const readAuthState = () => {
  const { token, role, user } = getStoredAuth();
  const isLoggedIn = !!token && role === 'patient' && !!user?.isAuthenticated;
  let profile = null;
  try {
    profile = JSON.parse(localStorage.getItem('patientData') || 'null');
  } catch {
    profile = null;
  }
  return {
    isLoggedIn,
    name: user?.name || profile?.name || '',
    profileImage: user?.profileImage || profile?.profileImage || null,
  };
};

const fmtDay = (value, lang) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString(
      lang === 'ur' ? 'ur-PK' : lang === 'sd' ? 'sd-PK' : 'en-GB',
      { day: 'numeric', month: 'short' }
    );
  } catch {
    return '';
  }
};

const fmtClock = (value) => {
  if (!value) return '';
  const m = String(value).match(/(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/);
  if (!m) return String(value);
  let h = parseInt(m[1], 10);
  const ap = m[3] ? m[3].toUpperCase() : h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m[2]} ${ap}`;
};

const statusPillClass = (status) =>
  status === 'confirmed'
    ? 'bg-emerald-50 text-emerald-600 ring-emerald-200'
    : 'bg-amber-50 text-amber-600 ring-amber-200';

const PatientShell = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { language: lang } = useTranslation();
  const activeLang = lang === 'ur' || lang === 'sd' ? lang : 'en';
  const t = translations[activeLang];
  const isRTL = activeLang === 'ur' || lang === 'sd';

  const [authState, setAuthState] = useState(readAuthState);

  useEffect(() => {
    const refresh = () => setAuthState(readAuthState());
    const onStorage = (e) => {
      if (e.key === 'patientData' || e.key === 'authRole' || e.key === 'token') refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('patientProfileUpdated', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('patientProfileUpdated', refresh);
    };
  }, []);

  // ── Live console summary (badges + next-visit card) ────────
  const [summary, setSummary] = useState(null);

  const loadSummary = useCallback(async () => {
    try {
      const res = await api('/api/patient/summary');
      if (res?.success) setSummary(res.data);
    } catch {
      // The shell stays fully usable without live badges.
    }
  }, []);

  // Refresh on navigation, on window focus, every minute, and whenever a
  // page explicitly asks for fresh counts (booking, chat, approvals).
  useEffect(() => {
    if (!authState.isLoggedIn) {
      setSummary(null);
      return undefined;
    }
    loadSummary();
    const id = setInterval(loadSummary, 60000);
    const onFocus = () => loadSummary();
    window.addEventListener('focus', onFocus);
    window.addEventListener('doclink:refresh-summary', loadSummary);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('doclink:refresh-summary', loadSummary);
    };
  }, [authState.isLoggedIn, location.pathname, location.hash, loadSummary]);

  // Which view is active (hash views live inside PatientDashboard).
  const hashView = location.hash.replace(/^#/, '');
  const onDashboard =
    location.pathname === '/patient' || location.pathname === '/patient/';
  let activeView = 'home';
  if (location.pathname.startsWith('/patient/chat')) activeView = 'chat';
  else if (location.pathname.startsWith('/patient/ask')) activeView = 'ask';
  else if (onDashboard) activeView = hashView || 'home';

  const tabView = activeView.startsWith('disease') ? 'doctors' : activeView;

  const itemActive = (item) => {
    if (item.path) return location.pathname.startsWith(item.path);
    if (!onDashboard) return false;
    return (
      activeView === item.view ||
      (item.view === 'doctors' && activeView.startsWith('disease'))
    );
  };

  const go = (item) => {
    // "Ask AI" opens the AI guidance modal (PatientDashboard listens for this).
    if (item.action === 'ai') {
      if (!onDashboard) {
        navigate('/patient');
        window.setTimeout(() => window.dispatchEvent(new Event('doclink:open-ai')), 400);
      } else {
        window.dispatchEvent(new Event('doclink:open-ai'));
      }
      return;
    }
    // "AI History" opens the same modal straight on the saved-chats list.
    if (item.action === 'ai-history') {
      if (!onDashboard) {
        navigate('/patient');
        window.setTimeout(() => window.dispatchEvent(new Event('doclink:open-ai-history')), 400);
      } else {
        window.dispatchEvent(new Event('doclink:open-ai-history'));
      }
      return;
    }
    // "Common diseases" goes home and scrolls to the section.
    if (item.action === 'diseases') {
      const alreadyHome = onDashboard && activeView === 'home';
      if (!alreadyHome) navigate('/patient#home');
      window.setTimeout(() => {
        document.getElementById('common-diseases-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, alreadyHome ? 0 : 400);
      return;
    }
    if (item.path) navigate(item.path);
    else navigate(`/patient#${item.view}`);
  };

  const sections = [
    {
      label: t.discover,
      items: [
        { view: 'home', label: t.home, Icon: Home },
        { view: 'doctors', label: t.doctors, Icon: Search },
        { view: 'top-rated', label: t.elite, Icon: Star, iconClass: 'text-amber-500' },
        { action: 'diseases', label: t.commonDiseases, Icon: Stethoscope },
      ],
    },
    {
      label: t.myHealth,
      items: [
        { view: 'appointments', label: t.appointments, Icon: Calendar, authOnly: true, badge: summary?.upcomingCount },
        { view: 'passport', label: t.passport, Icon: HeartPulse, authOnly: true, iconClass: 'text-[#7ed957]', badge: summary?.totalRecords },
        { view: 'journey', label: t.journey, Icon: RouteIcon, authOnly: true, iconClass: 'text-[#7ed957]', badge: summary?.openActions },
      ],
    },
    {
      label: t.consult,
      items: [
        { action: 'ai', label: t.askAI, Icon: Bot, iconClass: 'text-[#38b6ff]' },
        { action: 'ai-history', label: t.aiHistory, Icon: History, iconClass: 'text-[#7ed957]' },
        { path: '/patient/chat', label: t.chat, Icon: MessageSquare, authOnly: true, badge: summary?.unreadMessages },
        { path: '/patient/ask', label: t.ask, Icon: Sparkles, authOnly: true, iconClass: 'text-[#7ed957]' },
      ],
    },
    {
      label: t.account,
      items: [{ view: 'profile', label: t.profile, Icon: User, authOnly: true }],
    },
  ];

  const handleLogout = () => {
    showLogoutConfirmToast((toastInstance) => (
      <div className="flex flex-col gap-3 p-1 text-left" dir="ltr">
        <p className="font-semibold text-gray-800 text-sm">
          {t.logoutConfirm}{' '}
          <span className="text-blue-600 font-black">{authState.name || 'Patient'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(toastInstance.id)}
            className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
          >
            {t.cancel}
          </button>
          <button
            onClick={async () => {
              if (!beginLogoutOnce()) return;
              toast.dismiss(toastInstance.id);
              try {
                await api('/api/patient/logout', { method: 'POST' });
              } catch {
                // ignore — local session is cleared regardless
              }
              clearAuthStorage();
              setAuthState((prev) => ({ ...prev, isLoggedIn: false }));
              showLogoutSuccessToast(t.sessionTerminated);
              navigate('/role-selection');
            }}
            className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest active:scale-95"
          >
            {t.logout}
          </button>
        </div>
      </div>
    ));
  };

  const profileThumb = (img) => getProfileImageUrl(img, { width: 80 });

  const NavItem = ({ item }) => {
    const active = itemActive(item);
    const Icon = item.Icon;
    const badge =
      item.badge > 0 ? (item.badge > 99 ? '99+' : item.badge) : null;
    return (
      <button
        type="button"
        onClick={() => go(item)}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all duration-200 ${
          isRTL ? 'flex-row-reverse text-right' : ''
        } ${
          active
            ? 'bg-[#7ed957] text-[#123008] shadow-lg shadow-green-500/25'
            : 'text-slate-500 hover:bg-[#e6f5ff] hover:text-[#1a8fd4]'
        }`}
      >
        <Icon
          className={`w-4 h-4 shrink-0 ${active ? 'text-[#123008]' : item.iconClass || ''}`}
          strokeWidth={active ? 2.5 : 2}
        />
        <span className="truncate">{item.label}</span>
        {badge !== null && (
          <span
            className={`ml-auto shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[9px] font-black flex items-center justify-center tabular-nums ${
              active ? 'bg-white/25 text-white' : 'bg-[#38b6ff]/15 text-[#1a8fd4]'
            }`}
          >
            {badge}
          </span>
        )}
        {badge === null && active && (
          <span
            className={`w-1.5 h-1.5 rounded-full bg-white shrink-0 ${isRTL ? 'mr-auto' : 'ml-auto'}`}
          />
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* ── Desktop sidebar ─────────────────────────────── */}
      <aside
        data-left-sidebar="true"
        className={`hidden lg:flex fixed inset-y-0 z-40 w-60 flex-col bg-white border-slate-200 ${
          isRTL ? 'right-0 border-l' : 'left-0 border-r'
        }`}
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('/patient')}
          className={`flex items-center gap-2.5 px-4 pt-5 pb-4 shrink-0 ${isRTL ? 'flex-row-reverse text-right' : ''}`}
        >
          <img
            src={logo}
            alt="DocLink"
            width={36}
            height={36}
            className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0"
          />
          <div className={isRTL ? 'text-right' : 'text-left'} dir="ltr">
            <span className="text-xl font-black tracking-tight leading-none">
              <span className="text-[#7ed957]">Doc</span>
              <span className="text-[#38b6ff]">Link</span>
            </span>
            <p
              className={`text-[8px] font-black uppercase tracking-[0.18em] text-slate-400 mt-1 ${isRTL ? 'text-right' : 'text-left'}`}
              dir={isRTL ? 'rtl' : 'ltr'}
            >
              {t.workspace}
            </p>
          </div>
        </button>

        {/* Quick actions + live next-visit card (logged-in users) */}
        {authState.isLoggedIn && (
          <div className="px-3 pb-3 shrink-0 space-y-2">
            <button
              type="button"
              onClick={() => go({ view: 'doctors' })}
              className={`w-full flex items-center justify-center gap-2 py-2.5 bg-[#7ed957] hover:bg-[#6bc84a] text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-green-500/25 active:scale-95 transition-all ${
                isRTL ? 'flex-row-reverse' : ''
              }`}
            >
              <CalendarPlus className="w-4 h-4" />
              {t.bookVisit}
            </button>

            <button
              type="button"
              onClick={() => go({ view: 'appointments' })}
              className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#38b6ff]/40 p-3 transition-all group"
            >
              <span
                className={`flex items-center gap-1.5 mb-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}
              >
                <Clock className="w-3 h-3 text-[#1a8fd4]" />
                <span className="text-[8px] font-black uppercase tracking-[0.18em] text-slate-400">
                  {t.nextVisit}
                </span>
                <ChevronRight
                  className={`w-3 h-3 shrink-0 text-slate-300 group-hover:text-[#38b6ff] ${
                    isRTL ? 'mr-auto rotate-180' : 'ml-auto'
                  }`}
                />
              </span>
              {summary?.nextAppointment ? (
                <>
                  <span className="block text-xs font-black text-slate-800 truncate">
                    {summary.nextAppointment.doctorName || t.doctorVisit}
                  </span>
                  <span className="block text-[10px] font-bold text-slate-500 truncate mt-0.5">
                    {[
                      fmtDay(summary.nextAppointment.date, activeLang),
                      fmtClock(summary.nextAppointment.time),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <span
                    className={`mt-1.5 inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ring-1 ring-inset ${statusPillClass(
                      summary.nextAppointment.status
                    )}`}
                  >
                    {summary.nextAppointment.status === 'confirmed'
                      ? t.confirmed
                      : t.requested}
                  </span>
                </>
              ) : (
                <>
                  <span className="block text-xs font-black text-slate-600">
                    {t.noVisit}
                  </span>
                  <span
                    className={`block text-[10px] font-bold text-[#1a8fd4] mt-0.5 ${
                      isRTL ? 'text-right' : 'text-left'
                    }`}
                  >
                    {t.findDoctor} →
                  </span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav
          className={`flex-1 overflow-y-auto no-scrollbar px-3 pb-3 space-y-5 min-h-0 ${
            isRTL ? 'text-right' : ''
          }`}
        >
          {sections.map((section) => {
            const items = section.items.filter((i) => !i.authOnly || authState.isLoggedIn);
            if (items.length === 0) return null;
            return (
              <div key={section.label}>
                <p
                  className={`text-[9px] font-black text-slate-400 uppercase tracking-[0.18em] px-3 mb-2 ${
                    isRTL ? 'text-right' : 'text-left'
                  }`}
                >
                  {section.label}
                </p>
                <div className="space-y-1">
                  {items.map((item) => (
                    <NavItem key={item.view || item.path} item={item} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Guest promo — fills the sidebar and explains the product */}
          {!authState.isLoggedIn && (
            <div className="mt-4 rounded-2xl border border-[#7ed957]/30 bg-[#7ed957]/10 p-3.5">
              <p
                className={`text-[9px] font-black uppercase tracking-[0.18em] text-[#4e9e2f] ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {t.promoTitle}
              </p>
              <ul className="mt-2 space-y-1.5">
                {[t.promo1, t.promo2, t.promo3].map((line) => (
                  <li
                    key={line}
                    className={`flex items-start gap-1.5 text-[10px] font-bold text-slate-600 ${
                      isRTL ? 'flex-row-reverse text-right' : ''
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7ed957] shrink-0 mt-px" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        {/* Footer: emergency line / account / guest actions */}
        <div className="shrink-0 border-t border-slate-100 p-3 space-y-2">
          {/* Emergency — always visible, one tap from any page */}
          <a
            href="tel:1122"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-red-50 border border-red-100 hover:bg-red-100 transition-all ${
              isRTL ? 'flex-row-reverse text-right' : ''
            }`}
          >
            <span className="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-red-200">
              <Phone className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-[0.14em] text-red-400">
                {t.emergency}
              </span>
              <span className="block text-[13px] font-black leading-tight text-red-600 truncate">
                {t.callRescue}
              </span>
            </span>
          </a>

          {authState.isLoggedIn ? (
            <>
              <button
                type="button"
                onClick={() => go({ view: 'profile' })}
                className={`w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition-all ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}
              >
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff] font-black text-sm border-2 border-white shadow overflow-hidden">
                    {authState.profileImage && !authState.profileImage.includes('dicebear') ? (
                      <img
                        src={profileThumb(authState.profileImage)}
                        alt={authState.name || 'Patient'}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-[#7ed957] rounded-full border-2 border-white flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="7"
                      height="7"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-white"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                </div>
                <div className={`min-w-0 flex-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                  <p className="text-[13px] font-black text-slate-800 truncate">
                    {authState.name || t.patient}
                  </p>
                  <p className="text-[11px] font-bold text-[#2f8f34] truncate">
                    {t.verifiedAccount}
                  </p>
                </div>
              </button>

              {/* Logout — a clear labeled row right under the account card,
                  never a tiny icon hidden at the edge of the sidebar */}
              <button
                type="button"
                onClick={handleLogout}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-red-100 bg-red-50/70 text-red-600 hover:bg-red-50 hover:border-red-200 transition-all ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-red-200">
                  <LogOut className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold leading-tight">
                    {t.logout}
                  </span>
                </span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/patient/signup')}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl bg-[#0f7ac0] text-white hover:bg-[#0d6ba6] transition-all shadow-lg shadow-blue-600/20 active:scale-95 ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </span>
                <span className="min-w-0 text-[13.5px] font-bold">{t.signUp}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/patient/login')}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-[#0f7ac0] hover:text-[#0f7ac0] transition-all active:scale-95 ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                  <LogIn className="w-4 h-4" />
                </span>
                <span className="min-w-0 text-[13.5px] font-bold">{t.signIn}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/doctor/login')}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl border border-[#7ed957]/60 bg-[#7ed957]/10 text-[#2f8f34] hover:bg-[#7ed957]/20 hover:border-[#7ed957] transition-all active:scale-95 ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#7ed957]/25 flex items-center justify-center shrink-0">
                  <Stethoscope className="w-4 h-4" />
                </span>
                <span className="min-w-0 text-[13.5px] font-bold">{t.joinDoctor}</span>
              </button>
            </>
          )}
        </div>
      </aside>

      {/* ── Content column ──────────────────────────────── */}
      <div
        className={`flex-1 min-w-0 flex flex-col ${isRTL ? 'lg:pr-60' : 'lg:pl-60'}`}
      >
        {/* Mobile top navbar (desktop uses the sidebar instead) */}
        <div className="lg:hidden sticky top-0 z-40">
          <PatientNavbar
            isLoggedIn={authState.isLoggedIn}
            patientName={authState.name}
            profileImage={authState.profileImage}
            onLogout={() => setAuthState((prev) => ({ ...prev, isLoggedIn: false }))}
          />
        </div>

        <main
          className={`flex-1 min-w-0 patient-shell-main ${
            location.pathname.startsWith('/patient/chat')
              ? 'patient-shell-main--tabbed'
              : ''
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <PatientMobileTabBar
        currentView={tabView}
        onNavigate={(view) => navigate(`/patient#${view}`)}
        isLoggedIn={authState.isLoggedIn}
        isRTL={isRTL}
        t={t}
      />
    </div>
  );
};

export default PatientShell;
