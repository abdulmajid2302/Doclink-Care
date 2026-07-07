import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { Search, Navigation, ChevronDown, ArrowLeft, ChevronRight, Sparkles } from "lucide-react";
import PatientNavbar from "../../components/patient/PatientNavbar";
import DoctorDiscovery from "../../components/patient/dashboard/DoctorDiscovery";
import BookingModal from "../../components/patient/BookingModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AIRecordModal from "../../components/patient/AIRecordModal";
import AppointmentReceipt from "../../components/patient/AppointmentReceipt";
import Footer from "../../components/common/Footer";
import toast from "react-hot-toast";
import { useTranslation } from "../../contexts/TranslationContext";
import { resolveUserLocation, saveLocation, getCityCoords } from "../../utils/locationUtils";
import { matchPakistaniCity } from "../../utils/pakistaniCities";
import { doctorMatchesSearch, isLikelySpecialtySearch, getMatchingSpecialtyLabel } from "../../utils/doctorSearch";

const specialtyDict = {
    ur: {
        'cardiologist': 'دل کا ڈاکٹر',
        'dermatologist': 'جلد کا ڈاکٹر',
        'neurologist': 'دماغ اور اعصاب کا ماہر',
        'pediatrician': 'بچوں کا ڈاکٹر',
        'physician': 'فزیشن',
        'surgeon': 'سرجن',
        'dentist': 'ڈینٹسٹ',
        'orthopedic': 'ہڈیوں کا ڈاکٹر',
        'psychiatrist': 'ماہر نفسیات',
        'gynecologist': 'خواتین کا ڈاکٹر',
        'ent specialist': 'ناک، کان، گلا کا ڈاکٹر',
        'eye specialist': 'آنکھوں کا ڈاکٹر',
        'urologist': 'گردہ و مثانہ کا ماہر',
    },
    sd: {
        'cardiologist': 'دل جو ڊاڪٽر',
        'dermatologist': 'کل جو ڊاڪٽر',
        'neurologist': 'دماغ ۽ مشڪن جو ماهر',
        'pediatrician': 'ٻارن جو ڊاڪٽر',
        'physician': 'فزيشن',
        'surgeon': 'سرجن',
        'dentist': 'ڏندن جو ڊاڪٽر',
        'orthopedic': 'هڏن جو ڊاڪٽر',
        'psychiatrist': 'نفسيات جو ماهر',
        'gynecologist': 'عورتن جو ڊاڪٽر',
        'ent specialist': 'نڪ، ڪن، ڳلي جو ڊاڪٽر',
        'eye specialist': 'اکين جو ڊاڪٽر',
        'urologist': 'گردي ۽ مثاني جو ماهر',
    }
};

