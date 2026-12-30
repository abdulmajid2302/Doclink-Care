import {
    Users,
    Calendar,
    Activity,
    Bell,
    Search,
    Menu,
    ChevronDown,
    LogOut,
    Settings,
    User,
    Building2,
    Star,
    ClipboardList,
    HeartPulse,
    Sparkles,
    AlertCircle,
    Loader2,
    MessageSquare,
    LifeBuoy,
    HelpCircle,
    ListOrdered,
    Inbox,
    ClipboardCheck,
    Brain,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import DoctorAvatar from './DoctorAvatar';
import { formatDoctorName } from '../../utils/doctorName';
import Breadcrumbs from '../Breadcrumbs';
import Footer from '../common/Footer';
import AnnouncementBanner from '../common/AnnouncementBanner';
import DoctorAIModal from './DoctorAIModal';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { beginLogoutOnce, showLogoutConfirmToast, showLogoutSuccessToast } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        dashboard: "Dashboard",
        appointments: "Appointments",
        patients: "Patients",
        clinics: "Clinics",
        clinicDesk: "Clinic Desk",
        queue: "Live Queue",
        reviews: "Reviews",
        profile: "Profile",
        settings: "Settings",
        mainMenu: "Main Menu",
        medicalPortal: "Medical Portal",
        logout: "Logout",
        searchPatients: "Search patients...",
        patientResults: "Patient Results",
        noResults: "No results found",
        viewAllResults: "View all results",
        notifications: "Notifications",
        noNotifications: "No new notifications",
        account: "Account",
        myProfile: "My Profile",
        dr: "Dr.",
        newRequest: "New Appointment Request",
        requestedAppt: "requested an appointment",
        logoutConfirm: "Do you really want to logout,",
        cancel: "Cancel",
        patientDashboard: "Patient Dashboard",
        doctorAI: "Doctor AI",
        emergencyOn: "Emergency On",
        emergencyOff: "Emergency Off",
        emergencyHint: "Available for urgent bookings",
        questions: "Patient Questions",
        chats: "Chats",
        emergency: "Emergency Network",
        inbox: "Inbox",
        tasks: "Tasks",
        memory: "Clinical Memory",
    },
    ur: {
        dashboard: "ڈیش بورڈ",
        appointments: "ملاقاتیں",
        patients: "مریض",
        clinics: "کلینکس",
        clinicDesk: "کلینک ڈیسک",
        queue: "لائیو قطار",
        reviews: "جائزے",
        questions: "مریضوں کے سوالات",
        chats: "چیٹس",
        emergency: "ایمرجنسی نیٹ ورک",
        inbox: "ان باکس",
        tasks: "ٹاسکس",
        memory: "کلینیکل میموری",
        profile: "پروفائل",
        settings: "ترتیبات",
        mainMenu: "مین مینو",
        medicalPortal: "میڈیکل پورٹل",
        logout: "لاگ آؤٹ",
        searchPatients: "مریض تلاش کریں...",
        patientResults: "مریضوں کے نتائج",
        noResults: "کوئی نتیجہ نہیں ملا",
        viewAllResults: "تمام نتائج دیکھیں",
        notifications: "اطلاعات",
        noNotifications: "کوئی نئی اطلاع نہیں ہے",
        account: "اکاؤنٹ",
        myProfile: "میرا پروفائل",
        dr: "ڈاکٹر",
        newRequest: "ملاقات کی نئی درخواست",
        requestedAppt: "نے ملاقات کی درخواست کی ہے",
        logoutConfirm: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں،",
        cancel: "منسوخ کریں",
        patientDashboard: "مریض ڈیش بورڈ",
        doctorAI: "ڈاکٹر اے آئی",
        emergencyOn: "ایمرجنسی آن",
        emergencyOff: "ایمرجنسی آف",
        emergencyHint: "فوری بکنگ کے لیے دستیاب",
    },
    sd: {
        dashboard: "ڊيش بورڊ",
        appointments: "ملاقاتون",
        patients: "مريض",
        clinics: "ڪلينڪس",
        clinicDesk: "ڪلينڪ ڊesk",
        reviews: "جائزا",
        questions: "مريضن جا سوال",
        chats: "چيٽون",
        emergency: "ايمرجنسي نيٽ ورڪ",
        inbox: "ان باڪس",
        tasks: "ٽاسڪ",
        memory: "ڪلينيڪل ميموري",
        profile: "پروفائل",
        settings: "سيٽنگون",
        mainMenu: "مين مينيو",
        medicalPortal: "ميڊيڪل پورٹل",
        logout: "لاگ آئوٽ",
        searchPatients: "مريض ڳوليو...",
        patientResults: "مريضن جا نتيجا",
        noResults: "ڪو به نتيجو نه مليو",
        viewAllResults: "سڀ نتيجا ڏسو",
        notifications: "اطلاعون",
        noNotifications: "ڪا به نئين اطلاع ناهي",
        account: "اڪائونٽ",
        myProfile: "منهنجو پروفائل",
        dr: "ڊاڪٽر",
        newRequest: "ملاقات جي نئين درخواست",
        requestedAppt: "ملاقات جي درخواست ڪئي آهي",
        logoutConfirm: "ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا،",
        cancel: "رد ڪريو",
        patientDashboard: "مريض ڊيش بورڊ",
        doctorAI: "ڊاڪٽر اي آئي",
        emergencyOn: "ايمرجنسي آن",
        emergencyOff: "ايمرجنسي آف",
        emergencyHint: "فوري بڪنگ لاءِ دستياب",
    },
};

