import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Download, FileSpreadsheet, ChevronDown,
    Users, History, Calendar, Droplet,
    Phone, Mail, ArrowRight, UserCheck, Activity, Sparkles
} from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import { useAssistantProfile } from '../../contexts/AssistantProfileContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
    downloadCsv, downloadExcel, PATIENT_EXPORT_HEADERS, formatPatientExportRows
} from '../../utils/exportData';
import { useT } from '../../i18n/useT';

const STATUS_BADGE = {
    completed: 'bg-green-100 dark:bg-green-900/40 text-green-600',
    confirmed: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600',
    pending: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600',
    cancelled: 'bg-red-100 dark:bg-red-900/40 text-red-500'
};

const BLOOD_COLORS = {
    'A+': '#ef4444', 'A-': '#f97316', 'B+': '#8b5cf6', 'B-': '#6d28d9',
    'AB+': '#ec4899', 'AB-': '#db2777', 'O+': '#3b82f6', 'O-': '#1d4ed8'
};

const AssistantPatients = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const { profile, profileLoading } = useAssistantProfile();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const historyRes = await api('/api/clinic/assistant/patient-history');
            setPatients(historyRes.data || []);
        } catch (err) {
            if (err.status === 401 || err.status === 403) navigate('/assistant/login');
            else toast.error(t('Could not load patients'));
        } finally {
            setLoading(false);
        }
    };

    const filtered = patients.filter((p) => {
        const q = search.toLowerCase().trim();
        if (!q) return true;
        return (
            (p.patientName || '').toLowerCase().includes(q) ||
            (p.patientPhone || '').includes(q) ||
            (p.patientEmail || '').toLowerCase().includes(q)
        );
    });

    const handleExportCsv = () => {
        downloadCsv(formatPatientExportRows(filtered), PATIENT_EXPORT_HEADERS, `clinic-patients-${Date.now()}.csv`);
        toast.success(t('CSV downloaded'));
    };

    const handleExportExcel = () => {
        downloadExcel(formatPatientExportRows(filtered), PATIENT_EXPORT_HEADERS, `clinic-patients-${Date.now()}.xls`);
        toast.success(t('Excel file downloaded'));
    };

    if (profileLoading || loading) {
        return <AssistantPageLoader label="Loading Patients" />;
    }

    return (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">
                        {t('Patients')}
                    </h1>
                    <p className="text-gray-400 text-sm mt-1">
                        {patients.length} patients · Dr. {profile?.doctorName || '—'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => navigate('/assistant/walk-in')}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc84a] transition-all"
                    >
                        <Sparkles className="w-4 h-4" /> {t('New Walk-in')}
                    </button>
                    <button
                        type="button"
                        onClick={handleExportCsv}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-xs font-black uppercase tracking-widest hover:border-[#38b6ff] transition-all"
                    >
                        <Download className="w-4 h-4" /> {t('CSV')}
                    </button>
                    <button
                        type="button"
                        onClick={handleExportExcel}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-xs font-black uppercase tracking-widest hover:border-[#7ed957] transition-all"
                    >
                        <FileSpreadsheet className="w-4 h-4" /> {t('Excel')}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                    { label: 'Total', value: patients.length, icon: Users, color: '#38b6ff' },
                    {
                        label: 'With Visits',
                        value: patients.filter((p) => (p.totalVisits || 0) > 0).length,
                        icon: Activity,
                        color: '#7ed957'
                    },
                    {
                        label: 'Avg Visits',
                        value:
                            patients.length > 0
                                ? (
                                      patients.reduce((s, p) => s + (p.totalVisits || 0), 0) / patients.length
                                  ).toFixed(1)
                                : '0',
                        icon: UserCheck,
                        color: '#8b5cf6'
                    }
                ].map(({ label, value, icon: Icon, color }) => (
                    <div
                        key={label}
                        className="bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-4 border border-gray-100 dark:border-slate-800"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <Icon className="w-4 h-4" style={{ color }} />
                            <p className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                {label}
                            </p>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white">{value}</p>
                    </div>
                ))}
            </div>

            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('Search by name, phone, or email...')}
                    className="w-full pl-11 pr-4 py-3.5 sm:py-4 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl outline-none focus:border-[#7ed957] dark:text-white"
                />
            </div>

            <div className="space-y-3">
                {filtered.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 py-16 text-center px-4">
                        <Users className="w-12 h-12 mx-auto text-gray-200 dark:text-slate-700 mb-4" />
                        <p className="font-black text-gray-400">{t('No patients found')}</p>
                        <button
                            type="button"
                            onClick={() => navigate('/assistant/walk-in')}
                            className="mt-4 text-xs font-black text-[#7ed957] uppercase tracking-widest"
                        >
                            {t('Register a walk-in →')}
                        </button>
                    </div>
                ) : (
                    filtered.map((patient) => {
                        const key = patient.patientId?.toString?.() || patient.patientEmail || patient.patientPhone;
                        const isExpanded = expanded === key;
                        const bloodColor = BLOOD_COLORS[patient.bloodGroup] || '#94a3b8';
                        const initials = (patient.patientName || '?')
                            .split(' ')
                            .map((w) => w[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase();

                        return (
                            <div
                                key={key}
                                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 overflow-hidden hover:shadow-md transition-all"
                            >
                                <button
                                    type="button"
                                    onClick={() => setExpanded(isExpanded ? null : key)}
                                    className="w-full flex items-center gap-3 sm:gap-4 p-4 sm:p-5 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all text-left"
                                >
                                    <div className="relative shrink-0">
                                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#38b6ff]/20 to-[#7ed957]/20 flex items-center justify-center">
                                            <span className="font-black text-base sm:text-lg text-[#38b6ff]">{initials}</span>
                                        </div>
                                        {patient.bloodGroup && (
                                            <div
                                                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900"
                                                style={{ background: bloodColor }}
                                            >
                                                <Droplet className="w-2.5 h-2.5 text-white" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="font-black text-slate-800 dark:text-white truncate">
                                            {patient.patientName}
                                        </p>
                                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                                            {patient.patientPhone && (
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Phone className="w-3 h-3" /> {patient.patientPhone}
                                                </span>
                                            )}
                                            {patient.patientEmail && (
                                                <span className="text-xs text-gray-400 flex items-center gap-1 truncate max-w-[160px]">
                                                    <Mail className="w-3 h-3" /> {patient.patientEmail}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        <div>
                                            <span className="text-lg font-black text-[#7ed957]">{patient.totalVisits || 0}</span>
                                            <span className="text-[10px] text-gray-400 ml-1">visits</span>
                                        </div>
                                        <ChevronDown
                                            className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                        />
                                    </div>
                                </button>

                                {isExpanded && (
                                    <div className="px-4 sm:px-5 pb-5 border-t border-gray-50 dark:border-slate-800">
                                        <div className="flex flex-wrap gap-2 py-4">
                                            <button
                                                type="button"
                                                onClick={() => navigate('/assistant/slots')}
                                                className="flex items-center gap-2 px-4 py-2.5 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest"
                                            >
                                                <Calendar className="w-3.5 h-3.5" /> {t('Book Slot')}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => navigate('/assistant/appointments')}
                                                className="flex items-center gap-2 px-4 py-2.5 bg-[#38b6ff]/10 text-[#38b6ff] rounded-xl text-xs font-black uppercase tracking-widest"
                                            >
                                                <ArrowRight className="w-3.5 h-3.5" /> {t('Appointments')}
                                            </button>
                                        </div>

                                        {patient.appointments?.length > 0 && (
                                            <div>
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <History className="w-3 h-3" /> {t('Visit History')}
                                                </p>
                                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                                    {patient.appointments.map((apt, i) => (
                                                        <div
                                                            key={apt._id || i}
                                                            className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl"
                                                        >
                                                            <div className="flex-1 flex items-center justify-between gap-2">
                                                                <span className="font-bold text-sm text-slate-700 dark:text-slate-200">
                                                                    {apt.date
                                                                        ? new Date(apt.date).toLocaleDateString('en-US', {
                                                                              month: 'short',
                                                                              day: 'numeric',
                                                                              year: 'numeric'
                                                                          })
                                                                        : '—'}
                                                                    {apt.time ? ` · ${apt.time}` : ''}
                                                                </span>
                                                                <span
                                                                    className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${STATUS_BADGE[apt.status] || STATUS_BADGE.pending}`}
                                                                >
                                                                    {apt.status}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default AssistantPatients;
