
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Practice Growth Chart */}
                <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 border border-gray-100 group">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-[#38b6ff] rounded-xl group-hover:scale-110 transition-transform duration-500">
                                    <TrendingUp className="w-5 h-5" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 tracking-tight">Growth Analytics</h3>
                            </div>
                            <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-2">Visits vs Revenue Performance</p>
                        </div>
                    </div>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={monthlyAnalytics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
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
                                    dot={{ r: 4, fill: '#38b6ff', strokeWidth: 2, stroke: '#fff' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#38b6ff' }}
                                    animationDuration={2000}
                                />
                                <Line
                                    name="Revenue"
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#7ed957"
                                    strokeWidth={4}
                                    dot={{ r: 4, fill: '#7ed957', strokeWidth: 2, stroke: '#fff' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#7ed957' }}
                                    animationDuration={2000}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Popular Slots Bar Chart */}
                <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 border border-gray-100 group">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-orange-50 text-[#f59e0b] rounded-xl group-hover:scale-110 transition-transform duration-500">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 tracking-tight">Peak Hours</h3>
                            </div>
                            <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-2">Maximum Appointment Density</p>
                        </div>
                    </div>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={popularSlots} layout="vertical" margin={{ left: -10, right: 30 }}>
                                <XAxis type="number" hide />
                                <YAxis
                                    dataKey="slot"
                                    type="category"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 900 }}
                                    width={110}
                                />
                                <Tooltip cursor={{ fill: '#f8fafc', radius: 12 }} content={<CustomTooltip />} />
                                <Bar dataKey="count" radius={[0, 12, 12, 0]} barSize={32}>
                                    {popularSlots.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DoctorAnalytics;
