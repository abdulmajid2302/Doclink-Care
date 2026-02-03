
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
    AreaChart,
    Area
} from 'recharts';
import { Activity, Heart, Calendar, Zap } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-[#0f172a] text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] mb-2">{label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-3 mt-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                        <p className="text-sm font-bold">
                            {entry.name}: <span className="text-[#7ed957]">{entry.value}</span>
                        </p>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const PatientAnalytics = () => {
    // Mock data for patient health trends
    const healthData = [
        { day: 'Mon', heartRate: 72, steps: 4200, sleep: 7.2 },
        { day: 'Tue', heartRate: 75, steps: 5800, sleep: 6.8 },
        { day: 'Wed', heartRate: 70, steps: 8100, sleep: 7.5 },
        { day: 'Thu', heartRate: 73, steps: 6400, sleep: 7.0 },
        { day: 'Fri', heartRate: 78, steps: 9200, sleep: 6.5 },
        { day: 'Sat', heartRate: 68, steps: 10500, sleep: 8.2 },
        { day: 'Sun', heartRate: 65, steps: 5100, sleep: 8.5 },
    ];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Vital Signs Chart */}
                <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 border border-gray-100 group overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-rose-50 text-rose-500 rounded-xl">
                                        <Heart className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-xl font-black text-gray-900 tracking-tight">Heart Rate Trend</h3>
                                </div>
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-2">Last 7 Days (BPM)</p>
                            </div>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={healthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorHeart" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }} dy={10} />
                                    <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Area type="monotone" dataKey="heartRate" stroke="#f43f5e" strokeWidth={4} fillOpacity={1} fill="url(#colorHeart)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Activity Progress */}
                <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 border border-gray-100 group overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50/50 rounded-full blur-3xl -mr-16 -mt-16"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl">
                                        <Zap className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-xl font-black text-gray-900 tracking-tight">Step Count</h3>
                                </div>
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-2">Daily Movement Goal: 10k</p>
                            </div>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={healthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }} dy={10} />
                                    <YAxis hide />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Bar dataKey="steps" fill="#10b981" radius={[8, 8, 0, 0]} barSize={32} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PatientAnalytics;
