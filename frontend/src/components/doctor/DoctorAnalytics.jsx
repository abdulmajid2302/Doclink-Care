
import React from 'react';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    Legend
} from 'recharts';
import { TrendingUp, Clock } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-[#0f172a] text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] mb-2">{label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-3 mt-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                        <p className="text-sm font-bold">
                            {entry.name}: <span className="text-[#7ed957]">{entry.name.includes('Revenue') ? 'PKR ' : ''}{entry.value.toLocaleString()}</span>
                        </p>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const DoctorAnalytics = ({ analytics }) => {
    if (!analytics) return null;

    const { monthlyAnalytics, popularSlots } = analytics;
    const COLORS = ['#38b6ff', '#7ed957', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <div className="grid grid-cols-1 gap-8">
                {/* Practice Growth Chart */}
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 dark:shadow-slate-950/50 border border-gray-100 dark:border-slate-800 group transition-colors duration-300">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] rounded-xl group-hover:scale-110 transition-transform duration-500">
                                    <TrendingUp className="w-5 h-5" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight">Growth Analytics</h3>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-slate-500 font-black uppercase tracking-[0.2em] mt-2">Visits vs Revenue Performance</p>
                        </div>
                    </div>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={monthlyAnalytics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b833" />
                                <XAxis
                                    dataKey="month"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Line
                                    name="Visits"
                                    type="monotone"
                                    dataKey="visits"
                                    stroke="#38b6ff"
                                    strokeWidth={4}
                                    dot={{ r: 4, fill: '#38b6ff', strokeWidth: 2, stroke: 'currentColor' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#38b6ff' }}
                                    animationDuration={2000}
                                />
                                <Line
                                    name="Revenue"
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#7ed957"
                                    strokeWidth={4}
                                    dot={{ r: 4, fill: '#7ed957', strokeWidth: 2, stroke: 'currentColor' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#7ed957' }}
                                    animationDuration={2000}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DoctorAnalytics;