const translations = {
    en: {
        findDoctor: "Find a",
        doctor: "Doctor",
        loading: "Loading...",
        verifiedSpecialists: "Verified Specialists",
        aiMatch: "AI Match",
        searchPlaceholder: "Search by name, specialty, or city...",
        category: "Category",
        reset: "Reset",
        nearMe: "Near Me",
        locating: "Locating...",
        nearbyFound: "Nearby Experts Found",
        locationDenied: "Location denied",
        geoNotSupported: "Geolocation not supported",
        pleaseLogin: "Please login to book",
        appointmentRequested: "Appointment requested!",
        noResults: "No matching doctors found",
        noDoctorsForSpecialty: "No doctors found for \"{specialty}\"",
        mapping: {
            'all specialties': 'Show All Doctors',
            'specialties': 'All Specialties',
            'dermatology': 'Skin Doctor', 'dermatologist': 'Skin Doctor',
            'cardiology': 'Heart Specialist', 'cardiologist': 'Heart Specialist',
            'gynecology': 'Lady Doctor (Women health)', 'gynecologist': 'Lady Doctor (Women health)',
            'ent specialist': 'Ear, Nose & Throat', 'otolaryngology': 'Ear, Nose & Throat',
            'psychiatry': 'Mental Health / Mind', 'psychiatrist': 'Mental Health / Mind',
            'neurology': 'Brain & Nerves', 'neurologist': 'Brain & Nerves',
            'gastroenterology': 'Stomach & Digestion', 'gastroenterologist': 'Stomach & Digestion',
            'pediatrics': 'Child Specialist', 'pediatrician': 'Child Specialist',
            'general checkup': 'General Checkup', 'surgery specialist': 'Surgery Specialist',
            'orthopedic': 'Bone & Joint Doctor', 'orthopedist': 'Bone & Joint Doctor',
            'dentist': 'Teeth Specialist', 'dentistry': 'Teeth Specialist',
            'eye specialist': 'Eye Specialist', 'ophthalmology': 'Eye Specialist',
            'kidney & urine': 'Kidney & Urine', 'urology': 'Kidney & Urine',
        }
    },
    ur: {
        findDoctor: "ڈاکٹر تلاش کریں",
        doctor: "ڈاکٹر",
        loading: "لوڈ ہو رہا ہے...",
        verifiedSpecialists: "تصدیق شدہ ڈاکٹرز",
        aiMatch: "اے آئی (AI) تجویز",
        searchPlaceholder: "نام، شہر، یا بیماری کے لحاظ سے تلاش کریں...",
        category: "زمرہ",
        reset: "صاف کریں",
        nearMe: "میرے قریب",
        locating: "لوڈ ہو رہا ہے...",
        nearbyFound: "قریبی ڈاکٹرز مل گئے",
        locationDenied: "مقام نہیں مل سکا",
        geoNotSupported: "لوکیشن سہولت دستیاب نہیں",
        pleaseLogin: "بکنگ کے لیے لاگ ان کریں",
        appointmentRequested: "درخواست بھیج دی گئی ہے!",
        noResults: "کوئی ڈاکٹر نہیں ملا",
        noDoctorsForSpecialty: "\"{specialty}\" کے لیے کوئی ڈاکٹر نہیں ملا",
        dr: "ڈاکٹر",
        pkr: "روپے",
        mapping: {
            'all specialties': 'تمام شعبہ جات',
            'specialties': 'تمام شعبہ جات',
            'dermatology': 'جلد کا ڈاکٹر', 'dermatologist': 'جلد کا ڈاکٹر',
            'cardiology': 'دل کا ڈاکٹر', 'cardiologist': 'دل کا ڈاکٹر',
            'gynecology': 'خواتین کا ڈاکٹر', 'gynecologist': 'خواتین کا ڈاکٹر',
            'ent specialist': 'ناک، کان، گلا کا ماہر', 'otolaryngology': 'ناک، کان، گلا کا ماہر',
            'psychiatry': 'دماغی صحت / ماہر نفسیات', 'psychiatrist': 'دماغی صحت / ماہر نفسیات',
            'neurology': 'دماغ اور اعصاب', 'neurologist': 'دماغ اور اعصاب',
            'gastroenterology': 'معدہ اور جگر', 'gastroenterologist': 'معدہ اور جگر',
            'pediatrics': 'بچوں کا ڈاکٹر', 'pediatrician': 'بچوں کا ڈاکٹر',
            'general checkup': 'جنرل فزیشن', 'surgery specialist': 'سرجن',
            'orthopedic': 'ہڈیوں کا ماہر', 'orthopedist': 'ہڈیوں کا ماہر',
            'dentist': 'دانتوں کا ڈاکٹر', 'dentistry': 'دانتوں کا ڈاکٹر',
            'eye specialist': 'آنکھوں کا ڈاکٹر', 'ophthalmology': 'آنکھوں کا ڈاکٹر',
            'kidney & urine': 'گردہ و مثانہ', 'urology': 'گردہ و مثانہ',
        }
    },
    sd: {
        findDoctor: "ڊاڪٽر ڳوليون",
        doctor: "ڊاڪٽر",
        loading: "لوڊ ٿي رهيو آهي...",
        verifiedSpecialists: "تصديق ٿيل ڊاڪٽر",
        aiMatch: "AI تجويز",
        searchPlaceholder: "نالو، شهر، يا بيماري جي لحاظ سان ڳوليو...",
        category: "زمرو",
        reset: "صاف ڪريو",
        nearMe: "منهنجي ويجهو",
        locating: "لوڊ ٿي رهيو آهي...",
        nearbyFound: "ويجهي ڊاڪٽر ملي ويا",
        locationDenied: "مقام نه ملي سگهيو",
        geoNotSupported: "لوڪيشن سهولت دستياب ناهي",
        pleaseLogin: "بڪنگ لاءِ لاگ ان ڪريو",
        appointmentRequested: "درخواست موڪلي وئي آهي!",
        noResults: "ڪو به ڊاڪٽر نه مليو",
        noDoctorsForSpecialty: "\"{specialty}\" لاءِ ڪو به ڊاڪٽر نه مليو",
        dr: "ڊاڪٽر",
        pkr: "روپيه",
        mapping: {
            'all specialties': 'تمام شعبا',
            'specialties': 'تمام شعبا',
            'dermatology': 'کل جو ڊاڪٽر', 'dermatologist': 'کل جو ڊاڪٽر',
            'cardiology': 'دل جو ڊاڪٽر', 'cardiologist': 'دل جو ڊاڪٽر',
            'gynecology': 'عورتن جو ڊاڪٽر', 'gynecologist': 'عورتن جو ڊاڪٽر',
            'ent specialist': 'نڪ، ڪن، ڳلي جو ماهر', 'otolaryngology': 'نڪ، ڪن، ڳلي جو ماهر',
            'psychiatry': 'نفسيات جو ماهر', 'psychiatrist': 'نفسيات جو ماهر',
            'neurology': 'دماغ ۽ مشڪون', 'neurologist': 'دماغ ۽ مشڪون',
            'gastroenterology': 'معدي ۽ جگر جو ماهر', 'gastroenterologist': 'معدي ۽ جگر جو ماهر',
            'pediatrics': 'ٻارن جو ڊاڪٽر', 'pediatrician': 'ٻارن جو ڊاڪٽر',
            'general checkup': 'جنرل فزيشن', 'surgery specialist': 'سرجن',
            'orthopedic': 'هڏن جو ماهر', 'orthopedist': 'هڏن جو ماهر',
            'dentist': 'ڏندن جو ڊاڪٽر', 'dentistry': 'ڏندن جو ڊاڪٽر',
            'eye specialist': 'اکين جو ڊاڪٽر', 'ophthalmology': 'اکين جو ڊاڪٽر',
            'kidney & urine': 'گردي ۽ مثاني جو ماهر', 'urology': 'گردي ۽ مثاني جو ماهر',
        }
    }
};

