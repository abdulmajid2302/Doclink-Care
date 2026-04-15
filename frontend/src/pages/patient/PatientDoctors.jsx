import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { Search, Navigation, ChevronDown, ArrowLeft, Sparkles } from "lucide-react";
import PatientNavbar from "../../components/patient/PatientNavbar";
import DoctorDiscovery from "../../components/patient/dashboard/DoctorDiscovery";
import BookingModal from "../../components/patient/BookingModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AIRecordModal from "../../components/patient/AIRecordModal";
import AppointmentReceipt from "../../components/patient/AppointmentReceipt";
import Footer from "../../components/common/Footer";
import toast from "react-hot-toast";

const getSimplifiedName = (medicalName) => {
    if (!medicalName) return "";
    const name = medicalName.toLowerCase();
    const mapping = {
        'all specialties': 'Show All Doctors',
        'dermatology': 'Skin Doctor', 'dermatologist': 'Skin Doctor',
        'cardiology': 'Heart Specialist', 'cardiologist': 'Heart Specialist',
        'gynecology': 'Lady Doctor (Women health)', 'gynecologist': 'Lady Doctor (Women health)',
        'ent specialist': 'Ear, Nose & Throat', 'otolaryngology': 'Ear, Nose & Throat',
        'psychiatry': 'Mental Health / Mind', 'psychiatrist': 'Mental Health / Mind',
        'neurology': 'Brain & Nerves', 'neurologist': 'Brain & Nerves',
        'gastroenterology': 'Stomach & Digestion', 'gastroenterologist': 'Stomach & Digestion',
        'pediatrics': 'Child Specialist', 'pediatrician': 'Child Specialist',
        'general physician': 'General Checkup', 'surgeon': 'Surgery Specialist',
        'orthopedic': 'Bone & Joint Doctor', 'orthopedist': 'Bone & Joint Doctor',
        'dentist': 'Teeth Specialist', 'dentistry': 'Teeth Specialist',
        'ophthalmology': 'Eye Specialist', 'ophthalmologist': 'Eye Specialist',
        'urology': 'Kidney & Urine', 'urologist': 'Kidney & Urine',
    };
    return mapping[name] || medicalName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
};

