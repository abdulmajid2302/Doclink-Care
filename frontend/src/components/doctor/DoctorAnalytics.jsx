
import React from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        growthAnalytics: "Growth Analytics",
        performanceDesc: "Visits vs Revenue Performance",
        visits: "Visits",
        revenue: "Revenue",
        pkr: "PKR "
    },
    ur: {
        growthAnalytics: "ترقی کا تجزیہ",
        performanceDesc: "ملاقاتیں بمقابلہ آمدنی کی کارکردگی",
        visits: "ملاقاتیں",
        revenue: "آمدنی",
        pkr: "روپے "
    },
    sd: {
        growthAnalytics: "ترقي جو تجزيو",
        performanceDesc: "ملاقاتون بمقابله آمدني جي ڪارڪردگي",
        visits: "ملاقاتون",
        revenue: "آمدني",
        pkr: "روپيا "
    }
};

const monthMap = {
    en: { Dec: 'Dec', Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', May: 'May', Jun: 'Jun', Jul: 'Jul', Aug: 'Aug', Sep: 'Sep', Oct: 'Oct', Nov: 'Nov' },
    ur: { Dec: 'دسمبر', Jan: 'جنوری', Feb: 'فروری', Mar: 'مارچ', Apr: 'اپریل', May: 'مئی', Jun: 'جون', Jul: 'جولائی', Aug: 'اگست', Sep: 'ستمبر', Oct: 'اکتوبر', Nov: 'نومبر' },
    sd: { Dec: 'ڊسمبر', Jan: 'جنوري', Feb: 'فيبروري', Mar: 'مارچ', Apr: 'اپريل', May: 'مئي', Jun: 'جون', Jul: 'جولاءِ', Aug: 'آگسٽ', Sep: 'سيپٽمبر', Oct: 'آڪٽوبر', Nov: 'نومبر' }
};

const CustomTooltip = ({ active, payload, label, t, activeLang }) => {
    if (active && payload && payload.length) {
        const isLocal = activeLang === 'ur' || activeLang === 'sd';
        return (
            <div className={`bg-[#0f172a] text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md ${isLocal ? 'local-font text-right' : ''}`}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
                <p className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] mb-2">{label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className={`flex items-center gap-3 mt-1 ${isLocal ? 'flex-row-reverse' : ''}`}>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                        <p className={`text-sm font-bold ${isLocal ? 'text-[15px]' : ''}`}>
                            {entry.name === 'Visits' ? t.visits : t.revenue}: <span className="text-[#7ed957]">{entry.name.includes('Revenue') || entry.dataKey === 'revenue' ? t.pkr : ''}{entry.value.toLocaleString()}</span>
                        </p>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const DoctorAnalytics = ({ analytics, language: propLanguage, isLocal: propIsLocal }) => {
    const { language: contextLanguage } = useTranslation();
    const language = propLanguage || contextLanguage;
    const activeLang = translations[language] ? language : 'en';
    const t = translations[activeLang];
    const isLocal = language === 'ur' || language === 'sd';

    if (!analytics) return null;

    const { monthlyAnalytics } = analytics;

    // Localize month names for the chart
    const localizedData = monthlyAnalytics?.map(item => ({
        ...item,
        displayMonth: monthMap[activeLang][item.month] || item.month
    })) || [];

    return (
        <div className={`space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 ${isLocal ? 'local-font' : ''}`}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="grid grid-cols-1 gap-8">
                {/* Practice Growth Chart */}
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-blue-500/5 dark:shadow-slate-950/50 border border-gray-100 dark:border-slate-800 group transition-colors duration-300">
                    <div className="flex items-center justify-between mb-8">
                        <div className={isLocal ? 'text-right w-full' : ''}>
                            <div className={`flex items-center gap-3 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] rounded-xl group-hover:scale-110 transition-transform duration-500">
                                    <TrendingUp className="w-5 h-5" />
                                </div>
                                <h3 className={`text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight ${isLocal ? 'text-2xl' : ''}`}>{t.growthAnalytics}</h3>
                            </div>
                            <p className={`text-[10px] text-gray-400 dark:text-slate-500 font-black uppercase tracking-[0.2em] mt-2 ${isLocal ? 'text-sm' : ''}`}>{t.performanceDesc}</p>
                        </div>
                    </div>
                    <div className="h-80 w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={localizedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b833" />
                                <XAxis
                                    dataKey="displayMonth"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: isLocal ? 12 : 11, fontWeight: 800, fontFamily: isLocal ? 'Jameel Noori Nastaleeq, sans-serif' : 'inherit' }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }}
                                />
                                <Tooltip content={<CustomTooltip t={t} activeLang={activeLang} />} />
                                <Line
                                    name={t.visits}
                                    type="monotone"
                                    dataKey="visits"
                                    stroke="#38b6ff"
                                    strokeWidth={4}
                                    dot={{ r: 4, fill: '#38b6ff', strokeWidth: 2, stroke: 'currentColor' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#38b6ff' }}
                                    animationDuration={2000}
                                />
                                <Line
                                    name={t.revenue}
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
