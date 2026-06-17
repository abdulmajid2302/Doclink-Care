import {
    Activity, Calendar, Users, UserPlus, LogOut, Menu, Building2, ClipboardList, LayoutGrid, Sparkles
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import Footer from '../common/Footer';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-300 ${active
            ? 'bg-[#7ed957] text-white shadow-lg shadow-[#7ed957]/20'
            : 'text-[#0f172a]/60 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
            }`}
    >
        <Icon className="w-5 h-5" />
        <span className="font-bold tracking-tight text-sm">{label}</span>
    </button>
);

const AssistantDashboardLayout = ({ children, activePage, assistant, clinicName, doctorName }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const navigate = useNavigate();
    const { logout } = useAuth();

    const routes = {
        dashboard: '/assistant/home',
        walkin: '/assistant/walk-in',
        slots: '/assistant/slots',
        appointments: '/assistant/appointments',
        patients: '/assistant/patients',
        register: '/assistant/register'
    };

    const handleNavigate = (page) => {
        setIsSidebarOpen(false);
        navigate(routes[page] || '/assistant/home');
    };

    const handleLogout = async () => {
        await logout('assistant');
        toast.success('Logged out');
        navigate('/assistant/login');
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex">
            <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 transition-transform duration-500 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static`}>
                <div className="flex flex-col h-full">
                    <div className="p-8">
                        <div className="flex items-center space-x-2 cursor-pointer" onClick={() => handleNavigate('dashboard')}>
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-xl flex items-center justify-center border border-gray-50 dark:border-slate-700">
                                <img src={logo} alt="DocLink" className="w-8 h-8 rounded-lg object-cover" />
                            </div>
                            <div>
                                <h1 className="text-lg font-black tracking-tight">
                                    <span className="text-[#7ed957]">Clinic</span> <span className="text-[#38b6ff]">Desk</span>
                                </h1>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Assistant Portal</p>
                            </div>
                        </div>
                        {clinicName && (
                            <div className="mt-4 p-3 bg-[#7ed957]/5 border border-[#7ed957]/20 rounded-xl">
                                <p className="text-[10px] font-black text-[#7ed957] uppercase tracking-widest">Clinic</p>
                                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{clinicName}</p>
                                {doctorName && <p className="text-[10px] text-gray-400 mt-0.5">Dr. {doctorName}</p>}
                            </div>
                        )}
                    </div>

                    <nav className="flex-1 space-y-2 px-6">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2">Main Menu</p>
                        <SidebarItem icon={Activity} label="Dashboard" active={activePage === 'dashboard'} onClick={() => handleNavigate('dashboard')} />
                        <SidebarItem icon={Sparkles} label="Walk-in Desk" active={activePage === 'walkin'} onClick={() => handleNavigate('walkin')} />
                        <SidebarItem icon={LayoutGrid} label="Fixed Slots" active={activePage === 'slots'} onClick={() => handleNavigate('slots')} />
                        <SidebarItem icon={Calendar} label="Appointments" active={activePage === 'appointments'} onClick={() => handleNavigate('appointments')} />
                        <SidebarItem icon={Users} label="Patient History" active={activePage === 'patients'} onClick={() => handleNavigate('patients')} />
                        <SidebarItem icon={UserPlus} label="Register Patient" active={activePage === 'register'} onClick={() => handleNavigate('register')} />
                    </nav>

                    <div className="mt-auto border-t border-gray-50 dark:border-slate-800 p-6">
                        <div className="flex items-center gap-3 mb-4 p-3 rounded-2xl bg-gray-50 dark:bg-slate-800">
                            <div className="w-10 h-10 rounded-xl bg-[#7ed957]/10 flex items-center justify-center">
                                <ClipboardList className="w-5 h-5 text-[#7ed957]" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-black text-slate-800 dark:text-white truncate">{assistant?.name || 'Assistant'}</p>
                                <p className="text-[10px] text-gray-400 truncate">{assistant?.email}</p>
                            </div>
                        </div>
                        <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-3 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-2xl hover:bg-red-500 hover:text-white transition-all text-xs font-black uppercase tracking-widest">
                            <LogOut className="w-4 h-4" /> Logout
                        </button>
                    </div>
                </div>
            </aside>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-40 lg:hidden">
                    <div className="h-full px-4 flex items-center justify-between">
                        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800">
                            <Menu className="w-6 h-6" />
                        </button>
                        <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-[#7ed957]" />
                            <span className="text-xs font-black uppercase tracking-widest text-gray-500">Clinic Desk</span>
                        </div>
                    </div>
                </header>
                <main className="flex-1">{children}</main>
                <Footer />
            </div>

            {isSidebarOpen && (
                <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
            )}
        </div>
    );
};

export default AssistantDashboardLayout;
