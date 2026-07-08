import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import Footer from "../../components/common/Footer";
import { TrendingUp, Users, Stethoscope, Calendar, Activity, BarChart2, PieChart, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { TOAST } from "../../utils/toastMessages";
import api from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";

const COLORS = ['#38b6ff', '#7ed957', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#f97316', '#ec4899'];

const BarChart = ({ data, labels, color = '#38b6ff', maxVal }) => {
    const max = maxVal || Math.max(...data, 1);
    return (
        <div className="flex items-end gap-2 h-40 mt-4">
            {data.map((val, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[9px] font-bold text-slate-400">{val}</span>
                    <div
                        className="w-full rounded-t-lg transition-all duration-700"
                        style={{
                            height: `${max > 0 ? (val / max) * 120 : 0}px`,
                            backgroundColor: color,
                            minHeight: val > 0 ? '4px' : '0px',
                            opacity: 0.85
                        }}
                    />
                    <span className="text-[8px] text-slate-500 font-medium text-center leading-tight"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '40px' }}>
                        {labels[i]?.split(' ')[0]}
                    </span>
                </div>
            ))}
        </div>
    );
};

const DonutChart = ({ data, total }) => {
    if (!data || data.length === 0) return <div className="text-slate-400 text-center p-8">No data</div>;

    let cumAngle = 0;
    const radius = 60;
    const cx = 80;
    const cy = 80;

    const slices = data.map((item, i) => {
        const pct = total > 0 ? item.count / total : 0;
        const startAngle = cumAngle;
        const endAngle = cumAngle + pct * 360;
        cumAngle = endAngle;

        const toRad = deg => (deg - 90) * Math.PI / 180;
        const x1 = cx + radius * Math.cos(toRad(startAngle));
        const y1 = cy + radius * Math.sin(toRad(startAngle));
        const x2 = cx + radius * Math.cos(toRad(endAngle));
        const y2 = cy + radius * Math.sin(toRad(endAngle));
        const largeArc = endAngle - startAngle > 180 ? 1 : 0;

        return { ...item, x1, y1, x2, y2, largeArc, cx, cy, radius, color: COLORS[i % COLORS.length], pct };
    });

    return (
        <div className="flex items-center gap-6">
            <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx={cx} cy={cy} r={radius + 8} fill="none" stroke="currentColor" strokeWidth="1" className="text-slate-100 dark:text-slate-800" />
                {slices.map((s, i) => (
                    <path key={i}
                        d={`M ${cx} ${cy} L ${s.x1} ${s.y1} A ${radius} ${radius} 0 ${s.largeArc} 1 ${s.x2} ${s.y2} Z`}
                        fill={s.color}
                        opacity="0.85"
                    />
                ))}
                <circle cx={cx} cy={cy} r={radius * 0.55} fill="white" className="dark:fill-slate-900" />
                <text x={cx} y={cy - 4} textAnchor="middle" className="fill-slate-900 dark:fill-white" style={{ fontSize: '14px', fontWeight: '900' }}>{total}</text>
                <text x={cx} y={cy + 12} textAnchor="middle" style={{ fontSize: '8px', fill: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 }}>Total</text>
            </svg>
            <div className="space-y-2 flex-1">
                {slices.map((s, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider capitalize">{s.name || s.status}</span>
                        </div>
                        <span className="text-[10px] font-black text-slate-800 dark:text-slate-200">{s.count} <span className="text-slate-400">({Math.round(s.pct * 100)}%)</span></span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const AdminAnalytics = () => {
    const [analyticsData, setAnalyticsData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [adminInfo, setAdminInfo] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const adminData = localStorage.getItem("adminData");
        if (!adminData) { navigate(`${ADMIN_PATH}/login`); return; }
        const parsed = JSON.parse(adminData);
        if (parsed.role !== `admin`) { navigate(`${ADMIN_PATH}/login`); return; }
        setAdminInfo(parsed);
    }, [navigate]);

    useEffect(() => {
        if (!adminInfo) return;
        fetchAnalytics();
    }, [adminInfo]);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const res = await api(`/api${ADMIN_PATH}/analytics`);
            if (res.success) setAnalyticsData(res.data);
        } catch (err) {
            toast.error(TOAST.loadFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
    };

    const totalAppointments = analyticsData?.appointmentStatusBreakdown?.reduce((a, b) => a + b.count, 0) || 0;
    const totalSpecializations = analyticsData?.topSpecializations?.reduce((a, b) => a + b.count, 0) || 0;

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col page-shell">
            <div className="flex-1 flex flex-col">
                <AdminNavbar adminName={adminInfo?.name} onLogout={handleLogout} currentPage="analytics" />

                <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0">
                    <div className="mb-8">
                        <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight">
                            Platform <span className="text-[#38b6ff]">Analytics</span>
                        </h1>
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">
                            Live insights — last 6 months
                        </p>
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl p-8 animate-pulse h-64 border border-slate-100 dark:border-slate-800" />
                            ))}
                        </div>
                    ) : !analyticsData ? (
                        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
                            <AlertCircle className="w-16 h-16 mb-4 opacity-50" />
                            <p className="font-bold uppercase tracking-widest text-sm">No analytics data available</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Registration Trends */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2.5 bg-[#38b6ff]/10 rounded-2xl">
                                        <TrendingUp className="w-5 h-5 text-[#38b6ff]" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">Doctor Registrations</h3>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">New doctors per month</p>
                                    </div>
                                </div>
                                <BarChart data={analyticsData.doctorRegistrations} labels={analyticsData.labels} color="#38b6ff" />
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2.5 bg-[#7ed957]/10 rounded-2xl">
                                        <Users className="w-5 h-5 text-[#7ed957]" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">Patient Registrations</h3>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">New patients per month</p>
                                    </div>
                                </div>
                                <BarChart data={analyticsData.patientRegistrations} labels={analyticsData.labels} color="#7ed957" />
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2.5 bg-indigo-500/10 rounded-2xl">
                                        <Calendar className="w-5 h-5 text-indigo-500" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">Appointments Per Month</h3>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Total bookings monthly</p>
                                    </div>
                                </div>
                                <BarChart data={analyticsData.appointmentsPerMonth} labels={analyticsData.labels} color="#6366f1" />
                            </div>

                            {/* Top Specializations */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2.5 bg-amber-500/10 rounded-2xl">
                                        <Stethoscope className="w-5 h-5 text-amber-500" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">Top Specializations</h3>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Most common doctor specialties</p>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    {analyticsData.topSpecializations.slice(0, 6).map((spec, i) => (
                                        <div key={i} className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-slate-400 w-4">{i + 1}</span>
                                            <div className="flex-1">
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{spec.name}</span>
                                                    <span className="text-[10px] font-black text-slate-500">{spec.count}</span>
                                                </div>
                                                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-700"
                                                        style={{
                                                            width: `${totalSpecializations > 0 ? (spec.count / totalSpecializations) * 100 : 0}%`,
                                                            backgroundColor: COLORS[i % COLORS.length]
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Appointment Status Breakdown */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg md:col-span-2">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="p-2.5 bg-rose-500/10 rounded-2xl">
                                        <PieChart className="w-5 h-5 text-rose-500" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">Appointment Status Breakdown</h3>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">All-time breakdown by status</p>
                                    </div>
                                </div>
                                <DonutChart data={analyticsData.appointmentStatusBreakdown} total={totalAppointments} />
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <Footer role="admin" />
        </div>
    );
};

export default AdminAnalytics;
