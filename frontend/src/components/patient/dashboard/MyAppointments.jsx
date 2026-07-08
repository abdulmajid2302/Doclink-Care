import React, { useState } from 'react';
import { Calendar, Clock, CheckCircle, FileText, XCircle, AlertCircle, Trash2, Stethoscope, Clock4 } from 'lucide-react';
import { AppointmentCardSkeleton } from '../SkeletonLoaders';
import PrescriptionView from '../../doctor/PrescriptionView';
import { useTranslation } from '../../../contexts/TranslationContext';
import api from '../../../utils/api';

const formatDisplayTime = (time) => {
    if (!time) return '';
    if (/am|pm/i.test(time)) return time;
    const parts = time.split(':');
    if (parts.length < 2) return time;
    const hour = parseInt(parts[0], 10);
    const minute = parts[1];
    if (Number.isNaN(hour)) return time;
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    return `${h12}:${minute} ${ampm}`;
};

const specialtyDict = {
    // Urdu
    'ur_cardiologist': 'دل کا ڈاکٹر',
    'ur_dermatologist': 'جلد کا ڈاکٹر',
    'ur_neurologist': 'دماغ اور اعصاب کا ماہر',
    'ur_pediatrician': 'بچوں کا ڈاکٹر',
    'ur_physician': 'فزیشن',
    'ur_general physician': 'جنرل فزیشن',
    'ur_surgeon': 'سرجن',
    'ur_general surgeon': 'جنرل سرجن',
    'ur_dentist': 'ڈینٹسٹ / دانتوں کا ڈاکٹر',
    'ur_orthopedic': 'ہڈیوں کا ڈاکٹر',
    'ur_psychiatrist': 'ماہر نفسیات / دماغی صحت',
    'ur_gynecologist': 'خواتین کا ڈاکٹر (گائناکالوجسٹ)',
    'ur_ent specialist': 'ناک، کان، گلا کا ڈاکٹر',
    'ur_eye specialist': 'آنکھوں کا ڈاکٹر',
    'ur_ophthalmologist': 'آنکھوں کا ڈاکٹر',
    'ur_allergist': 'الرجی کا ماہر',
    'ur_urologist': 'گردہ و مثانہ کا ماہر',
    'ur_endocrinologist': 'شوگر اور ہارمونز کا ماہر',
    // Sindhi
    'sd_cardiologist': 'دل جو ڊاڪٽر',
    'sd_dermatologist': 'کل جو ڊاڪٽر',
    'sd_neurologist': 'دماغ ۽ نسن جو ماهر',
    'sd_pediatrician': 'ٻارن جو ڊاڪٽر',
    'sd_physician': 'فزيشن',
    'sd_general physician': 'جنرل فزيشن',
    'sd_surgeon': 'سرجن',
    'sd_general surgeon': 'جنرل سرجن',
    'sd_dentist': 'ڏندن جو ڊاڪٽر',
    'sd_orthopedic': 'هڏن جو ڊاڪٽر',
    'sd_psychiatrist': 'نفسياتي ماهر',
    'sd_gynecologist': 'عورتن جي بيمارين جي ڊاڪٽرياڻي',
    'sd_ent specialist': 'نڪ، ڪن ۽ ڳلي جو ڊاڪٽر',
    'sd_eye specialist': 'اکين جو ڊاڪٽر',
    'sd_ophthalmologist': 'اکين جو ماهر',
    'sd_allergist': 'الرجيري جو ماهر',
    'sd_urologist': 'گردن ۽ مثاني جو ماهر',
    'sd_endocrinologist': 'شوگر ۽ هارمونز جو ماهر'
};

