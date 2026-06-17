import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, Clock, Loader2, CheckCircle, X, User,
    ChevronLeft, ChevronRight, LayoutGrid, AlertCircle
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

    useEffect(() => {
        loadAll();
    }, []);

    useEffect(() => {
        if (selectedClinicId) loadSlots(selectedClinicId);
    }, [selectedClinicId]);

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
            toast.error('Select a patient and fixed slot');
            return;
        }

        setSubmitting(true);
        try {
            await api('/api/clinic/assistant/appointments/book-slot', {
                method: 'POST',
                body: JSON.stringify({
                    patientId: selectedPatientId,
                    date: selectedDay.date,
                    time: bookingSlot.time,
                    clinicId: bookingSlot.clinicId || selectedClinicId || undefined
                })
            });
            toast.success(`Booked ${bookingSlot.displayTime} for selected patient`);
            setBookingSlot(null);
            setSelectedPatientId('');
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
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
            </div>
        );
    }

    return (
        <AssistantDashboardLayout activePage="slots" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase">Fixed Slot Desk</h1>
                    <p className="text-gray-400 text-sm">
                        Book only on doctor&apos;s fixed timings · {schedule?.visitDuration || 10} min per patient
                    </p>
                </div>

                {clinics.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                        {clinics.map(c => (
                            <button
                                key={c.clinicId}
                                onClick={() => setSelectedClinicId(c.clinicId)}
                                className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-widest transition-all ${selectedClinicId === c.clinicId
                                    ? 'bg-[#38b6ff] text-white border-[#38b6ff]'
                                    : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-500'
                                    }`}
                            >
                                {c.clinicName}
                            </button>
                        ))}
                    </div>
                )}

                {/* Weekly schedule template */}
                {(schedule?.clinics || clinics).length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 border border-gray-100 dark:border-slate-800 overflow-x-auto">
                        <div className="flex items-center gap-2 mb-4">
                            <LayoutGrid className="w-4 h-4 text-[#38b6ff]" />
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500">
                                Weekly Schedule — {(schedule?.clinics || clinics).find(c => c.clinicId === selectedClinicId)?.clinicName || schedule?.clinicName}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 min-w-[640px]">
                            {((schedule?.clinics || clinics).find(c => c.clinicId === selectedClinicId) || schedule)?.days?.map(d => (
                                <div key={d.day} className={`p-3 rounded-xl border text-center ${d.isAvailable ? 'bg-[#7ed957]/5 border-[#7ed957]/30' : 'bg-gray-50 dark:bg-slate-800/50 border-gray-100 dark:border-slate-800 opacity-50'}`}>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{d.label.slice(0, 3)}</p>
                                    {d.isAvailable ? (
                                        <>
                                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">{d.start}–{d.end}</p>
                                            <p className="text-[10px] font-black text-[#7ed957] mt-1">{d.slotsPerDay} slots · {d.visitDuration}m</p>
                                        </>
                                    ) : (
                                        <p className="text-[10px] text-gray-400 mt-2">Closed</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Date picker strip */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    <button
                        disabled={selectedDayIndex === 0}
                        onClick={() => setSelectedDayIndex(i => Math.max(0, i - 1))}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 disabled:opacity-30"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    {slotsData.map((day, idx) => {
                        const label = formatDayLabel(day);
                        const isSelected = idx === selectedDayIndex;
                        return (
                            <button
                                key={day.date}
                                onClick={() => setSelectedDayIndex(idx)}
                                className={`shrink-0 px-4 py-3 rounded-2xl border transition-all min-w-[88px] ${isSelected
                                    ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg'
                                    : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-500'
                                    }`}
                            >
                                <p className="text-[10px] font-black uppercase tracking-widest">{label.weekday}</p>
                                <p className="text-sm font-black mt-0.5">{label.date}</p>
                                <p className={`text-[9px] font-bold mt-1 ${isSelected ? 'text-white/80' : 'text-[#7ed957]'}`}>
                                    {day.availableSlotsCount}/{day.totalSlotsCount} free
                                </p>
                            </button>
                        );
                    })}
                    <button
                        disabled={selectedDayIndex >= slotsData.length - 1}
                        onClick={() => setSelectedDayIndex(i => Math.min(slotsData.length - 1, i + 1))}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 disabled:opacity-30"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Fixed slots grid */}
                {selectedDay && (
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase">
                                    Fixed Slots — {formatDayLabel(selectedDay).weekday} {formatDayLabel(selectedDay).date}
                                </h2>
                                <p className="text-xs text-gray-400 mt-1">
                                    {selectedDay.availableSlotsCount} available · {selectedDay.bookedSlotsCount} booked
                                </p>
                            </div>
                            <Calendar className="w-6 h-6 text-[#38b6ff]" />
                        </div>

                        {!selectedDay.isAvailable || selectedDay.slots.length === 0 ? (
                            <div className="text-center py-16 text-gray-400">
                                <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                <p className="font-bold">No fixed slots on this day</p>
                                <p className="text-xs mt-1">Doctor is not available or all slots are in the past</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                {selectedDay.slots.map(slot => (
                                    <button
                                        key={`${selectedDay.date}-${slot.time}-${slot.clinicId || ''}`}
                                        disabled={slot.isBooked}
                                        onClick={() => { setBookingSlot(slot); setSelectedPatientId(''); setPatientSearch(''); }}
                                        className={`p-4 rounded-2xl border text-left transition-all ${slot.isBooked
                                            ? 'bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30 cursor-not-allowed opacity-70'
                                            : 'bg-[#7ed957]/5 border-[#7ed957]/30 hover:bg-[#7ed957] hover:text-white hover:border-[#7ed957] cursor-pointer group'
                                            }`}
                                    >
                                        <div className="flex items-center gap-2 mb-2">
                                            <Clock className={`w-4 h-4 ${slot.isBooked ? 'text-red-400' : 'text-[#7ed957] group-hover:text-white'}`} />
                                            <span className="font-black text-sm">{slot.displayTime}</span>
                                        </div>
                                        <p className={`text-[10px] font-bold uppercase tracking-widest ${slot.isBooked ? 'text-red-500' : 'text-gray-400 group-hover:text-white/80'}`}>
                                            {slot.isBooked ? 'Booked' : 'Available'}
                                        </p>
                                        <p className="text-[9px] text-gray-400 mt-1 truncate group-hover:text-white/70">{slot.clinicName}</p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Book slot modal */}
            {bookingSlot && selectedDay && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#7ed957]">Fixed Slot Booking</p>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">{bookingSlot.displayTime}</h3>
                                <p className="text-xs text-gray-400">{formatDayLabel(selectedDay).weekday}, {formatDayLabel(selectedDay).date}</p>
                            </div>
                            <button onClick={() => setBookingSlot(null)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="mb-4">
                            <label className="text-xs font-black uppercase tracking-widest text-gray-500 ml-1">Select Patient *</label>
                            <input
                                value={patientSearch}
                                onChange={(e) => setPatientSearch(e.target.value)}
                                placeholder="Search patient..."
                                className="w-full mt-1.5 px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white text-sm"
                            />
                        </div>

                        <div className="max-h-48 overflow-y-auto space-y-2 mb-6">
                            {filteredPatients.length === 0 ? (
                                <p className="text-center text-gray-400 text-sm py-4">No patients found. Register one first.</p>
                            ) : filteredPatients.map(p => (
                                <button
                                    key={p.patientId}
                                    onClick={() => setSelectedPatientId(p.patientId)}
                                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${selectedPatientId === p.patientId
                                        ? 'border-[#7ed957] bg-[#7ed957]/10'
                                        : 'border-gray-100 dark:border-slate-800 hover:border-[#7ed957]/50'
                                        }`}
                                >
                                    <div className="w-9 h-9 rounded-lg bg-[#38b6ff]/10 flex items-center justify-center">
                                        <User className="w-4 h-4 text-[#38b6ff]" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-black text-sm text-slate-800 dark:text-white truncate">{p.patientName}</p>
                                        <p className="text-[10px] text-gray-400">{p.patientPhone}</p>
                                    </div>
                                    {selectedPatientId === p.patientId && <CheckCircle className="w-4 h-4 text-[#7ed957] ml-auto shrink-0" />}
                                </button>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <button onClick={() => setBookingSlot(null)} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-gray-500">
                                Cancel
                            </button>
                            <button
                                onClick={handleBookSlot}
                                disabled={submitting || !selectedPatientId}
                                className="flex-1 py-3 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] text-white text-xs font-black uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Fixed Slot'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AssistantDashboardLayout>
    );
};

export default AssistantSlotDesk;
