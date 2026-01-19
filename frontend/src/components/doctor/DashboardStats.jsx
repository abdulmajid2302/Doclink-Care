
import { Users, Calendar, DollarSign, Clock } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, trend, trendUp, color }) => (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
            <div className={`p-3 rounded-xl ${color}`}>
                <Icon className="w-6 h-6 text-white" />
            </div>
            {trend && (
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${trendUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                    }`}>
                    {trend}
                </span>
            )}
        </div>
        <div className="mt-4">
            <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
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
                color="bg-blue-500"
                trend="+12% from last month"
                trendUp={true}
            />
            <StatCard
                icon={Clock}
                label="Pending Requests"
                value={stats.pendingAppointments}
                color="bg-orange-500"
            />
            <StatCard
                icon={Users}
                label="Total Patients"
                value={stats.totalPatients}
                color="bg-purple-500"
                trend="+5 new this week"
                trendUp={true}
            />
            <StatCard
                icon={DollarSign}
                label="Total Earnings"
                value={`PKR ${stats.totalEarnings?.toLocaleString() || 0}`}
                color="bg-green-500"
            />
        </div>
    );
};

export default DashboardStats;