const nameDict = {
    // Urdu
    'ur_majid': 'ماجد',
    'ur_iqbal': 'اقبال',
    'ur_ayesha': 'عائشہ',
    'ur_khan': 'خان',
    'ur_ali': 'علی',
    'ur_ahmed': 'احمد',
    'ur_hassan': 'حسن',
    'ur_fatima': 'فاطمہ',
    'ur_zainab': 'زینب',
    'ur_zara': 'زارا',
    'ur_umar': 'عمر',
    'ur_usman': 'عثمان',
    'ur_hamza': 'حمزہ',
    'ur_sara': 'سارہ',
    'ur_maryam': 'مریم',
    'ur_bilal': 'بلال',
    // Sindhi
    'sd_majid': 'ماجد',
    'sd_iqbal': 'اقبال',
    'sd_ayesha': 'عائشه',
    'sd_khan': 'خان',
    'sd_ali': 'علي',
    'sd_ahmed': 'احمد',
    'sd_hassan': 'حسن',
    'sd_fatima': 'فاطمه',
    'sd_zainab': 'زينب',
    'sd_zara': 'زارا',
    'sd_umar': 'عمر',
    'sd_usman': 'عثمان',
    'sd_hamza': 'حمزه',
    'sd_sara': 'ساره',
    'sd_maryam': 'مريم',
    'sd_bilal': 'بلال'
};

const translateName = (name, activeLang) => {
    if (activeLang === 'en' || !name) return name;
    const parts = name.toLowerCase().split(/\s+/);
    const translatedParts = parts.map(p => nameDict[`${activeLang}_${p}`] || p.charAt(0).toUpperCase() + p.slice(1));
    return translatedParts.join(' ');
};

const translateSpecialty = (spec, activeLang) => {
    if (activeLang === 'en' || !spec) return spec;
    const lower = spec.toLowerCase().trim();
    return specialtyDict[`${activeLang}_${lower}`] || spec;
};
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../../utils/toastMessages';
import AppointmentReceipt from '../AppointmentReceipt';