const PatientDoctors = () => {
    const navigate = useNavigate();
    const specialtyRef = useRef(null);
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const isLocal = isRTL;
    const isUrdu = activeLang === 'ur';
    const t = translations[activeLang];

    const getSimplifiedName = (medicalName) => {
        if (!medicalName) return "";
        const name = medicalName.toLowerCase().trim();
        return t.mapping[name] || medicalName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    };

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
    const [userCity, setUserCity] = useState(null);
    const [locationStatus, setLocationStatus] = useState('idle'); // idle | detecting | found | fallback
    const [hasConfirmedLocation, setHasConfirmedLocation] = useState(false);

    const applyLocationResult = (result) => {
        if (!result?.city) return;

        setUserCoords({ lat: result.lat, lng: result.lng });
        setUserCity(result.city);

        const isTrustedLocation = result.status === 'found' && result.source !== 'blocked';
        setLocationStatus(isTrustedLocation ? 'found' : 'fallback');
        setHasConfirmedLocation(
            isTrustedLocation && (result.source === 'gps' || result.source === 'cache')
        );
    };

    const refreshLocation = async (forceGps = false) => {
        setLocationStatus('detecting');
        const profileCity = patientData?.city || patientData?.location || userCity || '';
        const result = await resolveUserLocation({ profileCity, forceGps });
        applyLocationResult(result);
        return result;
    };

    const openAIModal = async () => {
        setShowAIModal(true);
        if (!hasConfirmedLocation || !userCity || locationStatus === 'fallback') {
            await refreshLocation(!hasConfirmedLocation);
        }
    };

    const confirmLocation = (city) => {
        const matched = matchPakistaniCity(city) || city;
        const coords = getCityCoords(matched);
        setUserCity(matched);
        setUserCoords(coords);
        setLocationStatus('found');
        setHasConfirmedLocation(true);
        saveLocation({ ...coords, city: matched });
    };

    const specialtiesList = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];

    useEffect(() => {
        fetchDoctors();

        let cancelled = false;
        (async () => {
            const profileCity = patientData?.city || patientData?.location || '';
            setLocationStatus('detecting');
            const result = await resolveUserLocation({ profileCity });
            if (!cancelled) applyLocationResult(result);
        })();

        const handleClickOutside = (e) => {
            if (specialtyRef.current && !specialtyRef.current.contains(e.target)) setIsSpecialtyOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            cancelled = true;
            document.removeEventListener("mousedown", handleClickOutside);
        };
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
        if (!isLoggedIn) { toast.error(t.pleaseLogin); navigate('/patient/login'); return; }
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
            toast.success(t.appointmentRequested);
            setShowBookingModal(false);
        } catch (err) { toast.error(err.message); throw err; }
    };

    const handleLocationClick = async () => {
        if (showNearbyOnly) {
            setShowNearbyOnly(false);
            return;
        }

        const id = toast.loading(t.locating);
        const result = await refreshLocation(true);
        toast.dismiss(id);
        setShowNearbyOnly(true);

        if (result.source === 'gps' || result.source === 'cache') {
            toast.success(t.nearbyFound);
        } else {
            toast.success(`Showing doctors near ${result.city}`);
        }
    };

    return (
        <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 font-sans flex flex-col ${isLocal ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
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
                    <div className={`flex items-center justify-between mb-3 md:mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <button
                                onClick={() => navigate('/patient')}
                                className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-[#38b6ff] transition-colors"
                            >
                                {isRTL ? <ChevronRight className="w-5 h-5" /> : <ArrowLeft className="w-4 h-4" />}
                            </button>
                            <div className={isRTL ? 'text-right' : 'text-left'}>
                                <h1 className={`text-base md:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none ${isRTL ? 'text-[22px]' : ''}`}>
                                    {isRTL ? <><span className="text-[#38b6ff]">{t.doctor}</span> {t.findDoctor}</> : <>{t.findDoctor} <span className="text-[#38b6ff]">{t.doctor}</span></>}
                                </h1>
                                <p className="text-[8px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                    {loading ? t.loading : `${doctors.length} ${t.verifiedSpecialists}`}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={openAIModal}
                            className="flex items-center gap-2 bg-[#38b6ff]/10 text-[#38b6ff] px-4 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest border border-[#38b6ff]/20 hover:bg-[#38b6ff] hover:text-white transition-all"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            {t.aiMatch}
                        </button>
                    </div>

                    {/* Search + Filter Row */}
                    <div className={`max-w-4xl mx-auto flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-3 relative ${isRTL ? 'md:flex-row-reverse' : ''}`}>
                        <div className="flex-1 w-full relative group">
                            <div className={`flex items-center bg-white dark:bg-slate-900 rounded-xl md:rounded-[1.5rem] shadow-lg hover:shadow-xl p-0.5 md:p-1.5 focus-within:ring-2 focus-within:ring-[#38b6ff]/20 transition-all border border-slate-300 dark:border-slate-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className={`flex-1 flex items-center px-3 md:px-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <Search className={`w-3.5 h-3.5 md:w-4 md:h-4 text-slate-300 group-focus-within:text-[#38b6ff] ${isRTL ? 'ml-2' : ''}`} />
                                    <input
                                        type="text"
                                        placeholder={t.searchPlaceholder}
                                        className={`w-full ${isRTL ? 'pl-2 text-right' : 'pl-2 md:pl-3 pr-2'} py-2 md:py-3 bg-transparent outline-none text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200`}
                                        value={searchTerm}
                                        onFocus={() => setShowSuggestions(true)}
                                        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <div className="relative flex items-center min-w-[110px] md:min-w-[180px]" ref={specialtyRef}>
                                    <button
                                        onClick={() => setIsSpecialtyOpen(!isSpecialtyOpen)}
                                        className={`w-full flex items-center justify-between px-3 md:px-5 py-2 md:py-3 text-[8px] md:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] ${isRTL ? 'border-r' : 'border-l'} border-slate-100 dark:border-slate-800 transition-colors`}
                                    >
                                        <ChevronDown className={`w-4 h-4 ${isRTL ? 'mr-2 rotate-0' : 'ml-2'} transition-transform ${isSpecialtyOpen ? 'rotate-180' : ''}`} />
                                        <span className="truncate">{selectedSpecialty === 'all' ? t.category : getSimplifiedName(selectedSpecialty)}</span>
                                    </button>
                                    {isSpecialtyOpen && (
                                        <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-3 w-64 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 py-3 z-[70]`}>
                                            <div className="max-h-[300px] overflow-y-auto">
                                                {specialtiesList.map((s) => (
                                                    <button key={s} onClick={() => { setSelectedSpecialty(s === 'All Specialties' ? 'all' : s.toLowerCase()); setIsSpecialtyOpen(false); }}
                                                        className={`w-full text-left px-6 py-3 text-[12px] font-semibold transition-all ${(selectedSpecialty === 'all' && s === 'All Specialties') || selectedSpecialty === s.toLowerCase() ? 'text-[#38b6ff] bg-[#38b6ff]/5' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'} ${isRTL ? 'text-right' : ''}`}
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
                                <div className={`absolute top-full left-0 right-0 mt-3 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-[60]`}>
                                    <div className="p-2 max-h-[300px] overflow-y-auto">
                                        {(() => {
                                            const query = searchTerm.trim();
                                            const knownSpecialties = [...new Set(doctors.map(d => d.specialty || d.specialization).filter(Boolean))];
                                            const results = doctors
                                                .filter(d => doctorMatchesSearch(d, query).match)
                                                .slice(0, 8);

                                            if (results.length === 0) {
                                                const specialtyLabel = isLikelySpecialtySearch(query, knownSpecialties)
                                                    ? getMatchingSpecialtyLabel(query, knownSpecialties)
                                                    : null;
                                                return (
                                                    <div className="px-6 py-8 text-center text-slate-400 font-bold text-xs">
                                                        {specialtyLabel
                                                            ? t.noDoctorsForSpecialty.replace('{specialty}', specialtyLabel)
                                                            : t.noResults}
                                                    </div>
                                                );
                                            }

                                            return results.map((doc, idx) => (
                                                <button
                                                    key={doc._id || idx}
                                                    onMouseDown={() => { setSearchTerm(query); setShowSuggestions(false); }}
                                                    className={`w-full flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-left ${isRTL ? 'flex-row-reverse text-right' : ''}`}
                                                >
                                                    <div>
                                                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200 block">
                                                            {isUrdu ? '' : 'Dr.'} {doc.name.replace(/^Dr\.\s*/i, '')} {isUrdu ? 'ڈاکٹر' : ''}
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                            {doc.specialty || doc.specialization}
                                                        </span>
                                                    </div>
                                                    <Search className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                                </button>
                                            ));
                                        })()}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button onClick={handleLocationClick} className={`w-full md:w-auto flex items-center justify-center gap-2 px-5 h-[40px] md:h-[54px] rounded-xl md:rounded-2xl font-black text-[8px] md:text-[10px] uppercase tracking-widest transition-all shadow-md border-b-4 ${showNearbyOnly ? 'bg-[#38b6ff] text-white border-[#21a6f0]' : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <Navigation className={`w-3.5 h-3.5 md:w-4 md:h-4 ${showNearbyOnly ? 'animate-pulse' : ''}`} />
                            <span>{showNearbyOnly ? t.reset : t.nearMe}</span>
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
                    onShowAIModal={openAIModal}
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
            <AIRecordModal 
                isOpen={showAIModal} 
                onClose={() => setShowAIModal(false)} 
                onBookDoctor={(doc) => { setShowAIModal(false); handleBookAppointment(doc); }} 
                t={t}
                isRTL={isRTL}
                userCity={userCity}
                locationStatus={locationStatus}
                hasConfirmedLocation={hasConfirmedLocation}
                confirmLocation={confirmLocation}
                onRequestLocation={refreshLocation}
            />
            <AppointmentReceipt isOpen={!!autoReceiptAppointment} onClose={() => setAutoReceiptAppointment(null)} appointment={autoReceiptAppointment} />
        </div>
    );
};

export default PatientDoctors;
