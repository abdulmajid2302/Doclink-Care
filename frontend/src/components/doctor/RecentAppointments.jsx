import { XCircle, X, FileText, Activity, Eye, Trash2, CalendarClock, MoreVertical, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import PatientDetailsModal from './PatientDetailsModal';
import PrescriptionModal from './PrescriptionModal';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        noActivity: "No recent activity",
        newApptsNote: "New appointments will appear here as they come in.",
        patient: "Patient",
        dateTime: "Date & Time",
        status: "Status",
        consultFee: "Consultation FEE",
        actions: "Actions",
        professionalFee: "Professional Fee",
        accept: "Accept",
        markDone: "Mark Done",
        rowActions: "Row Actions",
        viewProfile: "View Profile",
        rejectRequest: "Reject Request",
        cancelMeeting: "Cancel Meeting",
        viewReport: "View Report",
        downloadReport: "Download Report",
        archived: "Archived",
        deleteActivity: "Delete Activity",
        pkr: "PKR",
        timeTbd: "Time TBD",
        cancelConfirm: "Cancel this appointment?",
        noKeepIt: "No, Keep it",
        yesCancel: "Yes, Cancel",
        removeActivityQ: "Remove Activity?",
        removeActivityDesc: "This clears it from your dashboard",
        keepIt: "Keep it",
        confirmRemove: "Confirm Remove",
        confirmed: "Confirmed",
        pending: "Pending",
        completed: "Completed",
        cancelled: "Cancelled",
        viewAll: "View All",
        clinicDesk: "Clinic Desk"
    },
    ur: {
        noActivity: "کوئی حالیہ سرگرمی نہیں",
        newApptsNote: "نئی ملاقاتیں یہاں ظاہر ہوں گی۔",
        patient: "مریض",
        dateTime: "تاریخ اور وقت",
        status: "صورتحال",
        consultFee: "مشارتی فیس",
        actions: "اقدامات",
        professionalFee: "پیشہ ورانہ فیس",
        accept: "قبول کریں",
        markDone: "مکمل کریں",
        rowActions: "دیگر اقدامات",
        viewProfile: "پروفائل دیکھیں",
        rejectRequest: "درخواست مسترد کریں",
        cancelMeeting: "ملاقات منسوخ کریں",
        viewReport: "رپورٹ دیکھیں",
        downloadReport: "رپورٹ ڈاؤن لوڈ کریں",
        archived: "آرکائیو شدہ",
        deleteActivity: "سرگرمی حذف کریں",
        pkr: "روپے",
        timeTbd: "وقت طے ہونا باقی ہے",
        cancelConfirm: "کیا یہ ملاقات منسوخ کرنی ہے؟",
        noKeepIt: "نہیں، رہنے دیں",
        yesCancel: "جی ہاں، منسوخ کریں",
        removeActivityQ: "سرگرمی ہٹائیں؟",
        removeActivityDesc: "یہ آپ کے ڈیش بورڈ سے ہٹ جائے گا",
        keepIt: "رہنے دیں",
        confirmRemove: "ہٹانے کی تصدیق کریں",
        confirmed: "تصدیق شدہ",
        pending: "انتظار میں",
        completed: "مکمل شدہ",
        cancelled: "منسوخ شدہ",
        viewAll: "تمام دیکھیں",
        clinicDesk: "کلینک ڈیسک"
    },
    sd: {
        noActivity: "ڪا به تازي سرگرمي ناهي",
        newApptsNote: "نئينون ملاقاتون هتي ظاهر ٿينديون.",
        patient: "مريض",
        dateTime: "تاريخ ۽ وقت",
        status: "حالت",
        consultFee: "مشورتي فيس",
        actions: "اقدامات",
        professionalFee: "پيشي ورانه فيس",
        accept: "قبول ڪريو",
        markDone: "مڪمل ڪريو",
        rowActions: "ٻيا اقدامات",
        viewProfile: "پروفائيل ڏسو",
        rejectRequest: "درخواست رد ڪريو",
        cancelMeeting: "ملاقات رد ڪريو",
        viewReport: "رپورٽ ڏسو",
        downloadReport: "رپورٽ ڊائون لوڊ ڪريو",
        archived: "آرڪائيو ٿيل",
        deleteActivity: "سرگرمي ختم ڪريو",
        pkr: "روپيا",
        timeTbd: "وقت طئي ناهي",
        cancelConfirm: "ڇا هيءَ ملاقات رد ڪرڻي آهي؟",
        noKeepIt: "نه، رهڻ ڏيو",
        yesCancel: "جي ها، رد ڪريو",
        removeActivityQ: "سرگرمي هٽايو؟",
        removeActivityDesc: "هي توهان جي ڊيش بورڊ تان هٽي ويندو",
        keepIt: "رهڻ ڏيو",
        confirmRemove: "هٽائڻ جي تصديق ڪريو",
        confirmed: "تصديق ٿيل",
        pending: "پهرين",
        completed: "مڪمل ٿيل",
        cancelled: "رد ٿيل",
        viewAll: "سڀ ڏسو",
        clinicDesk: "ڪلينڪ ڊيسڪ"
    }
};

