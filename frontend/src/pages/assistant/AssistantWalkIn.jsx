import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    User, Phone, Mail, Calendar, Clock, Loader2, CheckCircle,
    ChevronRight, ChevronLeft, Building2, MessageCircle, Sparkles, LayoutGrid
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const STEPS = ['Patient Profile', 'Fixed Slot', 'Confirm'];

const AssistantWalkIn = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [slotsData, setSlotsData] = useState([]);
    const [clinics, setClinics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    const [form, setForm] = useState({
        name: '', phone: '', email: '', gender: '', dateOfBirth: '', bloodGroup: ''
    });
    const [selectedClinicId, setSelectedClinicId] = useState('');
    const [selectedDayIndex, setSelectedDayIndex] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (selectedClinicId) loadSlots(selectedClinicId);
    }, [selectedClinicId]);

    const loadData = async () => {
        setLoading(true);
        try {
            const profileRes = await api('/api/clinic/assistant/profile');
            setProfile(profileRes.data);
            const clinicList = profileRes.data?.clinics || [];
            setClinics(clinicList);
            const defaultClinic = clinicList[0]?.clinicId || '';
            setSelectedClinicId(defaultClinic);
            if (defaultClinic) await loadSlots(defaultClinic);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const loadSlots = async (clinicId) => {
        try {
            const query = clinicId ? `?clinicId=${clinicId}` : '';
            const slotsRes = await api(`/api/clinic/assistant/slots${query}`);
            setSlotsData(slotsRes.data || []);
            if (slotsRes.clinics?.length) setClinics(slotsRes.clinics);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
        } catch {
            toast.error('Failed to load fixed slots');
        }
    };

    const selectedDay = slotsData[selectedDayIndex];
    const sessionDuration = clinics.find(c => (c.clinicId || '') === (selectedClinicId || ''))?.visitDuration
        || profile?.clinics?.find(c => c.clinicId === selectedClinicId)?.visitDuration
        || 10;

    const availableSlots = useMemo(() =>
        (selectedDay?.slots || []).filter(s => !s.isBooked),
        [selectedDay]
    );

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const numeric = value.replace(/\D/g, '');
            if (numeric.length > 0 && numeric[0] !== '0') return;
            setForm(prev => ({ ...prev, phone: numeric.slice(0, 11) }));
            return;
        }
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const validateStep = () => {
        if (step === 0) {
            if (form.name.trim().length < 2) { toast.error('Enter patient full name'); return false; }
            if (form.phone.length !== 11) { toast.error('Enter valid 11-digit phone'); return false; }
        }
        if (step === 1) {
            if (!selectedSlot || !selectedDay) { toast.error('Select a fixed slot'); return false; }
        }
        return true;
    };

    const nextStep = () => {
        if (!validateStep()) return;
        setStep(s => Math.min(s + 1, STEPS.length - 1));
    };

    const handleSubmit = async () => {
        if (!validateStep()) return;
        setSubmitting(true);
        const loadingToast = toast.loading('Registering patient & booking slot...');
        try {
            const data = await api('/api/clinic/assistant/walk-in', {
                method: 'POST',
                body: JSON.stringify({
                    ...form,
                    date: selectedDay.date,
                    time: selectedSlot.time,
                    clinicId: selectedClinicId || undefined
                })
            });
            setResult(data);
            toast.success(data.message, { id: loadingToast });
            setStep(2);
        } catch (error) {
            toast.error(error.message || 'Walk-in booking failed', { id: loadingToast });
        } finally {
            setSubmitting(false);
        }
    };

    const resetFlow = () => {
        setForm({ name: '', phone: '', email: '', gender: '', dateOfBirth: '', bloodGroup: '' });
        setSelectedSlot(null);
        setResult(null);
        setStep(0);
        loadSlots(selectedClinicId);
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
        <AssistantDashboardLayout activePage="walkin" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase">Walk-in Desk</h1>
                    <p className="text-gray-400 text-sm mt-1">
                        Register patient profile → book fixed slot with Dr. {profile?.doctorName}
                    </p>
                </div>

                {/* Step indicator */}
                <div className="flex items-center gap-2">
                    {STEPS.map((label, i) => (
                        <div key={label} className="flex items-center gap-2 flex-1">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${i <= step ? 'bg-[#7ed957] text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-400'}`}>
                                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest hidden sm:block ${i <= step ? 'text-[#7ed957]' : 'text-gray-400'}`}>{label}</span>
                            {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${i < step ? 'bg-[#7ed957]' : 'bg-gray-100 dark:bg-slate-800'}`} />}
                        </div>
                    ))}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-sm">
                    {/* Step 1: Patient Profile */}
                    {step === 0 && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 mb-4">
                                <User className="w-5 h-5 text-[#38b6ff]" />
                                <h2 className="text-lg font-black uppercase text-slate-900 dark:text-white">Patient Profile</h2>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Full Name *</label>
                                <input name="name" value={form.name} onChange={handleChange} className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white" placeholder="Patient full name" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Phone (11 digits) *</label>
                                <input name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white" placeholder="03XXXXXXXXX" />
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Email</label>
                                    <input name="email" type="email" value={form.email} onChange={handleChange} className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white" placeholder="Auto if empty" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Blood Group</label>
                                    <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange} className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white">
                                        <option value="">Select</option>
                                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                                            <option key={bg} value={bg}>{bg}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Gender</label>
                                    <select name="gender" value={form.gender} onChange={handleChange} className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white">
                                        <option value="">Select</option>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Date of Birth</label>
                                    <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} className="w-full mt-1.5 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white" />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Fixed Slot */}
                    {step === 1 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-2">
                                <LayoutGrid className="w-5 h-5 text-[#7ed957]" />
                                <h2 className="text-lg font-black uppercase text-slate-900 dark:text-white">Select Fixed Slot</h2>
                                <span className="ml-auto text-[10px] font-black text-[#38b6ff] uppercase">{sessionDuration} min/session</span>
                            </div>

                            {clinics.length > 1 && (
                                <div>
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Clinic Location *</label>
                                    <div className="grid sm:grid-cols-2 gap-2 mt-2">
                                        {clinics.map(c => (
                                            <button
                                                key={c.clinicId}
                                                type="button"
                                                onClick={() => setSelectedClinicId(c.clinicId)}
                                                className={`p-3 rounded-xl border text-left transition-all ${selectedClinicId === c.clinicId
                                                    ? 'border-[#38b6ff] bg-[#38b6ff]/10'
                                                    : 'border-gray-100 dark:border-slate-800 hover:border-[#38b6ff]/50'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="font-black text-sm">{c.clinicName}</span>
                                                </div>
                                                <p className="text-[10px] text-gray-400 mt-1">{c.city} · {c.visitDuration || 10} min</p>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-2 overflow-x-auto pb-2">
                                {slotsData.slice(0, 14).map((day, idx) => {
                                    const label = formatDayLabel(day);
                                    return (
                                        <button
                                            key={day.date}
                                            type="button"
                                            onClick={() => { setSelectedDayIndex(idx); setSelectedSlot(null); }}
                                            className={`shrink-0 px-3 py-2 rounded-xl border text-center min-w-[72px] ${idx === selectedDayIndex
                                                ? 'bg-[#38b6ff] text-white border-[#38b6ff]'
                                                : 'bg-gray-50 dark:bg-slate-800 border-gray-100 dark:border-slate-700 text-gray-500'
                                                }`}
                                        >
                                            <p className="text-[9px] font-black uppercase">{label.weekday}</p>
                                            <p className="text-xs font-black">{label.date}</p>
                                            <p className={`text-[8px] font-bold ${idx === selectedDayIndex ? 'text-white/80' : 'text-[#7ed957]'}`}>
                                                {day.availableSlotsCount} free
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>

                            {availableSlots.length === 0 ? (
                                <p className="text-center text-gray-400 py-8 text-sm">No available fixed slots on this day</p>
                            ) : (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-64 overflow-y-auto">
                                    {availableSlots.map(slot => (
                                        <button
                                            key={`${slot.time}-${slot.clinicId}`}
                                            type="button"
                                            onClick={() => setSelectedSlot(slot)}
                                            className={`p-3 rounded-xl border text-center transition-all ${selectedSlot?.time === slot.time
                                                ? 'bg-[#7ed957] text-white border-[#7ed957]'
                                                : 'bg-[#7ed957]/5 border-[#7ed957]/30 hover:bg-[#7ed957]/20'
                                                }`}
                                        >
                                            <Clock className={`w-3 h-3 mx-auto mb-1 ${selectedSlot?.time === slot.time ? 'text-white' : 'text-[#7ed957]'}`} />
                                            <p className="font-black text-xs">{slot.displayTime}</p>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 3: Confirm / Success */}
                    {step === 2 && result && (
                        <div className="text-center space-y-4">
                            <div className="w-16 h-16 rounded-full bg-[#7ed957]/20 flex items-center justify-center mx-auto">
                                <Sparkles className="w-8 h-8 text-[#7ed957]" />
                            </div>
                            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase">Walk-in Complete</h2>
                            <p className="text-sm text-gray-500">{result.message}</p>
                            <div className="bg-gray-50 dark:bg-slate-800 rounded-2xl p-4 text-left text-sm space-y-2">
                                <p><strong>Patient:</strong> {result.data?.patient?.name}</p>
                                <p><strong>Phone:</strong> {result.data?.patient?.phone}</p>
                                <p><strong>Slot:</strong> {result.data?.appointment?.time} · {result.data?.appointment?.clinicName}</p>
                                <p><strong>Duration:</strong> {result.data?.appointment?.duration} min</p>
                                {result.data?.patient?.tempPassword && (
                                    <p><strong>Temp Password:</strong> {result.data.patient.tempPassword}</p>
                                )}
                            </div>
                            {result.whatsappLink && (
                                <button onClick={() => window.open(result.whatsappLink, '_blank')} className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1da851] text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest">
                                    <MessageCircle className="w-4 h-4" /> Send WhatsApp Confirmation
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Navigation */}
                <div className="flex gap-3">
                    {step > 0 && step < 2 && (
                        <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-gray-500">
                            <ChevronLeft className="w-4 h-4" /> Back
                        </button>
                    )}
                    {step === 0 && (
                        <button onClick={nextStep} className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black rounded-2xl uppercase tracking-widest text-xs">
                            Next: Select Slot <ChevronRight className="w-4 h-4" />
                        </button>
                    )}
                    {step === 1 && (
                        <button onClick={handleSubmit} disabled={submitting || !selectedSlot} className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black rounded-2xl uppercase tracking-widest text-xs disabled:opacity-50">
                            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Confirm Walk-in <CheckCircle className="w-4 h-4" /></>}
                        </button>
                    )}
                    {step === 2 && (
                        <>
                            <button onClick={resetFlow} className="flex-1 py-4 bg-[#7ed957] text-white font-black rounded-2xl uppercase tracking-widest text-xs">
                                New Walk-in
                            </button>
                            <button onClick={() => navigate('/assistant/appointments')} className="flex-1 py-4 border border-gray-200 dark:border-slate-700 font-black rounded-2xl uppercase tracking-widest text-xs text-gray-500">
                                View Appointments
                            </button>
                        </>
                    )}
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantWalkIn;
