
import {
    Users,
    Calendar,
    DollarSign,
    Activity,
    Clock,
    Bell,
    Search,
    Menu,
    ChevronDown,
    LogOut,
    Settings,
    User,
    X,
    Building2
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/Transparent Logo.png';
import DoctorAvatar from './DoctorAvatar';
import Breadcrumbs from '../Breadcrumbs';
import Footer from '../common/Footer';
import GoogleTranslate from '../common/GoogleTranslate';
import api from '../../utils/api';


const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-500 relative group ${active
            ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-500/10 font-black translate-x-1'
            : 'text-[#0f172a]/60 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-slate-200'
            }`}
    >
        {active && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-full ml-1 animate-pulse" />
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
    const dropdownRef = useRef(null);
    const notificationRef = useRef(null);
    const searchRef = useRef(null);
    const navigate = useNavigate();

    const handleNavigate = (page) => {
        setIsSidebarOpen(false);
        setIsProfileOpen(false);
        setShowSearchResults(false);
        onNavigate(page);
    };

    const handleLogoutWithClose = () => {
        setIsSidebarOpen(false);
        onLogout();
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
                // api utility might redirect if 401, which is fine here as we want to enforce auth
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
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex transition-colors duration-300">
            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 transition-all duration-500 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:block`}>
                <div className="flex flex-col h-full">
                    {/* Sidebar Header */}
                    <div className="p-8">
                        <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => handleNavigate('dashboard')}>
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 border border-gray-50 dark:border-slate-700">
                                <img src={logo} alt="DocLink" className="w-8 h-8 object-cover rounded-lg" />
                            </div>
                            <div>
                                <h1 className="text-xl font-black tracking-tight text-[#7ed957] leading-none">
                                    Doc<span className="text-[#38b6ff]">Link</span>
                                </h1>
                                <p className="text-[9px] font-black text-[#38b6ff] uppercase tracking-widest mt-1 opacity-60">Medical Portal</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 space-y-2 px-6">
                        <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest px-4 mb-3">Main Menu</p>
                        <SidebarItem
                            icon={Activity}
                            label="Dashboard"
                            active={activePage === 'dashboard'}
                            onClick={() => handleNavigate('dashboard')}
                        />
                        <SidebarItem
                            icon={Calendar}
                            label="Appointments"
                            active={activePage === 'appointments'}
                            onClick={() => handleNavigate('appointments')}
                        />
                        <SidebarItem
                            icon={Users}
                            label="Patients"
                            active={activePage === 'patients'}
                            onClick={() => handleNavigate('patients')}
                        />
                        <SidebarItem
                            icon={Building2}
                            label="Clinics"
                            active={activePage === 'clinics'}
                            onClick={() => handleNavigate('clinics')}
                        />
                        <SidebarItem
                            icon={User}
                            label="Profile"
                            active={activePage === 'profile'}
                            onClick={() => handleNavigate('profile')}
                        />
                        <SidebarItem
                            icon={Settings}
                            label="Settings"
                            active={activePage === 'settings'}
                            onClick={() => handleNavigate('settings')}
                        />
                    </nav>

                    <div className="mt-auto border-t border-gray-50 dark:border-slate-800 pt-6 px-6 mb-6">
                        <div className="flex items-center space-x-3 mb-6 p-3 rounded-2xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 group hover:bg-white dark:hover:bg-slate-700 hover:shadow-xl transition-all duration-500 cursor-pointer" onClick={() => handleNavigate('profile')}>
                            <div className="relative">
                                <DoctorAvatar doctor={doctor} size="md" />
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#7ed957] border-2 border-white dark:border-slate-900 rounded-full animate-pulse" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-black text-[#0f172a] dark:text-slate-200 truncate">
                                    Dr. {doctor?.name?.split(' ')[0]}
                                </p>
                                <p className="text-[9px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest truncate">
                                    {doctor?.specialization}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogoutWithClose}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-2xl hover:bg-red-500 hover:text-white transition-all duration-500 text-xs font-black uppercase tracking-widest"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Top Navbar */}
                <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-40 transition-colors duration-300">
                    <div className="h-full px-4 sm:px-8 flex items-center justify-between">
                        <div className="flex items-center space-x-2 sm:space-x-4">
                            <button
                                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all lg:hidden text-gray-600 dark:text-slate-400"
                            >
                                <Menu className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="flex items-center space-x-2 sm:space-x-6">
                            {/* Search */}
                            <div className="hidden md:flex relative group" ref={searchRef}>
                                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors" />
                                <input
                                    type="text"
                                    placeholder="Search patients..."
                                    className="w-64 pl-11 pr-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-[#38b6ff]/20 outline-none transition-all placeholder:text-gray-400 dark:text-slate-200"
                                    value={navbarSearch}
                                    onChange={(e) => {
                                        setNavbarSearch(e.target.value);
                                        setShowSearchResults(true);
                                    }}
                                    onFocus={() => setShowSearchResults(true)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && navbarSearch.trim()) {
                                            navigate(`/doctor/patients?search=${encodeURIComponent(navbarSearch.trim())}`);
                                            setShowSearchResults(false);
                                        }
                                    }}
                                />

                                {/* Search Results Dropdown */}
                                {showSearchResults && navbarSearch.trim().length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[110] max-h-64 overflow-y-auto animate-in fade-in zoom-in duration-200">
                                        <div className="px-4 py-2 border-b border-gray-50 dark:border-slate-800 mb-1">
                                            <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Patient Results</p>
                                        </div>
                                        {allPatients.filter(p =>
                                            p.patientName.toLowerCase().includes(navbarSearch.toLowerCase()) ||
                                            p.patientPhone.includes(navbarSearch)
                                        ).length > 0 ? (
                                            allPatients
                                                .filter(p =>
                                                    p.patientName.toLowerCase().includes(navbarSearch.toLowerCase()) ||
                                                    p.patientPhone.includes(navbarSearch)
                                                )
                                                .slice(0, 5)
                                                .map(p => (
                                                    <button
                                                        key={p.patientId}
                                                        onClick={() => {
                                                            navigate(`/doctor/patients?search=${encodeURIComponent(p.patientName)}`);
                                                            setShowSearchResults(false);
                                                            setNavbarSearch('');
                                                        }}
                                                        className="w-full px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-slate-800 transition-all flex items-center gap-3"
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500 font-bold text-xs">
                                                            {p.patientName.charAt(0)}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{p.patientName}</p>
                                                            <p className="text-[10px] text-slate-400 truncate">{p.patientPhone}</p>
                                                        </div>
                                                    </button>
                                                ))
                                        ) : (
                                            <div className="px-4 py-8 text-center">
                                                <p className="text-xs text-slate-500 dark:text-slate-500 font-bold uppercase">No results found</p>
                                            </div>
                                        )}
                                        <div className="mt-1 p-2 border-t border-gray-50 dark:border-slate-800">
                                            <button
                                                onClick={() => {
                                                    navigate(`/doctor/patients?search=${encodeURIComponent(navbarSearch.trim())}`);
                                                    setShowSearchResults(false);
                                                }}
                                                className="w-full py-2 bg-[#38b6ff]/10 text-[#38b6ff] rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#38b6ff] hover:text-white transition-all"
                                            >
                                                View all results
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Theme Toggle */}
                            {/* Theme Toggle removed from here as per request */}

                            <div className="h-8 w-px bg-gray-100 dark:bg-slate-800 mx-1"></div>

                            {/* Notifications */}
                            <div className="relative" ref={notificationRef}>
                                <button
                                    onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                                    className={`p-2.5 rounded-xl transition-all relative ${isNotificationOpen ? 'bg-[#38b6ff] text-white' : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    <Bell className="w-5 h-5" />
                                    {hasUnread && (
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-800 animate-pulse"></span>
                                    )}
                                </button>

                                {isNotificationOpen && (
                                    <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-2 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 z-[100] max-h-[70vh] sm:max-h-96 overflow-y-auto">
                                        <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-800">
                                            <p className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Notifications</p>
                                        </div>

                                        {notifications.length === 0 ? (
                                            <div className="px-4 py-8 text-center">
                                                <Bell className="w-8 h-8 text-gray-200 dark:text-slate-700 mx-auto mb-2" />
                                                <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">No new notifications</p>
                                            </div>
                                        ) : (
                                            <div className="py-1">
                                                {notifications.map((notification) => (
                                                    <button
                                                        key={notification._id}
                                                        onClick={() => handleNotificationClick(notification)}
                                                        className={`w-full px-4 py-3 text-left hover:bg-[#38b6ff]/5 transition-all border-l-4 ${notification.isRead
                                                            ? 'border-transparent'
                                                            : 'border-[#38b6ff] bg-[#38b6ff]/5'
                                                            }`}
                                                    >
                                                        <div className="flex items-start space-x-3">
                                                            <div className="w-10 h-10 rounded-full bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff] font-bold text-sm flex-shrink-0">
                                                                {notification.patientName?.charAt(0) || 'P'}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-bold text-[#0f172a] dark:text-slate-200 truncate">
                                                                    New Appointment Request
                                                                </p>
                                                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                                                    {notification.patientName} requested an appointment
                                                                </p>
                                                            </div>
                                                            {!notification.isRead && (
                                                                <div className="w-2 h-2 bg-[#38b6ff] rounded-full flex-shrink-0 mt-2"></div>
                                                            )}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {activePage !== 'dashboard' && (
                                <GoogleTranslate className="scale-75 sm:scale-100 origin-right mr-1" />
                            )}

                            <div className="h-8 w-px bg-gray-100 dark:bg-slate-800 mx-1"></div>

                            {/* Profile Dropdown */}
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                                    className="flex items-center space-x-1.5 sm:space-x-3 p-1 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl transition-all"
                                >
                                    <DoctorAvatar doctor={doctor} size="sm" />
                                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 dark:text-slate-500 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {isProfileOpen && (
                                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 z-[100]">
                                        <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-800 mb-1">
                                            <p className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Account</p>
                                            <p className="text-sm font-bold text-[#0f172a] dark:text-slate-200 mt-1 truncate">{doctor?.email}</p>
                                        </div>

                                        <button
                                            onClick={() => { handleNavigate('profile'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                                        >
                                            <User className="w-4 h-4" />
                                            <span>My Profile</span>
                                        </button>

                                        <button
                                            onClick={() => { handleNavigate('settings'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                                        >
                                            <Settings className="w-4 h-4" />
                                            <span>Settings</span>
                                        </button>

                                        <div className="h-px bg-gray-50 dark:bg-slate-800 mx-4 my-1"></div>

                                        <button
                                            onClick={() => { handleLogoutWithClose(); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all text-sm font-bold"
                                        >
                                            <LogOut className="w-4 h-4" />
                                            <span>Logout</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Content Area */}
                {/* Content Area */}
                <main className="flex-1 min-w-0 overflow-y-auto bg-[#f8fafc] dark:bg-slate-950 transition-colors duration-300 flex flex-col h-[calc(100vh-5rem)]">
                    <div className="p-4 lg:p-10 flex-grow flex flex-col">
                        <div className="flex-grow">
                            {activePage && activePage !== 'dashboard' && (
                                <div className="animate-slide-in-right">
                                    <Breadcrumbs
                                        items={[{ label: activePage.charAt(0).toUpperCase() + activePage.slice(1) }]}
                                        onNavigate={onNavigate}
                                        homeAction="dashboard"
                                    />
                                </div>
                            )}
                            <div className="relative mt-6">
                                {children}
                            </div>
                        </div>
                    </div>
                    <Footer role="doctor" />
                </main>
            </div>

            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 lg:hidden animate-fade-in transition-all duration-500"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default DoctorDashboardLayout;
