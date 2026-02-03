
import { Users, Calendar, DollarSign, Clock, ArrowRight, TrendingUp, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const StatCard = ({ icon: Icon, label, value, trend, trendUp, color, onClick, clickable = false, subtitle }) => {
    const CardWrapper = clickable ? 'button' : 'div';

    return (
        <CardWrapper
            onClick={onClick}
            className={`group bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800 hover:shadow-xl hover:border-gray-200 dark:hover:border-slate-700 transition-all duration-300 hover:-translate-y-1 w-full text-left relative overflow-hidden ${clickable ? 'cursor-pointer active:scale-[0.98]' : ''
                }`}
        >
            {/* Decorative gradient background on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-green-50/50 dark:from-blue-900/10 dark:to-green-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                    <div
                        className="p-3 rounded-xl shadow-lg relative overflow-hidden group-hover:scale-105 transition-transform duration-500"
                        style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)` }}
                    >
                        <div className="absolute inset-0 bg-white/10 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <Icon className="w-5 h-5 text-white relative z-10 drop-shadow-sm" strokeWidth={2.5} />
                    </div>

                    {clickable && (
                        <div className="p-2 rounded-lg bg-gray-50 dark:bg-slate-800 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors duration-300">
                            <ArrowRight className="w-4 h-4 text-gray-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-[#38b6ff] group-hover:translate-x-0.5 transition-all duration-300" strokeWidth={2.5} />
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-slate-100 tracking-tight">{value}</h3>
                    <p className="text-sm font-semibold text-gray-500 dark:text-slate-400 group-hover:text-gray-700 dark:group-hover:text-slate-200 transition-colors">{label}</p>

                    {subtitle && (
                        <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">{subtitle}</p>
                    )}

                    {trend && (
                        <div className="flex items-center gap-1.5 pt-2">
                            <TrendingUp className={`w-3.5 h-3.5 ${trendUp ? 'text-green-600' : 'text-red-600'}`} strokeWidth={2.5} />
                            <span className={`text-xs font-bold ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
                                {trend}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </CardWrapper>
    );
};

const DashboardStats = ({ stats }) => {
    const navigate = useNavigate();

    if (!stats) return null;

    const handleCardClick = (filter) => {
        navigate(`/doctor/appointments?filter=${filter}`);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            <StatCard
                icon={Calendar}
                label="Total Appointments"
                value={stats.totalAppointments || 0}
                color="#38b6ff"
                trend="+12%"
                trendUp={true}
                clickable={true}
                onClick={() => handleCardClick('all')}
                subtitle="View all appointments"
            />
            <StatCard
                icon={Clock}
                label="Pending Requests"
                value={stats.pendingAppointments || 0}
                color="#f59e0b"
                clickable={true}
                onClick={() => handleCardClick('pending')}
                subtitle="Awaiting your response"
            />
            <StatCard
                icon={CheckCircle}
                label="Confirmed Today"
                value={stats.confirmedAppointments || 0}
                color="#10b981"
                clickable={true}
                onClick={() => handleCardClick('confirmed')}
                subtitle="Scheduled appointments"
            />
            <StatCard
                icon={DollarSign}
                label="Total Revenue"
                value={`PKR ${(stats.totalEarnings || 0).toLocaleString()}`}
                color="#10b981"
                trend="+15%"
                trendUp={true}
                subtitle="From completed appointments"
            />
        </div>
    );
};

export default DashboardStats;
