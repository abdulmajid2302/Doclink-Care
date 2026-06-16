import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Download, FileSpreadsheet, ChevronDown, ChevronUp,
    Loader2, Users, History
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
    downloadCsv, downloadExcel, PATIENT_EXPORT_HEADERS, formatPatientExportRows
} from '../../utils/exportData';

const AssistantPatients = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [profileRes, historyRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api('/api/clinic/assistant/patient-history')
            ]);
            setProfile(profileRes.data);
            setPatients(historyRes.data || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const filtered = patients.filter(p =>
        (p.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
        (p.patientPhone || '').includes(search) ||
        (p.patientEmail || '').toLowerCase().includes(search.toLowerCase())
    );

    const handleExportCsv = () => {
        const rows = formatPatientExportRows(filtered);
        downloadCsv(rows, PATIENT_EXPORT_HEADERS, `clinic-patients-${Date.now()}.csv`);
        toast.success('CSV downloaded');
    };

    const handleExportExcel = () => {
        const rows = formatPatientExportRows(filtered);
        downloadExcel(rows, PATIENT_EXPORT_HEADERS, `clinic-patients-${Date.now()}.xls`);
        toast.success('Excel file downloaded');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
            </div>
        );
    }

    return (
        <AssistantDashboardLayout activePage="patients" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase">Patient History</h1>
                        <p className="text-gray-400 text-sm">{patients.length} patients · Dr. {profile?.doctorName}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={handleExportCsv} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-xs font-black uppercase tracking-widest hover:border-[#38b6ff] transition-all">
                            <Download className="w-4 h-4" /> CSV
                        </button>
                        <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-2.5 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc84a] transition-all">
                            <FileSpreadsheet className="w-4 h-4" /> Excel
                        </button>
                    </div>
                </div>

                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, phone, email..."
                        className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl outline-none focus:border-[#7ed957] dark:text-white"
                    />
                </div>

                <div className="space-y-3">
                    {filtered.length === 0 ? (
                        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800">
                            <Users className="w-12 h-12 mx-auto text-gray-200 mb-4" />
                            <p className="font-black text-gray-400">No patients found</p>
                        </div>
                    ) : filtered.map(patient => (
                        <div key={patient.patientId} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 overflow-hidden">
                            <button
                                onClick={() => setExpanded(expanded === patient.patientId ? null : patient.patientId)}
                                className="w-full flex items-center justify-between p-5 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-all text-left"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-[#38b6ff]/10 flex items-center justify-center font-black text-[#38b6ff]">
                                        {(patient.patientName || '?').charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-black text-slate-800 dark:text-white">{patient.patientName}</p>
                                        <p className="text-xs text-gray-400">{patient.patientPhone} · {patient.patientEmail}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-right hidden sm:block">
                                        <p className="text-sm font-black text-[#7ed957]">{patient.totalVisits} visits</p>
                                        <p className="text-[10px] text-gray-400 uppercase tracking-widest">
                                            Last: {patient.lastVisit ? new Date(patient.lastVisit).toLocaleDateString() : '—'}
                                        </p>
                                    </div>
                                    {expanded === patient.patientId ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                                </div>
                            </button>

                            {expanded === patient.patientId && (
                                <div className="px-5 pb-5 border-t border-gray-50 dark:border-slate-800">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4">
                                        {[
                                            ['Gender', patient.gender || '—'],
                                            ['Blood Group', patient.bloodGroup || '—'],
                                            ['DOB', patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : '—'],
                                            ['Registered', patient.registeredAt ? new Date(patient.registeredAt).toLocaleDateString() : '—']
                                        ].map(([k, v]) => (
                                            <div key={k} className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{k}</p>
                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-1">{v}</p>
                                            </div>
                                        ))}
                                    </div>
                                    {patient.appointments?.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                <History className="w-3 h-3" /> Visit History
                                            </p>
                                            <div className="space-y-2">
                                                {patient.appointments.map(apt => (
                                                    <div key={apt._id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl text-sm">
                                                        <span className="font-bold text-slate-700 dark:text-slate-200">
                                                            {apt.date ? new Date(apt.date).toLocaleDateString() : '—'} {apt.time || ''}
                                                        </span>
                                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${apt.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                                                            {apt.status}
                                                        </span>
                                                        <span className="font-black text-xs">PKR {apt.fee}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantPatients;
