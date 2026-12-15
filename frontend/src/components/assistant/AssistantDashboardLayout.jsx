import {
    Calendar, LogOut, Menu, Building2,
    LayoutGrid, Sparkles, X, Clock, Home, ChevronRight, Loader2,
    ChevronDown, User, Users, Settings,
    ListOrdered, ClipboardCheck,
} from 'lucide-react';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import Footer from '../common/Footer';
import ThemeToggle from '../common/ThemeToggle';
import LanguageToggle from '../common/LanguageToggle';
import { useAuth } from '../../contexts/AuthContext';
import { AssistantProfileProvider } from '../../contexts/AssistantProfileContext';
import api from '../../utils/api';
import { beginLogoutOnce, showLogoutSuccessToast } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

export const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: Home, route: '/assistant/home', breadcrumb: 'Dashboard' },
    { key: 'queue', label: 'Live Queue', shortLabel: 'Queue', icon: ListOrdered, route: '/assistant/queue', breadcrumb: 'Live Queue' },
    { key: 'walkin', label: 'Walk-in Desk', shortLabel: 'Walk-in', icon: Sparkles, route: '/assistant/walk-in', breadcrumb: 'Walk-in Desk', accent: true },
    { key: 'slots', label: 'Fixed Slots', shortLabel: 'Slots', icon: LayoutGrid, route: '/assistant/slots', breadcrumb: 'Fixed Slots' },
    { key: 'appointments', label: 'Appointments', shortLabel: 'Appts', icon: Calendar, route: '/assistant/appointments', breadcrumb: 'Appointments' },
    { key: 'tasks', label: 'My Tasks', shortLabel: 'Tasks', icon: ClipboardCheck, route: '/assistant/tasks', breadcrumb: 'My Tasks' },
    { key: 'patients', label: 'Patients', shortLabel: 'Patients', icon: Users, route: '/assistant/patients', breadcrumb: 'Patients' },
    { key: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, route: '/assistant/settings', breadcrumb: 'Settings' },
];

export const AssistantPageLoader = ({ label = 'Loading...' }) => (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{label}</p>
    </div>
);

const SidebarItem = ({ icon: Icon, label, to, onNavigate }) => (
    <NavLink
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
            `w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                isActive
                    ? 'bg-gradient-to-r from-[#7ed957] to-[#6bc84a] text-white shadow-lg shadow-[#7ed957]/25'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-[#7ed957]/8 dark:hover:bg-slate-800 hover:text-[#7ed957]'
            }`
        }
    >
        {({ isActive }) => (
            <>
                <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                        isActive ? 'bg-white/20' : 'bg-gray-100 dark:bg-slate-800 group-hover:bg-[#7ed957]/15'
                    }`}>
                        <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-bold tracking-tight text-sm">{label}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 opacity-70" />}
            </>
        )}
    </NavLink>
);

const TopNavPill = ({ icon: Icon, label, shortLabel, to, accent, compact, onNavigate }) => (
    <NavLink
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
            `inline-flex items-center justify-center gap-1.5 rounded-xl font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all ${
                compact ? 'px-3 py-2 text-[10px]' : 'px-4 py-2.5 text-[11px]'
            } ${
                isActive
                    ? 'bg-[#7ed957] text-white shadow-md shadow-[#7ed957]/25'
                    : accent
                        ? 'bg-[#7ed957]/10 text-[#7ed957] border border-[#7ed957]/25 hover:bg-[#7ed957]/15'
                        : 'bg-gray-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-[#7ed957]'
            }`
        }
    >
        {({ isActive }) => (
            <>
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : ''}`} />
                <span>{compact ? shortLabel : label}</span>
            </>
        )}
    </NavLink>
);

const MobileBottomNavItem = ({ icon: Icon, shortLabel, to, onNavigate }) => (
    <NavLink
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
            `flex flex-1 flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl min-h-[58px] max-w-[5.5rem] mx-auto transition-all active:scale-95 ${
                isActive
                    ? 'text-[#7ed957] bg-[#7ed957]/12 shadow-sm'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-slate-300'
            }`
        }
    >
        {({ isActive }) => (
            <>
                <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-[#7ed957]/15' : ''}`}>
                    <Icon className={`w-5 h-5 ${isActive ? 'text-[#7ed957]' : 'text-gray-400'}`} />
                </div>
                <span className="text-[8px] font-black uppercase tracking-wide leading-none text-center px-0.5">
                    {shortLabel}
                </span>
            </>
        )}
    </NavLink>
);

