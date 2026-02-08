import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Clock, DollarSign, X, CheckCircle, ChevronLeft, ChevronRight, Loader2, Star, Activity, Shield, Sparkles } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useTheme } from '../../contexts/ThemeContext';
import DoctorAvatar from '../doctor/DoctorAvatar';

const BookingModal = ({ isOpen, onClose, onConfirm, doctor }) => {
    const { isDark } = useTheme();
    const [slotsData, setSlotsData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedDayIndex, setSelectedDayIndex] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeSession, setActiveSession] = useState('morning');
    const slotsScrollRef = useRef(null);

    useEffect(() => {
        if (isOpen && doctor) {
            fetchSlots();
        } else {
            // Reset state when closed
            setSlotsData([]);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
            setActiveSession('morning');
        }
    }, [isOpen, doctor]);

    const fetchSlots = async () => {
        setLoading(true);
        try {
            const doctorId = doctor._id || doctor.id;
            const response = await api(`/api/patient/doctors/${doctorId}/slots`);
            if (response.success) {
                setSlotsData(response.data);
                // Auto-select first available day that has slots
                const firstAvailableDayIndex = response.data.findIndex(day => day.isAvailable && day.slots.length > 0);
                if (firstAvailableDayIndex !== -1) {
                    setSelectedDayIndex(firstAvailableDayIndex);

                    // Auto-select session with slots
                    const dayData = response.data[firstAvailableDayIndex];
                    if (dayData.slots && dayData.slots.length > 0) {
                        const hasMorning = dayData.slots.some(s => parseInt(s.time.split(':')[0]) < 12);
                        const hasAfternoon = dayData.slots.some(s => {
                            const h = parseInt(s.time.split(':')[0]);
                            return h >= 12 && h < 17;
                        });
                        const hasEvening = dayData.slots.some(s => parseInt(s.time.split(':')[0]) >= 17);

                        if (hasMorning) setActiveSession('morning');
                        else if (hasAfternoon) setActiveSession('afternoon');
                        else if (hasEvening) setActiveSession('evening');
                    }
                }
            }
        } catch (error) {
            console.error('Failed to fetch slots:', error);
            toast.error('Could not load availability. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const scrollSlots = (direction) => {
        if (slotsScrollRef.current) {
            const scrollAmount = 200;
            const newScrollLeft = slotsScrollRef.current.scrollLeft + (direction === 'right' ? scrollAmount : -scrollAmount);
            slotsScrollRef.current.scrollTo({
                left: newScrollLeft,
                behavior: 'smooth'
            });
        }
    };

    if (!isOpen || !doctor) return null;

    const handleConfirm = async (e) => {
        e.preventDefault();
        if (!selectedSlot) {
            toast.error('Please select an appointment time');
            return;
        }

        setIsSubmitting(true);
        try {
            await onConfirm({
                preferredDate: slotsData[selectedDayIndex].date,
                preferredTime: selectedSlot.displayTime
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const currentDay = slotsData[selectedDayIndex];


    // Group slots by session type
    const getSessionSlots = () => {
        if (!currentDay || !currentDay.slots) return [];

        const allSlots = currentDay.slots;
        const morningSlots = allSlots.filter(slot => {
            const [hours] = slot.time.split(':').map(Number);
            return hours < 12;
        });
        const afternoonSlots = allSlots.filter(slot => {
            const [hours] = slot.time.split(':').map(Number);
            return hours >= 12 && hours < 17;
        });
        const eveningSlots = allSlots.filter(slot => {
            const [hours] = slot.time.split(':').map(Number);
            return hours >= 17;
        });

        if (activeSession === 'morning') return morningSlots;
        if (activeSession === 'afternoon') return afternoonSlots;
        if (activeSession === 'evening') return eveningSlots;

        return allSlots;
    };

    const sessionSlots = getSessionSlots();
    const hasMorningSlots = sessionSlots.some(slot => {
        const [hours] = slot.time.split(':').map(Number);
        return hours < 12;
    });
    const hasAfternoonSlots = sessionSlots.some(slot => {
        const [hours] = slot.time.split(':').map(Number);
        return hours >= 12 && hours < 17;
    });
    const hasEveningSlots = sessionSlots.some(slot => {
        const [hours] = slot.time.split(':').map(Number);
        return hours >= 17;
    });

    return (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden animate-in fade-in zoom-in slide-in-from-bottom-8 duration-500 border border-white/20 dark:border-slate-800 flex flex-col">
                {/* Compact Header */}
                <div className="relative bg-gradient-to-br from-[#38b6ff] to-[#0f172a] p-6 flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="absolute top-3 right-3 text-white/70 hover:text-white hover:bg-white/20 rounded-full p-1.5 transition-all duration-300 active:scale-90 z-10"
                    >
                        <X className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 shrink-0">
                            <DoctorAvatar
                                doctor={doctor}
                                size="md"
                                rounded="xl"
                                className="w-full h-full"
                            />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                <span className="px-1.5 py-0.5 bg-white/20 backdrop-blur-md text-white text-[8px] font-bold uppercase tracking-wider rounded border border-white/10 flex items-center gap-1">
                                    <Shield className="w-2.5 h-2.5" />
                                    Verified
                                </span>
                                <div className="flex items-center gap-1 text-yellow-400 bg-white/10 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10">
                                    <Star className="w-2.5 h-2.5 fill-current" />
                                    <span className="text-[8px] font-bold">{doctor.rating || '4.8'}</span>
                                </div>
                            </div>
                            <h2 className="text-sm font-bold text-white truncate mb-0.5">
                                {doctor.name}
                            </h2>
                            <p className="text-blue-100/90 text-[10px] font-medium truncate">
                                {doctor.specialty} • {doctor.experience} Years Experience
                            </p>
                        </div>
                    </div>
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto relative no-scrollbar">
                    {/* Vertical Decorative Bar (Timeline Style) */}
                    <div className="absolute left-[34px] top-6 bottom-32 w-0.5 bg-gradient-to-b from-blue-100 via-blue-50 to-transparent dark:from-blue-500/10 dark:to-transparent rounded-full hidden sm:block"></div>

                    <div className="p-6 relative z-10">
                        {loading ? (
                            <div className="py-20 flex flex-col items-center justify-center gap-4">
                                <div className="relative">
                                    <div className="w-12 h-12 border-4 border-[#38b6ff]/20 border-t-[#38b6ff] rounded-full animate-spin"></div>
                                    <Sparkles className="w-5 h-5 text-[#38b6ff] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                                </div>
                                <div className="text-center">
                                    <p className="text-slate-800 dark:text-slate-100 font-black text-sm uppercase tracking-widest">Syncing Schedule</p>
                                    <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Connecting to Doctor's Calendar</p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Date Selection */}
                                <div className="space-y-4 sm:pl-10">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-2">
                                            <div className="w-7 h-7 bg-[#7ed957] rounded-xl flex items-center justify-center text-white shadow-lg shadow-green-100 dark:shadow-green-900/20 shrink-0">
                                                <Calendar className="w-4 h-4" />
                                            </div>
                                            Select Date
                                        </h3>
                                    </div>

                                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                        {slotsData.slice(0, 7).map((day, idx) => {
                                            const dateObj = new Date(day.date);
                                            const today = new Date();
                                            const isToday = dateObj.toDateString() === today.toDateString();
                                            const isSelected = selectedDayIndex === idx;

                                            return (
                                                <button
                                                    key={day.date}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedDayIndex(idx);
                                                        setSelectedSlot(null);
                                                    }}
                                                    className={`flex-shrink-0 flex flex-col items-center justify-center w-14 h-16 rounded-2xl transition-all duration-300 border-2 ${isSelected
                                                        ? 'bg-[#38b6ff] border-transparent text-white shadow-xl shadow-blue-500/20 transform scale-105'
                                                        : day.isAvailable
                                                            ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#38b6ff]/30'
                                                            : 'bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-50'
                                                        } ${isToday && !isSelected ? 'border-[#38b6ff]/50 bg-blue-50/50 dark:bg-blue-900/20' : ''}`}
                                                    disabled={!day.isAvailable}
                                                >
                                                    <span className={`text-[8px] font-bold uppercase ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                                                        {dateObj.toLocaleDateString('default', { weekday: 'narrow' })}
                                                    </span>
                                                    <span className="text-base font-black leading-none">
                                                        {dateObj.getDate()}
                                                    </span>
                                                    <span className={`text-[8px] font-medium ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                                                        {dateObj.toLocaleDateString('default', { month: 'narrow' })}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Time Slot Selection with Scroll */}
                                <div className="space-y-4 sm:pl-10">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-2">
                                            <div className="w-7 h-7 bg-[#38b6ff] rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100 dark:shadow-blue-900/20 shrink-0">
                                                <Clock className="w-4 h-4" />
                                            </div>
                                            Available Times
                                        </h3>
                                        {selectedSlot && (
                                            <span className="text-[10px] text-emerald-600 font-black uppercase tracking-wider flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                                                <CheckCircle className="w-3 h-3" />
                                                {selectedSlot.displayTime}
                                            </span>
                                        )}
                                    </div>

                                    {/* Session Type Tabs */}
                                    <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('morning')}
                                            className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-300 ${activeSession === 'morning'
                                                ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-md shadow-black/5'
                                                : 'text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400'
                                                }`}
                                        >
                                            Morning
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('afternoon')}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-black transition-all duration-200 ${activeSession === 'afternoon'
                                                ? 'bg-[#38b6ff] text-white shadow-sm'
                                                : 'text-gray-500 hover:text-gray-900'
                                                }`}
                                        >
                                            Afternoon
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('evening')}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-black transition-all duration-200 ${activeSession === 'evening'
                                                ? 'bg-[#38b6ff] text-white shadow-sm'
                                                : 'text-gray-500 hover:text-gray-900'
                                                }`}
                                        >
                                            Evening
                                        </button>
                                    </div>

                                    {sessionSlots.length > 0 ? (
                                        <div className="relative">
                                            {/* Scroll Left Button */}
                                            <button
                                                type="button"
                                                onClick={() => scrollSlots('left')}
                                                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 z-10 w-8 h-8 bg-white dark:bg-slate-700 shadow-xl border border-slate-100 dark:border-slate-600 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#38b6ff] transition-all active:scale-90"
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                            </button>

                                            {/* Scrollable Time Slots */}
                                            <div
                                                ref={slotsScrollRef}
                                                className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-1"
                                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                                            >
                                                {sessionSlots.map((slot, index) => {
                                                    const isSelected = selectedSlot?.time === slot.time;
                                                    const [hours] = slot.time.split(':').map(Number);
                                                    const isMorning = hours < 12;
                                                    const isAfternoon = hours >= 12 && hours < 17;

                                                    return (
                                                        <button
                                                            key={index}
                                                            type="button"
                                                            disabled={slot.isBooked}
                                                            onClick={() => setSelectedSlot(slot)}
                                                            className={`flex-shrink-0 flex items-center gap-3 px-5 h-16 rounded-[1.25rem] border-2 transition-all duration-500 ${slot.isBooked
                                                                ? 'bg-slate-50 dark:bg-slate-800 border-transparent opacity-30 cursor-not-allowed'
                                                                : isSelected
                                                                    ? 'bg-[#38b6ff] border-transparent text-white shadow-xl shadow-blue-500/20 transform scale-105'
                                                                    : 'bg-white dark:bg-slate-800 border-slate-50 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#38b6ff]/30'
                                                                }`}
                                                        >
                                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-300 ${isSelected
                                                                ? 'bg-white/20 text-white'
                                                                : 'bg-slate-50 text-slate-400'
                                                                }`}>
                                                                <Clock className="w-3.5 h-3.5" />
                                                            </div>

                                                            {/* Internal Vertical Separator */}
                                                            <div className={`w-px h-6 transition-colors duration-300 ${isSelected ? 'bg-white/20' : 'bg-slate-100'}`}></div>

                                                            <div className="flex flex-col items-start min-w-[70px]">
                                                                <div className="flex items-center gap-1.5 mb-0.5">
                                                                    <span className="text-[11px] font-black leading-none text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                                                                        {slot.displayTime}
                                                                    </span>
                                                                    {slot.maxLimit > 1 && !slot.isBooked && (
                                                                        <div className="flex flex-col leading-none border-l border-slate-100 dark:border-slate-700 pl-1.5">
                                                                            <span className="text-[7px] font-black text-emerald-500 uppercase">Available</span>
                                                                            <span className="text-[9px] font-black text-emerald-600 leading-none">
                                                                                {slot.maxLimit - slot.bookedCount}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <span className={`text-[8px] font-black uppercase tracking-widest ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                                        {doctor.visitDuration || 30} MINS
                                                                    </span>
                                                                    <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white/40' : 'bg-slate-200'}`}></div>
                                                                    <span className={`text-[8px] font-black uppercase tracking-widest ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                                        {slot.maxLimit || 1} {slot.maxLimit > 1 ? 'SPOTS' : 'SPOT'}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {!slot.isBooked && (
                                                                <div className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${isMorning ? 'bg-[#7ed957]' : 'bg-[#38b6ff]'} animate-pulse`} />
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Scroll Right Button */}
                                            <button
                                                type="button"
                                                onClick={() => scrollSlots('right')}
                                                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 z-10 w-8 h-8 bg-white dark:bg-slate-700 shadow-xl border border-slate-100 dark:border-slate-600 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#38b6ff] transition-all active:scale-90"
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center border border-slate-200 dark:border-slate-800">
                                            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                                            <p className="text-slate-600 font-medium text-sm">No {activeSession} slots available</p>
                                            <p className="text-slate-400 text-xs mt-1">Try another session or date</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Fixed Footer */}
                <div className="border-t border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md p-6 flex-shrink-0">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1">
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-[0.2em] mb-1">Consultation Fee</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-[#38b6ff]">
                                    {doctor.fees || '150'}
                                </span>
                                <span className="text-xs font-black text-slate-400 dark:text-slate-600">PKR</span>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-3 text-slate-400 dark:text-slate-500 text-xs font-black uppercase tracking-widest hover:text-slate-900 dark:hover:text-slate-100 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirm}
                                disabled={isSubmitting || !selectedSlot}
                                className="bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white font-black uppercase tracking-widest text-[10px] py-4 px-8 rounded-2xl shadow-2xl shadow-blue-500/20 transition-all duration-300 hover:scale-[1.05] active:scale-[0.95] disabled:opacity-30 disabled:pointer-events-none min-w-[120px]"
                            >
                                <div className="flex items-center justify-center gap-2">
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Booking...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Confirm</span>
                                            <CheckCircle className="w-4 h-4" />
                                        </>
                                    )}
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BookingModal;