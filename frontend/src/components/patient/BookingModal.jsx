import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Clock, DollarSign, X, CheckCircle, ChevronLeft, ChevronRight, Loader2, Star, Activity, Shield } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const BookingModal = ({ isOpen, onClose, onConfirm, doctor }) => {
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
                preferredTime: selectedSlot.time
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const currentDay = slotsData[selectedDayIndex];

    // Function to format time for display
    const formatTimeDisplay = (timeString) => {
        if (!timeString) return '';
        try {
            const [hours, minutes] = timeString.split(':').map(Number);
            const period = hours >= 12 ? 'PM' : 'AM';
            const displayHours = hours % 12 || 12;
            return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
        } catch {
            return timeString;
        }
    };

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
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-white/95 backdrop-blur-xl rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden animate-in fade-in zoom-in slide-in-from-bottom-8 duration-500 border border-white/20 flex flex-col">
                {/* Compact Header */}
                <div className="relative bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-700 p-4 flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="absolute top-3 right-3 text-white/70 hover:text-white hover:bg-white/20 rounded-full p-1.5 transition-all duration-300 active:scale-90 z-10"
                    >
                        <X className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white p-0.5 rounded-lg shadow">
                            <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-200 rounded-md flex items-center justify-center overflow-hidden">
                                {doctor.profilePic ? (
                                    <img src={doctor.profilePic} alt={doctor.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-sm font-black text-indigo-600">
                                        {doctor.name.split(' ').map(n => n[0]).join('')}
                                    </span>
                                )}
                            </div>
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
                <div className="flex-1 overflow-y-auto relative">
                    {/* Vertical Decorative Bar (Timeline Style) */}
                    <div className="absolute left-[34px] top-6 bottom-32 w-0.5 bg-gradient-to-b from-indigo-100 via-blue-100 to-transparent rounded-full hidden sm:block"></div>

                    <div className="p-4 relative z-10">
                        {loading ? (
                            <div className="py-8 flex flex-col items-center justify-center gap-3">
                                <div className="relative">
                                    <div className="w-8 h-8 border-3 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                                    <Loader2 className="w-3.5 h-3.5 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                                </div>
                                <div className="text-center">
                                    <p className="text-slate-800 font-bold text-sm">Loading Schedule</p>
                                    <p className="text-slate-400 text-xs">Please wait...</p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Date Selection */}
                                <div className="space-y-3 sm:pl-10">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                            <div className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-100 shrink-0">
                                                <Calendar className="w-3.5 h-3.5" />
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
                                                    className={`flex-shrink-0 flex flex-col items-center justify-center w-12 h-14 rounded-lg transition-all duration-200 border ${isSelected
                                                        ? 'bg-gradient-to-br from-indigo-600 to-blue-600 border-indigo-600 text-white shadow'
                                                        : day.isAvailable
                                                            ? 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:shadow-sm'
                                                            : 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed opacity-50'
                                                        } ${isToday && !isSelected ? 'border-indigo-300 bg-indigo-50/50' : ''}`}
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
                                <div className="space-y-3 sm:pl-10">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                            <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100 shrink-0">
                                                <Clock className="w-3.5 h-3.5" />
                                            </div>
                                            Available Times
                                        </h3>
                                        {selectedSlot && (
                                            <span className="text-[10px] text-emerald-600 font-black uppercase tracking-wider flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                                                <CheckCircle className="w-3 h-3" />
                                                {formatTimeDisplay(selectedSlot.time)}
                                            </span>
                                        )}
                                    </div>

                                    {/* Session Type Tabs */}
                                    <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('morning')}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeSession === 'morning'
                                                ? 'bg-white text-blue-600 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                                }`}
                                        >
                                            Morning
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('afternoon')}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeSession === 'afternoon'
                                                ? 'bg-white text-blue-600 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                                }`}
                                        >
                                            Afternoon
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setActiveSession('evening')}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeSession === 'evening'
                                                ? 'bg-white text-blue-600 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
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
                                                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-10 w-6 h-6 bg-white shadow-md border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-blue-600 transition-colors"
                                            >
                                                <ChevronLeft className="w-3.5 h-3.5" />
                                            </button>

                                            {/* Scrollable Time Slots */}
                                            <div
                                                ref={slotsScrollRef}
                                                className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-1"
                                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                                            >
                                                {sessionSlots.map((slot, index) => {
                                                    const isSelected = selectedSlot?.time === slot.time;
                                                    const timeDisplay = formatTimeDisplay(slot.time);
                                                    const [hours] = slot.time.split(':').map(Number);
                                                    const isMorning = hours < 12;
                                                    const isAfternoon = hours >= 12 && hours < 17;

                                                    return (
                                                        <button
                                                            key={index}
                                                            type="button"
                                                            disabled={slot.isBooked}
                                                            onClick={() => setSelectedSlot(slot)}
                                                            className={`flex-shrink-0 flex items-center gap-3 px-4 h-14 rounded-xl border-2 transition-all duration-300 ${slot.isBooked
                                                                ? 'bg-slate-50 border-transparent opacity-30 cursor-not-allowed'
                                                                : isSelected
                                                                    ? 'bg-gradient-to-br from-blue-600 to-indigo-600 border-blue-600 text-white shadow-lg shadow-blue-100 transform scale-105'
                                                                    : 'bg-white border-slate-50 text-slate-700 hover:border-blue-200 hover:bg-blue-50/30'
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

                                                            <div className="flex flex-col items-start min-w-[60px]">
                                                                <span className="text-[11px] font-black leading-none mb-0.5">
                                                                    {timeDisplay}
                                                                </span>
                                                                <span className={`text-[8px] font-bold uppercase tracking-wider ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                                                    {slot.duration || '30 MIN'}
                                                                </span>
                                                            </div>

                                                            {!slot.isBooked && (
                                                                <div className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${isMorning ? 'bg-orange-400' : isAfternoon ? 'bg-yellow-400' : 'bg-indigo-400'}`} />
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Scroll Right Button */}
                                            <button
                                                type="button"
                                                onClick={() => scrollSlots('right')}
                                                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 z-10 w-6 h-6 bg-white shadow-md border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-blue-600 transition-colors"
                                            >
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-50 rounded-lg p-4 text-center border border-slate-200">
                                            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                                            <p className="text-slate-600 font-medium text-sm">No {activeSession} slots available</p>
                                            <p className="text-slate-400 text-xs mt-1">Try another session or date</p>
                                        </div>
                                    )}

                                    {/* Session Info */}
                                    <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-1">
                                                <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                                                <span>Morning</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                                                <span>Afternoon</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
                                                <span>Evening</span>
                                            </div>
                                        </div>
                                        <span>{sessionSlots.length} slots</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Fixed Footer */}
                <div className="border-t border-slate-200 bg-white p-4 flex-shrink-0">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex-1">
                            <p className="text-[10px] text-slate-500 font-medium mb-0.5">Consultation Fee</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-lg font-bold text-slate-900">
                                    ${doctor.fees || '150'}
                                </span>
                                <span className="text-xs text-slate-400">/session</span>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3 py-2 text-slate-500 text-sm font-medium hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirm}
                                disabled={isSubmitting || !selectedSlot}
                                className="bg-gradient-to-r from-slate-900 to-slate-800 text-white font-semibold py-2 px-5 rounded-lg shadow hover:shadow-md transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed min-w-[100px]"
                            >
                                <div className="flex items-center justify-center gap-1.5">
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            <span className="text-sm">Booking...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-sm">Confirm</span>
                                            <CheckCircle className="w-3.5 h-3.5" />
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