const DOCTOR_ROUTES = {
    dashboard: '/doctor/home',
    inbox: '/doctor/inbox',
    tasks: '/doctor/tasks',
    memory: '/doctor/memory',
    appointments: '/doctor/appointments',
    patients: '/doctor/patients',
    clinics: '/doctor/clinics',
    clinicDesk: '/doctor/clinic-desk',
    queue: '/doctor/queue',
    reviews: '/doctor/reviews',
    chats: '/doctor/chats',
    emergency: '/doctor/emergency',
    questions: '/doctor/questions',
    profile: '/doctor/profile',
    settings: '/doctor/settings',
};

const SidebarItem = ({ icon: Icon, label, active, onClick, language, isLocal }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center px-4 py-3.5 rounded-2xl transition-all duration-500 relative group ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'} ${active
            ? 'bg-[#38b6ff] text-white shadow-xl shadow-[#38b6ff]/20'
            : 'text-[#0f172a]/60 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-slate-200'
            }`}
    >
        {active && (
            <div className={`absolute top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-full animate-pulse ${language === 'en' ? 'left-0 ml-1' : 'right-0 mr-1'}`} />
        )}
        <Icon className={`w-5 h-5 transition-transform duration-500 ${active ? 'scale-110' : 'group-hover:scale-110 group-hover:text-[#38b6ff]'}`} />
        <span className="font-bold tracking-tight">{label}</span>
    </button>
);

const DoctorDashboardLayout = ({ children, activePage, onNavigate, doctor, onLogout }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [navbarSearch, setNavbarSearch] = useState('');
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [allPatients, setAllPatients] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [hasUnread, setHasUnread] = useState(false);
    const [emergencyOnDuty, setEmergencyOnDuty] = useState(!!doctor?.emergencyAvailableNow);
    const [emergencyToggling, setEmergencyToggling] = useState(false);

    const { language, setLanguage } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const isLocal = language === 'ur' || language === 'sd';
    const t = translations[activeLang];

    const dropdownRef = useRef(null);
    const notificationRef = useRef(null);
    const searchRef = useRef(null);
    const navigate = useNavigate();

    const handleNavigate = (page) => {
        setIsSidebarOpen(false);
        setIsProfileOpen(false);
        setShowSearchResults(false);
        const route = DOCTOR_ROUTES[page];
        if (route) {
            navigate(route);
        }
        onNavigate?.(page);
    };

    const handleLogoutWithConfirm = () => {
        setIsSidebarOpen(false);
        setIsProfileOpen(false);
        showLogoutConfirmToast((toastInstance) => (
            <div className="flex flex-col gap-3 p-1 text-left" dir="ltr">
                <p className="font-semibold text-gray-800 text-sm">
                    {t.logoutConfirm} <span className="text-blue-600 font-black">{t.dr} {doctor?.name || 'Doctor'}</span>?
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
                                await api('/api/doctor/logout', { method: 'POST' });
                            } catch (err) {
                                console.log('Logout API call failed, continuing with local logout');
                            }
                            localStorage.removeItem('doctorData');
                            localStorage.removeItem('token');
                            showLogoutSuccessToast('Logged out successfully');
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

    const handleLogoutWithClose = () => {
        setIsSidebarOpen(false);
        handleLogoutWithConfirm();
    };

    useEffect(() => {
        setEmergencyOnDuty(!!doctor?.emergencyAvailableNow);
    }, [doctor?.emergencyAvailableNow, doctor?._id]);

    // Keep emergency duty flag fresh (login/localStorage may be stale)
    useEffect(() => {
        let cancelled = false;
        const syncEmergencyFlags = async () => {
            try {
                const res = await api('/api/doctor/profile');
                if (cancelled || !res.success || !res.data) return;
                setEmergencyOnDuty(!!res.data.emergencyAvailableNow);
                try {
                    const stored = JSON.parse(localStorage.getItem('doctorData') || '{}');
                    localStorage.setItem('doctorData', JSON.stringify({
                        ...stored,
                        emergencyService: !!res.data.emergencyAvailableNow,
                        emergencyAvailableNow: !!res.data.emergencyAvailableNow
                    }));
                } catch { /* ignore */ }
            } catch {
                // Non-blocking — layout still works from prop/localStorage
            }
        };
        syncEmergencyFlags();
        return () => { cancelled = true; };
    }, []);

    const handleEmergencyDutyToggle = async () => {
        if (emergencyToggling) return;
        const next = !emergencyOnDuty;
        setEmergencyToggling(true);
        try {
            const res = await api('/api/doctor/emergency-availability', {
                method: 'PUT',
                body: JSON.stringify({ emergencyAvailableNow: next })
            });
            if (res.success) {
                setEmergencyOnDuty(next);
                try {
                    const stored = JSON.parse(localStorage.getItem('doctorData') || '{}');
                    localStorage.setItem('doctorData', JSON.stringify({
                        ...stored,
                        emergencyService: next,
                        emergencyAvailableNow: next
                    }));
                } catch { /* ignore localStorage errors */ }
                toast.success(res.message || (next ? t.emergencyOn : t.emergencyOff));
            } else {
                toast.error(res.message || 'Could not update emergency status');
            }
        } catch (err) {
            toast.error(err?.data?.message || err?.message || 'Could not update emergency status');
        } finally {
            setEmergencyToggling(false);
        }
    };

    // Fetch patients for search
    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const res = await api('/api/doctor/patients');
                if (res.success) {
                    setAllPatients(res.data || []);
                }
            } catch (err) {
                console.error('Search fetch error:', err);
            }
        };
        fetchPatients();
    }, []);

    // Fetch notifications
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const result = await api('/api/doctor/notifications');
                if (result.success) {
                    setNotifications(result.data || []);
                    setHasUnread(result.data?.some(n => !n.isRead) || false);
                }
            } catch (error) {
                console.error('Failed to fetch notifications:', error);
            }
        };
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setIsNotificationOpen(false);
            }
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSearchResults(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNotificationClick = async (notification) => {
        try {
            await api('/api/doctor/notifications/read', {
                method: 'PUT',
                body: JSON.stringify({ notificationId: notification._id })
            });
            setNotifications(prev => prev.map(n =>
                n._id === notification._id ? { ...n, isRead: true } : n
            ));
            setHasUnread(notifications.some(n => n._id !== notification._id && !n.isRead));
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
        setIsNotificationOpen(false);
        onNavigate('appointments');
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex transition-colors duration-300 page-shell">
            <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 transition-all duration-500 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:block shrink-0`}>
                <div className="flex flex-col h-full">
                    <div className="p-8">
                        <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => handleNavigate('dashboard')}>
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 border border-gray-50 dark:border-slate-700">
                                <img src={logo} alt="DocLink" className="w-8 h-8 object-cover rounded-lg" />
                            </div>
                            <div className={`ml-2 ${isLocal ? 'text-right mr-2 ml-0' : 'text-left'}`}>
                                <h1 className={`text-xl font-black tracking-tight text-[#7ed957] leading-none ${isLocal ? 'text-right' : 'text-left'}`}>
                                    Doc<span className="text-[#38b6ff]">Link</span>
                                </h1>
                                <p className={`text-[9px] font-black text-[#38b6ff] uppercase tracking-widest mt-1 opacity-60 ${isLocal ? 'text-right' : 'text-left'}`}>{t.medicalPortal}</p>
                            </div>
                        </div>
                    </div>

                    <nav className={`flex-1 min-h-0 overflow-y-auto space-y-2 px-6 ${isLocal ? 'text-right' : 'text-left'}`}>
                        <p className={`text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest px-4 mb-3 ${isLocal ? 'text-right' : 'text-left'}`}>{t.mainMenu}</p>
                        <SidebarItem icon={Activity} label={t.dashboard} active={activePage === 'dashboard'} onClick={() => handleNavigate('dashboard')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Inbox} label={t.inbox || 'Inbox'} active={activePage === 'inbox'} onClick={() => handleNavigate('inbox')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={ClipboardCheck} label={t.tasks || 'Tasks'} active={activePage === 'tasks'} onClick={() => handleNavigate('tasks')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Brain} label={t.memory || 'Clinical Memory'} active={activePage === 'memory'} onClick={() => handleNavigate('memory')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={ListOrdered} label={t.queue || 'Live Queue'} active={activePage === 'queue'} onClick={() => handleNavigate('queue')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Calendar} label={t.appointments} active={activePage === 'appointments'} onClick={() => handleNavigate('appointments')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Users} label={t.patients} active={activePage === 'patients'} onClick={() => handleNavigate('patients')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Building2} label={t.clinics} active={activePage === 'clinics'} onClick={() => handleNavigate('clinics')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={ClipboardList} label={t.clinicDesk} active={activePage === 'clinicDesk'} onClick={() => handleNavigate('clinicDesk')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Star} label={t.reviews} active={activePage === 'reviews'} onClick={() => handleNavigate('reviews')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={MessageSquare} label={t.chats} active={activePage === 'chats'} onClick={() => handleNavigate('chats')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={LifeBuoy} label={t.emergency} active={activePage === 'emergency'} onClick={() => handleNavigate('emergency')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={HelpCircle} label={t.questions} active={activePage === 'questions'} onClick={() => handleNavigate('questions')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={User} label={t.profile} active={activePage === 'profile'} onClick={() => handleNavigate('profile')} language={language} isLocal={isLocal} />
                        <SidebarItem icon={Settings} label={t.settings} active={activePage === 'settings'} onClick={() => handleNavigate('settings')} language={language} isLocal={isLocal} />

                        <div className="pt-4 mt-2 border-t border-gray-100 dark:border-slate-800 space-y-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsSidebarOpen(false);
                                    window.dispatchEvent(new Event('openDoctorAI'));
                                }}
                                className={`w-full flex items-center px-4 py-3.5 rounded-2xl transition-all duration-500 text-[#38b6ff] hover:bg-[#38b6ff]/10 ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}
                            >
                                <Sparkles className="w-5 h-5" />
                                <span className="font-bold tracking-tight">{t.doctorAI || 'Doctor AI'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsSidebarOpen(false);
                                    navigate('/patient');
                                }}
                                className={`w-full flex items-center px-4 py-3.5 rounded-2xl transition-all duration-500 text-[#7ed957] hover:bg-[#7ed957]/10 ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}
                            >
                                <HeartPulse className="w-5 h-5" />
                                <span className="font-bold tracking-tight">{t.patientDashboard}</span>
                            </button>
                        </div>

                        <div className="mt-6 px-4 py-4 rounded-[2rem] bg-gray-50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-800/50">
                            <p className="text-[9px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3 px-2">Language</p>
                            <div className="grid grid-cols-3 gap-2">
                                {[{ code: 'en', label: 'EN' }, { code: 'ur', label: 'اردو' }, { code: 'sd', label: 'سنڌي' }].map((lang) => (
                                    <button
                                        key={lang.code}
                                        onClick={() => setLanguage(lang.code)}
                                        className={`py-2 text-[10px] font-black rounded-xl transition-all ${language === lang.code ? 'bg-[#38b6ff] text-white shadow-lg' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-white/80'}`}
                                    >
                                        {lang.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </nav>

                    <div className="shrink-0 mt-auto border-t border-gray-50 dark:border-slate-800 pt-6 px-6 pb-6">
                        <div className="flex items-center space-x-3 mb-6 p-3 rounded-2xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 group hover:bg-white dark:hover:bg-slate-700 hover:shadow-xl transition-all duration-500 cursor-pointer" onClick={() => handleNavigate('profile')}>
                            <DoctorAvatar doctor={doctor} size="md" />
                            <div className={`flex-1 min-w-0 ${isLocal ? 'text-right mr-3' : 'ml-3'}`}>
                                <p className="text-sm font-black text-[#0f172a] dark:text-slate-200 truncate" dir={isLocal ? 'rtl' : 'ltr'}>{formatDoctorName(doctor?.name).split(' ').slice(0, 2).join(' ') || t.dr}</p>
                                <p className="text-[9px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest truncate">{doctor?.specialization}</p>
                            </div>
                        </div>
                        <button onClick={handleLogoutWithClose} className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-2xl hover:bg-red-500 hover:text-white transition-all duration-500 text-xs font-black uppercase tracking-widest">
                            <LogOut className="w-4 h-4" />
                            <span>{t.logout}</span>
                        </button>
                    </div>
                </div>
            </aside>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-40">
                    <div className="h-full px-4 sm:px-8 flex items-center justify-between">
                        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl lg:hidden text-gray-600 dark:text-slate-400">
                            <Menu className="w-6 h-6" />
                        </button>

                        <div className="flex items-center space-x-3 ml-auto">
                            <div className="hidden md:flex relative group" ref={searchRef}>
                                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff]" />
                                <input
                                    type="text"
                                    placeholder={t.searchPatients}
                                    className="w-64 pl-11 pr-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-[#38b6ff]/20 outline-none transition-all placeholder:text-gray-400 dark:text-slate-200"
                                    value={navbarSearch}
                                    onChange={(e) => { setNavbarSearch(e.target.value); setShowSearchResults(true); }}
                                    onFocus={() => setShowSearchResults(true)}
                                />
                                {showSearchResults && navbarSearch.trim().length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[110] max-h-64 overflow-y-auto">
                                        <div className="px-4 py-2 border-b border-gray-50 dark:border-slate-800 mb-1 text-left">
                                            <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">{t.patientResults}</p>
                                        </div>
                                        {allPatients.filter(p => p.patientName.toLowerCase().includes(navbarSearch.toLowerCase()) || p.patientPhone.includes(navbarSearch)).length > 0 ? (
                                            allPatients.filter(p => p.patientName.toLowerCase().includes(navbarSearch.toLowerCase()) || p.patientPhone.includes(navbarSearch)).slice(0, 5).map(p => (
                                                <button key={p.patientId} onClick={() => { navigate(`/doctor/patients?search=${encodeURIComponent(p.patientName)}`); setShowSearchResults(false); setNavbarSearch(''); }} className="w-full px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-slate-800 transition-all flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500 font-bold text-xs">{p.patientName.charAt(0)}</div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{p.patientName}</p>
                                                        <p className="text-[10px] text-slate-400 truncate">{p.patientPhone}</p>
                                                    </div>
                                                </button>
                                            ))
                                        ) : (
                                            <div className="px-4 py-8 text-center"><p className="text-xs text-slate-500 dark:text-slate-500 font-bold uppercase">{t.noResults}</p></div>
                                        )}
                                        <div className="mt-1 p-2 border-t border-gray-50 dark:border-slate-800">
                                            <button onClick={() => { navigate(`/doctor/patients?search=${encodeURIComponent(navbarSearch.trim())}`); setShowSearchResults(false); }} className="w-full py-2 bg-[#38b6ff]/10 text-[#38b6ff] rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#38b6ff]">{t.viewAllResults}</button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <>
                                <button
                                    type="button"
                                    onClick={handleEmergencyDutyToggle}
                                    disabled={emergencyToggling}
                                    title={t.emergencyHint}
                                    className={`hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                                        emergencyOnDuty
                                            ? 'bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/25'
                                            : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/40 hover:bg-red-100'
                                    } disabled:opacity-60`}
                                >
                                    {emergencyToggling ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <AlertCircle className={`w-3.5 h-3.5 ${emergencyOnDuty ? 'animate-pulse' : ''}`} />
                                    )}
                                    <span>{emergencyOnDuty ? t.emergencyOn : t.emergencyOff}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleEmergencyDutyToggle}
                                    disabled={emergencyToggling}
                                    title={emergencyOnDuty ? t.emergencyOn : t.emergencyOff}
                                    className={`sm:hidden p-2.5 rounded-xl transition-all border ${
                                        emergencyOnDuty
                                            ? 'bg-red-500 text-white border-red-500'
                                            : 'bg-red-50 dark:bg-red-950/20 text-red-600 border-red-100 dark:border-red-900/40'
                                    } disabled:opacity-60`}
                                >
                                    {emergencyToggling ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertCircle className="w-5 h-5" />}
                                </button>
                            </>

                            <div className="h-8 w-px bg-gray-100 dark:bg-slate-800 mx-0.5 opacity-50"></div>

                            <div className="relative" ref={notificationRef}>
                                <button onClick={() => setIsNotificationOpen(!isNotificationOpen)} className={`p-2.5 rounded-xl transition-all relative ${isNotificationOpen ? 'bg-[#38b6ff] text-white' : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-100'}`}>
                                    <Bell className="w-5 h-5" />
                                    {hasUnread && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-800 animate-pulse"></span>}
                                </button>
                                {isNotificationOpen && (
                                    <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-2 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[100] max-h-96 overflow-y-auto">
                                        <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-800 text-left"><p className="text-xs font-black text-gray-400 uppercase tracking-widest">{t.notifications}</p></div>
                                        {notifications.length === 0 ? (
                                            <div className="px-4 py-8 text-center"><p className="text-sm text-gray-500 font-medium">{t.noNotifications}</p></div>
                                        ) : (
                                            notifications.map((n) => (
                                                <button key={n._id} onClick={() => handleNotificationClick(n)} className={`w-full px-4 py-3 text-left hover:bg-[#38b6ff]/5 transition-all border-l-4 ${n.isRead ? 'border-transparent' : 'border-[#38b6ff] bg-[#38b6ff]/5'} ${isLocal ? 'text-right border-l-0 border-r-4' : ''}`}>
                                                    <div className={`flex items-start space-x-3 ${isLocal ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                                        <div className="w-10 h-10 rounded-full bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff] font-bold text-sm flex-shrink-0">{n.patientName?.charAt(0)}</div>
                                                        <div className={`flex-1 min-w-0 ${isLocal ? 'mr-3' : 'ml-3'}`}>
                                                            <p className="text-sm font-bold text-[#0f172a] dark:text-slate-200 truncate">{t.newRequest}</p>
                                                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{isLocal ? `${n.patientName} ${t.requestedAppt}` : `${n.patientName} ${t.requestedAppt}`}</p>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="h-8 w-px bg-gray-100 dark:bg-slate-800 mx-0.5 opacity-50"></div>

                            <div className="relative" ref={dropdownRef}>
                                <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center space-x-3 p-1 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl transition-all">
                                    <DoctorAvatar doctor={doctor} size="sm" />
                                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isProfileOpen && (
                                    <div className={`absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[100] ${isLocal ? 'text-right' : ''}`}>
                                        <div className={`px-4 py-3 border-b border-gray-50 dark:border-slate-800 mb-1 ${isLocal ? 'text-right' : 'text-left'}`}>
                                            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{t.account}</p>
                                            <p className="text-sm font-bold text-[#0f172a] dark:text-slate-200 mt-1 truncate">{doctor?.email}</p>
                                        </div>
                                        <button onClick={() => { handleNavigate('profile'); setIsProfileOpen(false); }} className={`w-full flex items-center px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}><User className="w-4 h-4" /><span>{t.myProfile}</span></button>
                                        <button onClick={() => { handleNavigate('settings'); setIsProfileOpen(false); }} className={`w-full flex items-center px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}><Settings className="w-4 h-4" /><span>{t.settings}</span></button>
                                        <button onClick={() => { setIsProfileOpen(false); navigate('/patient'); }} className={`w-full flex items-center px-4 py-2.5 text-[#7ed957] hover:bg-[#7ed957]/10 transition-all text-sm font-bold ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}><HeartPulse className="w-4 h-4" /><span>{t.patientDashboard}</span></button>
                                        <div className="h-px bg-gray-50 dark:bg-slate-800 mx-4 my-1"></div>
                                        <button onClick={() => { handleLogoutWithClose(); setIsProfileOpen(false); }} className={`w-full flex items-center px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all text-sm font-bold ${isLocal ? 'flex-row-reverse space-x-reverse space-x-3' : 'space-x-3'}`}><LogOut className="w-4 h-4" /><span>{t.logout}</span></button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                <main className="flex-grow bg-[#f8fafc] dark:bg-slate-950 flex flex-col">
                    <AnnouncementBanner role="doctors" />
                    <div className="p-4 lg:p-10 flex-grow">
                        {activePage && activePage !== 'dashboard' && (
                            <div className="animate-slide-in-right">
                                <Breadcrumbs items={[{ label: t[activePage] || activePage.charAt(0).toUpperCase() + activePage.slice(1) }]} onNavigate={onNavigate} homeAction="dashboard" />
                            </div>
                        )}
                        <div className="relative mt-6">{children}</div>
                    </div>
                    <Footer role="doctor" />
                </main>
            </div>

            {isSidebarOpen && <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />}
            <DoctorAIModal />
        </div>
    );
};

export default DoctorDashboardLayout;