const translations = {
    en: {
        title: "My ",
        highlight: "Appointments",
        subtitle: "View your history and medical reports.",
        removeFromHistory: "Remove from history?",
        deleteWarning: "This record will be permanently removed from your history.",
        keepRecord: "Keep",
        delete: "Delete",
        confirmCancellation: "Confirm cancellation?",
        cancelWarning: "This will notify the doctor and cancel your time slot.",
        keepSlot: "Keep slot",
        cancelNow: "Cancel now",
        date: "Date",
        time: "Time",
        pending: "Pending",
        awaitingAcceptance: "Awaiting doctor acceptance",
        awaitingDetails: "Your receipt will appear here once the doctor accepts.",
        cancelRequest: "Cancel booking",
        acceptedReady: "Accepted — receipt ready",
        viewOfficialReceipt: "View Receipt",
        cancelAppointment: "Cancel appointment",
        medicalReportReady: "Medical report available",
        sessionCompleted: "Session completed",
        receipt: "Receipt",
        report: "Report",
        sessionTerminated: "Session cancelled",
        noAppointments: "You haven't booked any appointments yet.",
        findDoctorNow: "Find a Doctor Now",
        statusPending: "Pending",
        statusConfirmed: "Confirmed",
        statusCompleted: "Completed",
        statusCancelled: "Cancelled",
        bookedAtClinic: "Booked at clinic",
        clinicConfirmed: "Confirmed by clinic desk",
        clinicLocation: "Clinic",
        cancelSuccess: "Appointment cancelled successfully",
        cancelFail: "Failed to cancel appointment",
        networkError: "Network error",
        deleteSuccess: "Record removed from history",
        deleteFail: "Failed to remove record",
        dr: "Dr."
    },
    ur: {
        title: "میری ",
        highlight: "اپوائنٹمنٹس",
        subtitle: "اپنی تاریخ اور طبی رپورٹیں دیکھیں۔",
        removeFromHistory: "ہسٹری سے ہٹائیں؟",
        deleteWarning: "یہ ریکارڈ آپ کی ہسٹری سے مستقل طور پر حذف ہو جائے گا۔",
        keepRecord: "محفوظ رکھیں",
        delete: "حذف کریں",
        confirmCancellation: "منسوخی کی تصدیق؟",
        cancelWarning: "یہ عمل ڈاکٹر کو مطلع کرے گا اور آپ کا وقت منسوخ کرے گا۔",
        keepSlot: "وقت برقرار رکھیں",
        cancelNow: "منسوخ کریں",
        date: "تاریخ",
        time: "وقت",
        pending: "زیر التوا",
        awaitingAcceptance: "ڈاکٹر کی منظوری کا انتظار ہے",
        awaitingDetails: "ڈاکٹر کی منظوری کے بعد آپ کی رسید یہاں ظاہر ہوگی۔",
        cancelRequest: "بکنگ منسوخ کریں",
        acceptedReady: "منظور شدہ — رسید تیار ہے",
        viewOfficialReceipt: "رسید دیکھیں",
        cancelAppointment: "اپوائنٹمنٹ منسوخ کریں",
        medicalReportReady: "طبی رپورٹ (Report) دستیاب ہے",
        sessionCompleted: "سیشن مکمل ہو گیا",
        receipt: "رسید",
        report: "رپورٹ",
        sessionTerminated: "سیشن ختم کر دیا گیا",
        noAppointments: "آپ نے ابھی تک کوئی اپوائنٹمنٹ بک نہیں کی ہے۔",
        findDoctorNow: "ابھی ڈاکٹر تلاش کریں",
        statusPending: "زیر التوا",
        statusConfirmed: "منظور شدہ",
        statusCompleted: "مکمل",
        statusCancelled: "منسوخ",
        bookedAtClinic: "کلینک پر بک",
        clinicConfirmed: "کلینک ڈیسک سے تصدیق شدہ",
        clinicLocation: "کلینک",
        cancelSuccess: "کامیابی سے منسوخ کر دی گئی",
        cancelFail: "منسوخ نہیں ہو سکی",
        networkError: "نیٹ ورک کی خرابی",
        deleteSuccess: "ہسٹری سے ہٹا دیا گیا",
        deleteFail: "ہٹانے میں ناکامی",
        dr: "ڈاکٹر"
    },
    sd: {
        title: "منهنجون ",
        highlight: "اپائینٽمينٽس",
        subtitle: "پنهنجي تاريخ ۽ طبي رپورٽون ڏسو.",
        removeFromHistory: "هسٽري مان هٽايو؟",
        deleteWarning: "هي رڪارڊ توهان جي هسٽري مان مستقل طور تي ختم ٿي ويندو.",
        keepRecord: "محفوظ رکيو",
        delete: "ختم ڪريو",
        confirmCancellation: "منسوخي جي تصديق؟",
        cancelWarning: "ڊاڪٽر کي اطلاع ملندو ۽ توهان جو وقت رد ڪيو ويندو.",
        keepSlot: "وقت برقرار رکيو",
        cancelNow: "هاڻي رد ڪريو",
        date: "تاريخ",
        time: "وقت",
        pending: "انتظار ۾",
        awaitingAcceptance: "ڊاڪٽر جي منظوري جو انتظار آهي",
        awaitingDetails: "ڊاڪٽر جي منظوري کان پوءِ توهان جي رسيد هتي ظاهر ٿيندي.",
        cancelRequest: "بڪنگ رد ڪريو",
        acceptedReady: "منظور ٿيل — رسيد تيار آهي",
        viewOfficialReceipt: "رسيد ڏسو",
        cancelAppointment: "اپائنٽمينٽ رد ڪريو",
        medicalReportReady: "طبي رپورٽ تيار آهي",
        sessionCompleted: "سيشن مڪمل ٿي ويو",
        receipt: "رسيد",
        viewReport: "رپورٽ ڏسو",
        bookedAtClinic: "ڪلينڪ تي بڪ",
        clinicConfirmed: "ڪلينڪ ڊيسڪ کان تصديق ٿيل",
        clinicLocation: "ڪلينڪ",
        dr: "ڊاڪٽر"
    }
};

