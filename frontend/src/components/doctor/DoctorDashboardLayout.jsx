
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
    User
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.jpg';
import DoctorAvatar from './DoctorAvatar';
import Breadcrumbs from '../Breadcrumbs';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-500 relative group ${active
            ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-500/10 font-black translate-x-1'
            : 'text-[#0f172a]/60 hover:bg-gray-50 hover:text-[#0f172a]'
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
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [hasUnread, setHasUnread] = useState(false);
    const dropdownRef = useRef(null);
    const notificationRef = useRef(null);

    // Fetch notifications
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                const response = await fetch(`${API_URL}/api/doctor/notifications`, {
                    credentials: 'include'
                });
                if (response.ok) {
                    const result = await response.json();
                    if (result.success) {
                        setNotifications(result.data || []);
                        setHasUnread(result.data?.some(n => !n.isRead) || false);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch notifications:', error);
            }
        };
        fetchNotifications();
        // Poll for new notifications every 30 seconds
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setIsNotificationOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNotificationClick = async (notification) => {
        // Mark as read
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
            await fetch(`${API_URL}/api/doctor/notifications/read`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ notificationId: notification._id })
            });
            // Update local state
            setNotifications(prev => prev.map(n =>
                n._id === notification._id ? { ...n, isRead: true } : n
            ));
            setHasUnread(notifications.some(n => n._id !== notification._id && !n.isRead));
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
        // Navigate to profile
        setIsNotificationOpen(false);
        onNavigate('profile');
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Top Navbar - Full Width */}
            <header className="bg-white border-b border-gray-100 sticky top-0 z-[60] w-full">
                <div className="px-4 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <button
                            className="lg:hidden p-2 text-gray-400 hover:text-[#0f172a] transition-colors"
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <div
                            className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => onNavigate('dashboard')}
                        >
                            <img
                                src={logo}
                                alt="DocLink Logo"
                                className="w-10 h-10 rounded-xl object-cover"
                            />
                            <span className="text-xl font-black tracking-tight text-[#7ed957]">
                                Doc<span className="text-[#38b6ff]">Link</span>
                            </span>
                        </div>
                    </div>

                    <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
                        <div className="relative w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search appointment, patient..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-[#38b6ff]/20 transition-all text-[#0f172a] font-medium"
                            />
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 lg:space-x-4">
                        {/* Notification Bell */}
                        <div className="relative" ref={notificationRef}>
                            <button
                                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                                className="relative p-2 text-gray-400 hover:text-[#0f172a] transition-colors"
                            >
                                <Bell className="w-5 h-5" />
                                {hasUnread && (
                                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                                )}
                            </button>

                            {/* Notification Dropdown */}
                            {isNotificationOpen && (
                                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 animate-in fade-in zoom-in duration-200 z-[100] max-h-96 overflow-y-auto">
                                    <div className="px-4 py-3 border-b border-gray-50">
                                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Notifications</p>
                                    </div>

                                    {notifications.length === 0 ? (
                                        <div className="px-4 py-8 text-center">
                                            <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                                            <p className="text-sm text-gray-500 font-medium">No new notifications</p>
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
                                                            <p className="text-sm font-bold text-[#0f172a] truncate">
                                                                New Appointment Request
                                                            </p>
                                                            <p className="text-xs text-gray-500 mt-0.5">
                                                                {notification.patientName} requested an appointment
                                                            </p>
                                                            <p className="text-[10px] text-gray-400 mt-1">
                                                                {new Date(notification.createdAt).toLocaleDateString()}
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

                        <div className="h-8 w-px bg-gray-100 mx-1"></div>

                        {/* Profile Dropdown */}
                        <div className="relative" ref={dropdownRef}>
                            <button
                                onClick={() => setIsProfileOpen(!isProfileOpen)}
                                className="flex items-center space-x-3 p-1 hover:bg-gray-50 rounded-xl transition-all"
                            >
                                <DoctorAvatar doctor={doctor} size="sm" />
                                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isProfileOpen && (
                                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 animate-in fade-in zoom-in duration-200 z-[100]">
                                    <div className="px-4 py-3 border-b border-gray-50 mb-1">
                                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Account</p>
                                        <p className="text-sm font-bold text-[#0f172a] mt-1 truncate">{doctor?.email}</p>
                                    </div>

                                    <button
                                        onClick={() => { onNavigate('profile'); setIsProfileOpen(false); }}
                                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                                    >
                                        <User className="w-4 h-4" />
                                        <span>My Profile</span>
                                    </button>

                                    <button
                                        onClick={() => { onNavigate('settings'); setIsProfileOpen(false); }}
                                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                                    >
                                        <Settings className="w-4 h-4" />
                                        <span>Settings</span>
                                    </button>

                                    <div className="h-px bg-gray-50 mx-4 my-1"></div>

                                    <button
                                        onClick={() => { onLogout(); setIsProfileOpen(false); }}
                                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-red-500 hover:bg-red-50 transition-all text-sm font-bold"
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

            <div className="flex-1 flex overflow-hidden">
                {/* Mobile Sidebar Overlay */}
                {isSidebarOpen && (
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 lg:hidden mt-[73px] animate-fade-in transition-all duration-500"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                )}

                {/* Sidebar */}
                <aside
                    className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-100 transform transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
                        }`}
                >
                    <div className="h-full flex flex-col p-6 animate-fade-in [animation-delay:300ms]">
                        {/* Navigation */}
                        <nav className="flex-1 space-y-2">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-3">Main Menu</p>
                            <SidebarItem
                                icon={Activity}
                                label="Dashboard"
                                active={activePage === 'dashboard'}
                                onClick={() => onNavigate('dashboard')}
                            />
                            <SidebarItem
                                icon={Calendar}
                                label="Appointments"
                                active={activePage === 'appointments'}
                                onClick={() => onNavigate('appointments')}
                            />
                            <SidebarItem
                                icon={Users}
                                label="Patients"
                                active={activePage === 'patients'}
                                onClick={() => onNavigate('patients')}
                            />
                            <SidebarItem
                                icon={User}
                                label="Profile"
                                active={activePage === 'profile'}
                                onClick={() => onNavigate('profile')}
                            />
                            <SidebarItem
                                icon={Settings}
                                label="Settings"
                                active={activePage === 'settings'}
                                onClick={() => onNavigate('settings')}
                            />
                        </nav>

                        {/* User Profile */}
                        <div className="mt-auto border-t border-gray-50 pt-6 animate-slide-in-bottom [animation-delay:400ms]">
                            <div className="flex items-center space-x-3 mb-6 p-3 rounded-2xl bg-gray-50 border border-gray-100 group hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500 cursor-pointer" onClick={() => onNavigate('profile')}>
                                <div className="relative">
                                    <DoctorAvatar doctor={doctor} size="md" />
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#7ed957] border-2 border-white rounded-full shadow-sm animate-pulse" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-black text-[#0f172a] truncate group-hover:text-[#38b6ff] transition-colors">
                                        Dr. {doctor?.name?.split(' ')[0]}
                                    </p>
                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">
                                        {doctor?.specialization}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={onLogout}
                                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-500 hover:text-white hover:shadow-lg hover:shadow-red-500/20 transition-all duration-500 text-xs font-black uppercase tracking-widest active:scale-95"
                            >
                                <LogOut className="w-4 h-4" />
                                <span>Logout</span>
                            </button>
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 min-w-0 overflow-auto bg-[#f8fafc]">
                    <div className="p-4 lg:p-10 animate-fade-in [animation-delay:200ms]">
                        {activePage !== 'dashboard' && (
                            <div className="animate-slide-in-right">
                                <Breadcrumbs
                                    items={[{ label: activePage.charAt(0).toUpperCase() + activePage.slice(1) }]}
                                    onNavigate={onNavigate}
                                    homeAction="dashboard"
                                />
                            </div>
                        )}
                        <div className="animate-slide-in-bottom [animation-delay:300ms]">
                            {children}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default DoctorDashboardLayout;