const BreadcrumbBar = ({ currentLabel, onNavigate }) => {
    const { t } = useT();
    return (
    <nav aria-label={t('Breadcrumb')} className="flex items-center gap-2 min-w-0 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest">
        <button
            type="button"
            onClick={() => onNavigate('/assistant/home')}
            className="text-gray-400 hover:text-[#38b6ff] transition-colors shrink-0"
        >
            {t('Clinic Desk')}
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-slate-600 shrink-0" />
        <span className="text-[#7ed957] truncate">{currentLabel}</span>
    </nav>
);
};

const ProfileMenu = ({ assistant, clinicName, doctorName, onLogout, onNavigate }) => {
    const { t } = useT();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen(v => !v)}
                className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-all border border-transparent hover:border-gray-100 dark:hover:border-slate-700"
                aria-expanded={open}
                aria-haspopup="true"
            >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7ed957] to-[#38b6ff] flex items-center justify-center shrink-0">
                    <span className="text-white font-black text-sm">
                        {(assistant?.name || 'A').charAt(0).toUpperCase()}
                    </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-400 hidden sm:block transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[100] animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-800">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('Signed in as')}</p>
                        <p className="text-sm font-black text-slate-800 dark:text-white truncate mt-0.5">
                            {assistant?.name || 'Assistant'}
                        </p>
                        <LanguageToggle className="mt-3 sm:hidden" />
                        <p className="text-[10px] text-gray-400 truncate">{assistant?.email}</p>
                        {clinicName && (
                            <p className="text-[10px] text-[#7ed957] font-bold mt-1 truncate">
                                {clinicName}{doctorName ? ` · Dr. ${doctorName}` : ''}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => { setOpen(false); onNavigate('/assistant/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-[#7ed957]/10 hover:text-[#7ed957] transition-all"
                    >
                        <Settings className="w-4 h-4 shrink-0" />
                        {t('Settings')}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setOpen(false); onNavigate('/patient'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all"
                    >
                        <User className="w-4 h-4 shrink-0" />
                        {t('Patient Portal')}
                    </button>
                    <div className="h-px bg-gray-50 dark:bg-slate-800 mx-4 my-1" />
                    <button
                        type="button"
                        onClick={() => { setOpen(false); onLogout(); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {t('Logout')}
                    </button>
                </div>
            )}
        </div>
    );
};

const SidebarContent = ({
    assistant, clinicName, doctorName, timeStr, dateStr, shift, shiftColor,
    onLogout, closeMobile,
}) => {
    const { t } = useT();
    return (
    <div className="flex flex-col h-full">
        <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-slate-800">
            <NavLink
                to="/assistant/home"
                onClick={closeMobile}
                className="flex items-center gap-3 mb-5 group"
            >
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-md flex items-center justify-center border border-gray-100 dark:border-slate-700 shrink-0 group-hover:scale-105 transition-transform">
                    <img src={logo} alt={t('DocLink')} className="w-8 h-8 rounded-lg object-cover" />
                </div>
                <div>
                    <h1 className="text-base font-black tracking-tight leading-none">
                        <span className="text-[#7ed957]">{t('Clinic')}</span>{' '}
                        <span className="text-[#38b6ff]">{t('Desk')}</span>
                    </h1>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                        {t('Assistant Portal')}
                    </p>
                </div>
            </NavLink>

            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-4 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 bg-[#7ed957]/10 rounded-full blur-xl" />
                <div className="relative z-10">
                    <div className="flex items-center justify-between mb-1">
                        <span className={`text-[9px] font-black uppercase tracking-widest ${shiftColor}`}>
                            {shift} Shift
                        </span>
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <p className="text-2xl font-black font-mono tracking-tight">{timeStr}</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">{dateStr}</p>
                </div>
            </div>

            {clinicName && (
                <div className="mt-4 p-3.5 bg-[#7ed957]/5 border border-[#7ed957]/20 rounded-xl">
                    <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#7ed957]/10 flex items-center justify-center shrink-0 mt-0.5">
                            <Building2 className="w-4 h-4 text-[#7ed957]" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[9px] font-black text-[#7ed957] uppercase tracking-widest">{t('Active Clinic')}</p>
                            <p className="text-xs font-black text-slate-700 dark:text-slate-200 truncate mt-0.5">{clinicName}</p>
                            {doctorName && (
                                <p className="text-[10px] text-gray-400 mt-0.5">Dr. {doctorName}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-4 mb-3">
                {t('Main Menu')}
            </p>
            {NAV_ITEMS.map(item => (
                <SidebarItem
                    key={item.key}
                    icon={item.icon}
                    label={item.label}
                    to={item.route}
                    onNavigate={closeMobile}
                />
            ))}
        </nav>

        <div className="border-t border-gray-100 dark:border-slate-800 p-4">
            <div className="flex items-center gap-3 mb-3 p-3 rounded-2xl bg-gray-50 dark:bg-slate-800">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7ed957] to-[#38b6ff] flex items-center justify-center shrink-0">
                    <span className="text-white font-black text-sm">
                        {(assistant?.name || 'A').charAt(0).toUpperCase()}
                    </span>
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-black text-slate-800 dark:text-white truncate">
                        {assistant?.name || 'Assistant'}
                    </p>
                    <p className="text-[10px] text-gray-400 truncate">{assistant?.email}</p>
                </div>
            </div>
            <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all text-xs font-black uppercase tracking-widest group"
            >
                <LogOut className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                {t('Logout')}
            </button>
        </div>
    </div>
);
};

const AssistantDashboardLayout = () => {
    const { t } = useT();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [profile, setProfile] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { logout } = useAuth();

    const loadProfile = useCallback(async () => {
        setProfileError(false);
        try {
            const res = await api('/api/clinic/assistant/profile');
            setProfile(res.data);
        } catch (err) {
            if (err.status === 401 || err.status === 403) {
                navigate('/assistant/login', { replace: true });
            } else {
                setProfileError(true);
            }
        } finally {
            setProfileLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        setIsSidebarOpen(false);
    }, [location.pathname]);

    const closeMobile = () => setIsSidebarOpen(false);

    const handleLogout = async () => {
        if (!beginLogoutOnce()) return;
        await logout('assistant');
        showLogoutSuccessToast('Logged out successfully');
        navigate('/assistant/login');
    };

    const timeStr = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const dateStr = currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const hour = currentTime.getHours();
    const shift = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
    const shiftColor = hour < 12 ? 'text-amber-500' : hour < 17 ? 'text-[#38b6ff]' : 'text-purple-500';

    const currentNav = useMemo(
        () => NAV_ITEMS.find(item => location.pathname.startsWith(item.route)) || NAV_ITEMS[0],
        [location.pathname]
    );

    const profileContextValue = useMemo(
        () => ({
            profile,
            profileLoading,
            profileError,
            refreshProfile: loadProfile,
        }),
        [profile, profileLoading, profileError, loadProfile]
    );

    const sidebarProps = {
        assistant: profile,
        clinicName: profile?.clinicName,
        doctorName: profile?.doctorName,
        timeStr,
        dateStr,
        shift,
        shiftColor,
        onLogout: handleLogout,
        closeMobile,
    };

    return (
        <AssistantProfileProvider value={profileContextValue}>
            <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex page-shell">
                <aside className="hidden xl:flex w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 flex-col shrink-0 sticky top-0 h-screen">
                    <SidebarContent {...sidebarProps} />
                </aside>

                {isSidebarOpen && (
                    <>
                        <div
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 xl:hidden"
                            onClick={closeMobile}
                        />
                        <aside className="fixed inset-y-0 left-0 z-50 w-[min(20rem,88vw)] bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 xl:hidden shadow-2xl">
                            <div className="flex justify-end p-3">
                                <button
                                    type="button"
                                    onClick={closeMobile}
                                    className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800"
                                    aria-label={t('Close menu')}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <SidebarContent {...sidebarProps} />
                        </aside>
                    </>
                )}

                <div className="flex-1 flex flex-col min-w-0">
                    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-30 safe-top">
                        {/* Row 1 — brand, quick action, profile */}
                        <div className="h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                <button
                                    type="button"
                                    onClick={() => setIsSidebarOpen(true)}
                                    className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-all xl:hidden shrink-0"
                                    aria-label={t('Open menu')}
                                >
                                    <Menu className="w-5 h-5" />
                                </button>
                                <NavLink to="/assistant/home" className="flex items-center gap-2 min-w-0 group shrink-0">
                                    <img src={logo} alt={t('DocLink')} className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover group-hover:scale-105 transition-transform" />
                                    <div className="min-w-0 hidden xs:block">
                                        <p className="text-sm sm:text-base font-black leading-none">
                                            <span className="text-[#7ed957]">{t('Clinic')}</span>{' '}
                                            <span className="text-[#38b6ff]">{t('Desk')}</span>
                                        </p>
                                        <p className="text-[8px] sm:text-[9px] font-black text-gray-400 uppercase tracking-widest mt-0.5 truncate max-w-[140px] sm:max-w-none">
                                            {profile?.clinicName || 'Assistant Portal'}
                                        </p>
                                    </div>
                                </NavLink>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                <NavLink
                                    to="/assistant/walk-in"
                                    className="hidden sm:inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-[#7ed957] to-[#6bc84a] text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md shadow-[#7ed957]/20 hover:shadow-lg transition-all active:scale-95"
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span className="hidden md:inline">{t('New Walk-in')}</span>
                                    <span className="md:hidden">{t('Walk-in')}</span>
                                </NavLink>

                                <div className="hidden md:block text-right px-2">
                                    <p className="text-xs font-black text-slate-700 dark:text-slate-200 tabular-nums">{timeStr}</p>
                                    <p className={`text-[8px] font-black uppercase ${shiftColor}`}>{shift}</p>
                                </div>

                                <LanguageToggle className="hidden sm:inline-flex shrink-0" />
                                <ThemeToggle className="!w-10 !h-10 !rounded-xl shrink-0" />

                                <ProfileMenu
                                    assistant={profile}
                                    clinicName={profile?.clinicName}
                                    doctorName={profile?.doctorName}
                                    onLogout={handleLogout}
                                    onNavigate={navigate}
                                />
                            </div>
                        </div>

                        {/* Row 2 — breadcrumb */}
                        <div className="px-3 sm:px-5 pb-2">
                            <BreadcrumbBar
                                currentLabel={currentNav.breadcrumb}
                                onNavigate={navigate}
                            />
                        </div>

                        {/* Tablet / small desktop top nav (sidebar covers xl+; mobile uses bottom nav) */}
                        <div className="hidden md:block xl:hidden px-3 sm:px-5 pb-3">
                            <div className="assistant-nav-scroll flex gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
                                {NAV_ITEMS.map(item => (
                                    <TopNavPill
                                        key={item.key}
                                        icon={item.icon}
                                        label={item.label}
                                        shortLabel={item.shortLabel}
                                        to={item.route}
                                        accent={item.accent}
                                        compact
                                        onNavigate={closeMobile}
                                    />
                                ))}
                            </div>
                        </div>
                    </header>

                    <main className="flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0">
                        {profileError ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center px-6">
                                <p className="font-black text-slate-700 dark:text-white">{t('Unable to load clinic profile')}</p>
                                <button
                                    type="button"
                                    onClick={() => { setProfileLoading(true); loadProfile(); }}
                                    className="px-6 py-3 bg-[#7ed957] text-white font-black rounded-2xl text-xs uppercase tracking-widest"
                                >
                                    {t('Retry')}
                                </button>
                            </div>
                        ) : (
                            <div key={location.pathname} className="assistant-page-enter">
                                <Outlet />
                            </div>
                        )}
                    </main>

                    <div className="hidden xl:block">
                        <Footer role="assistant" />
                    </div>

                    {/* Mobile-only bottom bar — hidden on md+ (sidebar / top pills instead) */}
                    <nav
                        className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-gray-100 dark:border-slate-800 px-1 pt-1 safe-bottom shadow-[0_-8px_30px_rgba(0,0,0,0.06)]"
                        aria-label={t('Clinic desk navigation')}
                    >
                        <div className="flex items-stretch justify-around max-w-lg mx-auto">
                            {NAV_ITEMS.filter((item) => item.key !== 'settings').map(item => (
                                <MobileBottomNavItem
                                    key={item.key}
                                    icon={item.icon}
                                    shortLabel={item.shortLabel}
                                    to={item.route}
                                    onNavigate={closeMobile}
                                />
                            ))}
                        </div>
                    </nav>
                </div>
            </div>
        </AssistantProfileProvider>
    );
};

export default AssistantDashboardLayout;