const MyAppointments = ({ appointments, loading, onSwitchToDoctors, onRefresh, onViewProfile }) => {
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const [viewingReceipt, setViewingReceipt] = useState(null);
    const [cancellingId, setCancellingId] = useState(null);
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';
    const isLocal = isUrdu || isSindhi;

    const handleCancel = async (appointmentId) => {
        setCancellingId(appointmentId);
        try {
            const result = await api(`/api/patient/appointments/${appointmentId}/cancel`, {
                method: 'PUT',
                body: JSON.stringify({ cancellationReason: 'Cancelled by patient' })
            });

            if (result.success) {
                toast.success(t.cancelSuccess, { duration: 2000 });
                if (onRefresh) onRefresh();
            } else {
                toast.error(getErrorMessage(result, t.cancelFail));
            }
        } catch (error) {
            toast.error(t.networkError);
        } finally {
            setCancellingId(null);
        }
    };

    const handleDelete = async (appointmentId) => {
        try {
            const result = await api(`/api/patient/appointments/${appointmentId}`, {
                method: 'DELETE'
            });

            if (result.success) {
                toast.success(t.deleteSuccess, { duration: 2000 });
                if (onRefresh) onRefresh();
            } else {
                toast.error(getErrorMessage(result, t.deleteFail));
            }
        } catch (error) {
            toast.error(t.networkError);
        }
    };

    const confirmDelete = (appId) => {
        const toastId = toast((_toast) => (
            <div className="flex flex-col gap-3 p-1">
                <div className={`flex items-center gap-2 text-red-500 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
                    <Trash2 className="w-5 h-5 shrink-0" />
                    <p className="font-black uppercase tracking-widest text-xs">{t.removeFromHistory}</p>
                </div>
                <p className={`text-xs text-slate-500 font-medium font-semibold tracking-tight ${isRTL ? 'text-right' : ''}`}>{t.deleteWarning}</p>
                <div className={`flex gap-2 ${isRTL ? 'justify-start flex-row-reverse' : 'justify-end'}`}>
                    <button onClick={() => toast.dismiss(toastId)} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-100 rounded-lg transition-all">{t.keepRecord}</button>
                    <button onClick={() => { toast.dismiss(toastId); handleDelete(appId); }} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest bg-red-600 text-white hover:bg-red-700 rounded-lg shadow-lg shadow-red-500/30 transition-all">{t.delete}</button>
                </div>
            </div>
        ), { duration: 4000 });
    };

    const confirmCancel = (appId) => {
        const toastId = toast((_toast) => (
            <div className="flex flex-col gap-3 p-1">
                <div className={`flex items-center gap-2 text-red-500 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
                    <AlertCircle className="w-5 h-5 font-black uppercase shrink-0" />
                    <p className="font-black uppercase tracking-widest text-xs">{t.confirmCancellation}</p>
                </div>
                <p className={`text-xs text-slate-500 font-medium ${isRTL ? 'text-right' : ''}`}>{t.cancelWarning}</p>
                <div className={`flex gap-2 ${isRTL ? 'justify-start flex-row-reverse' : 'justify-end'}`}>
                    <button onClick={() => toast.dismiss(toastId)} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-100 rounded-lg transition-all">{t.keepSlot}</button>
                    <button onClick={() => { toast.dismiss(toastId); handleCancel(appId); }} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest bg-red-500 text-white hover:bg-red-600 rounded-lg shadow-lg shadow-red-500/30 transition-all">{t.cancelNow}</button>
                </div>
            </div>
        ), { duration: 2500, position: 'top-center' });
    };

    return (
        <>
            <div className={`space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700 ${isLocal ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
                <div className="text-center space-y-4 mb-8">
                    <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">{t.title}<span className="text-[#38b6ff] dark:text-[#5cc4ff]">{t.highlight}</span></h2>
                    <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">{t.subtitle}</p>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5 max-w-5xl mx-auto">
                        {Array(6).fill(0).map((_, i) => <AppointmentCardSkeleton key={i} />)}
                    </div>
                ) : appointments.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5 max-w-5xl mx-auto">
                        {appointments.map(app => (
                            <div key={app._id} className="group relative w-full max-w-sm sm:max-w-none mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-500 overflow-hidden flex flex-col">
                                {/* Card Header with Status */}
                                <div className="p-4 pb-0 flex justify-between items-start gap-2">
                                    <div className="space-y-1 min-w-0">
                                        <h3
                                            onClick={() => onViewProfile && onViewProfile(app.doctorId)}
                                            className="text-base md:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight group-hover:text-blue-600 transition-colors uppercase cursor-pointer hover:underline decoration-[#38b6ff] decoration-2 truncate"
                                        >
                                            {t.dr} {translateName(app.doctorName || app.doctorId?.name || '', activeLang)}
                                        </h3>
                                        <div className="inline-flex items-center gap-1.5 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-md">
                                            <span className="text-blue-500 font-black text-[9px] tracking-widest uppercase">
                                                {translateSpecialty(app.specialization || app.doctorId?.specialty, activeLang)}
                                            </span>
                                        </div>
                                        {app.bookedVia === 'clinic_assistant' && (
                                            <div className="inline-flex items-center gap-1 mt-1.5 bg-[#7ed957]/10 border border-[#7ed957]/30 px-2 py-0.5 rounded-md">
                                                <Stethoscope className="w-2.5 h-2.5 text-[#7ed957]" />
                                                <span className="text-[#7ed957] font-black text-[8px] uppercase tracking-widest">{t.bookedAtClinic}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {(app.status === 'completed' || app.status === 'cancelled') && (
                                            <button
                                                onClick={() => confirmDelete(app._id)}
                                                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-all"
                                                title="Delete from history"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        <div className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-sm ring-1 ring-inset ${app.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 ring-emerald-200' :
                                            app.status === 'completed' ? 'bg-blue-50 text-blue-600 ring-blue-200' :
                                                app.status === 'cancelled' ? 'bg-red-50 text-red-600 ring-red-200' : 'bg-yellow-50 text-yellow-600 ring-yellow-200'
                                            }`}>
                                            {app.status === 'pending' ? t.statusPending :
                                                app.status === 'confirmed' ? t.statusConfirmed :
                                                    app.status === 'completed' ? t.statusCompleted :
                                                        app.status === 'cancelled' ? t.statusCancelled : app.status}
                                        </div>
                                    </div>
                                </div>

                                {/* Card Content */}
                                <div className="p-4 space-y-3 flex-1">
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 min-w-0">
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center text-blue-500 shadow-sm shrink-0">
                                                <Calendar className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">{t.date}</p>
                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-snug">
                                                    {app.appointmentDate ? new Date(app.appointmentDate).toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) :
                                                        app.preferredDate ? new Date(app.preferredDate).toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : t.pending}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 min-w-0">
                                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center text-indigo-500 shadow-sm shrink-0">
                                                <Clock className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">{t.time}</p>
                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate" dir="ltr">
                                                    {formatDisplayTime(app.appointmentTime || app.preferredTime) || t.pending}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {(app.clinicName || app.city) && (
                                        <div className="flex items-center gap-2.5 p-2.5 bg-[#38b6ff]/5 border border-[#38b6ff]/20 rounded-lg">
                                            <div className="w-7 h-7 rounded-md bg-white dark:bg-slate-800 flex items-center justify-center text-[#38b6ff] shrink-0">
                                                <Clock4 className="w-3.5 h-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{t.clinicLocation}</p>
                                                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                                                    {app.clinicName}{app.city ? ` · ${app.city}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* â”€â”€â”€ PENDING: Awaiting doctor acceptance â”€â”€â”€ */}
                                    {app.status === 'pending' && (
                                        <div className="space-y-2">
                                            <div className="w-full p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-xl flex items-center gap-2.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[8px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest">{t.awaitingAcceptance}</p>
                                                    <p className="text-[9px] font-semibold text-amber-700/70 dark:text-amber-500/70 mt-0.5 leading-snug">{t.awaitingDetails}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => confirmCancel(app._id)}
                                                disabled={cancellingId === app._id}
                                                className={`w-full py-2 border border-red-300/50 text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl font-black uppercase tracking-widest text-[8px] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 ${isRTL ? 'flex-row-reverse' : ''}`}
                                            >
                                                <XCircle className="w-3 h-3 shrink-0" /> {t.cancelRequest}
                                            </button>
                                        </div>
                                    )}

                                    {/* â”€â”€â”€ CONFIRMED: Doctor accepted, receipt ready â”€â”€â”€ */}
                                    {app.status === 'confirmed' && (
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-[#38b6ff] bg-blue-50 dark:bg-blue-950/20 p-2.5 rounded-lg border border-blue-100 dark:border-blue-900/30">
                                                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                                <span className="text-[9px] font-black uppercase tracking-widest leading-snug">
                                                    {app.bookedVia === 'clinic_assistant' ? t.clinicConfirmed : t.acceptedReady}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => setViewingReceipt(app)}
                                                className={`w-full py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-black uppercase tracking-widest text-[9px] shadow-md flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all ${isRTL ? 'flex-row-reverse' : ''}`}
                                            >
                                                <FileText className="w-3.5 h-3.5 shrink-0" /> {t.viewOfficialReceipt}
                                            </button>
                                            <button
                                                onClick={() => confirmCancel(app._id)}
                                                disabled={cancellingId === app._id}
                                                className={`w-full py-2 border border-red-300/50 text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl font-black uppercase tracking-widest text-[8px] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 ${isRTL ? 'flex-row-reverse' : ''}`}
                                            >
                                                <XCircle className="w-3 h-3 shrink-0" /> {t.cancelAppointment}
                                            </button>
                                        </div>
                                    )}

                                    {/* â”€â”€â”€ COMPLETED: Appointment done, full records â”€â”€â”€ */}
                                    {app.status === 'completed' && (
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900/30">
                                                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                                <span className="text-[9px] font-black uppercase tracking-widest leading-snug">
                                                    {app.prescription ? t.medicalReportReady : t.sessionCompleted}
                                                </span>
                                            </div>
                                            <div className={`grid gap-2 ${app.prescription ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                                <button
                                                    onClick={() => setViewingReceipt(app)}
                                                    className={`py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-black uppercase tracking-widest text-[8px] shadow-md flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] transition-all ${isRTL ? 'flex-row-reverse' : ''}`}
                                                >
                                                    <FileText className="w-3 h-3 shrink-0" /> {t.receipt}
                                                </button>
                                                {app.prescription && (
                                                    <button
                                                        onClick={() => setViewingPrescription(app)}
                                                        className={`py-2.5 bg-[#38b6ff] text-white rounded-xl font-black uppercase tracking-widest text-[8px] shadow-md flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] transition-all ${isRTL ? 'flex-row-reverse' : ''}`}
                                                    >
                                                        <Stethoscope className="w-3 h-3 shrink-0" /> {t.report}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* â”€â”€â”€ CANCELLED â”€â”€â”€ */}
                                    {app.status === 'cancelled' && (
                                        <div className="flex items-center justify-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                                            <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t.sessionTerminated}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Card Decoration */}
                                <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-blue-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-colors" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <p className="text-xl font-bold text-slate-400 dark:text-slate-500 mb-6">{t.noAppointments}</p>
                        <button
                            onClick={onSwitchToDoctors}
                            className="px-8 py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest shadow-lg hover:bg-blue-600 transition-all"
                        >
                            {t.findDoctorNow}
                        </button>
                    </div>
                )}
            </div>

            {
                viewingPrescription && (
                    <PrescriptionView
                        isOpen={!!viewingPrescription}
                        onClose={() => setViewingPrescription(null)}
                        appointment={viewingPrescription}
                        doctor={viewingPrescription.doctorId}
                    />
                )
            }
            {
                viewingReceipt && (
                    <AppointmentReceipt
                        isOpen={!!viewingReceipt}
                        onClose={() => setViewingReceipt(null)}
                        appointment={viewingReceipt}
                    />
                )
            }
        </>
    );
};

export default MyAppointments;
