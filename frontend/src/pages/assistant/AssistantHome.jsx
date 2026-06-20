import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, Clock, Users, CheckCircle, TrendingUp, Loader2,
    Sparkles, LayoutGrid, ArrowRight, Activity, UserPlus, AlertCircle
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import CurrencyIcon from '../../components/common/CurrencyIcon';
import api from '../../utils/api';

const STATUS_CONFIG = {
    pending:   { bg: 'bg-amber-50 dark:bg-amber-950/30',   text: 'text-amber-600',  dot: 'bg-amber-400'  },
    confirmed: { bg: 'bg-blue-50 dark:bg-blue-950/30',    text: 'text-blue-600',   dot: 'bg-blue-400'   },
    completed: { bg: 'bg-green-50 dark:bg-green-950/30',  text: 'text-green-600',  dot: 'bg-green-400'  },
    cancelled: { bg: 'bg-red-50 dark:bg-red-950/30',      text: 'text-red-500',    dot: 'bg-red-400'    },
};

const StatCard = ({ icon: Icon, label, value, color, subtitle, trend }) => (
    <div className="bg-white dark:bg-slate-900 rounded-[1.75rem] p-6 border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-start justify-between mb-5">
            <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-black/5 transition-transform group-hover:scale-105"
                style={{ background: `${color}18` }}
            >
                <Icon className="w-5 h-5" style={{ color }} />
            </div>
            {trend !== undefined && (
                <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg ${trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                    <TrendingUp className="w-3 h-3" />
                    {trend >= 0 ? '+' : ''}{trend}%
                </div>
            )}
        </div>
        <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">{value}</h3>
        <p className="text-sm font-bold text-gray-500 mt-1">{label}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
);

const QuickAction = ({ icon: Icon, label, desc, color, onClick }) => (
    <button
        onClick={onClick}
        className="group flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl hover:border-[#7ed957] hover:shadow-md transition-all text-left w-full"
    >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${color}15` }}>
            <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div className="min-w-0 flex-1">
            <p className="font-black text-slate-800 dark:text-white text-sm">{label}</p>
            <p className="text-xs text-gray-400 truncate">{desc}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[#7ed957] group-hover:translate-x-0.5 transition-all shrink-0" />
    </button>
);

const AssistantHome = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState(null);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        loadData();
        const timer = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const loadData = async () => {
        setLoadError(false);
        try {
            const [profileRes, statsRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api('/api/clinic/assistant/dashboard-stats')
            ]);
            setProfile(profileRes.data);
            setStats(statsRes.data.stats);
            setRecent(statsRes.data.recentAppointments || []);
        } catch (err) {
            // Only redirect for genuine auth failures (401/403)
            if (err.status === 401 || err.status === 403) {
                navigate('/assistant/login');
            } else {
                setLoadError(true);
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Loading Dashboard</p>
                </div>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
                <div className="flex flex-col items-center gap-4 text-center p-6">
                    <AlertCircle className="w-12 h-12 text-amber-400" />
                    <p className="font-black text-slate-700 dark:text-white text-lg">Unable to load dashboard</p>
                    <p className="text-sm text-gray-400">Please check your connection and try again.</p>
                    <button
                        onClick={() => { setLoading(true); loadData(); }}
                        className="px-6 py-3 bg-[#7ed957] text-white font-black rounded-2xl text-xs uppercase tracking-widest hover:bg-[#6bc84a] transition-all"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const hour = now.getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    const todayApts = recent.filter(a => {
        const d = a.appointmentDate || a.preferredDate;
        if (!d) return false;
        return new Date(d).toDateString() === now.toDateString();
    });

    return (
        <AssistantDashboardLayout
            activePage="dashboard"
            assistant={profile}
            clinicName={profile?.clinicName}
            doctorName={profile?.doctorName}
        >
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-black text-[#7ed957] uppercase tracking-widest mb-1">{greeting}</p>
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-white">
                            {profile?.name?.split(' ')[0]}
                            <span className="text-gray-300 dark:text-slate-700 mx-2">·</span>
                            <span className="text-xl text-gray-400 font-bold">Clinic Desk</span>
                        </h1>
                        <p className="text-gray-400 text-sm mt-1">Dr. {profile?.doctorName} · {profile?.clinicName}</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => navigate('/assistant/walk-in')}
                            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#7ed957] to-[#6bc84a] text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-[#7ed957]/20 hover:shadow-xl transition-all hover:-translate-y-0.5"
                        >
                            <Sparkles className="w-4 h-4" /> Walk-in
                        </button>
                        <button
                            onClick={() => navigate('/assistant/slots')}
                            className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-700 dark:text-white font-black rounded-2xl text-xs uppercase tracking-widest hover:border-[#7ed957] transition-all"
                        >
                            <LayoutGrid className="w-4 h-4" /> Book Slot
                        </button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        icon={Calendar}
                        label="Total Appointments"
                        value={stats?.totalAppointments ?? 0}
                        color="#38b6ff"
                    />
                    <StatCard
                        icon={AlertCircle}
                        label="Pending"
                        value={stats?.pendingAppointments ?? 0}
                        color="#f59e0b"
                        subtitle="Awaiting action"
                    />
                    <StatCard
                        icon={CheckCircle}
                        label="Completed"
                        value={stats?.completedAppointments ?? 0}
                        color="#7ed957"
                    />
                    <StatCard
                        icon={Users}
                        label="Total Patients"
                        value={stats?.clinicPatients ?? 0}
                        color="#8b5cf6"
                        subtitle="Registered at desk"
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Recent Appointments */}
                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 overflow-hidden">
                        <div className="flex items-center justify-between p-6 border-b border-gray-50 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-xl bg-[#38b6ff]/10 flex items-center justify-center">
                                    <Activity className="w-4 h-4 text-[#38b6ff]" />
                                </div>
                                <h2 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                    Recent Activity
                                </h2>
                            </div>
                            <button
                                onClick={() => navigate('/assistant/appointments')}
                                className="text-xs font-black text-[#38b6ff] uppercase tracking-widest hover:underline flex items-center gap-1"
                            >
                                View All <ArrowRight className="w-3 h-3" />
                            </button>
                        </div>
                        <div className="divide-y divide-gray-50 dark:divide-slate-800">
                            {recent.length === 0 ? (
                                <div className="text-center py-16 text-gray-400">
                                    <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
                                    <p className="font-black text-sm">No appointments yet</p>
                                </div>
                            ) : recent.slice(0, 6).map(apt => {
                                const cfg = STATUS_CONFIG[apt.status] || STATUS_CONFIG.pending;
                                const time = apt.appointmentTime || apt.preferredTime || '—';
                                return (
                                    <div key={apt._id} className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-all">
                                        <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0`}>
                                            <span className="font-black text-sm" style={{}}>{(apt.patientName || '?').charAt(0)}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-black text-slate-800 dark:text-white text-sm truncate">{apt.patientName}</p>
                                            <p className="text-xs text-gray-400 truncate">{apt.specialization} · {time}</p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>
                                                {apt.status}
                                            </span>
                                            <p className="text-xs font-bold text-gray-400 flex items-center gap-1">
                                                <CurrencyIcon className="w-3 h-3" /> {apt.consultationFee}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Panel */}
                    <div className="space-y-4">

                        {/* Revenue Card */}
                        <div className="bg-gradient-to-br from-slate-900 to-[#0f172a] rounded-[2rem] p-6 text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-[#7ed957]/10 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#38b6ff]/10 rounded-full blur-2xl" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-3">
                                    <TrendingUp className="w-4 h-4 text-[#7ed957]" />
                                    <p className="text-[10px] font-black text-white/50 uppercase tracking-widest">Total Revenue</p>
                                </div>
                                <p className="text-3xl font-black">
                                    PKR {(stats?.totalEarnings ?? 0).toLocaleString()}
                                </p>
                                <p className="text-xs text-white/40 mt-1">From completed appointments</p>
                            </div>
                        </div>

                        {/* Today's Queue */}
                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 border border-gray-100 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-[#38b6ff]" />
                                    <p className="text-xs font-black text-gray-500 uppercase tracking-widest">Today's Queue</p>
                                </div>
                                <span className="text-[10px] font-black bg-[#38b6ff]/10 text-[#38b6ff] px-2 py-0.5 rounded-full">
                                    {todayApts.length} apts
                                </span>
                            </div>
                            {todayApts.length === 0 ? (
                                <p className="text-center text-gray-400 text-xs py-4 font-bold">No appointments today</p>
                            ) : (
                                <div className="space-y-2">
                                    {todayApts.slice(0, 4).map(a => {
                                        const cfg = STATUS_CONFIG[a.status] || STATUS_CONFIG.pending;
                                        return (
                                            <div key={a._id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/50">
                                                <div className={`w-2 h-2 rounded-full ${cfg.dot} shrink-0`} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-black text-slate-700 dark:text-slate-200 truncate">{a.patientName}</p>
                                                    <p className="text-[9px] text-gray-400">{a.appointmentTime || a.preferredTime || 'Time TBD'}</p>
                                                </div>
                                                <span className={`text-[9px] font-black uppercase ${cfg.text} shrink-0`}>{a.status}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Quick Actions */}
                        <div className="space-y-2">
                            <QuickAction
                                icon={Sparkles}
                                label="Walk-in Desk"
                                desc="Register new patient & book slot"
                                color="#7ed957"
                                onClick={() => navigate('/assistant/walk-in')}
                            />
                            <QuickAction
                                icon={LayoutGrid}
                                label="Fixed Slots"
                                desc="Book from auto-computed schedule"
                                color="#38b6ff"
                                onClick={() => navigate('/assistant/slots')}
                            />
                            <QuickAction
                                icon={UserPlus}
                                label="Register Patient"
                                desc="Add patient to clinic records"
                                color="#8b5cf6"
                                onClick={() => navigate('/assistant/register')}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantHome;
