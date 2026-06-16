import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Users, CheckCircle, TrendingUp, Loader2 } from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import CurrencyIcon from '../../components/common/CurrencyIcon';
import api from '../../utils/api';

const StatCard = ({ icon: Icon, label, value, color, subtitle }) => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-start justify-between mb-4">
            <div className="p-3 rounded-xl text-white" style={{ background: color }}>
                <Icon className="w-5 h-5" />
            </div>
        </div>
        <h3 className="text-3xl font-black text-slate-900 dark:text-white">{value}</h3>
        <p className="text-sm font-bold text-gray-500 mt-1">{label}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
);

const AssistantHome = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState(null);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [profileRes, statsRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api('/api/clinic/assistant/dashboard-stats')
            ]);
            setProfile(profileRes.data);
            setStats(statsRes.data.stats);
            setRecent(statsRes.data.recentAppointments || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
            </div>
        );
    }

    return (
        <AssistantDashboardLayout
            activePage="dashboard"
            assistant={profile}
            clinicName={profile?.clinicName}
            doctorName={profile?.doctorName}
        >
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white">
                        Welcome, {profile?.name?.split(' ')[0]}
                    </h1>
                    <p className="text-gray-400 text-sm mt-1">Clinic overview for Dr. {profile?.doctorName}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={Calendar} label="Total Appointments" value={stats?.totalAppointments ?? 0} color="#38b6ff" />
                    <StatCard icon={Clock} label="Pending Requests" value={stats?.pendingAppointments ?? 0} color="#f59e0b" subtitle="Awaiting action" />
                    <StatCard icon={CheckCircle} label="Completed" value={stats?.completedAppointments ?? 0} color="#7ed957" />
                    <StatCard icon={Users} label="Clinic Patients" value={stats?.clinicPatients ?? 0} color="#8b5cf6" subtitle="Registered at desk" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">Recent Appointments</h2>
                            <button onClick={() => navigate('/assistant/appointments')} className="text-xs font-black text-[#38b6ff] uppercase tracking-widest hover:underline">
                                View All
                            </button>
                        </div>
                        <div className="space-y-3">
                            {recent.length === 0 ? (
                                <p className="text-center text-gray-400 py-8 text-sm font-bold">No appointments yet</p>
                            ) : recent.map(apt => (
                                <div key={apt._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl">
                                    <div>
                                        <p className="font-black text-slate-800 dark:text-white">{apt.patientName}</p>
                                        <p className="text-xs text-gray-400">{apt.specialization}</p>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${apt.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                                            apt.status === 'confirmed' ? 'bg-blue-100 text-blue-600' :
                                                apt.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'
                                            }`}>{apt.status}</span>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center justify-end gap-1">
                                            <CurrencyIcon className="w-3 h-3" /> {apt.consultationFee}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-[#7ed957] to-[#38b6ff] rounded-[2rem] p-6 text-white">
                        <TrendingUp className="w-8 h-8 mb-4 opacity-80" />
                        <p className="text-sm font-bold opacity-80 uppercase tracking-widest">Total Revenue</p>
                        <p className="text-4xl font-black mt-2">PKR {(stats?.totalEarnings ?? 0).toLocaleString()}</p>
                        <p className="text-xs opacity-70 mt-2">From completed appointments</p>
                        <div className="mt-6 space-y-2">
                            <button onClick={() => navigate('/assistant/slots')} className="w-full py-3 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                                Book Fixed Slot
                            </button>
                            <button onClick={() => navigate('/assistant/register')} className="w-full py-3 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                                Register Walk-in
                            </button>
                            <button onClick={() => navigate('/assistant/patients')} className="w-full py-3 bg-white text-[#0f172a] hover:bg-white/90 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                                Patient History
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantHome;
