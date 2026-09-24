import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    Search, Filter, Calendar, Clock, CheckCircle, XCircle,
    FileText, Eye, Trash2, RotateCcw,
    Download, CalendarClock, ShieldCheck
} from 'lucide-react';
import PrescriptionModal from '../../components/doctor/PrescriptionModal';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import { downloadPrescription } from '../../utils/prescriptionPDF';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { TOAST } from '../../utils/toastMessages';
import { TableSkeleton } from '../../components/patient/SkeletonLoaders';
import PatientDetailsModal from '../../components/doctor/PatientDetailsModal';
import { useTranslation } from '../../contexts/TranslationContext';

// ─── Confirm Action Modal ─────────────────────────────────────────────────────
const ConfirmActionModal = ({ isOpen, onClose, onConfirm, title, message, confirmLabel, confirmColor, icon: Icon }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-sm p-6 animate-in zoom-in-95 fade-in duration-200">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${confirmColor === 'green' ? 'bg-emerald-50' : 'bg-red-50'}`}>
                    {Icon && <Icon className={`w-7 h-7 ${confirmColor === 'green' ? 'text-emerald-500' : 'text-red-500'}`} />}
                </div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white text-center tracking-tight">{title}</h3>
                <p className="text-sm text-gray-500 dark:text-slate-400 text-center mt-2 leading-relaxed">{message}</p>
                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 text-sm font-black text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all uppercase tracking-widest"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 py-3 rounded-2xl text-white text-sm font-black uppercase tracking-widest transition-all shadow-lg ${
                            confirmColor === 'green'
                                ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200'
                                : 'bg-red-500 hover:bg-red-600 shadow-red-200'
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
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-sm p-8 animate-in zoom-in-95 fade-in duration-200 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-[#38b6ff] rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-300/40">
                    <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Appointment Complete</h3>
                <p className="text-sm text-gray-500 dark:text-slate-400 mt-2 leading-relaxed">
                    <span className="font-bold text-slate-700 dark:text-slate-200">{patientName}</span>'s appointment has been
                    successfully marked as completed.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 rounded-full">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">Visit Recorded</span>
                </div>
                <button
                    onClick={onClose}
                    className="mt-6 w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-[#38b6ff] text-white font-black uppercase tracking-widest text-sm shadow-lg hover:opacity-90 transition-all"
                >
                    Done
                </button>
            </div>
        </div>
    );
};

