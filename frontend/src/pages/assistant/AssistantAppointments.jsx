import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CheckCircle, XCircle, Clock, Loader2, Search,
    Calendar, Phone, Mail, ArrowRight, Filter, AlertCircle,
    FileText, Download, ShieldCheck, User
} from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import { useAssistantProfile } from '../../contexts/AssistantProfileContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import PrescriptionModal from '../../components/doctor/PrescriptionModal';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import { downloadPrescription } from '../../utils/prescriptionPDF';
import { useT } from '../../i18n/useT';

// ─── Confirm Action Modal ─────────────────────────────────────────────────────
const ConfirmActionModal = ({ isOpen, onClose, onConfirm, title, message, confirmLabel, confirmColor, icon: Icon }) => {
    const { t } = useT();
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-sm p-6 animate-in zoom-in-95 fade-in duration-200">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${confirmColor === 'green' ? 'bg-green-50' : confirmColor === 'blue' ? 'bg-blue-50' : 'bg-red-50'}`}>
                    {Icon && <Icon className={`w-7 h-7 ${confirmColor === 'green' ? 'text-green-500' : confirmColor === 'blue' ? 'text-blue-500' : 'text-red-500'}`} />}
                </div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white text-center tracking-tight">{title}</h3>
                <p className="text-sm text-gray-500 dark:text-slate-400 text-center mt-2 leading-relaxed">{message}</p>
                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 text-sm font-black text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all uppercase tracking-widest"
                    >
                        {t('Cancel')}
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 py-3 rounded-2xl text-white text-sm font-black uppercase tracking-widest transition-all shadow-lg ${
                            confirmColor === 'green' ? 'bg-green-500 hover:bg-green-600 shadow-green-200' :
                            confirmColor === 'blue' ? 'bg-[#38b6ff] hover:bg-[#2aa8ff] shadow-blue-200' :
                            'bg-red-500 hover:bg-red-600 shadow-red-200'
                        }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ─── Appointment Completed Success Modal ──────────────────────────────────────
const CompletedSuccessModal = ({ isOpen, onClose, patientName }) => {
    const { t } = useT();
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-sm p-8 animate-in zoom-in-95 fade-in duration-200 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-[#7ed957] to-[#38b6ff] rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-[#7ed957]/30">
                    <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">{t('Appointment Complete')}</h3>
                <p className="text-sm text-gray-500 dark:text-slate-400 mt-2 leading-relaxed">
                    <span className="font-bold text-slate-700 dark:text-slate-200">{patientName}</span>'s appointment has been
                    successfully marked as completed.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950/30 rounded-full">
                    <ShieldCheck className="w-4 h-4 text-green-500" />
                    <span className="text-xs font-black text-green-600 uppercase tracking-widest">{t('Visit Recorded')}</span>
                </div>
                <button
                    onClick={onClose}
                    className="mt-6 w-full py-3 rounded-2xl bg-gradient-to-r from-[#7ed957] to-[#38b6ff] text-white font-black uppercase tracking-widest text-sm shadow-lg hover:opacity-90 transition-all"
                >
                    {t('Done')}
                </button>
            </div>
        </div>
    );
};

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

const STATUS_CONFIG = {
    pending:   { bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-100 dark:border-amber-900/30', text: 'text-amber-600', badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600', dot: 'bg-amber-400' },
    confirmed: { bg: 'bg-blue-50 dark:bg-blue-950/20',   border: 'border-blue-100 dark:border-blue-900/30',   text: 'text-blue-600',   badge: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600',   dot: 'bg-blue-400'   },
    completed: { bg: 'bg-green-50 dark:bg-green-950/20', border: 'border-green-100 dark:border-green-900/30', text: 'text-green-600', badge: 'bg-green-100 dark:bg-green-900/40 text-green-600', dot: 'bg-green-400' },
    cancelled: { bg: 'bg-red-50 dark:bg-red-950/20',     border: 'border-red-100 dark:border-red-900/30',     text: 'text-red-500',   badge: 'bg-red-100 dark:bg-red-900/40 text-red-500',     dot: 'bg-red-400'   },
};

const AssistantAppointments = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const { profile } = useAssistantProfile();
    const [appointments, setAppointments] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);
    // Confirm dialog state
    const [confirmDialog, setConfirmDialog] = useState({ open: false, aptId: null, status: null, patientName: '' });
    // Completed success modal
    const [completedModal, setCompletedModal] = useState({ open: false, patientName: '' });

    useEffect(() => {
        loadData();
    }, [filter]);

    const loadData = async () => {
        setLoading(true);
        try {
            const apptRes = await api(`/api/clinic/assistant/appointments${filter !== 'all' ? `?status=${filter}` : ''}`);
            setAppointments(apptRes.data || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const requestStatusUpdate = (id, status) => {
        const apt = appointments.find(a => a._id === id);
        if (status === 'confirmed') {
            setConfirmDialog({ open: true, aptId: id, status, patientName: apt?.patientName || 'Patient' });
            return;
        }
        if (status === 'cancelled') {
            setConfirmDialog({ open: true, aptId: id, status, patientName: apt?.patientName || 'Patient' });
            return;
        }
        handleStatusUpdate(id, status);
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
            if (status === 'completed') {
                const apt = appointments.find(a => a._id === id);
                const patName = selectedAppointment?.patientName || apt?.patientName || 'Patient';
                if (prescription && !prescription.skipped) {
                    const doctorObj = {
                        name: profile?.doctorName || 'Doctor',
                        specialization: profile?.specialization || '',
                        clinicName: profile?.clinicName || ''
                    };
                    downloadPrescription(doctorObj, selectedAppointment || apt, prescription);
                }
                setCompletedModal({ open: true, patientName: patName });
            } else {
                toast.success(
                    status === 'confirmed'
                        ? '✅ Appointment confirmed successfully!'
                        : `Appointment ${status === 'rejected' ? 'cancelled' : status}`,
                    { duration: 3000, style: { borderRadius: '1rem', fontWeight: 'bold' } }
                );
            }
            loadData();
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.updateFailed));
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
        const tm = apt.appointmentTime || apt.preferredTime;
        if (!d) return { date: 'Not scheduled', time: '' };
        return {
            date: new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
            time: tm || ''
        };
    };

    const filtered = appointments
        .filter(a =>
            (a.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
            (a.patientPhone || '').includes(search) ||
            (a.patientEmail || '').toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => Number(!!b.isUrgent) - Number(!!a.isUrgent));

    if (loading) {
        return <AssistantPageLoader label="Loading Appointments" />;
    }

    const counts = STATUS_FILTERS.reduce((acc, s) => {
        acc[s] = s === 'all' ? appointments.length : appointments.filter(a => a.status === s).length;
        return acc;
    }, {});

    return (
        <>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">
                            {t('Appointments')}
                        </h1>
                        <p className="text-gray-400 text-sm mt-1">
                            {appointments.length} total · Dr. {profile?.doctorName}
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/assistant/walk-in')}
                        className="flex items-center gap-2 px-5 py-3 bg-[#7ed957] text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-[#7ed957]/20 hover:bg-[#6bc84a] transition-all"
                    >
                        {t('New Walk-in')} <ArrowRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Search + Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('Search patient name, phone, email...')}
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
                            <p className="font-black text-gray-400">{t('No appointments found')}</p>
                            <p className="text-sm text-gray-400 mt-1">{t('Try adjusting your filters or search')}</p>
                        </div>
                    ) : filtered.map(apt => {
                        const cfg = STATUS_CONFIG[apt.status] || STATUS_CONFIG.pending;
                        const { date, time } = formatDateTime(apt);
                        const isLoading = updating === apt._id;

                        return (
                            <div
                                key={apt._id}
                                className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all overflow-hidden ${cfg.border} ${apt.isUrgent ? 'ring-2 ring-red-400/40' : ''}`}
                            >
                                <div className="p-4 sm:p-5">
                                    <div className="flex items-start gap-4">

                                        {/* Avatar */}
                                        <div className="relative shrink-0">
                                            <div className={`w-12 h-12 rounded-2xl ${cfg.bg} flex items-center justify-center`}>
                                                <span className={`font-black text-lg ${cfg.text}`}>
                                                    {(apt.patientName || '?').charAt(0)}
                                                </span>
                                            </div>
                                            <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${cfg.dot}`} />
                                        </div>

                                        {/* Main Content */}
                                        <div className="flex-1 min-w-0">

                                            {/* Name + Status + Fee row */}
                                            <div className="flex items-start justify-between gap-2 flex-wrap">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <p className="font-black text-slate-800 dark:text-white text-sm">{apt.patientName}</p>
                                                    {apt.isUrgent && (
                                                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 border border-red-200 dark:border-red-800 animate-pulse">
                                                            {t('Urgent')}
                                                        </span>
                                                    )}
                                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${cfg.badge}`}>
                                                        {apt.status}
                                                    </span>
                                                </div>
                                                <p className="font-black text-sm text-slate-600 dark:text-slate-300">
                                                    PKR {apt.consultationFee}
                                                </p>
                                            </div>

                                            {/* Meta row: specialization, date, time, phone */}
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                                                {apt.specialization && (
                                                    <span className="text-xs text-gray-400">{apt.specialization}</span>
                                                )}
                                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> {date}
                                                </span>
                                                {time && (
                                                    <span className="text-xs font-bold text-[#38b6ff] flex items-center gap-1">
                                                        <Clock className="w-3 h-3" /> {time}
                                                    </span>
                                                )}
                                                {apt.patientPhone && (
                                                    <span className="text-xs text-gray-400 flex items-center gap-1">
                                                        <Phone className="w-3 h-3" /> {apt.patientPhone}
                                                    </span>
                                                )}
                                            </div>

                                            {/* ── Action Buttons — always visible ── */}
                                            <div className="flex flex-wrap gap-2 mt-3">

                                                {/* PENDING: Confirm + Cancel */}
                                                {apt.status === 'pending' && (
                                                    <>
                                                        <button
                                                            disabled={isLoading}
                                                            onClick={() => requestStatusUpdate(apt._id, 'confirmed')}
                                                            className="flex items-center gap-1.5 px-4 py-2 bg-green-500 hover:bg-green-600 active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60 shadow-sm shadow-green-200"
                                                        >
                                                            {isLoading
                                                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                : <CheckCircle className="w-3.5 h-3.5" />}
                                                            Confirm
                                                        </button>
                                                        <button
                                                            disabled={isLoading}
                                                            onClick={() => requestStatusUpdate(apt._id, 'cancelled')}
                                                            className="flex items-center gap-1.5 px-4 py-2 bg-red-50 dark:bg-red-950/30 text-red-500 border border-red-100 dark:border-red-900/40 hover:bg-red-500 hover:text-white hover:border-red-500 rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5" />
                                                            {t('Decline')}
                                                        </button>
                                                    </>
                                                )}

                                                {/* CONFIRMED: Mark Complete + Cancel */}
                                                {apt.status === 'confirmed' && (
                                                    <>
                                                        <button
                                                            disabled={isLoading}
                                                            onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                                            className="flex items-center gap-1.5 px-4 py-2 bg-[#7ed957] hover:bg-[#6bc84a] active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60 shadow-sm shadow-green-200"
                                                        >
                                                            {isLoading
                                                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                : <CheckCircle className="w-3.5 h-3.5" />}
                                                            Mark Complete
                                                        </button>
                                                        <button
                                                            disabled={isLoading}
                                                            onClick={() => requestStatusUpdate(apt._id, 'cancelled')}
                                                            className="flex items-center gap-1.5 px-3 py-2 bg-red-50 dark:bg-red-950/30 text-red-400 border border-red-100 dark:border-red-900/40 hover:bg-red-500 hover:text-white hover:border-red-500 rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-60"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5" />
                                                            {t('Cancel')}
                                                        </button>
                                                    </>
                                                )}

                                                {/* COMPLETED: View Report + Download PDF */}
                                                {apt.status === 'completed' && (
                                                    <>
                                                        {apt.prescription ? (
                                                            <>
                                                                <button
                                                                    onClick={() => setViewingPrescription(apt)}
                                                                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                                                                >
                                                                    <FileText className="w-3.5 h-3.5" />
                                                                    {t('View Report')}
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        const doctorObj = { name: profile?.doctorName || 'Doctor', specialization: profile?.specialization || '', clinicName: profile?.clinicName || '' };
                                                                        downloadPrescription(doctorObj, apt, apt.prescription);
                                                                    }}
                                                                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                                                                >
                                                                    <Download className="w-3.5 h-3.5" />
                                                                    {t('PDF')}
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 text-xs text-green-500 font-bold">
                                                                <CheckCircle className="w-3.5 h-3.5" /> {t('Visit completed')}
                                                            </span>
                                                        )}
                                                    </>
                                                )}

                                                {/* CANCELLED */}
                                                {apt.status === 'cancelled' && (
                                                    <span className="inline-flex items-center gap-1.5 text-xs text-red-400 font-bold italic">
                                                        <XCircle className="w-3.5 h-3.5" /> {t('Appointment cancelled')}
                                                    </span>
                                                )}

                                                {/* Loading spinner */}
                                                {isLoading && (
                                                    <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 font-bold">
                                                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('Updating…')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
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

            {/* Confirmation Dialog */}
            <ConfirmActionModal
                isOpen={confirmDialog.open}
                onClose={() => setConfirmDialog({ open: false, aptId: null, status: null, patientName: '' })}
                onConfirm={() => handleStatusUpdate(confirmDialog.aptId, confirmDialog.status)}
                title={confirmDialog.status === 'confirmed' ? 'Confirm Appointment?' : 'Cancel Appointment?'}
                message={
                    confirmDialog.status === 'confirmed'
                        ? `Please confirm that ${confirmDialog.patientName}'s appointment has been reviewed and is ready to be confirmed.`
                        : `Are you sure you want to cancel ${confirmDialog.patientName}'s appointment? This action cannot be undone.`
                }
                confirmLabel={confirmDialog.status === 'confirmed' ? 'Yes, Confirm' : 'Yes, Cancel'}
                confirmColor={confirmDialog.status === 'confirmed' ? 'green' : 'red'}
                icon={confirmDialog.status === 'confirmed' ? CheckCircle : XCircle}
            />

            {/* Appointment Completed Success Modal */}
            <CompletedSuccessModal
                isOpen={completedModal.open}
                onClose={() => setCompletedModal({ open: false, patientName: '' })}
                patientName={completedModal.patientName}
            />
        </>
    );
};

export default AssistantAppointments;