const RecentAppointments = ({ appointments, onRefresh, onViewPrescription, doctor, language: propLanguage, isLocal: propIsLocal }) => {
    const { language: contextLanguage } = useTranslation();
    const language = propLanguage || contextLanguage;
    const activeLang = translations[language] ? language : 'en';
    const t = translations[activeLang];
    const isLocal = language === 'ur' || language === 'sd';

    const [loading, setLoading] = useState({});
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [activeAppointment, setActiveAppointment] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);

    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);


    if (!appointments || appointments.length === 0) {
        return (
            <div className={`flex flex-col items-center justify-center py-12 px-4 bg-gray-50/50 dark:bg-slate-800/20 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800 transition-colors duration-300 ${isLocal ? 'local-font' : ''}`}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
                <Activity className="w-12 h-12 text-slate-200 dark:text-slate-700 mb-4" />
                <p className="font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest text-sm text-center">{t.noActivity}</p>
                <p className="text-slate-400 text-xs mt-1 text-center font-medium">{t.newApptsNote}</p>
            </div>
        );
    }

    const handleAction = async (appointmentId, action, prescription = null) => {
        setLoading(prev => ({ ...prev, [appointmentId]: true }));

        try {
            const body = { status: action };
            if (prescription) body.prescription = prescription;
            if (action === 'rejected') body.cancellationReason = 'Rejected by doctor';

            const result = await api(`/api/doctor/appointments/${appointmentId}/status`, {
                method: 'PUT',
                body: JSON.stringify(body)
            });

            if (result.success) {
                toast.success(
                    action === 'confirmed' ? (activeLang === 'en' ? 'Appointment confirmed!' : (activeLang === 'ur' ? 'ملاقات کی تصدیق ہو گئی!' : 'ملاقات جي تصديق ٿي وئي!')) :
                        action === 'completed' ? (activeLang === 'en' ? 'Appointment completed successfully!' : (activeLang === 'ur' ? 'ملاقات کامیابی سے مکمل ہو گئی!' : 'ملاقات ڪاميابي سان مڪمل ٿي وئي!')) :
                            action === 'rejected' ? (activeLang === 'en' ? 'Appointment rejected' : (activeLang === 'ur' ? 'ملاقات مسترد کر دی گئی' : 'ملاقات رد ڪئي وئي')) :
                                (activeLang === 'en' ? 'Appointment cancelled' : (activeLang === 'ur' ? 'ملاقات منسوخ کر دی گئی' : 'ملاقات رد ڪئي وئي'))
                );

                if (onRefresh) onRefresh();
            }
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.updateFailed));
            console.error('Action error:', error);
        } finally {
            setLoading(prev => ({ ...prev, [appointmentId]: false }));
            setShowPrescriptionModal(false);
            setActiveAppointment(null);
        }
    };

    const handleCompleteClick = (apt) => {
        setActiveAppointment(apt);
        setShowPrescriptionModal(true);
    };

    const handlePrescriptionSubmit = async (prescriptionData) => {
        if (!activeAppointment) return;
        await handleAction(activeAppointment._id, 'completed', prescriptionData);
    };

    const handleCancel = (appointmentId) => {
        toast((toastItem) => (
            <div className={`flex flex-col gap-3 p-1 ${isLocal ? 'local-font text-right' : ''}`}>
                <p className="font-semibold text-gray-800 text-sm">{t.cancelConfirm}</p>
                <div className={`flex gap-2 ${isLocal ? 'flex-row-reverse' : 'justify-end'}`}>
                    <button
                        onClick={() => toast.dismiss(toastItem.id)}
                        className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
                    >
                        {t.noKeepIt}
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(toastItem.id);
                            handleAction(appointmentId, 'cancelled');
                        }}
                        className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest"
                    >
                        {t.yesCancel}
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
            style: {
                borderRadius: '1.25rem',
                border: '1px solid #f1f5f9'
            }
        });
    };

    const handleDelete = (id) => {
        toast((toastItem) => (
            <div className={`flex flex-col gap-4 p-1 ${isLocal ? 'local-font text-right' : ''}`}>
                <div className={`flex items-center gap-3 ${isLocal ? 'flex-row-reverse' : ''}`}>
                    <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                        <Trash2 className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-gray-900 uppercase tracking-tight">{t.removeActivityQ}</p>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.removeActivityDesc}</p>
                    </div>
                </div>
                <div className={`flex gap-2 ${isLocal ? 'flex-row-reverse' : 'justify-end'}`}>
                    <button
                        onClick={() => toast.dismiss(toastItem.id)}
                        className="px-4 py-2 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest"
                    >
                        {t.keepIt}
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(toastItem.id);
                            try {
                                const result = await api(`/api/doctor/appointments/${id}`, { method: 'DELETE' });
                                if (result.success) {
                                    toast.success(isLocal ? 'ملاقات حذف کر دی گئی' : 'Appointment removed', {
                                        style: {
                                            borderRadius: '1.25rem',
                                            fontWeight: '700',
                                            fontSize: '14px',
                                            padding: '12px 24px'
                                        }
                                    });
                                    if (onRefresh) onRefresh();
                                }
                            } catch (error) {
                                toast.error(TOAST.deleteFailed);
                            }
                        }}
                        className="px-5 py-2.5 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-xl shadow-red-200 uppercase tracking-widest"
                    >
                        {t.confirmRemove}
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
                border: '1px solid #f1f5f9'
            }
        });
    };

    return (
        <div className={`w-full ${isLocal ? 'local-font' : ''}`}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="overflow-x-auto no-scrollbar min-h-[350px] pb-28">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-100 dark:border-slate-800">
                            <th className={`px-6 py-4 text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] ${isLocal ? 'text-[13px] text-right' : 'text-left'}`}>{t.patient}</th>
                            <th className={`px-6 py-4 text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] ${isLocal ? 'text-[13px] text-right' : 'text-left'}`}>{t.dateTime}</th>
                            <th className={`px-6 py-4 text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] ${isLocal ? 'text-[13px] text-right' : 'text-left'}`}>{t.status}</th>
                            <th className={`px-6 py-4 text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] ${isLocal ? 'text-[13px] text-right' : 'text-left'}`}>{t.consultFee}</th>
                            <th className={`px-6 py-4 text-right text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] ${isLocal ? 'text-[13px] text-left' : ''}`}>{t.actions}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-slate-800/50">
                        {appointments.map((apt, index) => {
                            const isLoading = loading[apt._id];
                            const openUpward = index >= appointments.length - 2 && appointments.length > 2;

                            return (
                                <tr key={apt._id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all group">
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div
                                            className="flex items-center cursor-pointer"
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
                                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center font-black text-sm mr-4 transition-transform group-hover:scale-105 border border-indigo-100/50 dark:border-indigo-900/20 overflow-hidden">
                                                {apt.patientId?.profileImage ? (
                                                    <img src={apt.patientId.profileImage} alt={apt.patientName} className="w-full h-full object-cover" />
                                                ) : (
                                                    apt.patientName?.charAt(0).toUpperCase() || 'P'
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-black text-slate-800 dark:text-slate-100 group-hover:text-[#38b6ff] transition-colors">{apt.patientName}</span>
                                                {apt.bookedVia === 'clinic_assistant' && (
                                                    <span className="mt-1 inline-flex w-fit items-center px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest bg-[#7ed957]/10 text-[#5cb83d] border border-[#7ed957]/20">
                                                        {t.clinicDesk}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div className="text-sm font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                            {apt.appointmentDate && !isNaN(new Date(apt.appointmentDate).getTime())
                                                ? new Date(apt.appointmentDate).toLocaleDateString(language === 'ur' ? 'ur-PK' : (language === 'sd' ? 'sd-PK' : 'en-US'), { month: 'short', day: 'numeric', year: 'numeric' })
                                                : apt.preferredDate && !isNaN(new Date(apt.preferredDate).getTime())
                                                    ? new Date(apt.preferredDate).toLocaleDateString(language === 'ur' ? 'ur-PK' : (language === 'sd' ? 'sd-PK' : 'en-US'), { month: 'short', day: 'numeric', year: 'numeric' })
                                                    : new Date(apt.createdAt).toLocaleDateString(language === 'ur' ? 'ur-PK' : (language === 'sd' ? 'sd-PK' : 'en-US'), { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </div>
                                        <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1 opacity-80 decoration-[#38b6ff]/30">
                                            {apt.appointmentTime || apt.preferredTime || t.timeTbd}
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${apt.status === 'confirmed' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/20' :
                                            apt.status === 'pending' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/20' :
                                                apt.status === 'completed' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/20' :
                                                    'bg-slate-50 dark:bg-slate-800 text-slate-400 border border-slate-100 dark:border-slate-700'
                                            }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full mr-2 ${apt.status === 'confirmed' ? 'bg-emerald-500' : apt.status === 'pending' ? 'bg-amber-500' : apt.status === 'completed' ? 'bg-blue-500' : 'bg-slate-400'}`}></div>
                                            {t[apt.status] || apt.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div className={`flex flex-col ${isLocal ? 'text-right' : ''}`}>
                                            <span className="text-sm font-black text-slate-700 dark:text-slate-300">{t.pkr} {apt.consultationFee?.toLocaleString()}</span>
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{t.professionalFee}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap text-right relative">
                                        <div className="flex justify-end items-center gap-2">
                                            {/* PRIMARY INLINE ACTIONS */}
                                            {apt.status === 'pending' && (
                                                <button
                                                    onClick={() => handleAction(apt._id, 'confirmed')}
                                                    disabled={isLoading}
                                                    className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                                >
                                                    {t.accept}
                                                </button>
                                            )}
                                            {apt.status === 'confirmed' && (
                                                <button
                                                    onClick={() => handleCompleteClick(apt)}
                                                    disabled={isLoading}
                                                    className="px-3 py-1.5 bg-[#38b6ff] text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:brightness-105 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                                >
                                                    {t.markDone}
                                                </button>
                                            )}

                                            {apt.status === 'completed' && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onViewPrescription && onViewPrescription(apt);
                                                    }}
                                                    className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all shadow-sm"
                                                    title={t.viewReport}
                                                >
                                                    <FileText className="w-5 h-5" />
                                                </button>
                                            )}

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setOpenMenuId(openMenuId === apt._id ? null : apt._id);
                                                }}
                                                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-400"
                                            >
                                                <MoreVertical className="w-5 h-5" />
                                            </button>
                                        </div>

                                        {openMenuId === apt._id && (
                                            <div className={`absolute right-6 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[100] animate-in fade-in zoom-in duration-200 ${
                                                openUpward ? 'bottom-12 origin-bottom-right' : 'top-14 origin-top-right'
                                            } ${isLocal ? 'text-right' : ''}`}>
                                                <p className="px-4 py-2 text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-50 dark:border-slate-800 mb-1">{t.rowActions}</p>

                                                {/* 1. VIEW ACTION */}
                                                <button
                                                    onClick={() => {
                                                        const patientData = (typeof apt.patientId === 'object' && apt.patientId !== null) ? apt.patientId : {};
                                                        setSelectedPatient({
                                                            ...patientData,
                                                            name: apt.patientName,
                                                            email: patientData.email || apt.patientEmail,
                                                            phone: patientData.phone || apt.patientPhone
                                                        });
                                                    }}
                                                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-slate-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all uppercase tracking-widest ${isLocal ? 'flex-row-reverse' : ''}`}
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    <span>{t.viewProfile}</span>
                                                </button>

                                                {/* 2. CORE STATUS ACTIONS */}
                                                {apt.status === 'pending' && (
                                                    <button
                                                        onClick={() => handleAction(apt._id, 'rejected')}
                                                        disabled={isLoading}
                                                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-red-500 hover:bg-red-50 transition-all uppercase tracking-widest disabled:opacity-50 ${isLocal ? 'flex-row-reverse' : ''}`}
                                                    >
                                                        <X className="w-4 h-4" />
                                                        <span>{t.rejectRequest}</span>
                                                    </button>
                                                )}

                                                {apt.status === 'confirmed' && (
                                                    <button
                                                        onClick={() => handleCancel(apt._id)}
                                                        disabled={isLoading}
                                                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-red-400 hover:bg-red-50 transition-all uppercase tracking-widest disabled:opacity-50 ${isLocal ? 'flex-row-reverse' : ''}`}
                                                    >
                                                        <XCircle className="w-4 h-4" />
                                                        <span>{t.cancelMeeting}</span>
                                                    </button>
                                                )}

                                                {(apt.status === 'completed' || apt.prescription) && (
                                                    <>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onViewPrescription && onViewPrescription(apt);
                                                                setOpenMenuId(null);
                                                            }}
                                                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-blue-500 hover:bg-blue-50 transition-all uppercase tracking-widest ${isLocal ? 'flex-row-reverse' : ''}`}
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                            <span>{t.viewReport}</span>
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onViewPrescription && onViewPrescription(apt);
                                                                setOpenMenuId(null);
                                                            }}
                                                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-emerald-500 hover:bg-emerald-50 transition-all uppercase tracking-widest ${isLocal ? 'flex-row-reverse' : ''}`}
                                                        >
                                                            <Download className="w-4 h-4" />
                                                            <span>{t.downloadReport}</span>
                                                        </button>
                                                    </>
                                                )}

                                                {apt.status === 'cancelled' && (
                                                    <div className={`px-4 py-2.5 text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-3 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                                        <CalendarClock className="w-4 h-4" />
                                                        <span>{t.archived}</span>
                                                    </div>
                                                )}
                                                </div>
                                            )}
                                        </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <PatientDetailsModal
                isOpen={!!selectedPatient}
                onClose={() => setSelectedPatient(null)}
                patient={selectedPatient}
            />

            {showPrescriptionModal && activeAppointment && (
                <PrescriptionModal
                    isOpen={showPrescriptionModal}
                    onClose={() => {
                        setShowPrescriptionModal(false);
                        handleAction(activeAppointment._id, 'completed', { skipped: true });
                    }}
                    onConfirm={handlePrescriptionSubmit}
                    appointment={activeAppointment}
                    doctor={doctor}
                />
            )}
        </div>
    );
};

export default RecentAppointments;
