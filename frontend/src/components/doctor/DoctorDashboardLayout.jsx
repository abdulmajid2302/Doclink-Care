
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
    const dropdownRef = useRef(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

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
                        <div className="w-10 h-10 bg-[#38b6ff] rounded-xl flex items-center justify-center">
                            <Activity className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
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
                            icon={Settings}
                            label="Settings"
                            active={activePage === 'settings'}
                            onClick={() => onNavigate('settings')}
                        />
                    </nav>

                    {/* User Profile */}
                    <div className="border-t border-gray-100 pt-6">
                        <div className="flex items-center space-x-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold">
                                {doctor?.name?.charAt(0) || 'D'}
                            </div>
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
                            <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
                                <Bell className="w-5 h-5" />
                                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                            </button>
                            <div className="h-8 w-px bg-gray-200 mx-2"></div>

                            {/* Profile Dropdown */}
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                                    className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded-xl transition-all border border-transparent hover:border-gray-100"
                                >
                                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-black text-xs">
                                        {doctor?.name?.charAt(0) || 'D'}
                                    </div>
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
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all text-sm font-bold"
                                        >
                                            <Activity className="w-4 h-4" />
                                            <span>Dashboard</span>
                                        </button>

                                        <button
                                            onClick={() => { onNavigate('settings'); setIsProfileOpen(false); }}
                                            className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all text-sm font-bold"
                                        >
                                            <Settings className="w-4 h-4" />
                                            <span>Profile Settings</span>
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
