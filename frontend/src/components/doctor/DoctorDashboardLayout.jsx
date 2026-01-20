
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

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${active
            ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-200'
            : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
            }`}
    >
        <Icon className="w-5 h-5" />
        <span className="font-medium">{label}</span>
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
        <div className="min-h-screen bg-gray-50 flex">
            {/* Sidebar */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
            >
                <div className="h-full flex flex-col p-6">
                    {/* Logo */}
                    <div
                        className="flex items-center space-x-3 mb-10 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => onNavigate('dashboard')}
                    >
                        <img
                            src={logo}
                            alt="DocLink Logo"
                            className="w-10 h-10 rounded-xl object-cover"
                        />
                        <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent dark:from-gray-100 dark:to-gray-300">
                            DocLink
                        </span>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 space-y-2">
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
                    <div className="border-t border-gray-100 pt-6">
                        <div className="flex items-center space-x-3 mb-4">
                            <DoctorAvatar doctor={doctor} size="md" />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                    Dr. {doctor?.name}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                    {doctor?.specialization}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onLogout}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 overflow-auto">
                {/* Header */}
                <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
                    <div className="px-8 py-4 flex items-center justify-between">
                        <button
                            className="lg:hidden p-2 text-gray-500"
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        >
                            <Menu className="w-6 h-6" />
                        </button>

                        <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
                            <div className="relative w-full">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search appointment, patient..."
                                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-100 transition-all"
                                />
                            </div>
                        </div>

                        <div className="flex items-center space-x-4">
                            {/* Notification Bell */}
                            <div className="relative" ref={notificationRef}>
                                <button
                                    onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                                    className="relative p-2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                                >
                                    <Bell className="w-5 h-5" />
                                    {hasUnread && (
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-800 animate-pulse"></span>
                                    )}
                                </button>

                                {/* Notification Dropdown */}
                                {isNotificationOpen && (
                                    <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 py-2 animate-in fade-in zoom-in duration-200 z-[100] max-h-96 overflow-y-auto">
                                        <div className="px-4 py-3 border-b border-gray-50 dark:border-gray-700">
                                            <p className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Notifications</p>
                                        </div>

                                        {notifications.length === 0 ? (
                                            <div className="px-4 py-8 text-center">
                                                <Bell className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                                                <p className="text-sm text-gray-500 dark:text-gray-400">No new notifications</p>
                                            </div>
                                        ) : (
                                            <div className="py-1">
                                                {notifications.map((notification) => (
                                                    <button
                                                        key={notification._id}
                                                        onClick={() => handleNotificationClick(notification)}
                                                        className={`w-full px-4 py-3 text-left hover:bg-blue-50 dark:hover:bg-gray-700 transition-all border-l-4 ${notification.isRead
                                                            ? 'border-transparent'
                                                            : 'border-blue-500 bg-blue-50/30 dark:bg-blue-900/20'
                                                            }`}
                                                    >
                                                        <div className="flex items-start space-x-3">
                                                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-sm flex-shrink-0">
                                                                {notification.patientName?.charAt(0) || 'P'}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                                                                    New Appointment Request
                                                                </p>
                                                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                                                                    {notification.patientName} requested an appointment
                                                                </p>
                                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                                                    {new Date(notification.createdAt).toLocaleDateString()}
                                                                </p>
                                                            </div>
                                                            {!notification.isRead && (
                                                                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2"></div>
                                                            )}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="h-8 w-px bg-gray-200 dark:bg-gray-700 mx-2"></div>

                            {/* Profile Dropdown */}
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                                    className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded-xl transition-all border border-transparent hover:border-gray-100"
                                >
                                    <DoctorAvatar doctor={doctor} size="sm" />
                                    <div className="hidden sm:block text-left">
                                        <p className="text-xs font-bold text-gray-900 leading-none">Dr. {doctor?.name?.split(' ')[0]}</p>
                                        <p className="text-[9px] text-gray-400 font-medium mt-1 uppercase tracking-wider">{doctor?.specialization}</p>
                                    </div>
                                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {isProfileOpen && (
                                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 animate-in fade-in zoom-in duration-200 z-[100]">
                                        <div className="px-4 py-3 border-b border-gray-50 mb-1">
                                            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Account</p>
                                            <p className="text-sm font-bold text-gray-800 mt-1 truncate">{doctor?.email}</p>
                                        </div>

                                        <button
                                            onClick={() => { onNavigate('dashboard'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all text-sm font-bold"
                                        >
                                            <Activity className="w-4 h-4" />
                                            <span>Dashboard</span>
                                        </button>

                                        <button
                                            onClick={() => { onNavigate('profile'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all text-sm font-bold"
                                        >
                                            <User className="w-4 h-4" />
                                            <span>My Profile</span>
                                        </button>

                                        <button
                                            onClick={() => { onNavigate('settings'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all text-sm font-bold"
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

                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default DoctorDashboardLayout;