const translations = {
    en: {
        title: "Appointments",
        subtitle: "Management Portal",
        filters: {
            all: "All",
            pending: "Pending",
            confirmed: "Confirmed",
            completed: "Completed",
            cancelled: "Cancelled"
        },
        table: {
            patient: "Patient",
            dateTime: "Date & Time",
            status: "Status",
            reason: "Reason/Notes",
            actions: "Actions"
        },
        source: {
            clinicDesk: "Clinic Desk"
        },
        urgent: "Urgent",
        actions: {
            accept: "Accept Request",
            markComplete: "Mark Complete",
            viewDetails: "View Details",
            reject: "Reject Request",
            cancel: "Cancel Meeting",
            viewReport: "View Report",
            downloadPDF: "Download PDF",
            delete: "Delete Permanently",
            archived: "Archived"
        },
        delete: {
            title: "Delete Record?",
            subtitle: "This action is permanent",
            confirm: "Confirm Delete",
            cancel: "Cancel"
        },
        toast: {
            successComplete: "Prescription sent and appointment completed!",
            successStatus: (status) => `Appointment ${status}`,
            deleteSuccess: "Record removed successfully",
            deleteError: "Failed to remove record",
            updateError: "Failed to update appointment"
        }
    },
    ur: {
        title: "ملاقاتیں",
        subtitle: "مینجمنٹ پورٹل",
        filters: {
            all: "تمام",
            pending: "زیر التواء",
            confirmed: "تصدیق شدہ",
            completed: "مکمل",
            cancelled: "منسوخ"
        },
        table: {
            patient: "مریض",
            dateTime: "تاریخ اور وقت",
            status: "صورتحال",
            reason: "وجہ/نوٹس",
            actions: "اقدامات"
        },
        source: {
            clinicDesk: "کلینک ڈیسک"
        },
        urgent: "فوری",
        actions: {
            accept: "درخواست قبول کریں",
            markComplete: "مکمل نشان زد کریں",
            viewDetails: "تفصیلات دیکھیں",
            reject: "درخواست مسترد کریں",
            cancel: "میٹنگ منسوخ کریں",
            viewReport: "رپورٹ دیکھیں",
            downloadPDF: "پی ڈی ایف ڈاؤن لوڈ کریں",
            delete: "مستقل طور پر ختم کریں",
            archived: "آرکائیو شدہ"
        },
        delete: {
            title: "ریکارڈ ختم کریں؟",
            subtitle: "یہ عمل مستقل ہے",
            confirm: "ختم کرنے کی تصدیق کریں",
            cancel: "منسوخ کریں"
        },
        toast: {
            successComplete: "نسخہ بھیج دیا گیا اور ملاقات مکمل ہوگئی!",
            successStatus: (status) => `ملاقات ${status}`,
            deleteSuccess: "ریکارڈ کامیابی کے ساتھ ختم کر دیا گیا",
            deleteError: "ریکارڈ ختم کرنے میں ناکامی",
            updateError: "ملاقات کو اپ ڈیٹ کرنے میں ناکامی"
        }
    },
    sd: {
        title: "ملاقاتون",
        subtitle: "انتظاميه پورٽل",
        filters: {
            all: "سڀ",
            pending: "پتي ۾",
            confirmed: "تصديق ٿيل",
            completed: "مڪمل",
            cancelled: "رد ٿيل"
        },
        table: {
            patient: "مريض",
            dateTime: "تاریخ ۽ وقت",
            status: "حالت",
            reason: "سبب/نوٽس",
            actions: "عمل"
        },
        source: {
            clinicDesk: "ڪلينڪ ڊيسڪ"
        },
        urgent: "فوري",
        actions: {
            accept: "درخواست قبول ڪريو",
            markComplete: "مڪمل طور نشان لڳايو",
            viewDetails: "تفصيل ڏسو",
            reject: "درخواست رد ڪريو",
            cancel: "گڏجاڻي رد ڪريو",
            viewReport: "رپورٽ ڏسو",
            downloadPDF: "پي ڊي ايف ڊائون لوڊ ڪريو",
            delete: "هميشه لاء ختم ڪريو",
            archived: "آرڪائيو ٿيل"
        },
        delete: {
            title: "ريڪارڊ ختم ڪريو؟",
            subtitle: "هي عمل مستقل آهي",
            confirm: "ختم ڪرڻ جي تصديق ڪريو",
            cancel: "رد ڪريو"
        },
        toast: {
            successComplete: "نسخو موڪلي ويو ۽ ملاقات مڪمل ٿي وئي!",
            successStatus: (status) => `ملاقات ${status}`,
            deleteSuccess: "ريڪارڊ ڪاميابي سان ختم ڪيو ويو",
            deleteError: "ريڪارڊ ختم ڪرڻ ۾ ناڪامي",
            updateError: "ملاقات کي اپڊيٽ ڪرڻ ۾ ناڪامي"
        }
    }
};

