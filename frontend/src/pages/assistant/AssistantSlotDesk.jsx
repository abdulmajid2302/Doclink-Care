import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, Clock, Loader2, CheckCircle, X, User,
    ChevronLeft, ChevronRight, LayoutGrid, AlertCircle,
    Search, Phone, Building2
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const AssistantSlotDesk = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [schedule, setSchedule] = useState(null);
    const [clinics, setClinics] = useState([]);
    const [selectedClinicId, setSelectedClinicId] = useState('');
    const [slotsData, setSlotsData] = useState([]);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDayIndex, setSelectedDayIndex] = useState(0);
    const [bookingSlot, setBookingSlot] = useState(null);
    const [selectedPatientId, setSelectedPatientId] = useState('');
    const [patientSearch, setPatientSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => { loadAll(); }, []);
    useEffect(() => { if (selectedClinicId) loadSlots(selectedClinicId); }, [selectedClinicId]);

    const loadSlots = async (clinicId) => {
        try {
            const query = clinicId ? `?clinicId=${clinicId}` : '';
            const slotsRes = await api(`/api/clinic/assistant/slots${query}`);
            setSlotsData(slotsRes.data || []);
            setSchedule(slotsRes.schedule || null);
            if (slotsRes.clinics?.length) setClinics(slotsRes.clinics);
            setSelectedDayIndex(0);
            setBookingSlot(null);
        } catch {
            toast.error('Failed to refresh slots');
        }
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [profileRes, slotsRes, patientsRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api('/api/clinic/assistant/slots'),
                api('/api/clinic/assistant/patient-history')
            ]);
            setProfile(profileRes.data);
            setSlotsData(slotsRes.data || []);
            setSchedule(slotsRes.schedule || null);
            setClinics(slotsRes.clinics || profileRes.data?.clinics || []);
            const defaultClinic = (slotsRes.clinics?.[0] || profileRes.data?.clinics?.[0])?.clinicId || '';
            setSelectedClinicId(defaultClinic);
            setPatients(patientsRes.data || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const selectedDay = slotsData[selectedDayIndex];

    const filteredPatients = patients.filter(p =>
        (p.patientName || '').toLowerCase().includes(patientSearch.toLowerCase()) ||
        (p.patientPhone || '').includes(patientSearch)
    );

    const handleBookSlot = async () => {
        if (!selectedPatientId || !bookingSlot || !selectedDay) {
            toast.error('Select a patient and a slot');
            return;
        }
        setSubmitting(true);
        try {
            await api('/api/clinic/assistant/appointments/book-slot', {
                method: 'POST',
                body: {
                    patientId: selectedPatientId,
                    date: selectedDay.date,
                    time: bookingSlot.time,
                    clinicId: bookingSlot.clinicId || selectedClinicId || undefined
                }
            });
            toast.success(`Slot booked: ${bookingSlot.displayTime}`);
            setBookingSlot(null);
            setSelectedPatientId('');
            setPatientSearch('');
            loadAll();
        } catch (error) {
            toast.error(error.message || 'Booking failed');
        } finally {
            setSubmitting(false);
        }
    };

    const formatDayLabel = (day) => {
        const d = new Date(day.date + 'T12:00:00');
        return {
            weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
            date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        };
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Loading Slot Schedule</p>
                </div>
            </div>
        );
    }

    // Count available slots in selected day
    const availableCount = selectedDay?.availableSlotsCount || 0;
    const bookedCount = selectedDay?.bookedSlotsCount || 0;

    // Get the slot's global index among all slots on this day (for slot number display)
    const allSlots = selectedDay?.slots || [];
    const availableSlots = allSlots.filter(s => !s.isBooked);
    const bookedSlots = allSlots.filter(s => s.isBooked);

    return (
        <AssistantDashboardLayout activePage="slots" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <LayoutGrid className="w-5 h-5 text-[#7ed957]" />
                            <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">Fixed Slot Desk</h1>
                        </div>
                        <p className="text-gray-400 text-sm">
                            Slots auto-computed from doctor's schedule · {schedule?.visitDuration || 10} min per patient
                        </p>
                    </div>
                    {selectedDay && (
                        <div className="flex gap-3 shrink-0">
                            <div className="px-4 py-2.5 bg-[#7ed957]/10 border border-[#7ed957]/20 rounded-xl text-center">
                                <p className="text-xl font-black text-[#7ed957]">{availableCount}</p>
                                <p className="text-[9px] font-black text-[#7ed957] uppercase tracking-widest">Available</p>
                            </div>
                            <div className="px-4 py-2.5 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl text-center">
                                <p className="text-xl font-black text-red-500">{bookedCount}</p>
                                <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">Booked</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Clinic Selector */}
                {clinics.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                        {clinics.map(c => (
                            <button
                                key={c.clinicId}
                                onClick={() => setSelectedClinicId(c.clinicId)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-widest transition-all ${
                                    selectedClinicId === c.clinicId
                                        ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-md'
                                        : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-500 hover:border-[#38b6ff]'
                                }`}
                            >
                                <Building2 className="w-3.5 h-3.5" />
                                {c.clinicName}
                            </button>
                        ))}
                    </div>
                )}

                {/* Weekly Schedule Preview */}
                {(schedule?.clinics || clinics).length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 mb-4">
                            <Calendar className="w-4 h-4 text-[#38b6ff]" />
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500">
                                Weekly Schedule — {
                                    (schedule?.clinics || clinics).find(c => c.clinicId === selectedClinicId)?.clinicName ||
                                    schedule?.clinicName ||
                                    clinics[0]?.clinicName
                                }
                            </p>
                        </div>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                            {((schedule?.clinics || clinics).find(c => c.clinicId === selectedClinicId) || schedule)?.days?.map(d => (
                                <div
                                    key={d.day}
                                    className={`p-3 rounded-xl border text-center transition-all ${
                                        d.isAvailable
                                            ? 'bg-[#7ed957]/5 border-[#7ed957]/20'
                                            : 'bg-gray-50 dark:bg-slate-800/50 border-gray-100 dark:border-slate-800 opacity-40'
                                    }`}
                                >
                                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">{d.label?.slice(0, 3)}</p>
                                    {d.isAvailable ? (
                                        <>
                                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">{d.start}–{d.end}</p>
                                            <p className="text-[9px] font-black text-[#7ed957] mt-1">{d.slotsPerDay} slots</p>
                                            <p className="text-[8px] text-gray-400">{d.visitDuration}m each</p>
                                        </>
                                    ) : (
                                        <p className="text-[9px] text-gray-400 mt-2">Closed</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Day Picker Strip */}
                <div className="flex items-center gap-2">
                    <button
                        disabled={selectedDayIndex === 0}
                        onClick={() => setSelectedDayIndex(i => Math.max(0, i - 1))}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 disabled:opacity-30 hover:border-[#38b6ff] transition-all shrink-0"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-2 overflow-x-auto pb-1 flex-1">
                        {slotsData.map((day, idx) => {
                            const label = formatDayLabel(day);
                            const isSelected = idx === selectedDayIndex;
                            const hasFree = day.availableSlotsCount > 0;
                            return (
                                <button
                                    key={day.date}
                                    onClick={() => setSelectedDayIndex(idx)}
                                    className={`shrink-0 px-4 py-3 rounded-2xl border transition-all min-w-[88px] ${
                                        isSelected
                                            ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg shadow-[#38b6ff]/20'
                                            : hasFree
                                            ? 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-600 dark:text-slate-300 hover:border-[#38b6ff]'
                                            : 'bg-gray-50 dark:bg-slate-800 border-gray-100 dark:border-slate-800 text-gray-400 opacity-50'
                                    }`}
                                >
                                    <p className="text-[9px] font-black uppercase tracking-widest">{label.weekday}</p>
                                    <p className="text-sm font-black mt-0.5">{label.date}</p>
                                    <p className={`text-[8px] font-bold mt-1 ${isSelected ? 'text-white/80' : hasFree ? 'text-[#7ed957]' : 'text-gray-400'}`}>
                                        {day.availableSlotsCount}/{day.totalSlotsCount} free
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                    <button
                        disabled={selectedDayIndex >= slotsData.length - 1}
                        onClick={() => setSelectedDayIndex(i => Math.min(slotsData.length - 1, i + 1))}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 disabled:opacity-30 hover:border-[#38b6ff] transition-all shrink-0"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Slot Grid */}
                {selectedDay && (
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase">
                                    {formatDayLabel(selectedDay).weekday}, {formatDayLabel(selectedDay).date}
                                </h2>
                                <p className="text-xs text-gray-400 mt-1">
                                    Auto-computed slots · {availableCount} available · {bookedCount} booked
                                </p>
                            </div>
                            <Calendar className="w-5 h-5 text-[#38b6ff]" />
                        </div>

                        {!selectedDay.isAvailable || allSlots.length === 0 ? (
                            <div className="text-center py-16 text-gray-400">
                                <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                <p className="font-black">No slots on this day</p>
                                <p className="text-xs mt-1">Doctor is not available or all slots are in the past</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Available slots */}
                                {availableSlots.length > 0 && (
                                    <div>
                                        <p className="text-[10px] font-black text-[#7ed957] uppercase tracking-widest mb-3">
                                            Available ({availableSlots.length})
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                                            {availableSlots.map((slot, idx) => {
                                                // Slot number = position within all slots (booked + available)
                                                const slotNumber = allSlots.findIndex(s => s.time === slot.time) + 1;
                                                return (
                                                    <button
                                                        key={`${selectedDay.date}-${slot.time}-${slot.clinicId || ''}`}
                                                        onClick={() => {
                                                            setBookingSlot(slot);
                                                            setSelectedPatientId('');
                                                            setPatientSearch('');
                                                        }}
                                                        className="p-3 rounded-2xl border border-[#7ed957]/20 bg-[#7ed957]/5 hover:bg-[#7ed957] hover:text-white hover:border-[#7ed957] hover:shadow-lg hover:shadow-[#7ed957]/20 cursor-pointer group transition-all text-left"
                                                    >
                                                        <div className="flex items-center gap-1 mb-2">
                                                            <span className="text-[8px] font-black text-[#7ed957] group-hover:text-white/80 uppercase tracking-widest">
                                                                #{slotNumber}
                                                            </span>
                                                        </div>
                                                        <Clock className="w-3.5 h-3.5 text-[#7ed957] group-hover:text-white mb-1" />
                                                        <p className="font-black text-xs text-slate-700 dark:text-white group-hover:text-white">{slot.displayTime}</p>
                                                        <p className="text-[8px] text-gray-400 group-hover:text-white/70 truncate mt-0.5">{slot.clinicName}</p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Booked slots */}
                                {bookedSlots.length > 0 && (
                                    <div>
                                        <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-3">
                                            Booked ({bookedSlots.length})
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                                            {bookedSlots.map(slot => {
                                                const slotNumber = allSlots.findIndex(s => s.time === slot.time) + 1;
                                                return (
                                                    <div
                                                        key={`${selectedDay.date}-${slot.time}-booked`}
                                                        className="p-3 rounded-2xl border border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-950/20 opacity-70 cursor-not-allowed"
                                                    >
                                                        <span className="text-[8px] font-black text-red-400 uppercase tracking-widest">#{slotNumber}</span>
                                                        <Clock className="w-3.5 h-3.5 text-red-400 my-1" />
                                                        <p className="font-black text-xs text-red-500">{slot.displayTime}</p>
                                                        <p className="text-[8px] text-red-400 font-bold mt-0.5">Booked</p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Booking Modal */}
            {bookingSlot && selectedDay && (
                <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 w-full max-w-md shadow-2xl border border-gray-100 dark:border-slate-800">

                        {/* Modal Header */}
                        <div className="flex items-start justify-between mb-6">
                            <div>
                                <span className="text-[9px] font-black text-[#7ed957] uppercase tracking-widest block mb-1">Book Fixed Slot</span>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white">{bookingSlot.displayTime}</h3>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    Slot #{allSlots.findIndex(s => s.time === bookingSlot.time) + 1} ·{' '}
                                    {formatDayLabel(selectedDay).weekday}, {formatDayLabel(selectedDay).date}
                                </p>
                                {bookingSlot.clinicName && (
                                    <p className="text-xs text-[#38b6ff] font-bold mt-1">{bookingSlot.clinicName}</p>
                                )}
                            </div>
                            <button
                                onClick={() => setBookingSlot(null)}
                                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                            >
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>

                        {/* Patient Search */}
                        <div className="mb-4">
                            <label className="text-xs font-black uppercase tracking-widest text-gray-500 ml-1 block mb-1.5">
                                Select Patient *
                            </label>
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    value={patientSearch}
                                    onChange={(e) => setPatientSearch(e.target.value)}
                                    placeholder="Search by name or phone..."
                                    className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white text-sm"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Patient List */}
                        <div className="max-h-52 overflow-y-auto space-y-2 mb-6">
                            {filteredPatients.length === 0 ? (
                                <div className="text-center py-8">
                                    <User className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                                    <p className="text-gray-400 text-sm font-bold">No patients found</p>
                                    <p className="text-xs text-gray-400 mt-1">Register a patient first via Walk-in Desk</p>
                                </div>
                            ) : filteredPatients.map(p => (
                                <button
                                    key={p.patientId}
                                    onClick={() => setSelectedPatientId(p.patientId)}
                                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all text-left ${
                                        selectedPatientId === p.patientId
                                            ? 'border-[#7ed957] bg-[#7ed957]/8 shadow-sm'
                                            : 'border-gray-100 dark:border-slate-800 hover:border-[#7ed957]/50 bg-gray-50/50 dark:bg-slate-800/30'
                                    }`}
                                >
                                    <div className="w-10 h-10 rounded-xl bg-[#38b6ff]/10 flex items-center justify-center shrink-0">
                                        <span className="font-black text-[#38b6ff] text-sm">
                                            {(p.patientName || '?').charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-black text-sm text-slate-800 dark:text-white truncate">{p.patientName}</p>
                                        <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                            <Phone className="w-2.5 h-2.5" /> {p.patientPhone}
                                        </p>
                                    </div>
                                    {selectedPatientId === p.patientId && (
                                        <CheckCircle className="w-4 h-4 text-[#7ed957] shrink-0" />
                                    )}
                                </button>
                            ))}
                        </div>

                        {/* Modal Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={() => setBookingSlot(null)}
                                className="flex-1 py-3.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-gray-500 hover:border-gray-400 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleBookSlot}
                                disabled={submitting || !selectedPatientId}
                                className="flex-1 py-3.5 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] text-white text-xs font-black uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-[#7ed957]/20 transition-all"
                            >
                                {submitting
                                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Booking...</>
                                    : <><CheckCircle className="w-4 h-4" /> Confirm Slot</>
                                }
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AssistantDashboardLayout>
    );
};

export default AssistantSlotDesk;
