import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CheckCircle, XCircle, Clock, Loader2, Search,
    Calendar, Phone, Mail, ChevronDown, ArrowRight, Filter, AlertCircle,
    FileText, Download
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import PrescriptionModal from '../../components/doctor/PrescriptionModal';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import { downloadPrescription } from '../../utils/prescriptionPDF';

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

const STATUS_CONFIG = {
    pending:   { bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-100 dark:border-amber-900/30', text: 'text-amber-600', badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600', dot: 'bg-amber-400' },
    confirmed: { bg: 'bg-blue-50 dark:bg-blue-950/20',   border: 'border-blue-100 dark:border-blue-900/30',   text: 'text-blue-600',   badge: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600',   dot: 'bg-blue-400'   },
    completed: { bg: 'bg-green-50 dark:bg-green-950/20', border: 'border-green-100 dark:border-green-900/30', text: 'text-green-600', badge: 'bg-green-100 dark:bg-green-900/40 text-green-600', dot: 'bg-green-400' },
    cancelled: { bg: 'bg-red-50 dark:bg-red-950/20',     border: 'border-red-100 dark:border-red-900/30',     text: 'text-red-500',   badge: 'bg-red-100 dark:bg-red-900/40 text-red-500',     dot: 'bg-red-400'   },
};

const AssistantAppointments = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [expanded, setExpanded] = useState(null);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);

    useEffect(() => {
        loadData();
    }, [filter]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [profileRes, apptRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api(`/api/clinic/assistant/appointments${filter !== 'all' ? `?status=${filter}` : ''}`)
            ]);
            setProfile(profileRes.data);
            setAppointments(apptRes.data || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id, status, prescription = null) => {
        if (status === 'completed' && !prescription) {
            const apt = appointments.find(a => a._id === id);
            setSelectedAppointment(apt);
            setShowPrescriptionModal(true);
            return;
        }

        setUpdating(id);
        try {
            await api(`/api/clinic/assistant/appointments/${id}/status`, {
                method: 'PUT',
                body: { status, prescription }
            });
            if (status === 'completed' && prescription && !prescription.skipped) {
                toast.success('Report generated and appointment completed!');
                const doctorObj = {
                    name: profile?.doctorName || 'Doctor',
                    specialization: profile?.specialization || '',
                    clinicName: profile?.clinicName || ''
                };
                downloadPrescription(doctorObj, selectedAppointment || appointments.find(a => a._id === id), prescription);
            } else {
                toast.success(`Appointment ${status === 'rejected' ? 'cancelled' : status}`);
            }
            loadData();
        } catch (error) {
            toast.error(error.message || 'Update failed');
        } finally {
            setUpdating(null);
        }
    };

    const handlePrescriptionSubmit = async (prescriptionData) => {
        await handleStatusUpdate(selectedAppointment._id, 'completed', prescriptionData);
        setShowPrescriptionModal(false);
    };

    const formatDateTime = (apt) => {
        const d = apt.appointmentDate || apt.preferredDate;
        const t = apt.appointmentTime || apt.preferredTime;
        if (!d) return { date: 'Not scheduled', time: '' };
        return {
            date: new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
            time: t || ''
        };
    };

    const filtered = appointments.filter(a =>
        (a.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
        (a.patientPhone || '').includes(search) ||
        (a.patientEmail || '').toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Loading Appointments</p>
                </div>
            </div>
        );
    }

    const counts = STATUS_FILTERS.reduce((acc, s) => {
        acc[s] = s === 'all' ? appointments.length : appointments.filter(a => a.status === s).length;
        return acc;
    }, {});

    return (
        <AssistantDashboardLayout
            activePage="appointments"
            assistant={profile}
            clinicName={profile?.clinicName}
            doctorName={profile?.doctorName}
        >
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">
                            Appointments
                        </h1>
                        <p className="text-gray-400 text-sm mt-1">
                            {appointments.length} total · Dr. {profile?.doctorName}
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/assistant/walk-in')}
                        className="flex items-center gap-2 px-5 py-3 bg-[#7ed957] text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-[#7ed957]/20 hover:bg-[#6bc84a] transition-all"
                    >
                        New Walk-in <ArrowRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Search + Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search patient name, phone, email..."
                            className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl outline-none focus:border-[#7ed957] dark:text-white text-sm"
                        />
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        <Filter className="w-4 h-4 text-gray-400 shrink-0" />
                        {STATUS_FILTERS.map(s => (
                            <button
                                key={s}
                                onClick={() => { setLoading(true); setFilter(s); }}
                                className={`shrink-0 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                    filter === s
                                        ? 'bg-[#38b6ff] text-white shadow-lg shadow-[#38b6ff]/20'
                                        : 'bg-white dark:bg-slate-900 text-gray-500 border border-gray-100 dark:border-slate-800 hover:border-[#38b6ff]'
                                }`}
                            >
                                {s}
                                <span className={`text-[8px] font-black px-1 py-0.5 rounded-md ${filter === s ? 'bg-white/20' : 'bg-gray-100 dark:bg-slate-800'}`}>
                                    {counts[s]}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Appointment Cards */}
                <div className="space-y-3">
                    {filtered.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 py-20 text-center">
                            <AlertCircle className="w-12 h-12 mx-auto text-gray-200 dark:text-slate-700 mb-4" />
                            <p className="font-black text-gray-400">No appointments found</p>
                            <p className="text-sm text-gray-400 mt-1">Try adjusting your filters or search</p>
                        </div>
                    ) : filtered.map(apt => {
                        const cfg = STATUS_CONFIG[apt.status] || STATUS_CONFIG.pending;
                        const { date, time } = formatDateTime(apt);
                        const isExpanded = expanded === apt._id;

                        return (
                            <div
                                key={apt._id}
                                className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all overflow-hidden ${cfg.border}`}
                            >
                                {/* Main Row */}
                                <div
                                    className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all"
                                    onClick={() => setExpanded(isExpanded ? null : apt._id)}
                                >
                                    {/* Status dot + Avatar */}
                                    <div className="relative shrink-0">
                                        <div className={`w-12 h-12 rounded-2xl ${cfg.bg} flex items-center justify-center`}>
                                            <span className={`font-black text-lg ${cfg.text}`}>
                                                {(apt.patientName || '?').charAt(0)}
                                            </span>
                                        </div>
                                        <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${cfg.dot}`} />
                                    </div>

                                    {/* Patient Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-black text-slate-800 dark:text-white text-sm truncate">{apt.patientName}</p>
                                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${cfg.badge}`}>
                                                {apt.status}
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-400 mt-0.5">{apt.specialization}</p>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" /> {date}
                                            </span>
                                            {time && (
                                                <span className="text-xs font-bold text-[#38b6ff] flex items-center gap-1">
                                                    <Clock className="w-3 h-3" /> {time}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Fee + Expand */}
                                    <div className="flex flex-col items-end gap-2 shrink-0">
                                        <p className="font-black text-sm text-slate-700 dark:text-slate-200">
                                            PKR {apt.consultationFee}
                                        </p>
                                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                    </div>
                                </div>

                                {/* Expanded Actions */}
                                {isExpanded && (
                                    <div className={`border-t px-4 py-4 space-y-3 ${cfg.border}`}>
                                        {/* Contact info */}
                                        <div className="grid grid-cols-2 gap-2">
                                            {apt.patientPhone && (
                                                <div className="flex items-center gap-2 p-2.5 bg-gray-50 dark:bg-slate-800 rounded-xl">
                                                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{apt.patientPhone}</span>
                                                </div>
                                            )}
                                            {apt.patientEmail && (
                                                <div className="flex items-center gap-2 p-2.5 bg-gray-50 dark:bg-slate-800 rounded-xl">
                                                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">{apt.patientEmail}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Action buttons */}
                                        <div className="flex flex-wrap gap-2">
                                            {apt.status === 'pending' && (
                                                <>
                                                    <button
                                                        disabled={updating === apt._id}
                                                        onClick={() => handleStatusUpdate(apt._id, 'confirmed')}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60 shadow-sm"
                                                    >
                                                        <CheckCircle className="w-3.5 h-3.5" />
                                                        Confirm
                                                    </button>
                                                    <button
                                                        disabled={updating === apt._id}
                                                        onClick={() => handleStatusUpdate(apt._id, 'cancelled')}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60"
                                                    >
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        Cancel
                                                    </button>
                                                </>
                                            )}
                                            {apt.status === 'confirmed' && (
                                                <button
                                                    disabled={updating === apt._id}
                                                    onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                                    className="flex items-center gap-1.5 px-4 py-2 bg-[#7ed957] hover:bg-[#6bc84a] text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60 shadow-sm"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" />
                                                    Mark Completed
                                                </button>
                                            )}
                                            {apt.status === 'completed' && apt.prescription && (
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => setViewingPrescription(apt)}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        View Report
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            const doctorObj = {
                                                                name: profile?.doctorName || 'Doctor',
                                                                specialization: profile?.specialization || '',
                                                                clinicName: profile?.clinicName || ''
                                                            };
                                                            downloadPrescription(doctorObj, apt, apt.prescription);
                                                        }}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                        Download PDF
                                                    </button>
                                                </div>
                                            )}
                                            {updating === apt._id && (
                                                <div className="flex items-center gap-2 px-4 py-2 text-gray-400">
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    <span className="text-xs font-bold">Updating...</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {showPrescriptionModal && selectedAppointment && (
                <PrescriptionModal
                    isOpen={showPrescriptionModal}
                    onClose={() => {
                        setShowPrescriptionModal(false);
                        handleStatusUpdate(selectedAppointment._id, 'completed', { skipped: true });
                    }}
                    onConfirm={handlePrescriptionSubmit}
                    appointment={selectedAppointment}
                    doctor={{
                        name: profile?.doctorName || 'Doctor',
                        specialization: profile?.specialization || '',
                        clinicName: profile?.clinicName || ''
                    }}
                />
            )}

            {viewingPrescription && (
                <PrescriptionView
                    isOpen={!!viewingPrescription}
                    onClose={() => setViewingPrescription(null)}
                    appointment={viewingPrescription}
                    doctor={{
                        name: profile?.doctorName || 'Doctor',
                        specialization: profile?.specialization || '',
                        clinicName: profile?.clinicName || ''
                    }}
                />
            )}
        </AssistantDashboardLayout>
    );
};

export default AssistantAppointments;