const DoctorAppointments = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];
    // Confirm dialog & completion modal
    const [confirmDialog, setConfirmDialog] = useState({ open: false, aptId: null, status: null, patientName: '' });
    const [completedModal, setCompletedModal] = useState({ open: false, patientName: '' });


    // Get filter from URL query parameter or default to 'all'
    const queryParams = new URLSearchParams(location.search);
    const initialFilter = queryParams.get('filter') || 'all';
    const [filter, setFilter] = useState(initialFilter);
    const [doctor, setDoctor] = useState(null);

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const doctorData = localStorage.getItem('doctorData');
                if (!doctorData) {
                    navigate('/doctor/login');
                    return;
                }
                setDoctor(JSON.parse(doctorData));

                const result = await api(`/api/doctor/appointments?status=${filter}`);

                if (result.success) {
                    const list = Array.isArray(result.data) ? [...result.data] : [];
                    list.sort((a, b) => Number(!!b.isUrgent) - Number(!!a.isUrgent));
                    setAppointments(list);
                }
            } catch (error) {
                console.error('Failed to fetch appointments:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAppointments();
    }, [filter, navigate]);

    const requestStatusUpdate = (id, status) => {
        const apt = appointments.find(a => a._id === id);
        if (status === 'confirmed') {
            setConfirmDialog({ open: true, aptId: id, status, patientName: apt?.patientName || 'Patient' });
            return;
        }
        if (status === 'rejected' || status === 'cancelled') {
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

        try {
            const result = await api(`/api/doctor/appointments/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status, prescription })
            });

            if (result.success) {
                // Refresh list
                const updatedList = appointments.map(apt => {
                    if (apt._id === id) {
                        const newPrescription = (prescription && !prescription.skipped) ? prescription : apt.prescription;
                        return { ...apt, status: status === 'rejected' ? 'cancelled' : status, prescription: newPrescription };
                    }
                    return apt;
                });
                setAppointments(updatedList);

                if (status === 'completed') {
                    const apt = appointments.find(a => a._id === id);
                    const patName = selectedAppointment?.patientName || apt?.patientName || 'Patient';
                    if (prescription && !prescription.skipped) {
                        downloadPrescription(doctor, selectedAppointment, prescription);
                    }
                    setCompletedModal({ open: true, patientName: patName });
                } else {
                    toast.success(
                        status === 'confirmed'
                            ? '✅ Appointment confirmed successfully!'
                            : t.toast.successStatus(status),
                        { duration: 3000, style: { borderRadius: '1rem', fontWeight: 'bold' } }
                    );
                }
            }
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error(TOAST.updateFailed);
        }
    };

    const handlePrescriptionSubmit = async (prescriptionData) => {
        await handleStatusUpdate(selectedAppointment._id, 'completed', prescriptionData);
        setShowPrescriptionModal(false);
    };

    const handleDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-4 p-1">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                        <Trash2 className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">{t.delete.title}</p>
                        <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">{t.delete.subtitle}</p>
                    </div>
                </div>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-4 py-2 text-[10px] font-black text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 uppercase tracking-widest transition-colors"
                    >
                        {t.delete.cancel}
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                const result = await api(`/api/doctor/appointments/${id}`, {
                                    method: 'DELETE'
                                });

                                if (result.success) {
                                    toast.success(t.toast.deleteSuccess, {
                                        icon: '🗑️',
                                        style: { borderRadius: '1rem', fontWeight: 'bold' }
                                    });
                                    setAppointments(prev => prev.filter(apt => apt._id !== id));
                                }
                            } catch (error) {
                                console.error('Failed to delete appointment:', error);
                                toast.error(t.toast.deleteError);
                            }
                        }}
                        className="px-5 py-2.5 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-xl shadow-red-200 dark:shadow-red-900/20 uppercase tracking-widest"
                    >
                        {t.delete.confirm}
                    </button>
                </div>
            </div>
        ), {
            duration: 6000,
            position: 'top-center',
            style: {
                minWidth: '320px',
                borderRadius: '1.5rem',
                padding: '1rem',
                background: '#fff',
                border: '1px solid #f1f5f9'
            }
        });
    };

    if (loading) return (
        <DoctorDashboardLayout
            activePage="appointments"
            onNavigate={() => { }}
            doctor={doctor || { name: '...' }}
            onLogout={() => { }}
        >
            <div className="mb-6">
                <div className="h-8 w-48 bg-gray-200 dark:bg-slate-800 rounded animate-pulse mb-2"></div>
                <div className="h-4 w-64 bg-gray-100 dark:bg-slate-800/50 rounded animate-pulse"></div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-slate-800 transition-colors duration-300">
                <TableSkeleton rows={8} cols={5} />
            </div>
        </DoctorDashboardLayout>
    );

    return (
        <DoctorDashboardLayout
            activePage="appointments"
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'patients') navigate('/doctor/patients');
                if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
                if (page === 'reviews') navigate('/doctor/reviews', { replace: false });
                if (page === 'chats') navigate('/doctor/chats', { replace: false });
                if (page === 'emergency') navigate('/doctor/emergency', { replace: false });
                if (page === 'questions') navigate('/doctor/questions', { replace: false });
                if (page === 'settings') navigate('/doctor/settings', { replace: false });
            }}
            doctor={doctor}
            onLogout={() => {
                localStorage.removeItem('doctorData');
                localStorage.removeItem('token');
                navigate('/role-selection');
            }}
        >
            <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="text-left">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight transition-colors duration-300 transition-all">{t.title}</h1>
                    <p className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-1">{t.subtitle}</p>
                </div>
                <div className="flex bg-gray-100 dark:bg-slate-800/50 p-1 rounded-2xl overflow-x-auto no-scrollbar shadow-inner">
                    {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${filter === status
                                ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800'
                                }`}
                        >
                            {t.filters[status]}
                        </button>
                    ))}
                </div>
            </div>

            {appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xl transition-all duration-300 text-center">
                    <CalendarClock className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-4 animate-pulse" />
                    <p className="font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest text-sm">
                        {activeLang === 'en' ? 'No Appointments Found' : (activeLang === 'ur' ? 'کوئی ملاقاتیں نہیں ملیں' : 'ڪا به ملاقات نه ملي')}
                    </p>
                    <p className="text-slate-400 text-xs mt-1 font-medium">
                        {activeLang === 'en' ? 'There are no appointments matching this status.' : (activeLang === 'ur' ? 'اس صورتحال سے مماثل کوئی ملاقاتیں موجود نہیں ہیں۔' : 'هن حالت سان مطابقت رکندڙ ڪا به ملاقات ناهي.')}
                    </p>
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-x-auto no-scrollbar transition-colors duration-300 min-h-[350px] pb-28">
                    <table className="w-full min-w-[800px]">
                        <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800">
                            <tr className="text-left">
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase text-left">{t.table.patient}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase text-left">{t.table.dateTime}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase text-left">{t.table.status}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase text-left">{t.table.reason}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase text-right">{t.table.actions}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {appointments.map((apt, index) => {
                                const openUpward = index >= appointments.length - 2 && appointments.length > 2;
                                return (
                                    <tr key={apt._id} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors duration-200 ${apt.isUrgent ? 'bg-red-50/40 dark:bg-red-950/10' : ''}`}>
                                        <td className="px-6 py-4">
                                            <div
                                                className="flex items-center cursor-pointer group"
                                                onClick={() => {
                                                    const patientData = (typeof apt.patientId === 'object' && apt.patientId !== null) ? apt.patientId : {};
                                                    setSelectedPatient({
                                                        ...patientData,
                                                        name: apt.patientName,
                                                        email: patientData.email || apt.patientEmail,
                                                        phone: patientData.phone || apt.patientPhone
                                                    });
                                                }}
                                            >
                                                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-[#38b6ff] flex items-center justify-center font-bold group-hover:bg-blue-200 dark:group-hover:bg-[#38b6ff]/20 transition-colors overflow-hidden border border-slate-200 dark:border-slate-700 mr-3">
                                                    {apt.patientId?.profileImage ? (
                                                        <img src={apt.patientId.profileImage} alt={apt.patientName} className="w-full h-full object-cover" />
                                                    ) : (
                                                        apt.patientName.charAt(0).toUpperCase()
                                                    )}
                                                </div>
                                                <div className="text-left">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-slate-200 group-hover:text-[#38b6ff] transition-colors">{apt.patientName}</div>
                                                        {apt.isUrgent && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/40 animate-pulse">
                                                                {t.urgent}
                                                            </span>
                                                        )}
                                                        {apt.bookedVia === 'clinic_assistant' && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-[#7ed957]/10 text-[#5cb83d] border border-[#7ed957]/20">
                                                                {t.source.clinicDesk}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-slate-400 group-hover:text-[#38b6ff]/70 transition-colors">{apt.patientPhone || (apt.patientId?.phone) || ''}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-gray-900 dark:text-slate-200 text-left">
                                                {new Date(apt.appointmentDate || apt.preferredDate || apt.createdAt).toLocaleDateString(activeLang === 'en' ? 'en-US' : (activeLang === 'ur' ? 'ur-PK' : 'sd-PK'))}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-slate-400 text-left">{apt.appointmentTime || apt.preferredTime || 'Time unset'}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest
                                                ${apt.status === 'confirmed' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30' :
                                                    apt.status === 'pending' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30' :
                                                        apt.status === 'completed' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30' :
                                                            'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700'}`}>
                                                <div className={`w-1.5 h-1.5 rounded-full mr-2 ${apt.status === 'confirmed' ? 'bg-emerald-500' :
                                                    apt.status === 'pending' ? 'bg-amber-500' :
                                                        apt.status === 'completed' ? 'bg-blue-500' :
                                                            'bg-slate-400'}`}></div>
                                                {t.filters[apt.status] || apt.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-400 truncate max-w-xs text-left">
                                            {apt.notes || '-'}
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <div className="flex justify-end items-center gap-1.5 flex-wrap">

                                                {/* View Patient Details */}
                                                <button
                                                    title="View patient details"
                                                    onClick={() => {
                                                        const patientData = (typeof apt.patientId === 'object' && apt.patientId !== null) ? apt.patientId : {};
                                                        setSelectedPatient({
                                                            ...patientData,
                                                            name: apt.patientName,
                                                            email: patientData.email || apt.patientEmail,
                                                            phone: patientData.phone || apt.patientPhone
                                                        });
                                                    }}
                                                    className="p-2 rounded-xl hover:bg-[#38b6ff]/10 text-slate-400 hover:text-[#38b6ff] transition-all"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>

                                                {/* PENDING: Accept + Reject */}
                                                {apt.status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => requestStatusUpdate(apt._id, 'confirmed')}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-sm active:scale-95 whitespace-nowrap"
                                                        >
                                                            <CheckCircle className="w-3.5 h-3.5" />
                                                            {t.actions.accept}
                                                        </button>
                                                        <button
                                                            title="Reject"
                                                            onClick={() => requestStatusUpdate(apt._id, 'rejected')}
                                                            className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-all"
                                                        >
                                                            <XCircle className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}

                                                {/* CONFIRMED: Mark Complete + Cancel */}
                                                {apt.status === 'confirmed' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#38b6ff] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-sm active:scale-95 whitespace-nowrap"
                                                        >
                                                            <CheckCircle className="w-3.5 h-3.5" />
                                                            {t.actions.markComplete}
                                                        </button>
                                                        <button
                                                            title="Cancel"
                                                            onClick={() => requestStatusUpdate(apt._id, 'cancelled')}
                                                            className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-300 dark:text-slate-600 hover:text-red-400 transition-all"
                                                        >
                                                            <XCircle className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}

                                                {/* COMPLETED: View Report + Download */}
                                                {apt.status === 'completed' && apt.prescription && (
                                                    <>
                                                        <button
                                                            title="View Report"
                                                            onClick={() => setViewingPrescription(apt)}
                                                            className="p-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/30 text-slate-400 hover:text-blue-500 transition-all"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            title="Download PDF"
                                                            onClick={() => downloadPrescription(doctor, apt, apt.prescription)}
                                                            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-all"
                                                        >
                                                            <Download className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}

                                                {/* CANCELLED: archived label */}
                                                {apt.status === 'cancelled' && (
                                                    <span className="text-[10px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest italic flex items-center gap-1">
                                                        <CalendarClock className="w-3.5 h-3.5" />
                                                        {t.actions.archived}
                                                    </span>
                                                )}

                                                {/* Delete — always available */}
                                                <button
                                                    title="Delete record"
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(apt._id); }}
                                                    className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-200 dark:text-slate-700 hover:text-red-400 transition-all"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {showPrescriptionModal && selectedAppointment && (
                <PrescriptionModal
                    isOpen={showPrescriptionModal}
                    onClose={() => {
                        setShowPrescriptionModal(false);
                        // If they close, we still mark as complete but without prescription
                        handleStatusUpdate(selectedAppointment._id, 'completed', { skipped: true });
                    }}
                    onConfirm={handlePrescriptionSubmit}
                    appointment={selectedAppointment}
                    doctor={doctor}
                />
            )}

            {viewingPrescription && (
                <PrescriptionView
                    isOpen={!!viewingPrescription}
                    onClose={() => setViewingPrescription(null)}
                    appointment={viewingPrescription}
                    doctor={doctor}
                />
            )}

            <PatientDetailsModal
                isOpen={!!selectedPatient}
                onClose={() => setSelectedPatient(null)}
                patient={selectedPatient}
            />

            {/* Confirmation Dialog */}
            <ConfirmActionModal
                isOpen={confirmDialog.open}
                onClose={() => setConfirmDialog({ open: false, aptId: null, status: null, patientName: '' })}
                onConfirm={() => handleStatusUpdate(confirmDialog.aptId, confirmDialog.status)}
                title={
                    confirmDialog.status === 'confirmed' ? 'Confirm Appointment?' :
                    confirmDialog.status === 'rejected' ? 'Reject Appointment?' :
                    'Cancel Appointment?'
                }
                message={
                    confirmDialog.status === 'confirmed'
                        ? `Please confirm that ${confirmDialog.patientName}'s appointment request has been reviewed and is ready to proceed.`
                        : `Are you sure you want to ${confirmDialog.status === 'rejected' ? 'reject' : 'cancel'} ${confirmDialog.patientName}'s appointment? This action cannot be undone.`
                }
                confirmLabel={
                    confirmDialog.status === 'confirmed' ? 'Yes, Confirm' :
                    confirmDialog.status === 'rejected' ? 'Yes, Reject' :
                    'Yes, Cancel'
                }
                confirmColor={confirmDialog.status === 'confirmed' ? 'green' : 'red'}
                icon={confirmDialog.status === 'confirmed' ? CheckCircle : XCircle}
            />

            {/* Appointment Completed Success Modal */}
            <CompletedSuccessModal
                isOpen={completedModal.open}
                onClose={() => setCompletedModal({ open: false, patientName: '' })}
                patientName={completedModal.patientName}
            />
        </DoctorDashboardLayout>
    );
};

export default DoctorAppointments;