const PatientDoctors = () => {
    const navigate = useNavigate();
    const specialtyRef = useRef(null);

    const patientData = (() => { try { return JSON.parse(localStorage.getItem('patientData')); } catch { return null; } })();
    const isLoggedIn = patientData?.isAuthenticated === true;

    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSpecialty, setSelectedSpecialty] = useState("all");
    const [showNearbyOnly, setShowNearbyOnly] = useState(false);
    const [userCoords, setUserCoords] = useState(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isSpecialtyOpen, setIsSpecialtyOpen] = useState(false);
    const [showBookingModal, setShowBookingModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [profileDoctor, setProfileDoctor] = useState(null);
    const [showAIModal, setShowAIModal] = useState(false);
    const [autoReceiptAppointment, setAutoReceiptAppointment] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);

    const specialties = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];

    useEffect(() => {
        fetchDoctors();
        const handleClickOutside = (e) => {
            if (specialtyRef.current && !specialtyRef.current.contains(e.target)) setIsSpecialtyOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchDoctors = async () => {
        try {
            setLoading(true);
            const res = await api('/api/doctor/approved');
            if (res.success && res.data) {
                setDoctors(res.data.map(d => ({
                    ...d,
                    id: d._id,
                    fees: d.consultationFee || 0,
                    specialty: d.specialization,
                    rating: d.rating || 4.9,
                    experience: d.experience || 0,
                    city: d.city || 'Private Clinic',
                    location: d.address || d.clinicName || 'Clinical Center',
                    availableToday: true,
                    nextSlot: 'Today, 4:00 PM',
                })));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleViewProfile = async (doc) => {
        const doctorId = typeof doc === 'object' ? (doc.id || doc._id) : doc;
        try {
            setProfileLoading(true);
            const res = await api(`/api/doctor/${doctorId}`);
            setProfileDoctor(res.success && res.data ? res.data : doc);
            setShowProfileModal(true);
        } catch {
            setProfileDoctor(doc);
            setShowProfileModal(true);
        } finally {
            setProfileLoading(false);
        }
    };

    const handleBookAppointment = async (doctorOrId) => {
        if (!isLoggedIn) { toast.error('Please login to book'); navigate('/patient/login'); return; }
        const doctorId = typeof doctorOrId === 'object' ? (doctorOrId.id || doctorOrId._id) : doctorOrId;
        const cached = typeof doctorOrId === 'object' ? doctorOrId : doctors.find(d => (d.id || d._id) === doctorId);
        setSelectedDoctor(cached || null);
        setShowBookingModal(true);
        try { const res = await api(`/api/doctor/${doctorId}`); if (res.success) setSelectedDoctor(res.data); } catch { }
    };

    const handleConfirmBooking = async (details) => {
        if (!selectedDoctor) return;
        try {
            await api('/api/patient/appointments/book', {
                method: 'POST',
                body: JSON.stringify({
                    doctorId: selectedDoctor._id || selectedDoctor.id,
                    doctorName: selectedDoctor.name,
                    specialization: selectedDoctor.specialty,
                    consultationFee: selectedDoctor.consultationFee || 0,
                    preferredDate: details.preferredDate || null,
                    preferredTime: details.preferredTime || selectedDoctor.nextSlot,
                }),
            });
            toast.success('Appointment requested!');
            setShowBookingModal(false);
        } catch (err) { toast.error(err.message); throw err; }
    };

    const handleLocationClick = () => {
        if (showNearbyOnly) { setShowNearbyOnly(false); return; }
        if (!navigator.geolocation) { toast.error("Geolocation not supported"); return; }
        const id = toast.loading("Locating...");
        navigator.geolocation.getCurrentPosition(
            (pos) => { setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setShowNearbyOnly(true); toast.dismiss(id); toast.success("Nearby Experts Found"); },
            () => { toast.dismiss(id); toast.error("Location denied"); },
            { enableHighAccuracy: true }
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans flex flex-col">
            {/* NAVBAR */}
            <PatientNavbar
                isLoggedIn={isLoggedIn}
                patientName={patientData?.name}
                profileImage={patientData?.profileImage}
                onLogout={() => { localStorage.removeItem('patientData'); navigate('/patient/login'); }}
            />

            {/* STICKY SEARCH HEADER */}
            <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-16 z-30 shadow-sm">
                <div className="max-w-[1920px] mx-auto px-4 md:px-8 py-3 md:py-4">

                    {/* Page Title Row */}
                    <div className="flex items-center justify-between mb-3 md:mb-4">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => navigate('/patient')}
                                className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-[#38b6ff] transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <div>
                                <h1 className="text-base md:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                                    Find a <span className="text-[#38b6ff]">Doctor</span>
                                </h1>
                                <p className="text-[8px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                    {loading ? 'Loading...' : `${doctors.length} Verified Specialists`}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowAIModal(true)}
                            className="flex items-center gap-2 bg-[#38b6ff]/10 text-[#38b6ff] px-4 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest border border-[#38b6ff]/20 hover:bg-[#38b6ff] hover:text-white transition-all"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            AI Match
                        </button>
                    </div>

                    {/* Search + Filter Row */}
                    <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-3 relative">
                        <div className="flex-1 w-full relative group">
                            <div className="flex items-center bg-white dark:bg-slate-900 rounded-xl md:rounded-[1.5rem] shadow-lg hover:shadow-xl p-0.5 md:p-1.5 focus-within:ring-2 focus-within:ring-[#38b6ff]/20 transition-all border border-slate-300 dark:border-slate-800">
                                <div className="flex-1 flex items-center px-3 md:px-4">
                                    <Search className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-300 group-focus-within:text-[#38b6ff]" />
                                    <input
                                        type="text"
                                        placeholder="Search by name, specialty, or city..."
                                        className="w-full pl-2 md:pl-3 pr-2 py-2 md:py-3 bg-transparent outline-none text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200"
                                        value={searchTerm}
                                        onFocus={() => setShowSuggestions(true)}
                                        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <div className="relative flex items-center min-w-[110px] md:min-w-[180px]" ref={specialtyRef}>
                                    <button
                                        onClick={() => setIsSpecialtyOpen(!isSpecialtyOpen)}
                                        className="w-full flex items-center justify-between px-3 md:px-5 py-2 md:py-3 text-[8px] md:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] border-l border-slate-100 dark:border-slate-800 transition-colors"
                                    >
                                        <span className="truncate">{selectedSpecialty === 'all' ? 'Category' : getSimplifiedName(selectedSpecialty)}</span>
                                        <ChevronDown className={`w-4 h-4 ml-2 transition-transform ${isSpecialtyOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isSpecialtyOpen && (
                                        <div className="absolute top-full right-0 mt-3 w-64 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 py-3 z-[70]">
                                            <div className="max-h-[300px] overflow-y-auto">
                                                {specialties.map((s) => (
                                                    <button key={s} onClick={() => { setSelectedSpecialty(s === 'All Specialties' ? 'all' : s.toLowerCase()); setIsSpecialtyOpen(false); }}
                                                        className={`w-full text-left px-6 py-3 text-[12px] font-semibold transition-all ${(selectedSpecialty === 'all' && s === 'All Specialties') || selectedSpecialty === s.toLowerCase() ? 'text-[#38b6ff] bg-[#38b6ff]/5' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                                    >
                                                        {getSimplifiedName(s)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Suggestions Dropdown */}
                            {showSuggestions && searchTerm.length >= 2 && (
                                <div className="absolute top-full left-0 right-0 mt-3 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-[60]">
                                    <div className="p-2 max-h-[300px] overflow-y-auto">
                                        {doctors.filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase())).slice(0, 8).map((doc, idx) => (
                                            <button key={idx} onMouseDown={() => { setSearchTerm(doc.name); setShowSuggestions(false); handleViewProfile(doc); }}
                                                className="w-full flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-left">
                                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Dr. {doc.name.replace(/^Dr\.\s*/i, '')}</span>
                                                <Search className="w-3.5 h-3.5 text-slate-300" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button onClick={handleLocationClick} className={`w-full md:w-auto flex items-center justify-center gap-2 px-5 h-[40px] md:h-[54px] rounded-xl md:rounded-2xl font-black text-[8px] md:text-[10px] uppercase tracking-widest transition-all shadow-md border-b-4 ${showNearbyOnly ? 'bg-[#38b6ff] text-white border-[#21a6f0]' : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800'}`}>
                            <Navigation className={`w-3.5 h-3.5 md:w-4 md:h-4 ${showNearbyOnly ? 'animate-pulse' : ''}`} />
                            <span>{showNearbyOnly ? 'Reset' : 'Near Me'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <main className="w-full max-w-[1920px] mx-auto px-4 md:px-8 py-8 md:py-12 flex-1">
                <DoctorDiscovery
                    doctors={doctors}
                    loading={loading}
                    onBookAppointment={handleBookAppointment}
                    onShowAIModal={() => setShowAIModal(true)}
                    onViewProfile={handleViewProfile}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    selectedSpecialty={selectedSpecialty}
                    setSelectedSpecialty={setSelectedSpecialty}
                    showNearbyOnly={showNearbyOnly}
                    setShowNearbyOnly={setShowNearbyOnly}
                    userCoords={userCoords}
                    setUserCoords={setUserCoords}
                />
            </main>

            <Footer role="patient" />

            {/* MODALS */}
            <BookingModal isOpen={showBookingModal} onClose={() => setShowBookingModal(false)} onConfirm={handleConfirmBooking} doctor={selectedDoctor} />
            <DoctorPublicProfile
                isOpen={showProfileModal}
                onClose={() => setShowProfileModal(false)}
                doctor={profileDoctor}
                loading={profileLoading}
                onBook={() => { if (profileDoctor) { setShowProfileModal(false); handleBookAppointment(profileDoctor.id || profileDoctor._id); } }}
            />
            <AIRecordModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} onBookDoctor={(doc) => { setShowAIModal(false); handleBookAppointment(doc); }} />
            <AppointmentReceipt isOpen={!!autoReceiptAppointment} onClose={() => setAutoReceiptAppointment(null)} appointment={autoReceiptAppointment} />
        </div>
    );
};

export default PatientDoctors;
