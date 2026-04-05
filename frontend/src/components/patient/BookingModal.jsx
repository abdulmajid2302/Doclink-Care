import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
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
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState(null);
    const slotsScrollRef = useRef(null);

    useEffect(() => {
        if (isOpen && doctor) {
            setStep(0);
            setSlotsData([]);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
            setActiveSession('morning');
            setError(null);
            // ⚡ Start fetching slots in the background immediately
            // By the time user reads doctor info and clicks Next, slots will be ready
            fetchSlots();
        }
    }, [isOpen, doctor?._id || doctor?.id]); // Only refetch when doctor changes, not on every render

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

    const handleConfirm = async () => {
        if (!selectedSlot) { toast.error('Please select an appointment time'); return; }
        setIsSubmitting(true);
        setError(null);
        try {
            await onConfirm({
                preferredDate: slotsData[selectedDayIndex]?.date,
                preferredTime: selectedSlot.displayTime,
                clinicName: selectedSlot.clinicName,
                city: selectedSlot.city,
                duration: selectedSlot.duration
            });
            // If onConfirm success (doesn't throw), show success modal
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
                setErrorMessage(err.message || err.data?.message || 'The slot is no longer available. Please choose another one.');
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

    // Grouping by clinic for the "Perfect Order"
    const slotsByClinic = sessionSlots.reduce((acc, slot) => {
        if (!acc[slot.clinicName]) acc[slot.clinicName] = [];
        acc[slot.clinicName].push(slot);
        return acc;
    }, {});

    const clinicsInSession = Object.keys(slotsByClinic);

    const allSlots = currentDay?.slots || [];
    const hasMorn = allSlots.some(s => parseInt(s.time.split(':')[0]) < 12);
    const hasAfter = allSlots.some(s => { const h = parseInt(s.time.split(':')[0]); return h >= 12 && h < 17; });
    const hasEve = allSlots.some(s => parseInt(s.time.split(':')[0]) >= 17);

    const doctorName = (doctor.name || 'Doctor').replace(/^(Dr\.\s*|Dr\s*|Doctor\s*)+/i, '').trim();
    const specialty = doctor.specialty || doctor.specialization || '';
    const experience = doctor.experience ? `${doctor.experience} yrs exp.` : '';
    const fee = doctor.fees || doctor.consultationFee || (doctor.clinics?.[0]?.consultationFee) || 0;

    return (
        <>
            <div className="fixed inset-0 bg-white/5 backdrop-blur-md z-[9999] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">
                <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] shadow-2xl w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 slide-in-from-bottom-6 duration-400">

                    <div className="relative bg-gradient-to-br from-[#38b6ff] via-[#1e88e5] to-[#0f172a] px-6 pt-5 pb-4 flex-shrink-0">
                        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-3 pr-8">
                            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/20 shrink-0 border-2 border-white/30 shadow-xl">
                                <DoctorAvatar doctor={doctor} size="md" className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                    <span className="flex items-center gap-1 text-white/90 text-[8px] font-black uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded-full border border-white/20">
                                        <BadgeCheck className="w-2.5 h-2.5" /> Verified
                                    </span>
                                    {doctor.rating && (
                                        <span className="flex items-center gap-1 text-yellow-300 text-[8px] font-black bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                                            <Star className="w-2.5 h-2.5 fill-current" /> {doctor.rating}
                                        </span>
                                    )}
                                </div>
                                <h2 className="text-base font-black text-white truncate leading-tight">Dr. {doctorName}</h2>
                                <p className="text-blue-100 text-[10px] font-bold truncate">{specialty}{experience ? ` • ${experience}` : ''}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
                        <StepBar step={step} />
                    </div>

                    <div className="flex-1 overflow-y-auto no-scrollbar">
                        {step === 0 && (
                            <div className="p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                    <Info className="w-4 h-4 text-[#38b6ff] shrink-0 mt-0.5" />
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold leading-relaxed">
                                        Review the doctor's details below, then proceed to select your preferred clinic, date, and time.
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="col-span-2 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                                        <Stethoscope className="w-5 h-5 text-[#38b6ff]" />
                                        <div>
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Specialization</p>
                                            <p className="text-sm font-black text-slate-900 dark:text-white">{specialty || '—'}</p>
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Consult Fee</p>
                                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">PKR {fee}</p>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Experience</p>
                                        <p className="text-xl font-black text-slate-900 dark:text-white">{doctor.experience || '—'} Yrs</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === 1 && (
                            <div className="p-4 space-y-5 animate-in fade-in zoom-in-95 duration-500">
                                {loading ? (
                                    <div className="py-20 flex flex-col items-center gap-4">
                                        <div className="relative">
                                            <Loader2 className="w-8 h-8 text-[#38b6ff] animate-spin" />
                                            <div className="absolute inset-0 blur-lg bg-[#38b6ff]/20 animate-pulse"></div>
                                        </div>
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Synchronizing…</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                                                    <Calendar className="w-3 h-3 text-emerald-500" />
                                                </div>
                                                <h3 className="text-[10px] font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">Select Date</h3>
                                            </div>
                                            <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar px-1 -mx-1">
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
                                                                {dateObj.toLocaleDateString('default', { weekday: 'short' })}
                                                            </span>
                                                            <span className="text-base font-black leading-none mb-1">{dateObj.getDate()}</span>
                                                            <span className={`text-[7px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'text-slate-500 bg-slate-50 dark:bg-slate-800'}`}>
                                                                {hasSlots ? `${totalSlotsAdded} Slots` : '—'}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center">
                                                        <Clock className="w-3.5 h-3.5 text-[#38b6ff]" />
                                                    </div>
                                                    <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-[0.05em]">Select Time</h3>
                                                </div>
                                                <div className="flex gap-1 bg-slate-50/50 dark:bg-slate-900 p-1 rounded-xl">
                                                    {[
                                                        { id: 'morning', icon: <Sun className="w-3 h-3" />, label: 'Morning', count: allSlots.filter(s => !s.isBooked && parseInt(s.time.split(':')[0]) < 12).length },
                                                        { id: 'afternoon', icon: <Sunset className="w-3 h-3" />, label: 'Afternoon', count: allSlots.filter(s => { const h = parseInt(s.time.split(':')[0]); return !s.isBooked && h >= 12 && h < 17; }).length },
                                                        { id: 'evening', icon: <Moon className="w-3 h-3" />, label: 'Evening', count: allSlots.filter(s => !s.isBooked && parseInt(s.time.split(':')[0]) >= 17).length }
                                                    ].map(s => {
                                                        const isAct = activeSession === s.id;
                                                        const hasSlt = s.count > 0;
                                                        return (
                                                            <button key={s.id} type="button" onClick={() => setActiveSession(s.id)} disabled={!hasSlt}
                                                                className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all flex items-center gap-2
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
                                                            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                                <div className="flex items-center gap-2">
                                                                    <Building2 className="w-3.5 h-3.5 text-[#38b6ff]" />
                                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">{clinicName}</span>
                                                                </div>
                                                                <span className="text-[8px] font-black text-white bg-[#38b6ff] px-2 py-0.5 rounded-full uppercase tracking-widest">
                                                                    {slotsByClinic[clinicName][0]?.city || 'Location'}
                                                                </span>
                                                            </div>
                                                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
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
                                                                                {!avail ? 'Full' : 'Open'}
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
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-8 leading-relaxed">No slots available for this session at any clinic</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {step === 2 && (
                            <div className="p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-900/20 flex gap-3">
                                    <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5" />
                                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold leading-relaxed">
                                        Appointment details confirmed. Tap "Confirm" to send your booking to Dr. {doctorName}.
                                    </p>
                                </div>

                                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-50 dark:divide-slate-800 overflow-hidden shadow-sm">
                                    {[
                                        { label: 'Doctor', value: `Dr. ${doctorName}` },
                                        { label: 'Date', value: currentDay ? new Date(currentDay.date).toLocaleDateString('default', { month: 'long', day: 'numeric', year: 'numeric' }) : '—' },
                                        { label: 'Time', value: selectedSlot?.displayTime || '—' },
                                        { label: 'Clinic', value: selectedSlot?.clinicName || 'Medical Center' },
                                        { label: 'City', value: selectedSlot?.city || '—' },
                                        { label: 'Consultation Fee', value: `PKR ${fee}` }
                                    ].map((row, i) => (
                                        <div key={i} className="flex justify-between items-center px-5 py-3.5">
                                            <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">{row.label}</span>
                                            <span className="text-sm font-black text-slate-900 dark:text-white">{row.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 flex flex-shrink-0 gap-3">
                        {step === 0 ? (
                            <button onClick={onClose} className="flex-1 py-3 text-slate-400 text-xs font-black uppercase tracking-widest hover:text-slate-700 transition-colors">Cancel</button>
                        ) : (
                            <button onClick={() => setStep(s => s - 1)} className="flex-1 py-3 text-slate-400 text-xs font-black uppercase tracking-widest hover:text-slate-700 transition-colors">Back</button>
                        )}
                        <button onClick={() => { if (step === 1 && !selectedSlot) { toast.error('Choose a slot'); return; } if (step === 2) handleConfirm(); else setStep(s => s + 1); }}
                            disabled={isSubmitting || (step === 1 && !selectedSlot)}
                            className="flex-[2] py-3.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-500/20 disabled:opacity-40"
                        >
                            {isSubmitting ? 'Booking…' : step === 0 ? 'Choose Time' : step === 1 ? 'Review Details' : 'Confirm'}
                        </button>
                    </div>
                </div>

                <ConflictWarningModal isOpen={showConflictModal} onClose={() => setShowConflictModal(false)} doctorName={conflictInfo?.doctorName} preferredTime={conflictInfo?.preferredTime} preferredDate={conflictInfo?.preferredDate} />
            </div>

            {showErrorModal && ReactDOM.createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md" onClick={() => setShowErrorModal(false)}></div>
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl relative border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500">
                        <div className="flex flex-col items-center text-center gap-6">
                            <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
                                <X className="w-10 h-10 text-red-500" />
                            </div>
                            <div className="space-y-2">
                                <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Booking Issue</h2>
                                <p className="text-[9px] font-black text-red-400 uppercase tracking-[0.2em]">Action Required</p>
                            </div>
                            <div className="w-full bg-red-50/50 dark:bg-red-950/10 p-5 rounded-2xl border border-red-50 dark:border-red-900/20">
                                <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">{errorMessage}</p>
                            </div>
                            <button onClick={() => setShowErrorModal(false)} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-500/20">
                                Try Another Slot
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {showSuccessModal && ReactDOM.createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"></div>
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] p-8 shadow-[0_30px_70px_-10px_rgba(0,0,0,0.4)] relative border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500">
                        <div className="flex flex-col items-center text-center gap-6">
                            <div className="w-24 h-24 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center relative">
                                <CheckCircle className="w-12 h-12 text-emerald-500" />
                                <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 animate-ping"></div>
                            </div>
                            <div className="space-y-2">
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic">Request Sent!</h2>
                                <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">Awaiting Doctor&apos;s Review</p>
                            </div>
                            <div className="w-full bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 space-y-5">
                                <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400">
                                        <span>Session</span>
                                        <span className="text-slate-800 dark:text-slate-100">
                                            {successInfo?.date ? new Date(successInfo.date).toLocaleDateString('default', { month: 'short', day: 'numeric' }) : ''} at {successInfo?.time}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400">
                                        <span>Consultant</span>
                                        <span className="text-[#38b6ff]">Dr. {doctorName}</span>
                                    </div>
                                </div>
                                <div className="flex gap-3 text-left">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
                                        <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                                    </div>
                                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed italic">
                                        Your professional receipt will be allocated to your <span className="font-bold text-[#38b6ff]">Dashboard</span> for download once the doctor reviews and accepts this booking.
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => { setShowSuccessModal(false); onClose(); }} className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl">
                                Done
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default BookingModal;
