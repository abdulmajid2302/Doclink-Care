
import { Users, Calendar, DollarSign, Clock } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, trend, trendUp, color }) => (
    <div className="group bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-slate-200 transition-all duration-300 hover:-translate-y-1">
        <div className="flex items-start justify-between">
            <div
                className="p-4 rounded-2xl shadow-xl relative overflow-hidden group-hover:scale-110 transition-transform duration-700 active:scale-95"
                style={{ background: `linear-gradient(135deg, #38b6ff 0%, #7ed957 100%)` }}
            >
                <div className="absolute inset-0 bg-white/20 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <Icon className="w-6 h-6 text-white relative z-10 drop-shadow-md" />
            </div>
            {trend && (
                <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${trendUp
                    ? 'bg-[#7ed957]/5 text-[#7ed957] border-[#7ed957]/20'
                    : 'bg-red-50 text-red-600 border-red-100'
                    }`}>
                    {trend}
                </span>
            )}
        </div>
        <div className="mt-6">
            <h3 className="text-3xl font-black text-[#0f172a] tracking-tight">{value}</h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-2 group-hover:text-[#38b6ff] transition-colors">{label}</p>
        </div>
    </div>
);

const DashboardStats = ({ stats }) => {
    if (!stats) return null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
                icon={Calendar}
                label="Total Appointments"
                value={stats.totalAppointments}
                color="#38b6ff"
                trend="+12% from last month"
                trendUp={true}
            />
            <StatCard
                icon={Clock}
                label="Pending Requests"
                value={stats.pendingAppointments}
                color="#38b6ff"
            />
            <StatCard
                icon={Users}
                label="Total Patients"
                value={stats.totalPatients}
                color="#7ed957"
                trend="+5 new this week"
                trendUp={true}
            />
            <StatCard
                icon={DollarSign}
                label="Total Earnings"
                value={`PKR ${stats.totalEarnings?.toLocaleString() || 0}`}
                color="#7ed957"
            />
        </div>
    );
};

export default DashboardStats;
