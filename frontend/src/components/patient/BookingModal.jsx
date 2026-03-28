import React, { useState, useEffect, useRef } from 'react';
import {
    Calendar, Clock, X, CheckCircle, ChevronLeft, ChevronRight,
    Loader2, Star, Shield, MapPin, Phone, User,
    Stethoscope, Banknote, Building2, Info, ArrowRight,
    Sun, Sunset, Moon, BadgeCheck, Sparkles
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import DoctorAvatar from '../doctor/DoctorAvatar';
import ConflictWarningModal from './ConflictWarningModal';

/* ─── tiny helper ─── */
const fmt12 = (time) => {
    if (!time) return '';
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${hour % 12 || 12}:${m} ${ampm}`;
};

/* ─── Step indicator ─── */
const StepBar = ({ step }) => {
    const steps = [
        { label: 'Review Doctor', icon: <User className="w-3.5 h-3.5" /> },
        { label: 'Pick a Time', icon: <Clock className="w-3.5 h-3.5" /> },
        { label: 'Confirm', icon: <CheckCircle className="w-3.5 h-3.5" /> },
    ];
    return (
        <div className="flex items-center px-6 pt-4 pb-3 gap-0">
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

const BookingModal = ({ isOpen, onClose, onConfirm, doctor }) => {
    const [step, setStep] = useState(0);           // 0 = doctor review, 1 = pick slot, 2 = confirm
    const [slotsData, setSlotsData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedDayIndex, setSelectedDayIndex] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [activeSession, setActiveSession] = useState('morning');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showConflictModal, setShowConflictModal] = useState(false);
    const [conflictInfo, setConflictInfo] = useState(null);
    const slotsScrollRef = useRef(null);

    useEffect(() => {
        if (isOpen && doctor) {
            setStep(0);
            setSlotsData([]);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
            setActiveSession('morning');
            setError(null);
            fetchSlots();
        }
    }, [isOpen, doctor]);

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
            }
        } catch {
            toast.error('Could not load availability. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const scrollSlots = (dir) => {
        if (slotsScrollRef.current) {
            slotsScrollRef.current.scrollTo({ left: slotsScrollRef.current.scrollLeft + (dir === 'right' ? 200 : -200), behavior: 'smooth' });
        }
    };

    const handleConfirm = async () => {
        if (!selectedSlot) { toast.error('Please select an appointment time'); return; }
        setIsSubmitting(true);
        setError(null);
        try {
            await onConfirm({
                preferredDate: slotsData[selectedDayIndex]?.date,
                preferredTime: selectedSlot.displayTime
            });
        } catch (err) {
            if (err.data && err.data.conflictDoctor) {
                setConflictInfo({
                    doctorName: err.data.conflictDoctor,
                    preferredDate: slotsData[selectedDayIndex]?.date,
                    preferredTime: selectedSlot.displayTime
                });
                setShowConflictModal(true);
            } else {
                setError(err.message || 'Something went wrong. Please try again.');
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

    const allSlots = currentDay?.slots || [];
    const hasMorn = allSlots.some(s => parseInt(s.time.split(':')[0]) < 12);
    const hasAfter = allSlots.some(s => { const h = parseInt(s.time.split(':')[0]); return h >= 12 && h < 17; });
    const hasEve = allSlots.some(s => parseInt(s.time.split(':')[0]) >= 17);
    const sessionSlots = getSessionSlots();

    /* ── Doctor display helpers ── */
    const doctorName = (doctor.name || 'Doctor').replace(/^(Dr\.\s*|Dr\s*|Doctor\s*)+/i, '').trim();
    const specialty = doctor.specialty || doctor.specialization || '';
    const experience = doctor.experience ? `${doctor.experience} yrs exp.` : '';
    const city = doctor.clinics?.[0]?.city || doctor.displayCity || doctor.city || '';
    const clinicName = doctor.clinics?.[0]?.clinicName || doctor.clinicName || '';
    const address = doctor.clinics?.[0]?.address || doctor.address || '';
    const fee = doctor.fees || doctor.consultationFee || (doctor.clinics && doctor.clinics.length > 0 ? doctor.clinics[0].consultationFee : 0) || 0;
    const timings = doctor.clinics?.[0]?.timings || doctor.timings || {};
    const rating = doctor.rating || null;

    const formatTimingsDisplay = () => {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        return days.map(day => {
            const t = timings[day];
            if (!t || !t.isAvailable) return null;
            return { day, start: fmt12(t.start), end: fmt12(t.end) };
        }).filter(Boolean);
    };
    const openTimings = formatTimingsDisplay();

    /* ═══════════════════════════════ RENDER ═══════════════════════════════ */
    return (
        <div className="fixed inset-0 bg-white/5 backdrop-blur-md z-[9999] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] shadow-2xl w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 slide-in-from-bottom-6 duration-400">

                {/* ─────────── GRADIENT HEADER ─────────── */}
                <div className="relative bg-gradient-to-br from-[#38b6ff] via-[#1e88e5] to-[#0f172a] px-6 pt-5 pb-4 flex-shrink-0">
                    {/* Close */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>

                    {/* Mini doctor card inside header */}
                    <div className="flex items-center gap-3 pr-8">
                        <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/20 shrink-0 border-2 border-white/30 shadow-xl">
                            <DoctorAvatar doctor={doctor} size="md" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                <span className="flex items-center gap-1 text-white/90 text-[8px] font-black uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded-full border border-white/20">
                                    <BadgeCheck className="w-2.5 h-2.5" /> Verified
                                </span>
                                {rating && (
                                    <span className="flex items-center gap-1 text-yellow-300 text-[8px] font-black bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                                        <Star className="w-2.5 h-2.5 fill-current" /> {rating}
                                    </span>
                                )}
                            </div>
                            <h2 className="text-base font-black text-white truncate leading-tight">Dr. {doctorName}</h2>
                            <p className="text-blue-100 text-[10px] font-bold truncate">{specialty}{experience ? ` • ${experience}` : ''}</p>
                        </div>
                    </div>

                    {/* Title */}
                    <div className="mt-3">
                        <p className="text-white/50 text-[9px] font-black uppercase tracking-[0.25em]">
                            Book Appointment
                        </p>
                    </div>
                </div>

                {/* ─────────── STEP BAR ─────────── */}
                <div className="bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
                    <StepBar step={step} />
                </div>

                {/* ─────────── SCROLLABLE BODY ─────────── */}
                <div className="flex-1 overflow-y-auto no-scrollbar">

                    {/* ══════════ STEP 0 — DOCTOR REVIEW ══════════ */}
                    {step === 0 && (
                        <div className="p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">

                            {/* Info banner */}
                            <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                <Info className="w-4 h-4 text-[#38b6ff] shrink-0 mt-0.5" />
                                <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold leading-relaxed">
                                    You are about to book an appointment. Please review the doctor's details below, then proceed to select your preferred date and time.
                                </p>
                            </div>

                            {/* Doctor summary cards */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="col-span-2 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-[#38b6ff]/10 flex items-center justify-center shrink-0">
                                        <Stethoscope className="w-4.5 h-4.5 text-[#38b6ff]" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Specialization</p>
                                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">{specialty || '—'}</p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Consult Fee</p>
                                    <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">PKR {fee}</p>
                                    <p className="text-[9px] text-slate-400 font-semibold mt-0.5">Per visit</p>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Experience</p>
                                    <p className="text-xl font-black text-slate-900 dark:text-white">{doctor.experience || '—'}</p>
                                    <p className="text-[9px] text-slate-400 font-semibold mt-0.5">Years</p>
                                </div>

                                {city && (
                                    <div className="col-span-2 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center shrink-0">
                                            <MapPin className="w-4 h-4 text-emerald-500" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Location</p>
                                            {clinicName && <p className="text-sm font-black text-slate-900 dark:text-white">{clinicName}</p>}
                                            {address && <p className="text-xs text-slate-500 font-semibold truncate">{address}</p>}
                                            <p className="text-[10px] font-black text-[#38b6ff] uppercase">{city}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Clinic hours preview */}
                                {openTimings.length > 0 && (
                                    <div className="col-span-2 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Clock className="w-4 h-4 text-[#38b6ff]" />
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Clinic Hours</p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {openTimings.slice(0, 6).map(t => (
                                                <div key={t.day} className="flex justify-between items-center px-3 py-1.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                                                    <span className="text-[9px] font-black text-slate-500 uppercase">{t.day.slice(0, 3)}</span>
                                                    <span className="text-[9px] font-black text-[#38b6ff]">{t.start} – {t.end}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Availability indicator */}
                                <div className="col-span-2 flex items-center gap-3 p-3.5 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                    <span className="relative flex h-2.5 w-2.5">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                                    </span>
                                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                                        Currently accepting new appointments
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ══════════ STEP 1 — PICK DATE & TIME ══════════ */}
                    {step === 1 && (
                        <div className="p-6 space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                            {loading ? (
                                <div className="py-20 flex flex-col items-center gap-4">
                                    <div className="relative w-14 h-14">
                                        <div className="w-14 h-14 border-4 border-[#38b6ff]/20 border-t-[#38b6ff] rounded-full animate-spin" />
                                        <Sparkles className="w-5 h-5 text-[#38b6ff] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">Syncing Schedule</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Loading available slots…</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* ── Date picker ── */}
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-7 h-7 bg-[#7ed957] rounded-xl flex items-center justify-center shadow-md shadow-green-400/20">
                                                <Calendar className="w-4 h-4 text-white" />
                                            </div>
                                            <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Step 1 — Choose a Date</h3>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-semibold pl-9">Tap a date below. Green = available, faded = fully booked or closed.</p>

                                        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                            {slotsData.slice(0, 10).map((day, idx) => {
                                                const dateObj = new Date(day.date);
                                                const today = new Date();
                                                const isToday = dateObj.toDateString() === today.toDateString();
                                                const isTomorrow = new Date(today.getTime() + 86400000).toDateString() === dateObj.toDateString();
                                                const isSelected = selectedDayIndex === idx;
                                                const hasSlots = day.isAvailable && day.slots?.length > 0;

                                                return (
                                                    <button
                                                        key={day.date}
                                                        type="button"
                                                        onClick={() => { setSelectedDayIndex(idx); setSelectedSlot(null); }}
                                                        disabled={!hasSlots}
                                                        className={`relative flex-shrink-0 flex flex-col items-center justify-center w-[60px] h-[76px] rounded-2xl transition-all duration-300 border-2
                                                            ${isSelected
                                                                ? 'bg-[#38b6ff] border-transparent text-white shadow-xl shadow-blue-500/25 scale-105'
                                                                : hasSlots
                                                                    ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#38b6ff]/40 hover:shadow-sm'
                                                                    : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                                            }`}
                                                    >
                                                        {isToday && !isSelected && (
                                                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[#38b6ff] text-white text-[6px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full">Today</span>
                                                        )}
                                                        {isTomorrow && !isSelected && (
                                                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[6px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full">Tmrw</span>
                                                        )}
                                                        <span className={`text-[8px] font-black uppercase ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                            {dateObj.toLocaleDateString('default', { weekday: 'short' })}
                                                        </span>
                                                        <span className="text-xl font-black leading-none mt-0.5">
                                                            {dateObj.getDate()}
                                                        </span>
                                                        <span className={`text-[8px] font-semibold ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                                                            {dateObj.toLocaleDateString('default', { month: 'short' })}
                                                        </span>
                                                        {hasSlots && !isSelected && (
                                                            <span className="mt-1 w-1 h-1 rounded-full bg-emerald-400" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* ── Time picker ── */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 bg-[#38b6ff] rounded-xl flex items-center justify-center shadow-md shadow-blue-400/20">
                                                    <Clock className="w-4 h-4 text-white" />
                                                </div>
                                                <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Step 2 — Choose a Time</h3>
                                            </div>
                                            {selectedSlot && (
                                                <span className="flex items-center gap-1 text-[10px] text-emerald-600 font-black bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-full border border-emerald-100 dark:border-emerald-800">
                                                    <CheckCircle className="w-3 h-3" />
                                                    {selectedSlot.displayTime}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-semibold pl-9">Each slot is {doctor.visitDuration || 30} minutes. Blue = available, dimmed = already booked.</p>

                                        {/* Session tabs */}
                                        <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl">
                                            {[
                                                { id: 'morning', label: 'Morning', icon: <Sun className="w-3 h-3" />, has: hasMorn },
                                                { id: 'afternoon', label: 'Afternoon', icon: <Sunset className="w-3 h-3" />, has: hasAfter },
                                                { id: 'evening', label: 'Evening', icon: <Moon className="w-3 h-3" />, has: hasEve },
                                            ].map(s => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => setActiveSession(s.id)}
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 ${activeSession === s.id
                                                        ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-md shadow-black/5'
                                                        : s.has
                                                            ? 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                                                            : 'text-slate-300 dark:text-slate-600'
                                                        }`}
                                                >
                                                    {s.icon}
                                                    {s.label}
                                                    {s.has && activeSession !== s.id && <span className="w-1 h-1 rounded-full bg-emerald-400 ml-0.5" />}
                                                </button>
                                            ))}
                                        </div>

                                        {sessionSlots.length > 0 ? (
                                            <div className="relative">
                                                <button type="button" onClick={() => scrollSlots('left')}
                                                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2.5 z-10 w-7 h-7 bg-white dark:bg-slate-800 shadow-lg border border-slate-100 dark:border-slate-700 rounded-full flex items-center justify-center text-slate-500 hover:text-[#38b6ff] transition-all active:scale-90">
                                                    <ChevronLeft className="w-4 h-4" />
                                                </button>

                                                <div ref={slotsScrollRef} className="flex gap-2.5 overflow-x-auto no-scrollbar px-3 py-2">
                                                    {sessionSlots.map((slot, i) => {
                                                        const isSelected = selectedSlot?.time === slot.time;
                                                        const avail = !slot.isBooked;
                                                        return (
                                                            <button
                                                                key={i}
                                                                type="button"
                                                                disabled={!avail}
                                                                onClick={() => setSelectedSlot(slot)}
                                                                className={`flex-shrink-0 flex flex-col items-center justify-center px-4 py-3 rounded-2xl border-2 transition-all duration-300 min-w-[80px]
                                                                    ${!avail
                                                                        ? 'bg-slate-50 dark:bg-slate-800/40 border-transparent text-slate-300 cursor-not-allowed opacity-50'
                                                                        : isSelected
                                                                            ? 'bg-[#38b6ff] border-transparent text-white shadow-xl shadow-blue-500/25 scale-105'
                                                                            : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#38b6ff]/40'
                                                                    }`}
                                                            >
                                                                <span className={`text-xs font-black ${isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                                                                    {slot.displayTime}
                                                                </span>
                                                                <span className={`text-[8px] font-bold mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                                    {doctor.visitDuration || 30} min
                                                                </span>
                                                                {slot.maxLimit > 1 && avail && (
                                                                    <span className={`text-[7px] font-black mt-0.5 ${isSelected ? 'text-blue-100' : 'text-emerald-500'}`}>
                                                                        {slot.maxLimit - (slot.bookedCount || 0)} spot{slot.maxLimit - (slot.bookedCount || 0) !== 1 ? 's' : ''} left
                                                                    </span>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                <button type="button" onClick={() => scrollSlots('right')}
                                                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2.5 z-10 w-7 h-7 bg-white dark:bg-slate-800 shadow-lg border border-slate-100 dark:border-slate-700 rounded-full flex items-center justify-center text-slate-500 hover:text-[#38b6ff] transition-all active:scale-90">
                                                    <ChevronRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center gap-2 py-10 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                                                <Clock className="w-7 h-7 text-slate-300" />
                                                <p className="text-sm font-black text-slate-500 uppercase tracking-wider">No {activeSession} slots</p>
                                                <p className="text-[10px] text-slate-400 font-semibold">Try another session tab or a different date</p>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* ══════════ STEP 2 — CONFIRM ══════════ */}
                    {step === 2 && (
                        <div className="p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">

                            <div className="flex gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                                    Everything looks good! Review your booking details below, then tap <strong>Confirm Appointment</strong> to send your request to the doctor.
                                </p>
                            </div>

                            {/* Booking summary */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-gradient-to-r from-[#38b6ff]/10 to-transparent px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Appointment Summary</p>
                                </div>
                                <div className="divide-y divide-slate-50 dark:divide-slate-800">
                                    {[
                                        { icon: <User className="w-4 h-4 text-[#38b6ff]" />, label: 'Doctor', value: `Dr. ${doctorName}` },
                                        { icon: <Stethoscope className="w-4 h-4 text-[#38b6ff]" />, label: 'Specialty', value: specialty },
                                        {
                                            icon: <Calendar className="w-4 h-4 text-emerald-500" />, label: 'Date', value: currentDay
                                                ? new Date(currentDay.date).toLocaleDateString('default', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                                                : '—'
                                        },
                                        { icon: <Clock className="w-4 h-4 text-emerald-500" />, label: 'Time', value: selectedSlot?.displayTime || '—' },
                                        { icon: <Building2 className="w-4 h-4 text-slate-400" />, label: 'Clinic', value: clinicName || 'Medical Clinic' },
                                        city && { icon: <MapPin className="w-4 h-4 text-slate-400" />, label: 'City', value: city },
                                        { icon: <Banknote className="w-4 h-4 text-emerald-600" />, label: 'Consultation Fee', value: `PKR ${fee}` },
                                    ].filter(Boolean).map((row, i) => (
                                        <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                                            <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                                {row.icon}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{row.label}</p>
                                                <p className="text-sm font-black text-slate-900 dark:text-white truncate">{row.value}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Note */}
                            <div className="flex gap-3 p-4 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/20">
                                <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold leading-relaxed">
                                    Your appointment will be <strong>pending</strong> until the doctor confirms it. You'll receive a notification once confirmed.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* ─────────── STICKY FOOTER NAVIGATION ─────────── */}
                <div className="border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4 flex items-center justify-between gap-3 flex-shrink-0">
                    {/* Back / Cancel */}
                    {step === 0 ? (
                        <button type="button" onClick={onClose}
                            className="px-5 py-3 text-slate-400 text-xs font-black uppercase tracking-widest hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                            Cancel
                        </button>
                    ) : (
                        <button type="button" onClick={() => { setStep(s => s - 1); setError(null); }}
                            className="flex items-center gap-1.5 px-4 py-3 text-slate-500 text-xs font-black uppercase tracking-widest hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                            <ChevronLeft className="w-4 h-4" /> Back
                        </button>
                    )}

                    {/* Right side */}
                    <div className="flex items-center gap-3">
                        {/* Fee pill on step 1/2 */}
                        {step >= 1 && (
                            <div className="text-right hidden sm:block">
                                <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">Fee</p>
                                <p className="text-sm font-black text-[#38b6ff]">PKR {fee}</p>
                            </div>
                        )}

                        {step < 2 ? (
                            <button
                                type="button"
                                onClick={() => {
                                    if (step === 1 && !selectedSlot) { toast.error('Please select a time slot first.'); return; }
                                    setStep(s => s + 1);
                                    setError(null);
                                }}
                                disabled={step === 1 && loading}
                                className="flex items-center gap-2 px-7 py-3.5 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-400/20 hover:brightness-105 active:scale-[0.97] transition-all disabled:opacity-40"
                            >
                                {step === 0 ? 'Choose Time' : 'Review Booking'}
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleConfirm}
                                disabled={isSubmitting}
                                className="flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-blue-500/20 hover:brightness-110 active:scale-[0.97] transition-all disabled:opacity-40"
                            >
                                {isSubmitting ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" /> Booking…</>
                                ) : (
                                    <><CheckCircle className="w-4 h-4" /> Confirm Appointment</>
                                )}
                            </button>
                        )}
                    </div>
                </div>

                {/* Conflict Modal Overlay */}
                <ConflictWarningModal
                    isOpen={showConflictModal}
                    onClose={() => setShowConflictModal(false)}
                    doctorName={conflictInfo?.doctorName}
                    preferredTime={conflictInfo?.preferredTime}
                    preferredDate={conflictInfo?.preferredDate}
                />
            </div>
        </div>
    );
};

export default BookingModal;