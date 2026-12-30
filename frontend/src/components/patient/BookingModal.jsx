import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import {
    Calendar, Clock, X, CheckCircle, ChevronLeft, ChevronRight,
    Loader2, Star, MapPin, User,
    Stethoscope, Building2, Info,
    Sun, Sunset, Moon, BadgeCheck, AlertCircle
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import DoctorAvatar from '../doctor/DoctorAvatar';
import ConflictWarningModal from './ConflictWarningModal';
import { useTranslation } from '../../contexts/TranslationContext';
import { translateName, translateSpecialty, translateCity } from '../../utils/doctorL10n';

const translations = {
    en: {
        reviewDoctor: 'Review Doctor',
        pickTime: 'Pick a Time',
        confirm: 'Confirm',
        loadAvailabilityError: 'Could not load availability. Please try again.',
        selectTimeError: 'Please select an appointment time',
        chooseSlotError: 'Choose a slot',
        specialization: 'Specialization',
        consultFee: 'Consult Fee',
        experience: 'Experience',
        yrs: 'Yrs',
        synchronizing: 'Synchronizing...',
        selectDate: 'Select Date',
        selectTime: 'Select Time',
        morning: 'Morning',
        afternoon: 'Afternoon',
        evening: 'Evening',
        location: 'Location',
        noSlots: 'No slots available for this session at any clinic',
        appointmentConfirmed: 'Almost done — check the details, then tap "Confirm booking" to send your request to Dr.',
        next: 'Next',
        pickATime: 'Pick a time',
        confirmBooking: 'Confirm booking',
        changeTime: 'Change date or time',
        reasonLabel: 'Reason for visit (optional)',
        reasonPlaceholder: 'e.g. Fever and cough for 3 days',
        reasonHint: 'Only your doctor sees this.',
        doctor: 'Doctor',
        date: 'Date',
        time: 'Time',
        clinic: 'Clinic',
        city: 'City',
        pkr: 'PKR',
        cancel: 'Cancel',
        back: 'Back',
        chooseTime: 'Choose Time',
        reviewDetails: 'Review Details',
        booking: 'Booking...',
        bookingIssue: 'Booking Issue',
        actionRequired: 'Action Required',
        tryAnotherSlot: 'Try Another Slot',
        requestSent: 'Request Sent!',
        awaitingReview: 'Awaiting Doctor\'s Review',
        session: 'Session',
        consultant: 'Consultant',
        receiptNote: 'Your professional receipt will be allocated to your Dashboard for download once the doctor reviews and accepts this booking.',
        done: 'Done',
        verified: 'Verified',
        slots: 'Slots',
        open: 'Open',
        full: 'Full',
        reviewNote: "Review the doctor's details below, then proceed to select your preferred clinic, date, and time.",
        dr: 'Dr.',
        urgentBooking: 'Urgent / Emergency booking',
        urgentHint: 'This doctor is on emergency duty. Mark as urgent to jump to the front of their queue.',
        onEmergencyDuty: 'On emergency duty'
    },
    ur: {
        reviewDoctor: 'ڈاکٹر کی تفصیلات',
        pickTime: 'تاریخ اور وقت',
        confirm: 'بکنگ کی تصدیق',
        loadAvailabilityError: 'ڈاکٹر کی دستیابی کی تفصیلات نہیں مل سکیں۔ دوبارہ کوشش کریں۔',
        selectTimeError: 'براہ کرم چیک اپ کا وقت منتخب کریں',
        chooseSlotError: 'ایک وقت (Slot) منتخب کریں',
        specialization: 'مہارت',
        consultFee: 'چیک اپ فیس',
        experience: 'تجربہ',
        yrs: 'سال',
        synchronizing: 'لوڈنگ جاری ہے...',
        selectDate: 'تاریخ منتخب کریں',
        selectTime: 'وقت منتخب کریں',
        morning: 'صبح',
        afternoon: 'دوپہر',
        evening: 'شام',
        location: 'پتہ / مقام',
        noSlots: 'اس وقت پر کوئی سلاٹ دستیاب نہیں ہے',
        appointmentConfirmed: 'تقریباً مکمل! تفصیلات دیکھیں، پھر "بکنگ کی تصدیق کریں" دبا کر درخواست بھیجیں۔',
        next: 'آگے',
        pickATime: 'وقت منتخب کریں',
        confirmBooking: 'بکنگ کی تصدیق کریں',
        changeTime: 'تاریخ یا وقت تبدیل کریں',
        reasonLabel: 'ملاقات کی وجہ (اختیاری)',
        reasonPlaceholder: 'مثلاً تین دن سے بخار اور کھانسی',
        reasonHint: 'یہ صرف آپ کا ڈاکٹر دیکھے گا۔',
        doctor: 'ڈاکٹر',
        date: 'تاریخ',
        time: 'وقت',
        clinic: 'ہسپتال / کلینک',
        city: 'شہر',
        pkr: 'روپے',
        cancel: 'منسوخ کریں',
        back: 'پیچھے',
        chooseTime: 'وقت کا انتخاب',
        reviewDetails: 'بکنگ دیکھیں',
        booking: 'بکنگ ہو رہی ہے...',
        bookingIssue: 'بکنگ میں مسئلہ',
        actionRequired: 'توجہ درکار ہے',
        tryAnotherSlot: 'دوسرا وقت آزمائیں',
        requestSent: 'درخواست بھیج دی گئی ہے!',
        awaitingReview: 'ڈاکٹر کے جواب کا انتظار کریں',
        session: 'سیشن',
        consultant: 'ماہر ڈاکٹر',
        receiptNote: 'ڈاکٹر کی منظوری کے بعد آپ کی رسید ڈیش بورڈ پر ظاہر ہوگی۔',
        done: 'مکمل',
        verified: 'تصدیق شدہ',
        slots: 'خالی وقت',
        open: 'دستیاب',
        full: 'بھرا ہوا',
        reviewNote: "تفصیلات چیک کریں اور اپنا پسندیدہ وقت اور کلینک منتخب کریں۔",
        dr: 'ڈاکٹر',
        urgentBooking: 'فوری / ایمرجنسی بکنگ',
        urgentHint: 'یہ ڈاکٹر ایمرجنسی ڈیوٹی پر ہیں۔ فوری نشان لگائیں تاکہ قطار میں آگے آ جائیں۔',
        onEmergencyDuty: 'ایمرجنسی ڈیوٹی پر'
    },
    sd: {
        reviewDoctor: 'ڊاڪٽر جو جائزو',
        pickTime: 'وقت چونڊيو',
        confirm: 'تصديق ڪريو',
        loadAvailabilityError: 'ڊاڪٽر جي دستيابي نه ملي سگهي. وري ڪوشش ڪريو.',
        selectTimeError: 'مهرباني ڪري چيڪ اپ جو وقت چونڊيو',
        chooseSlotError: 'هڪ وقت چونڊيو',
        specialization: 'مهارت',
        consultFee: 'چيڪ اپ فيس',
        experience: 'تجربو',
        yrs: 'سال',
        synchronizing: 'لوڊنگ جاري آهي...',
        selectDate: 'تاريخ چونڊيو',
        selectTime: 'وقت چونڊيو',
        morning: 'صبح',
        afternoon: 'ٻپهرن جو',
        evening: 'شام',
        location: 'پتو / مقام',
        noSlots: 'هن وقت ڪو به وقت دستياب ناهي',
        appointmentConfirmed: 'لڳ ڀڳ مڪمل! تفصيل ڏسو، پوءِ "بڪنگ جي تصديق ڪريو" دٻائي درخواست موڪليو.',
        next: 'اڳتي',
        pickATime: 'وقت چونڊيو',
        confirmBooking: 'بڪنگ جي تصديق ڪريو',
        changeTime: 'تاريخ يا وقت بدلايو',
        reasonLabel: 'ملاقات جو سبب (اختياري)',
        reasonPlaceholder: 'مثال: ٽن ڏينهن کان بخار ۽ کنگهه',
        reasonHint: 'اهو صرف توهان جو ڊاڪٽر ڏسندو.',
        doctor: 'ڊاڪٽر',
        date: 'تاريخ',
        time: 'وقت',
        clinic: 'اسپتال / ڪلينيڪ',
        city: 'شهر',
        pkr: 'روپيا',
        cancel: 'رد ڪريو',
        back: 'پوئتي',
        chooseTime: 'وقت چونڊيو',
        reviewDetails: 'بڪنگ ڏسو',
        booking: 'بڪنگ ٿي رهي آهي...',
        bookingIssue: 'بڪنگ ۾ مسئلو',
        actionRequired: 'توجہ گهربل آهي',
        tryAnotherSlot: 'ٻيو وقت ڪوشش ڪريو',
        requestSent: 'درخواست موڪلي وئي!',
        awaitingReview: 'ڊاڪٽر جي جواب جو انتظار ڪريو',
        session: 'سيشن',
        consultant: 'ماهر ڊاڪٽر',
        receiptNote: 'ڊاڪٽر جي منظوري کانپوءِ توهان جي رسيد ڊيش بورڊ تي ظاهر ٿيندي.',
        done: 'ٿي ويو',
        verified: 'تصديق ٿيل',
        slots: 'خالي وقت',
        open: 'دستياب',
        full: 'ڀريل',
        reviewNote: "تفصيل چيڪ ڪريو ۽ پنهنجو پسنديده وقت ۽ ڪلينيڪ چونڊيو.",
        dr: 'ڊاڪٽر',
        urgentBooking: 'فوري / ايمرجنسي بڪنگ',
        urgentHint: 'هي ڊاڪٽر ايمرجنسي ڊيوٽي تي آهي. فوري نشان لڳايو ته قطار ۾ اڳتي اچي.',
        onEmergencyDuty: 'ايمرجنسي ڊيوٽي تي'
    }
};

const StepBar = ({ step, t, isRTL }) => {
    const steps = [
        { label: t.pickTime, icon: <Clock className="w-3.5 h-3.5" /> },
        { label: t.confirm, icon: <CheckCircle className="w-3.5 h-3.5" /> },
    ];
    return (
        <div className={`flex items-center px-6 pt-4 pb-3 gap-0 bg-white dark:bg-slate-950 ${isRTL ? 'flex-row-reverse' : ''}`}>
            {steps.map((s, i) => {
                const done = i < step;
                const active = i === step;
                return (
                    <React.Fragment key={i}>
                        <div className="flex flex-col items-center gap-1 relative">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-[10px] transition-all duration-300 border-2 ${done
                                ? 'bg-[#38b6ff] border-[#38b6ff] text-white shadow-md shadow-blue-400/30'
                                : active
                                    ? 'bg-white dark:bg-slate-900 border-[#38b6ff] text-[#38b6ff] shadow-md shadow-blue-400/20'
                                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                                }`}>
                                {done ? <CheckCircle className="w-3.5 h-3.5" /> : s.icon}
                            </div>
                            <span className={`text-[8px] font-black uppercase tracking-wider whitespace-nowrap ${active ? 'text-[#38b6ff]' : done ? 'text-slate-500' : 'text-slate-300 dark:text-slate-600'}`}>
                                {s.label}
                            </span>
                        </div>
                        {i < steps.length - 1 && (
                            <div className={`flex-1 h-0.5 mb-4 mx-1 rounded-full transition-all duration-500 ${done ? 'bg-[#38b6ff]' : 'bg-slate-100 dark:bg-slate-800'}`} />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
};

const BookingModal = ({ isOpen, onClose, onConfirm, doctor, initialUrgent = false, initialDate = null, initialTime = null }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';
    const isLocal = isUrdu || isSindhi;

    const [step, setStep] = useState(0);
    const [notes, setNotes] = useState('');
    const [slotsData, setSlotsData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedDayIndex, setSelectedDayIndex] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [activeSession, setActiveSession] = useState('morning');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showConflictModal, setShowConflictModal] = useState(false);
    const [conflictInfo, setConflictInfo] = useState(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState(null);
    const [isUrgent, setIsUrgent] = useState(initialUrgent);
    const [sharePassport, setSharePassport] = useState(false);

    const canBookUrgent = !!doctor?.emergencyAvailableNow;

    useEffect(() => {
        if (isOpen && doctor) {
            setStep(0);
            setSlotsData([]);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
            setActiveSession('morning');
            setError(null);
            setIsUrgent(initialUrgent);
            fetchSlots();
        }
         
    }, [isOpen, doctor?._id, doctor?.id, initialUrgent, initialDate, initialTime]);

    useEffect(() => {
        if (slotsData[selectedDayIndex]) {
            const dayData = slotsData[selectedDayIndex];
            if (!dayData.slots || dayData.slots.length === 0) return;

            const hasMorning = dayData.slots.some(s => parseInt(s.time) < 12);
            const hasAfternoon = dayData.slots.some(s => { const h = parseInt(s.time); return h >= 12 && h < 17; });
            const hasEvening = dayData.slots.some(s => parseInt(s.time) >= 17);

            if (activeSession === 'morning' && !hasMorning) {
                if (hasAfternoon) setActiveSession('afternoon');
                else if (hasEvening) setActiveSession('evening');
            } else if (activeSession === 'afternoon' && !hasAfternoon) {
                if (hasMorning) setActiveSession('morning');
                else if (hasEvening) setActiveSession('evening');
            } else if (activeSession === 'evening' && !hasEvening) {
                if (hasMorning) setActiveSession('morning');
                else if (hasAfternoon) setActiveSession('afternoon');
            }
        }
    }, [selectedDayIndex, slotsData]); // intentionally omit activeSession to prevent infinite loop

    const fetchSlots = async () => {
        setLoading(true);
        try {
            const doctorId = doctor._id || doctor.id;
            const response = await api(`/api/patient/doctors/${doctorId}/slots`);
            if (response.success) {
                setSlotsData(response.data);
                const firstAvail = response.data.findIndex(d => d.isAvailable && d.slots?.length > 0);
                if (firstAvail !== -1) {
                    setSelectedDayIndex(firstAvail);
                    const dayData = response.data[firstAvail];
                    const hasMorning = dayData.slots.some(s => parseInt(s.time) < 12);
                    const hasAfternoon = dayData.slots.some(s => { const h = parseInt(s.time); return h >= 12 && h < 17; });
                    if (hasMorning) setActiveSession('morning');
                    else if (hasAfternoon) setActiveSession('afternoon');
                    else setActiveSession('evening');
                }
                // Opened from a time chip on a doctor card: go straight to confirm
                // if that time is still free.
                if (initialDate && initialTime) {
                    const dayIdx = response.data.findIndex(d => d.date === initialDate);
                    const slot = dayIdx !== -1 && (response.data[dayIdx].slots || []).find(s => s.time === initialTime && !s.isBooked);
                    if (slot) {
                        const h = parseInt(slot.time);
                        setSelectedDayIndex(dayIdx);
                        setActiveSession(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening');
                        setSelectedSlot(slot);
                        setStep(1);
                    } else {
                        toast(t.slotTaken || 'That time was just taken. Please pick another.');
                    }
                }
            }
        } catch {
            toast.error(t.loadAvailabilityError);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = async () => {
        if (!selectedSlot) { toast.error(t.selectTimeError); return; }
        setIsSubmitting(true);
        setError(null);
        try {
            await onConfirm({
                preferredDate: slotsData[selectedDayIndex]?.date,
                preferredTime: selectedSlot.displayTime,
                clinicName: selectedSlot.clinicName,
                city: selectedSlot.city,
                duration: selectedSlot.duration,
                isUrgent: canBookUrgent && isUrgent,
                notes: notes.trim()
            });
            // Automatically grant doctor access to Medical Data Passport if patient opted in.
            if (sharePassport && doctor?._id) {
                try {
                    await api('/api/patient/access-requests/share', {
                        method: 'POST',
                        body: {
                            doctorId: doctor._id,
                            scopes: ['all'],
                            reason: 'Shared while booking appointment'
                        }
                    });
                } catch {
                    // Non-blocking: appointment booking is already confirmed.
                }
            }
            setSuccessInfo({
                date: slotsData[selectedDayIndex]?.date,
                time: selectedSlot.displayTime
            });
            setShowSuccessModal(true);
        } catch (err) {
            if (err.data && err.data.conflictDoctor) {
                setConflictInfo({
                    doctorName: err.data.conflictDoctor,
                    preferredDate: slotsData[selectedDayIndex]?.date,
                    preferredTime: selectedSlot.displayTime
                });
                setShowConflictModal(true);
            } else {
                setErrorMessage(err.message || err.data?.message || t.noSlots);
                setShowErrorModal(true);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen || !doctor) return null;

    const currentDay = slotsData[selectedDayIndex];

    const getSessionSlots = () => {
        if (!currentDay?.slots) return [];
        return currentDay.slots.filter(s => {
            const h = parseInt(s.time.split(':')[0]);
            if (activeSession === 'morning') return h < 12;
            if (activeSession === 'afternoon') return h >= 12 && h < 17;
            return h >= 17;
        });
    };

    const sessionSlots = getSessionSlots();

    const slotsByClinic = sessionSlots.reduce((acc, slot) => {
        if (!acc[slot.clinicName]) acc[slot.clinicName] = [];
        acc[slot.clinicName].push(slot);
        return acc;
    }, {});

    const clinicsInSession = Object.keys(slotsByClinic);

    const allSlots = currentDay?.slots || [];

    const doctorNameOnly = (doctor.name || 'Doctor').replace(/^(Dr\.\s*|Dr\s*|Doctor\s*)+/i, '').trim();
    const specialty = translateSpecialty(doctor.specialty || doctor.specialization || '', activeLang);
    const experienceText = doctor.experience ? `${doctor.experience} ${t.yrs} ${t.experience}` : '';
    const fee = doctor.fees || doctor.consultationFee || (doctor.clinics?.[0]?.consultationFee) || 0;

    return (
        <div className={`fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden ${isRTL ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="absolute inset-0 bg-[#0f172a]/60 backdrop-blur-md animate-in fade-in duration-500" onClick={onClose} />
            <div className={`bg-white dark:bg-slate-950 opacity-100 rounded-[2.5rem] shadow-2xl w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 slide-in-from-bottom-6 duration-400 ${isLocal ? 'text-right local-font' : 'text-left'}`}>

                <div className="relative bg-gradient-to-br from-[#38b6ff] via-[#1e88e5] to-[#0f172a] px-6 pt-5 pb-4 flex-shrink-0">
                    <button onClick={onClose} className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors z-20`}>
                        <X className="w-4 h-4" />
                    </button>
                    <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/20 shrink-0 border-2 border-white/30 shadow-xl">
                            <DoctorAvatar doctor={doctor} size="md" className="w-full h-full object-cover" />
                        </div>
                        <div className={`min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <div className={`flex items-center gap-2 mb-0.5 flex-wrap ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <span className={`flex items-center gap-1 text-white/90 text-[8px] font-black uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded-full border border-white/20 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <BadgeCheck className="w-2.5 h-2.5" /> {t.verified}
                                </span>
                                {canBookUrgent && (
                                    <span className={`flex items-center gap-1 text-red-100 text-[8px] font-black uppercase tracking-widest bg-red-500/80 px-2 py-0.5 rounded-full border border-white/20 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <AlertCircle className="w-2.5 h-2.5" /> {t.onEmergencyDuty}
                                    </span>
                                )}
                                {doctor.rating && (
                                    <span className={`flex items-center gap-1 text-yellow-300 text-[8px] font-black bg-white/10 px-2 py-0.5 rounded-full border border-white/10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <Star className="w-2.5 h-2.5 fill-current" /> {doctor.rating}
                                    </span>
                                )}
                            </div>
                            <h2 className="text-base font-black text-white truncate leading-tight">
                                {t.dr} {translateName(doctorNameOnly, activeLang)}
                            </h2>
                            <p className="text-blue-100 text-[10px] font-bold truncate">
                                {specialty}{experienceText ? ` • ${experienceText}` : ''}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex-shrink-0 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 relative z-20">
                    <StepBar step={step} t={t} isRTL={isRTL} />
                </div>

                <div className="flex-1 overflow-y-auto no-scrollbar bg-white dark:bg-slate-950 relative z-10">
                    {step === 0 && (
                        <div className="p-4 space-y-5 animate-in fade-in zoom-in-95 duration-500">
                            {canBookUrgent && (
                                <button
                                    type="button"
                                    onClick={() => setIsUrgent(prev => !prev)}
                                    className={`w-full flex items-start gap-3 p-4 rounded-2xl border-2 transition-all text-left ${isUrgent
                                        ? 'bg-red-50 dark:bg-red-950/30 border-red-400 dark:border-red-700 shadow-md shadow-red-500/10'
                                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-100 dark:border-slate-800 hover:border-red-200 hover:shadow-sm'
                                        } ${isRTL ? 'flex-row-reverse text-right' : ''}`}
                                >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isUrgent ? 'bg-red-500 text-white' : 'bg-red-100 dark:bg-red-900/40 text-red-600'}`}>
                                        <AlertCircle className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-black uppercase tracking-tight ${isUrgent ? 'text-red-700 dark:text-red-300' : 'text-slate-900 dark:text-white'}`}>
                                            {t.urgentBooking}
                                        </p>
                                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                            {t.urgentHint}
                                        </p>
                                    </div>
                                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-1 ${isUrgent ? 'bg-red-500 border-red-500' : 'border-slate-300 dark:border-slate-600'}`}>
                                        {isUrgent && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                                    </div>
                                </button>
                            )}

                            {loading ? (
                                <div className="py-20 flex flex-col items-center gap-4">
                                    <div className="relative">
                                        <Loader2 className="w-8 h-8 text-[#38b6ff] animate-spin" />
                                        <div className="absolute inset-0 blur-lg bg-[#38b6ff]/20 animate-pulse"></div>
                                    </div>
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest animate-pulse">{t.synchronizing}</p>
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-3">
                                        <div className={`flex items-center gap-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                                            <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                                                <Calendar className="w-3 h-3 text-emerald-500" />
                                            </div>
                                            <h3 className="text-[10px] font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">{t.selectDate}</h3>
                                        </div>
                                        <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar px-1 -mx-1" dir="ltr">
                                            {slotsData.map((day, idx) => {
                                                const dateObj = new Date(day.date);
                                                const isSelected = selectedDayIndex === idx;
                                                const totalSlotsAdded = day.totalSlotsCount || 0;
                                                const hasSlots = day.isAvailable && totalSlotsAdded > 0;

                                                return (
                                                    <button key={day.date} type="button" onClick={() => { setSelectedDayIndex(idx); setSelectedSlot(null); }} disabled={!hasSlots}
                                                        className={`flex-shrink-0 flex flex-col items-center justify-center w-[54px] h-[70px] rounded-2xl border-2 transition-all duration-500
                                                            ${isSelected
                                                                ? 'bg-[#38b6ff] border-transparent text-white shadow-md scale-105 z-10'
                                                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-600 hover:border-[#38b6ff]/30'}
                                                            ${!hasSlots && 'opacity-20 grayscale cursor-not-allowed border-dashed'}`}
                                                    >
                                                        <span className={`text-[7px] font-black uppercase tracking-[0.1em] mb-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                            {dateObj.toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-US', { weekday: 'short' })}
                                                        </span>
                                                        <span className="text-base font-black leading-none mb-1">{dateObj.getDate()}</span>
                                                        <span className={`text-[7px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'text-slate-500 bg-slate-50 dark:bg-slate-800'}`}>
                                                            {hasSlots ? `${totalSlotsAdded} ${t.slots}` : '—'}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isUrdu ? 'sm:flex-row-reverse' : ''}`}>
                                            <div className={`flex items-center gap-2.5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                                                <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center">
                                                    <Clock className="w-3.5 h-3.5 text-[#38b6ff]" />
                                                </div>
                                                <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-[0.05em]">{t.selectTime}</h3>
                                            </div>
                                            <div className={`flex gap-1 bg-slate-50/50 dark:bg-slate-900 p-1 rounded-xl ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                {[
                                                    { id: 'morning', icon: <Sun className="w-3 h-3" />, label: t.morning, count: allSlots.filter(s => !s.isBooked && parseInt(s.time.split(':')[0]) < 12).length },
                                                    { id: 'afternoon', icon: <Sunset className="w-3 h-3" />, label: t.afternoon, count: allSlots.filter(s => { const h = parseInt(s.time.split(':')[0]); return !s.isBooked && h >= 12 && h < 17; }).length },
                                                    { id: 'evening', icon: <Moon className="w-3 h-3" />, label: t.evening, count: allSlots.filter(s => !s.isBooked && parseInt(s.time.split(':')[0]) >= 17).length }
                                                ].map(s => {
                                                    const isAct = activeSession === s.id;
                                                    const hasSlt = s.count > 0;
                                                    return (
                                                        <button key={s.id} type="button" onClick={() => setActiveSession(s.id)} disabled={!hasSlt}
                                                            className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}
                                                                ${isAct ? 'bg-[#38b6ff] text-white shadow-md' : hasSlt ? 'text-slate-500 hover:bg-white' : 'text-slate-300 dark:text-slate-800 opacity-20'}`}>
                                                            {s.icon} <span>{s.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="space-y-6 max-h-[350px] overflow-y-auto no-scrollbar pr-1">
                                            {clinicsInSession.length > 0 ? (
                                                clinicsInSession.map(clinicName => (
                                                    <div key={clinicName} className="space-y-3">
                                                        <div className={`flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                                <Building2 className="w-3.5 h-3.5 text-[#38b6ff]" />
                                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">{clinicName}</span>
                                                            </div>
                                                            <span className="text-[8px] font-black text-white bg-[#38b6ff] px-2 py-0.5 rounded-full uppercase tracking-widest">
                                                                {slotsByClinic[clinicName][0]?.city || t.location}
                                                            </span>
                                                        </div>
                                                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" dir="ltr">
                                                            {slotsByClinic[clinicName].map((slot, i) => {
                                                                const isSelected = selectedSlot?.time === slot.time && selectedSlot?.clinicName === slot.clinicName;
                                                                const avail = !slot.isBooked;
                                                                return (
                                                                    <button key={`${slot.time}-${i}`} type="button" disabled={!avail} onClick={() => setSelectedSlot(slot)}
                                                                        className={`py-3 px-2 rounded-2xl border-2 transition-all duration-500 text-center flex flex-col items-center justify-center gap-1
                                                                            ${!avail ? 'bg-slate-50 dark:bg-slate-900 border-dashed border-slate-100 dark:border-slate-800 opacity-30 grayscale'
                                                                                : isSelected ? 'bg-[#38b6ff] border-transparent text-white shadow-lg scale-105 z-10'
                                                                                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/30 shadow-sm'}`}
                                                                    >
                                                                        <span className={`text-[12px] font-black leading-none ${isSelected ? 'text-white' : !avail ? 'text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                                                                            {slot.displayTime}
                                                                        </span>
                                                                        <span className={`text-[8px] font-black uppercase tracking-widest ${isSelected ? 'text-blue-100' : !avail ? 'text-slate-400' : 'text-[#38b6ff]'}`}>
                                                                            {!avail ? t.full : t.open}
                                                                        </span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="py-20 text-center bg-slate-50 dark:bg-slate-900/40 rounded-[2.5rem] border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center gap-3">
                                                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-300">
                                                        <Clock className="w-6 h-6" />
                                                    </div>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-8 leading-relaxed text-center">{t.noSlots}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {step === 1 && (
                        <div className={`p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300 ${isLocal ? 'text-right' : ''}`}>
                            <div className={`bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-900/20 flex gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5" />
                                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold leading-relaxed">
                                    {t.appointmentConfirmed} {isLocal ? '' : ' Dr. '} {translateName(doctorNameOnly, activeLang)} {isLocal ? (isUrdu ? 'ڈاکٹر' : 'ڊاڪٽر') : ''}
                                </p>
                            </div>

                            {canBookUrgent && isUrgent && (
                                <div className={`bg-red-50 dark:bg-red-950/30 p-4 rounded-3xl border border-red-100 dark:border-red-900/30 flex gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                    <p className="text-xs text-red-700 dark:text-red-300 font-semibold leading-relaxed">
                                        {t.urgentBooking}
                                    </p>
                                </div>
                            )}

                            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-50 dark:divide-slate-800 overflow-hidden shadow-sm">
                                {[
                                    { label: t.doctor, value: isLocal ? `${translateName(doctorNameOnly, activeLang)} ${t.dr}` : `${t.dr} ${doctorNameOnly}` },
                                    { label: t.date, value: currentDay ? new Date(currentDay.date).toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '—' },
                                    { label: t.time, value: selectedSlot?.displayTime || '—' },
                                    { label: t.clinic, value: selectedSlot?.clinicName || (isLocal ? (isUrdu ? 'طبی مرکز' : 'طبي مرڪز') : 'Medical Center') },
                                    { label: t.city, value: selectedSlot?.city || '—' },
                                    { label: t.consultFee, value: `${t.pkr} ${fee}` }
                                ].map((row, i) => (
                                    <div key={i} className={`flex justify-between items-center px-5 py-3.5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                                        <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">{row.label}</span>
                                        <span className="text-sm font-black text-slate-900 dark:text-white">{row.value}</span>
                                    </div>
                                ))}
                            </div>
                            <button type="button" onClick={() => setStep(0)} className="text-xs font-black text-[#38b6ff] hover:underline">
                                {t.changeTime}
                            </button>
                            <div>
                                <label htmlFor="booking-notes" className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">{t.reasonLabel}</label>
                                <textarea
                                    id="booking-notes"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                                    rows={3}
                                    placeholder={t.reasonPlaceholder}
                                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-sm outline-none focus:border-[#38b6ff] resize-none"
                                />
                                <p className="text-[11px] text-slate-400 mt-1">{t.reasonHint}</p>
                            </div>

                            {/* Personal Health note + strictly optional uploaded reports checkbox */}
                            <div className="space-y-2.5">
                                <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#f4fbf6] border border-[#d6ecdd] text-[11px] font-medium text-slate-600">
                                    <span className="mt-0.5 text-[#15803d] font-black">✓</span>
                                    <span>
                                        Your <strong className="text-slate-800">Personal Health</strong> (age, blood group, conditions, allergies &amp; daily medicines) is automatically visible to your booked doctor.
                                    </span>
                                </div>
                                <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${sharePassport ? 'bg-[#effaf3] border-[#b2e2c2]' : 'bg-slate-50 border-slate-200'}`}>
                                    <input
                                        type="checkbox"
                                        checked={sharePassport}
                                        onChange={(e) => setSharePassport(e.target.checked)}
                                        className="mt-0.5 h-4 w-4 accent-[#16a34a] rounded"
                                    />
                                    <span className="min-w-0">
                                        <span className="block text-xs font-extrabold text-slate-800">
                                            Also share all my uploaded reports (optional)
                                        </span>
                                        <span className="block text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
                                            Shares your lab tests, prescriptions, and X-rays with this doctor. Leave unchecked if you want to pick only 1 specific report later from Health Passport.
                                        </span>
                                    </span>
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                <div className={`border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 opacity-100 relative z-20 p-6 flex flex-shrink-0 gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                    {step === 0 ? (
                        <button onClick={onClose} className="flex-1 py-3 text-slate-400 text-xs font-black uppercase tracking-widest hover:text-slate-700 transition-colors uppercase">{t.cancel}</button>
                    ) : (
                        <button onClick={() => setStep(s => s - 1)} className="flex-1 py-3 text-slate-400 text-xs font-black uppercase tracking-widest hover:text-slate-700 transition-colors uppercase">{t.back}</button>
                    )}
                    <button onClick={() => { if (step === 1) handleConfirm(); else setStep(1); }}
                        disabled={isSubmitting || !selectedSlot}
                        className="flex-[2] py-3.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                        {isSubmitting ? t.booking : step === 0 ? (selectedSlot ? t.next : t.pickATime) : t.confirmBooking}
                    </button>
                </div>
            </div>

            <ConflictWarningModal isOpen={showConflictModal} onClose={() => setShowConflictModal(false)} doctorName={conflictInfo?.doctorName} preferredTime={conflictInfo?.preferredTime} preferredDate={conflictInfo?.preferredDate} />

            {
                showErrorModal && ReactDOM.createPortal(
                    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md" onClick={() => setShowErrorModal(false)}></div>
                        <div className={`bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl relative border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500 ${isLocal ? 'local-font text-right' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
                            <div className="flex flex-col items-center text-center gap-6">
                                <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
                                    <X className="w-10 h-10 text-red-500" />
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">{t.bookingIssue}</h2>
                                    <p className="text-[9px] font-black text-red-400 uppercase tracking-[0.2em]">{t.actionRequired}</p>
                                </div>
                                <div className="w-full bg-red-50/50 dark:bg-red-950/10 p-5 rounded-2xl border border-red-50 dark:border-red-900/20">
                                    <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">{errorMessage}</p>
                                </div>
                                <button onClick={() => setShowErrorModal(false)} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-500/20">
                                    {t.tryAnotherSlot}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )
            }

            {
                showSuccessModal && ReactDOM.createPortal(
                    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"></div>
                        <div className={`bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] p-8 shadow-[0_30px_70px_-10px_rgba(0,0,0,0.4)] relative border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500 ${isLocal ? 'local-font text-right' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
                            <div className="flex flex-col items-center text-center gap-6">
                                <div className="w-24 h-24 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center relative">
                                    <CheckCircle className="w-12 h-12 text-emerald-500" />
                                    <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 animate-ping"></div>
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic">{t.requestSent}</h2>
                                    <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">{t.awaitingReview}</p>
                                </div>
                                <div className="w-full bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 space-y-5">
                                    <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                                        <div className={`flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <span>{t.session}</span>
                                            <span className="text-slate-800 dark:text-slate-100">
                                                {successInfo?.date ? new Date(successInfo.date).toLocaleDateString(isRTL ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-US', { month: 'short', day: 'numeric' }) : ''} {isRTL ? (isUrdu ? 'بوقت' : 'تي') : 'at'} {successInfo?.time}
                                            </span>
                                        </div>
                                        <div className={`flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <span>{t.consultant}</span>
                                            <span className="text-[#38b6ff]">{isRTL ? `${doctorNameOnly} ${t.dr}` : `${t.dr} ${doctorNameOnly}`}</span>
                                        </div>
                                    </div>
                                    <div className={`flex gap-3 ${isRTL ? 'flex-row-reverse text-right' : 'text-left'}`}>
                                        <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
                                            <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                                        </div>
                                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed italic">
                                            {t.receiptNote}
                                        </p>
                                    </div>
                                </div>
                                <button onClick={() => { setShowSuccessModal(false); onClose(); }} className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl">
                                    {t.done}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )
            }
        </div>
    );
};

export default BookingModal;
