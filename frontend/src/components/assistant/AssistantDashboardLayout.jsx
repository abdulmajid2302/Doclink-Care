import {
    Calendar, Users, UserPlus, LogOut, Menu, Building2,
    LayoutGrid, Sparkles, X, Clock, Home, ChevronRight
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import Footer from '../common/Footer';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', icon: Home, route: '/assistant/home' },
    { key: 'walkin', label: 'Walk-in Desk', icon: Sparkles, route: '/assistant/walk-in' },
    { key: 'slots', label: 'Fixed Slots', icon: LayoutGrid, route: '/assistant/slots' },
    { key: 'appointments', label: 'Appointments', icon: Calendar, route: '/assistant/appointments' },
    { key: 'patients', label: 'Patient History', icon: Users, route: '/assistant/patients' },
    { key: 'register', label: 'Register Patient', icon: UserPlus, route: '/assistant/register' },
];

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
            active
                ? 'bg-gradient-to-r from-[#7ed957] to-[#6bc84a] text-white shadow-lg shadow-[#7ed957]/25'
                : 'text-slate-500 dark:text-slate-400 hover:bg-[#7ed957]/8 dark:hover:bg-slate-800 hover:text-[#7ed957]'
        }`}
    >
        <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                active ? 'bg-white/20' : 'bg-gray-100 dark:bg-slate-800 group-hover:bg-[#7ed957]/15'
            }`}>
                <Icon className="w-4 h-4" />
            </div>
            <span className="font-bold tracking-tight text-sm">{label}</span>
        </div>
        {active && <ChevronRight className="w-4 h-4 opacity-70" />}
    </button>
);

const MobileNavItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all ${
            active ? 'text-[#7ed957]' : 'text-gray-400'
        }`}
    >
        <Icon className={`w-5 h-5 ${active ? 'text-[#7ed957]' : 'text-gray-400'}`} />
        <span className="text-[9px] font-black uppercase tracking-widest leading-none">{label.split(' ')[0]}</span>
    </button>
);

/**
 * SidebarContent is extracted as a top-level component so React does NOT remount it
 * on every parent render. Defining it inside the parent render function would create
 * a new component type each time, causing full remounts and state resets.
 */
const SidebarContent = ({ assistant, clinicName, doctorName, activePage, timeStr, dateStr, shift, shiftColor, onNavigate, onLogout }) => (
    <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-slate-800">
            <div
                className="flex items-center gap-3 cursor-pointer mb-5"
                onClick={() => onNavigate('/assistant/home')}
            >
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-md flex items-center justify-center border border-gray-100 dark:border-slate-700 shrink-0">
                    <img src={logo} alt="DocLink" className="w-8 h-8 rounded-lg object-cover" />
                </div>
                <div>
                    <h1 className="text-base font-black tracking-tight leading-none">
                        <span className="text-[#7ed957]">Clinic</span>{' '}
                        <span className="text-[#38b6ff]">Desk</span>
                    </h1>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                        Assistant Portal
                    </p>
                </div>
            </div>

            {/* Live Clock */}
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

            {/* Clinic Info */}
            {clinicName && (
                <div className="mt-4 p-3.5 bg-[#7ed957]/5 border border-[#7ed957]/20 rounded-xl">
                    <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#7ed957]/10 flex items-center justify-center shrink-0 mt-0.5">
                            <Building2 className="w-4 h-4 text-[#7ed957]" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[9px] font-black text-[#7ed957] uppercase tracking-widest">Active Clinic</p>
                            <p className="text-xs font-black text-slate-700 dark:text-slate-200 truncate mt-0.5">{clinicName}</p>
                            {doctorName && (
                                <p className="text-[10px] text-gray-400 mt-0.5">Dr. {doctorName}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-4 mb-3">
                Main Menu
            </p>
            {NAV_ITEMS.map(item => (
                <SidebarItem
                    key={item.key}
                    icon={item.icon}
                    label={item.label}
                    active={activePage === item.key}
                    onClick={() => onNavigate(item.route)}
                />
            ))}
        </nav>

        {/* Footer — User Info + Logout */}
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
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all text-xs font-black uppercase tracking-widest group"
            >
                <LogOut className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                Logout
            </button>
        </div>
    </div>
);

const AssistantDashboardLayout = ({ children, activePage, assistant, clinicName, doctorName }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const navigate = useNavigate();
    const { logout } = useAuth();

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleNavigate = (route) => {
        setIsSidebarOpen(false);
        navigate(route);
    };

    const handleLogout = async () => {
        await logout('assistant');
        toast.success('Logged out successfully');
        navigate('/assistant/login');
    };

    const timeStr = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const dateStr = currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const hour = currentTime.getHours();
    const shift = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
    const shiftColor = hour < 12 ? 'text-amber-500' : hour < 17 ? 'text-[#38b6ff]' : 'text-purple-500';

    const sidebarProps = {
        assistant,
        clinicName,
        doctorName,
        activePage,
        timeStr,
        dateStr,
        shift,
        shiftColor,
        onNavigate: handleNavigate,
        onLogout: handleLogout,
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex page-shell">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 flex-col shrink-0 sticky top-0 h-screen">
                <SidebarContent {...sidebarProps} />
            </aside>

            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                    <aside className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 lg:hidden shadow-2xl">
                        <div className="flex justify-end p-4">
                            <button
                                onClick={() => setIsSidebarOpen(false)}
                                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <SidebarContent {...sidebarProps} />
                    </aside>
                </>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Mobile Top Header */}
                <header className="h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-30 lg:hidden">
                    <div className="h-full px-4 flex items-center justify-between">
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div className="flex items-center gap-2">
                            <img src={logo} alt="DocLink" className="w-7 h-7 rounded-lg object-cover" />
                            <div>
                                <span className="text-sm font-black text-[#7ed957]">Clinic</span>
                                <span className="text-sm font-black text-[#38b6ff]"> Desk</span>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-black text-slate-700 dark:text-slate-200">{timeStr}</p>
                            <p className={`text-[9px] font-black uppercase ${shiftColor}`}>{shift}</p>
                        </div>
                    </div>
                </header>

                <main className="flex-1 pb-24 lg:pb-0">
                    {children}
                </main>

                <Footer />

                {/* Mobile Bottom Navigation */}
                <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 px-2 py-2 safe-bottom">
                    <div className="flex items-center justify-around">
                        {NAV_ITEMS.slice(0, 5).map(item => (
                            <MobileNavItem
                                key={item.key}
                                icon={item.icon}
                                label={item.label}
                                active={activePage === item.key}
                                onClick={() => handleNavigate(item.route)}
                            />
                        ))}
                    </div>
                </nav>
            </div>
        </div>
    );
};

export default AssistantDashboardLayout;
