import { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    User, Phone, Mail, Clock, Loader2, CheckCircle,
    ChevronRight, ChevronLeft, Building2, Sparkles, LayoutGrid,
    Calendar, Droplet, AlertCircle, ArrowRight, UserCheck
} from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import { useAssistantProfile } from '../../contexts/AssistantProfileContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, getSuccessMessage, TOAST } from '../../utils/toastMessages';

const STEPS = ['Patient Details', 'Select Slot', 'Confirm'];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const AssistantWalkIn = () => {
    const navigate = useNavigate();
    const { profile, profileLoading } = useAssistantProfile();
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

    const [lookupLoading, setLookupLoading] = useState(false);
    const [existingPatient, setExistingPatient] = useState(null);
    const [matchedBy, setMatchedBy] = useState(null);
    const lookupTimer = useRef(null);
    const autofilledRef = useRef(false);

    useEffect(() => {
        if (!profile) return;
        const clinicList = profile.clinics || [];
        setClinics(clinicList);
        const defaultClinic = clinicList[0]?.clinicId || '';
        setSelectedClinicId(defaultClinic);
        if (defaultClinic) loadSlots(defaultClinic);
        setLoading(false);
    }, [profile]);

    useEffect(() => {
        if (profileLoading) setLoading(true);
    }, [profileLoading]);

    useEffect(() => {
        if (selectedClinicId) loadSlots(selectedClinicId);
    }, [selectedClinicId]);

    const loadSlots = async (clinicId) => {
        try {
            const query = clinicId ? `?clinicId=${clinicId}` : '';
            const slotsRes = await api(`/api/clinic/assistant/slots${query}`);
            setSlotsData(slotsRes.data || []);
            if (slotsRes.clinics?.length) setClinics(slotsRes.clinics);
            setSelectedDayIndex(0);
            setSelectedSlot(null);
        } catch {
            toast.error(TOAST.loadFailed);
        }
    };

    const selectedDay = slotsData[selectedDayIndex];
    const sessionDuration =
        clinics.find(c => (c.clinicId || '') === (selectedClinicId || ''))?.visitDuration ||
        profile?.clinics?.find(c => c.clinicId === selectedClinicId)?.visitDuration ||
        10;

    const availableSlots = useMemo(() =>
        (selectedDay?.slots || []).filter(s => !s.isBooked),
        [selectedDay]
    );

    const runLookup = async (phone, email) => {
        const phoneOk = phone && phone.length === 11;
        const emailOk = email && email.includes('@') && email.length > 5;
        if (!phoneOk && !emailOk) {
            setExistingPatient(null);
            setMatchedBy(null);
            return;
        }
        setLookupLoading(true);
        try {
            const params = new URLSearchParams();
            if (phoneOk) params.set('phone', phone);
            if (emailOk) params.set('email', email);
            const res = await api(`/api/clinic/assistant/patients/lookup?${params.toString()}`);
            if (res.success && res.exists && res.data) {
                setExistingPatient(res.data);
                setMatchedBy(res.matchedBy || 'phone');
                // Autofill empty fields once when match found
                if (!autofilledRef.current) {
                    autofilledRef.current = true;
                    const digits = String(res.data.phone || '').replace(/\D/g, '');
                    let phone11 = '';
                    if (digits.length === 11 && digits.startsWith('0')) phone11 = digits;
                    else if (digits.length === 12 && digits.startsWith('92')) phone11 = `0${digits.slice(2)}`;
                    else if (digits.length === 10) phone11 = `0${digits}`;
                    setForm((prev) => ({
                        ...prev,
                        name: prev.name.trim() ? prev.name : res.data.name || '',
                        email: prev.email.trim() ? prev.email : res.data.email || '',
                        phone: prev.phone.length === 11 ? prev.phone : phone11 || prev.phone,
                        gender: prev.gender || res.data.gender || '',
                        dateOfBirth: prev.dateOfBirth || res.data.dateOfBirth || '',
                        bloodGroup: prev.bloodGroup || res.data.bloodGroup || ''
                    }));
                }
            } else {
                setExistingPatient(null);
                setMatchedBy(null);
                autofilledRef.current = false;
            }
        } catch {
            // silent — lookup is assistive only
        } finally {
            setLookupLoading(false);
        }
    };

    useEffect(() => {
        if (lookupTimer.current) clearTimeout(lookupTimer.current);
        lookupTimer.current = setTimeout(() => {
            runLookup(form.phone, form.email);
        }, 450);
        return () => {
            if (lookupTimer.current) clearTimeout(lookupTimer.current);
        };
    }, [form.phone, form.email]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        autofilledRef.current = false;
        if (name === 'phone') {
            const numeric = value.replace(/\D/g, '');
            if (numeric.length > 0 && numeric[0] !== '0') return;
            setForm((prev) => ({ ...prev, phone: numeric.slice(0, 11) }));
            return;
        }
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const applyExistingToForm = () => {
        if (!existingPatient) return;
        setForm((prev) => ({
            ...prev,
            name: existingPatient.name || prev.name,
            email: existingPatient.email || prev.email,
            phone: (existingPatient.phone || prev.phone).replace(/\D/g, '').replace(/^92/, '0').slice(0, 11),
            gender: existingPatient.gender || prev.gender,
            dateOfBirth: existingPatient.dateOfBirth || prev.dateOfBirth,
            bloodGroup: existingPatient.bloodGroup || prev.bloodGroup
        }));
        autofilledRef.current = true;
        toast.success('Existing patient details filled');
    };

    const validateStep = () => {
        if (step === 0) {
            if (form.name.trim().length < 2) { toast.error(TOAST.enterFullName); return false; }
            if (form.phone.length !== 11) { toast.error(TOAST.enterValidPhone); return false; }
        }
        if (step === 1) {
            if (!selectedSlot || !selectedDay) { toast.error(TOAST.selectSlot); return false; }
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
                body: {
                    ...form,
                    date: selectedDay.date,
                    time: selectedSlot.time,
                    clinicId: selectedClinicId || undefined
                }
            });
            setResult(data);
            if (data.isExisting) {
                toast.success(
                    `✅ Existing patient "${data.data?.patient?.name}" found & booked at ${data.data?.appointment?.time}`,
                    { id: loadingToast, duration: 5000 }
                );
            } else {
                toast.success(getSuccessMessage(data.message, 'Walk-in appointment booked successfully!'), { id: loadingToast, duration: 4000 });
            }
            setStep(2);
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.bookingFailed), { id: loadingToast, duration: 5000 });
        } finally {
            setSubmitting(false);
        }
    };

    const resetFlow = () => {
        setForm({ name: '', phone: '', email: '', gender: '', dateOfBirth: '', bloodGroup: '' });
        setExistingPatient(null);
        setMatchedBy(null);
        autofilledRef.current = false;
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

    if (profileLoading || loading) {
        return <AssistantPageLoader label="Loading Clinic Data" />;
    }

    return (
            <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">

                {/* Header */}
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-5 h-5 text-[#7ed957]" />
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">Walk-in Desk</h1>
                    </div>
                    <p className="text-gray-400 text-sm">
                        Register patient → book fixed slot with Dr. {profile?.doctorName}
                    </p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center gap-0">
                    {STEPS.map((label, i) => (
                        <div key={label} className="flex items-center flex-1">
                            <div className="flex flex-col items-center">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                                    i < step
                                        ? 'bg-[#7ed957] text-white shadow-lg shadow-[#7ed957]/30'
                                        : i === step
                                        ? 'bg-[#38b6ff] text-white shadow-lg shadow-[#38b6ff]/30'
                                        : 'bg-gray-100 dark:bg-slate-800 text-gray-400'
                                }`}>
                                    {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                                </div>
                                <span className={`text-[9px] font-black uppercase tracking-widest mt-1.5 hidden sm:block whitespace-nowrap ${
                                    i <= step ? (i === step ? 'text-[#38b6ff]' : 'text-[#7ed957]') : 'text-gray-400'
                                }`}>
                                    {label}
                                </span>
                            </div>
                            {i < STEPS.length - 1 && (
                                <div className={`flex-1 h-0.5 mx-2 transition-all ${i < step ? 'bg-[#7ed957]' : 'bg-gray-100 dark:bg-slate-800'}`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Step Content */}
                <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 p-6 sm:p-8 shadow-sm">

                    {/* STEP 1: Patient Details */}
                    {step === 0 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-2xl bg-[#38b6ff]/10 flex items-center justify-center">
                                    <User className="w-5 h-5 text-[#38b6ff]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase">Patient Details</h2>
                                    <p className="text-xs text-gray-400">* Required fields</p>
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Full Name *</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            name="name"
                                            value={form.name}
                                            onChange={handleChange}
                                            className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                            placeholder="Patient full name"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Phone (11 digits) *</label>
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            name="phone"
                                            value={form.phone}
                                            onChange={handleChange}
                                            inputMode="numeric"
                                            className="w-full pl-11 pr-10 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                            placeholder="03XXXXXXXXX"
                                        />
                                        {lookupLoading && (
                                            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[#38b6ff]" />
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            name="email"
                                            type="email"
                                            value={form.email}
                                            onChange={handleChange}
                                            className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white"
                                            placeholder="Auto-generated if empty"
                                        />
                                    </div>
                                </div>

                                {existingPatient && (
                                    <div className="sm:col-span-2 rounded-2xl border border-[#7ed957]/40 bg-[#7ed957]/10 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-[#7ed957]/20 flex items-center justify-center shrink-0">
                                                <UserCheck className="w-5 h-5 text-[#3d8b1f]" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-black text-slate-800 dark:text-white">
                                                    Existing DocLink patient found
                                                    {matchedBy ? ` (by ${matchedBy})` : ''}
                                                </p>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                                    {existingPatient.name}
                                                    {existingPatient.phone ? ` · ${existingPatient.phone}` : ''}
                                                    {existingPatient.email ? ` · ${existingPatient.email}` : ''}
                                                </p>
                                                <p className="text-[11px] text-[#3d8b1f] font-bold mt-1">
                                                    Walk-in will link to this account (no duplicate signup).
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={applyExistingToForm}
                                            className="shrink-0 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest bg-[#7ed957] text-white hover:bg-[#6bc84a]"
                                        >
                                            Use details
                                        </button>
                                    </div>
                                )}

                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Gender</label>
                                    <select
                                        name="gender"
                                        value={form.gender}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white"
                                    >
                                        <option value="">Select gender</option>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5 flex items-center gap-1">
                                        <Droplet className="w-3 h-3" /> Blood Group
                                    </label>
                                    <select
                                        name="bloodGroup"
                                        value={form.bloodGroup}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white"
                                    >
                                        <option value="">Select blood group</option>
                                        {BLOOD_GROUPS.map(bg => (
                                            <option key={bg} value={bg}>{bg}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Date of Birth</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            name="dateOfBirth"
                                            type="date"
                                            value={form.dateOfBirth}
                                            onChange={handleChange}
                                            className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: Slot Selection */}
                    {step === 1 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 rounded-2xl bg-[#7ed957]/10 flex items-center justify-center">
                                    <LayoutGrid className="w-5 h-5 text-[#7ed957]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase">Select Fixed Slot</h2>
                                    <p className="text-xs text-[#38b6ff] font-black">{sessionDuration} min per session · Auto-computed from doctor's schedule</p>
                                </div>
                            </div>

                            {/* Clinic Picker */}
                            {clinics.length > 1 && (
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-2">Clinic Location *</label>
                                    <div className="grid sm:grid-cols-2 gap-2">
                                        {clinics.map(c => (
                                            <button
                                                key={c.clinicId}
                                                type="button"
                                                onClick={() => setSelectedClinicId(c.clinicId)}
                                                className={`p-3.5 rounded-xl border text-left transition-all ${
                                                    selectedClinicId === c.clinicId
                                                        ? 'border-[#38b6ff] bg-[#38b6ff]/8 shadow-sm'
                                                        : 'border-gray-100 dark:border-slate-800 hover:border-[#38b6ff]/50'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="font-black text-sm text-slate-800 dark:text-white">{c.clinicName}</span>
                                                </div>
                                                <p className="text-[10px] text-gray-400 mt-1">{c.city} · {c.visitDuration || 10} min/session</p>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Day Picker */}
                            <div>
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-2">Select Date</label>
                                <div className="flex gap-2 overflow-x-auto pb-2">
                                    {slotsData.slice(0, 14).map((day, idx) => {
                                        const label = formatDayLabel(day);
                                        const isSelected = idx === selectedDayIndex;
                                        const hasFree = day.availableSlotsCount > 0;
                                        return (
                                            <button
                                                key={day.date}
                                                type="button"
                                                onClick={() => { setSelectedDayIndex(idx); setSelectedSlot(null); }}
                                                className={`shrink-0 px-3 py-3 rounded-2xl border text-center min-w-[76px] transition-all ${
                                                    isSelected
                                                        ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg shadow-[#38b6ff]/20'
                                                        : hasFree
                                                        ? 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-600 dark:text-slate-300 hover:border-[#38b6ff]'
                                                        : 'bg-gray-50 dark:bg-slate-800 border-gray-100 dark:border-slate-800 text-gray-400 opacity-60'
                                                }`}
                                            >
                                                <p className="text-[9px] font-black uppercase tracking-wide">{label.weekday}</p>
                                                <p className="text-sm font-black mt-0.5">{label.date}</p>
                                                <p className={`text-[9px] font-black mt-1 ${isSelected ? 'text-white/80' : hasFree ? 'text-[#7ed957]' : 'text-gray-400'}`}>
                                                    {day.availableSlotsCount} free
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Slot Grid — Auto-computed, numbered */}
                            {availableSlots.length === 0 ? (
                                <div className="text-center py-12 bg-gray-50 dark:bg-slate-800/50 rounded-2xl">
                                    <AlertCircle className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                                    <p className="font-black text-gray-400">No available slots on this day</p>
                                    <p className="text-xs text-gray-400 mt-1">Try selecting a different date</p>
                                </div>
                            ) : (
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-2">
                                        Available Slots ({availableSlots.length} free)
                                    </label>
                                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 max-h-64 overflow-y-auto pr-1">
                                        {availableSlots.map((slot, idx) => {
                                            const isSelected = selectedSlot?.time === slot.time;
                                            return (
                                                <button
                                                    key={`${slot.time}-${slot.clinicId}`}
                                                    type="button"
                                                    onClick={() => setSelectedSlot(slot)}
                                                    className={`p-3 rounded-xl border text-center transition-all group ${
                                                        isSelected
                                                            ? 'bg-[#7ed957] text-white border-[#7ed957] shadow-lg shadow-[#7ed957]/25'
                                                            : 'bg-white dark:bg-slate-900 border-[#7ed957]/20 hover:bg-[#7ed957]/8 hover:border-[#7ed957] hover:shadow-sm'
                                                    }`}
                                                >
                                                    <p className={`text-[8px] font-black uppercase tracking-wider mb-1 ${isSelected ? 'text-white/70' : 'text-[#7ed957]'}`}>
                                                        #{idx + 1}
                                                    </p>
                                                    <Clock className={`w-3 h-3 mx-auto mb-1 ${isSelected ? 'text-white' : 'text-[#7ed957]'}`} />
                                                    <p className="font-black text-xs">{slot.displayTime}</p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Selected slot summary */}
                            {selectedSlot && (
                                <div className="flex items-center gap-3 p-4 bg-[#7ed957]/5 border border-[#7ed957]/20 rounded-2xl">
                                    <CheckCircle className="w-5 h-5 text-[#7ed957] shrink-0" />
                                    <div>
                                        <p className="font-black text-slate-800 dark:text-white text-sm">
                                            Selected: <span className="text-[#7ed957]">{selectedSlot.displayTime}</span>
                                        </p>
                                        <p className="text-xs text-gray-400">{sessionDuration} min session · {selectedSlot.clinicName || profile?.clinicName}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 3: Success */}
                    {step === 2 && result && (
                        <div className="text-center space-y-6">
                            <div className="w-20 h-20 rounded-full bg-[#7ed957]/15 border-4 border-[#7ed957]/30 flex items-center justify-center mx-auto">
                                <CheckCircle className="w-10 h-10 text-[#7ed957]" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase">Walk-in Complete!</h2>
                                <p className="text-gray-400 text-sm mt-2">{result.message}</p>
                            </div>

                            {/* Existing patient alert banner */}
                            {result.isExisting && (
                                <div className="flex items-start gap-3 p-4 bg-[#38b6ff]/8 border border-[#38b6ff]/30 rounded-2xl text-left">
                                    <div className="w-8 h-8 rounded-full bg-[#38b6ff]/15 flex items-center justify-center shrink-0 mt-0.5">
                                        <AlertCircle className="w-4 h-4 text-[#38b6ff]" />
                                    </div>
                                    <div>
                                        <p className="font-black text-[#38b6ff] text-sm uppercase tracking-wide">Existing Patient Found</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            <span className="font-bold text-slate-700 dark:text-slate-200">{result.data?.patient?.name}</span> already has a DocLink account.
                                            Their appointment has been booked and linked to their existing profile.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="bg-gray-50 dark:bg-slate-800 rounded-2xl p-5 text-left space-y-3">
                                {[
                                    ['Patient', result.data?.patient?.name],
                                    ['Phone', result.data?.patient?.phone],
                                    ['Appointment Slot', `${result.data?.appointment?.time} · ${result.data?.appointment?.clinicName}`],
                                    ['Session Duration', `${result.data?.appointment?.duration} min`],
                                    ...(result.data?.patient?.tempPassword ? [['Temp Password', result.data.patient.tempPassword]] : []),
                                ].map(([k, v]) => v ? (
                                    <div key={k} className="flex items-center justify-between">
                                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">{k}</span>
                                        <span className="font-black text-slate-700 dark:text-slate-200 text-sm">{v}</span>
                                    </div>
                                ) : null)}
                            </div>

                            {/* NOTE: WhatsApp button intentionally removed as per requirements */}
                        </div>
                    )}
                </div>

                {/* Navigation Buttons */}
                <div className="flex gap-3">
                    {step > 0 && step < 2 && (
                        <button
                            onClick={() => setStep(s => s - 1)}
                            className="flex items-center gap-2 px-6 py-4 rounded-2xl border border-gray-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-gray-500 hover:border-gray-400 transition-all"
                        >
                            <ChevronLeft className="w-4 h-4" /> Back
                        </button>
                    )}
                    {step === 0 && (
                        <button
                            onClick={nextStep}
                            className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-lg shadow-[#38b6ff]/20 transition-all"
                        >
                            Next: Select Slot <ChevronRight className="w-4 h-4" />
                        </button>
                    )}
                    {step === 1 && (
                        <button
                            onClick={handleSubmit}
                            disabled={submitting || !selectedSlot}
                            className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black rounded-2xl uppercase tracking-widest text-xs disabled:opacity-50 shadow-lg shadow-[#7ed957]/20 transition-all"
                        >
                            {submitting
                                ? <><Loader2 className="w-4 h-4 animate-spin" /> Booking...</>
                                : <><CheckCircle className="w-4 h-4" /> Confirm Walk-in</>
                            }
                        </button>
                    )}
                    {step === 2 && (
                        <>
                            <button
                                onClick={resetFlow}
                                className="flex-1 py-4 bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-lg shadow-[#7ed957]/20 transition-all"
                            >
                                New Walk-in
                            </button>
                            <button
                                onClick={() => navigate('/assistant/appointments')}
                                className="flex-1 flex items-center justify-center gap-2 py-4 border border-gray-200 dark:border-slate-700 font-black rounded-2xl uppercase tracking-widest text-xs text-gray-500 hover:border-[#38b6ff] hover:text-[#38b6ff] transition-all"
                            >
                                View Appointments <ArrowRight className="w-4 h-4" />
                            </button>
                        </>
                    )}
                </div>
            </div>
    );
};

export default AssistantWalkIn;
