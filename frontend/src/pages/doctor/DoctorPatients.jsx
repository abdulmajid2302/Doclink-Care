
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import {
    Search,
    User,
    Calendar,
    Phone,
    Mail,
    ChevronRight,
    History,
    FileText,
    Download,
    Filter,
    ArrowLeft,
    ClipboardList,
    Droplet,
    Clock,
    Printer,
    HeartPulse
} from 'lucide-react';
import api from '../../utils/api';
import Skeleton from '../../components/common/Skeleton';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        title: "MY PATIENTS",
        subtitle: "Patient Registry & History",
        searchPlaceholder: "Search by name, email or phone...",
        filter: "Filter",
        noPatientsTitle: "No Patients Found",
        noPatientsDesc: "We couldn't find any completed patient records matched with your profile.",
        backToRegistry: "Back to Registry",
        id: "ID",
        totalVisits: "Total Visits",
        verifiedProfile: "Verified Patient Profile",
        bloodGroup: "Blood Group",
        genderAge: "Gender / Age",
        phone: "Phone Number",
        email: "Email Address",
        medicalHistory: "Medical Sessions History",
        totalRecords: "Total Records",
        clinicalConsultation: "Clinical Consultation",
        viewDetailedPDF: "View Detailed PDF",
        directPrint: "Direct Print",
        completed: "Completed",
        na: "N/A",
        passport: "Health Passport",
        height: "Height",
        weight: "Weight",
        conditions: "Conditions",
        noConditions: "None reported",
        allergies: "Allergies",
        noAllergies: "None reported",
        medicines: "Daily Medicines",
        noMedicines: "None"
    },
    ur: {
        title: "میرے مریض",
        subtitle: "مریضوں کی رجسٹری اور تاریخ",
        searchPlaceholder: "نام، ای میل یا فون سے تلاش کریں...",
        filter: "فلٹر",
        noPatientsTitle: "کوئی مریض نہیں ملا",
        noPatientsDesc: "ہمیں آپ کے پروفائل سے مماثل کوئی مکمل مریض کا ریکارڈ نہیں ملا۔",
        backToRegistry: "رجسٹری پر واپس جائیں",
        id: "آئی ڈی",
        totalVisits: "کل دورے",
        verifiedProfile: "تصدیق شدہ مریض کی پروفائل",
        bloodGroup: "خون کا گروپ",
        genderAge: "صنف / عمر",
        phone: "فون نمبر",
        email: "ای میل ایڈریس",
        medicalHistory: "طبی سیشن کی تاریخ",
        totalRecords: "کل ریکارڈز",
        clinicalConsultation: "کلینیکل مشاورت",
        viewDetailedPDF: "تفصیلی پی ڈی ایف دیکھیں",
        directPrint: "براہ راست پرنٹ",
        completed: "مکمل",
        na: "دستیاب نہیں",
        passport: "ہیلتھ پاسپورٹ",
        height: "قد",
        weight: "وزن",
        conditions: "بیماریاں",
        noConditions: "کوئی نہیں بتایا",
        allergies: "الرجی",
        noAllergies: "کوئی نہیں بتایا",
        medicines: "روزانہ کی ادویات",
        noMedicines: "کوئی نہیں"
    },
    sd: {
        title: "منهنجا مريض",
        subtitle: "مريضن جي رجسٽري ۽ تاريخ",
        searchPlaceholder: "نالي، اي ميل يا فون ذريعي ڳوليو...",
        filter: "فلٽر",
        noPatientsTitle: "ڪو به مريض نه مليو",
        noPatientsDesc: "اسان کي توهان جي پروفائيل سان ملندڙ ڪو به مڪمل مريض رڪارڊ نه مليو.",
        backToRegistry: "رجسٽري ڏانهن واپس",
        id: "آئي ڊي",
        totalVisits: "ڪل دورا",
        verifiedProfile: "تصديق ٿيل مريض پروفائل",
        bloodGroup: "رت جو گروپ",
        genderAge: "جنس / عمر",
        phone: "فون نمبر",
        email: "اي ميل ائڊريس",
        medicalHistory: "طبي سيشن جي تاريخ",
        totalRecords: "ڪل رڪارڊ",
        clinicalConsultation: "ڪلينڪل مشاورت",
        viewDetailedPDF: "تفصيلي پي ڊي ايف ڏسو",
        directPrint: "سڌو پرنٽ",
        completed: "مڪمل",
        na: "موجود ناهي",
        passport: "هيلٿ پاسپورٽ",
        height: "قد",
        weight: "وزن",
        conditions: "بيماريون",
        noConditions: "ڪو نه ٻڌايو",
        allergies: "الرجي",
        noAllergies: "ڪو نه ٻڌايو",
        medicines: "روزان جا ادويا",
        noMedicines: "ڪا ناهي"
    }
};

const DoctorPatients = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [doctor, setDoctor] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];

    // Initial search from URL
    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const searchFromUrl = queryParams.get('search');
        if (searchFromUrl) {
            setSearchTerm(searchFromUrl);
        }
    }, [location.search]);

    useEffect(() => {
        const doctorData = localStorage.getItem('doctorData');
        if (doctorData) {
            setDoctor(JSON.parse(doctorData));
        }

        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            setLoading(true);
            const response = await api('/api/doctor/patients');
            if (response.success) {
                setPatients(response.data);
            }
        } catch (err) {
            console.error('Error fetching patients:', err);
            const msg = err.message || 'Failed to load patients.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    console.log('Patients Data:', patients);

    const filteredPatients = patients.filter(p => {
        const name = p.patientName || '';
        const email = p.patientEmail || '';
        const phone = p.patientPhone || '';
        const search = searchTerm.toLowerCase();

        return name.toLowerCase().includes(search) ||
            email.toLowerCase().includes(search) ||
            phone.includes(search);
    });

    const handlePatientClick = (patient) => {
        setSelectedPatient(patient);
    };

    const handleBack = () => {
        setSelectedPatient(null);
    };

    const getInitials = (name) => {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    const calculateAge = (dob) => {
        if (!dob) return t.na;
        const birthDate = new Date(dob);
        const difference = Date.now() - birthDate.getTime();
        const ageDate = new Date(difference);
        return Math.abs(ageDate.getUTCFullYear() - 1970);
    };

    if (loading && !selectedPatient) {
        return (
            <DoctorDashboardLayout activePage="patients" doctor={doctor || { name: '...' }} onNavigate={() => { }}>
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="flex justify-between items-center mb-10">
                        <Skeleton className="h-10 w-64 rounded-xl" />
                        <div className="flex gap-4">
                            <Skeleton className="h-14 w-80 rounded-[1.5rem]" />
                            <Skeleton className="h-14 w-32 rounded-[1.5rem]" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array(6).fill(0).map((_, i) => (
                            <div key={i} className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border-2 border-slate-50 dark:border-slate-800">
                                <div className="flex items-center gap-5 mb-6">
                                    <Skeleton className="w-16 h-16 rounded-2xl" variant="rect" />
                                    <div className="flex-1">
                                        <Skeleton className="h-6 w-3/4 mb-2" variant="text" />
                                        <Skeleton className="h-4 w-1/2" variant="text" />
                                    </div>
                                </div>
                                <div className="space-y-3 mb-6">
                                    <Skeleton className="h-4 w-full" variant="text" />
                                    <Skeleton className="h-4 w-5/6" variant="text" />
                                </div>
                                <div className="pt-6 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center">
                                    <Skeleton className="h-8 w-1/3" variant="text" />
                                    <Skeleton className="h-10 w-10 rounded-xl" variant="rect" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout
            activePage="patients"
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'appointments') navigate('/doctor/appointments');
                else if (page === 'patients') navigate('/doctor/patients'); // Self
                else if (page === 'clinics') navigate('/doctor/clinics');
                else if (page === 'reviews') navigate('/doctor/reviews');
                else if (page === 'chats') navigate('/doctor/chats');
                else if (page === 'emergency') navigate('/doctor/emergency');
                else if (page === 'questions') navigate('/doctor/questions');
                else if (page === 'profile') navigate('/doctor/profile');
                else if (page === 'settings') navigate('/doctor/settings');
            }}
            doctor={doctor}
            onLogout={() => {
                localStorage.removeItem('doctorData');
                localStorage.removeItem('token');
                navigate('/role-selection');
            }}
        >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                {!selectedPatient ? (
                    <>
                        {/* Header Section */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 mt-4">
                            <div className="text-left">
                                <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 tracking-tight transition-colors transition-all">{t.title}</h1>
                                <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px] mt-1">
                                    {t.subtitle}
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4">
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Search className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder={t.searchPlaceholder}
                                        className="block w-full sm:w-80 pl-12 pr-4 py-4 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-[1.5rem] focus:ring-0 focus:border-blue-500/20 focus:bg-white dark:focus:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all shadow-sm placeholder:text-gray-400 dark:placeholder:text-slate-600"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <button className="flex items-center justify-center gap-2 px-6 py-4 bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400 rounded-[1.5rem] text-sm font-black uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                                    <Filter className="h-4 w-4" />
                                    {t.filter}
                                </button>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 border border-red-100 font-bold text-center">
                                {error}
                            </div>
                        )}

                        {/* Patients Grid/List */}
                        {filteredPatients.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredPatients.map((patient) => (
                                    <div
                                        key={patient.patientId}
                                        onClick={() => handlePatientClick(patient)}
                                        className="group bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border-2 border-slate-50 dark:border-slate-800 hover:border-blue-100 dark:hover:border-[#38b6ff]/30 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-500 cursor-pointer relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-50 dark:from-blue-900/20 to-transparent -mr-16 -mt-16 rounded-full group-hover:scale-150 transition-transform duration-700"></div>

                                        <div className="relative z-10">
                                            <div className="flex items-center gap-5 mb-6">
                                                {patient.profileImage ? (
                                                    <img
                                                        src={patient.profileImage.startsWith('http') ? patient.profileImage : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${patient.profileImage}`}
                                                        alt={patient.patientName}
                                                        className="w-16 h-16 rounded-2xl object-cover ring-4 ring-slate-50 dark:ring-slate-800 group-hover:ring-blue-100 dark:group-hover:ring-[#38b6ff]/30 transition-all"
                                                    />
                                                ) : (
                                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-black text-xl shadow-lg ring-4 ring-slate-50 dark:ring-slate-800 group-hover:ring-blue-100 dark:group-hover:ring-[#38b6ff]/30 transition-all">
                                                        {getInitials(patient.patientName)}
                                                    </div>
                                                )}
                                                <div>
                                                    <h3 className="text-lg font-black text-[#0f172a] dark:text-slate-100 leading-tight group-hover:text-blue-600 dark:group-hover:text-[#38b6ff] transition-colors uppercase text-left">
                                                        {patient.patientName}
                                                    </h3>
                                                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1 text-left">
                                                        {t.id}: #{patient.patientId.slice(-6)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-3 mb-6">
                                                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                                                    <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                                                        <Mail className="w-4 h-4 text-slate-400" />
                                                    </div>
                                                    <span className="text-xs font-bold truncate text-left">{patient.patientEmail}</span>
                                                </div>
                                                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                                                    <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                                                        <Phone className="w-4 h-4 text-slate-400" />
                                                    </div>
                                                    <span className="text-xs font-bold text-left">{patient.patientPhone}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-6 border-t border-slate-50 dark:border-slate-800">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                                        <History className="w-3 h-3 text-blue-500" />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-tight">{t.totalVisits}</p>
                                                        <p className="text-xs font-black text-slate-900 dark:text-slate-200">{patient.totalVisits}</p>
                                                    </div>
                                                </div>
                                                <button className="p-3 bg-slate-900 dark:bg-slate-800 text-white rounded-xl hover:bg-blue-600 active:scale-95 transition-all shadow-lg shadow-slate-900/10">
                                                    <ChevronRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 rounded-[3rem] border-4 border-dashed border-slate-100 dark:border-slate-800 p-20 text-center">
                                <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-8">
                                    <ClipboardList className="h-10 w-10 text-slate-300 dark:text-slate-700" />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase">{t.noPatientsTitle}</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-bold mt-2 max-w-sm mx-auto">
                                    {t.noPatientsDesc}
                                </p>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        {/* Detail View */}
                        <div className="mb-10">
                            <button
                                onClick={handleBack}
                                className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#38b6ff] font-black uppercase tracking-widest text-[10px] transition-all mb-6"
                            >
                                <ArrowLeft className="w-4 h-4 text-blue-500" />
                                {t.backToRegistry}
                            </button>

                            <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border-2 border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 transition-colors duration-300">
                                <div className="flex flex-col lg:flex-row gap-12">
                                    {/* Left: Patient Profile */}
                                    <div className="lg:w-1/3 text-center lg:text-left lg:border-r lg:pr-12 border-slate-100 dark:border-slate-800">
                                        <div className="flex flex-col items-center lg:items-start">
                                            {selectedPatient.profileImage ? (
                                                <img
                                                    src={selectedPatient.profileImage.startsWith('http') ? selectedPatient.profileImage : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${selectedPatient.profileImage}`}
                                                    alt={selectedPatient.patientName}
                                                    className="w-32 h-32 rounded-[2.5rem] object-cover ring-8 ring-slate-50 dark:ring-slate-800 mb-8 mx-auto lg:mx-0 shadow-2xl"
                                                />
                                            ) : (
                                                <div className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-black text-4xl shadow-2xl ring-8 ring-slate-50 dark:ring-slate-800 mb-8 mx-auto lg:mx-0">
                                                    {getInitials(selectedPatient.patientName)}
                                                </div>
                                            )}
                                            <h2 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 uppercase leading-tight mb-2 text-left">
                                                {selectedPatient.patientName}
                                            </h2>
                                            <p className="text-blue-500 font-black uppercase tracking-widest text-[10px] mb-8 text-left w-full">
                                                {t.verifiedProfile}
                                            </p>

                                            <div className="grid grid-cols-2 gap-4 w-full">
                                                <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-center">
                                                    <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">{t.bloodGroup}</p>
                                                    <p className="flex items-center justify-center gap-2 font-black text-slate-900 dark:text-slate-200 border-2 border-transparent">
                                                        <Droplet className="w-4 h-4 text-red-500" />
                                                        {selectedPatient.bloodGroup || t.na}
                                                    </p>
                                                </div>
                                                <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-center">
                                                    <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">{t.genderAge}</p>
                                                    <p className="font-black text-slate-900 dark:text-slate-200">
                                                        {selectedPatient.gender?.toUpperCase()} {selectedPatient.dateOfBirth ? `/ ${calculateAge(selectedPatient.dateOfBirth)}Y` : ''}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Health facts the patient filled in at sign-in — the doctor
                                                sees them with every appointment. */}
                                            <div className="mt-4 p-5 bg-[#7ed957]/10 border-2 border-[#7ed957]/40 rounded-3xl text-left w-full" data-testid="patient-health-facts">
                                                <p className="text-[9px] font-black text-[#3aa93f] dark:text-[#7ed957] uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                                    <HeartPulse className="w-3.5 h-3.5" />
                                                    {t.passport}
                                                </p>
                                                <div className="grid grid-cols-2 gap-3 text-sm font-black text-slate-800 dark:text-slate-200">
                                                    <div>
                                                        <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">{t.height}</span>
                                                        {selectedPatient.heightCm ? `${selectedPatient.heightCm} cm` : t.na}
                                                    </div>
                                                    <div>
                                                        <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">{t.weight}</span>
                                                        {selectedPatient.weightKg ? `${selectedPatient.weightKg} kg` : t.na}
                                                    </div>
                                                </div>
                                                <div className="mt-3">
                                                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1.5">{t.conditions}</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(selectedPatient.medicalConditions || []).length ? (
                                                            selectedPatient.medicalConditions.map((c) => (
                                                                <span key={c} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#7ed957]/50 text-[10px] font-black uppercase tracking-wide text-slate-700 dark:text-slate-200">
                                                                    {c}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs font-bold text-slate-500">{t.noConditions}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="mt-3">
                                                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1.5">{t.allergies}</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(selectedPatient.allergies || []).length ? (
                                                            selectedPatient.allergies.map((c) => (
                                                                <span key={c} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-300/70 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                                                    {c}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs font-bold text-slate-500">{t.noAllergies}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="mt-3">
                                                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1.5">{t.medicines}</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(selectedPatient.currentMedicines || []).length ? (
                                                            selectedPatient.currentMedicines.map((c) => (
                                                                <span key={c} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#38b6ff]/50 text-[10px] font-black uppercase tracking-wide text-[#0b6ea8] dark:text-[#38b6ff]">
                                                                    {c}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs font-bold text-slate-500">{t.noMedicines}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-8 space-y-4 w-full">
                                                <div className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-colors">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500">
                                                        <Phone className="w-5 h-5" />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-tight">{t.phone}</p>
                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{selectedPatient.patientPhone}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-colors">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500">
                                                        <Mail className="w-5 h-5" />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-tight">{t.email}</p>
                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">{selectedPatient.patientEmail}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Medical History */}
                                    <div className="lg:w-2/3">
                                        <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-100 dark:border-slate-800">
                                            <h3 className="text-xl font-black text-[#0f172a] dark:text-slate-100 uppercase tracking-tighter flex items-center gap-3">
                                                <History className="w-6 h-6 text-blue-500" />
                                                {t.medicalHistory}
                                            </h3>
                                            <span className="px-5 py-2 bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-200 rounded-full text-[10px] font-black tracking-widest uppercase">
                                                {selectedPatient.appointments.length} {t.totalRecords}
                                            </span>
                                        </div>

                                        <div className="space-y-6">
                                            {selectedPatient.appointments.map((apt, idx) => (
                                                <div
                                                    key={apt._id}
                                                    className="group flex flex-col md:flex-row items-center gap-6 p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border-2 border-transparent hover:border-blue-500/10 dark:hover:border-[#38b6ff]/30 hover:bg-white dark:hover:bg-slate-800 hover:shadow-2xl hover:shadow-blue-500/5 transition-all duration-500"
                                                >
                                                    <div className="flex items-center gap-6 flex-1">
                                                        <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">
                                                            {(() => {
                                                                const d = apt.appointmentDate || apt.preferredDate || apt.createdAt;
                                                                if (!d) return t.na;
                                                                const date = new Date(d);
                                                                return `${date.getDate()} ${date.toLocaleString(activeLang === 'en' ? 'en-US' : (activeLang === 'ur' ? 'ur-PK' : 'sd-PK'), { month: 'short' })}`;
                                                            })()}
                                                        </span>
                                                        <div className="flex-1 text-left">
                                                            <div className="flex items-center gap-3 mb-2">
                                                                <div className="px-3 py-1 bg-green-500/10 text-green-600 dark:text-green-400 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                                    {t.completed}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
                                                                    <Clock className="w-3 h-3" />
                                                                    <span className="text-[10px] font-black uppercase tracking-widest">{apt.appointmentTime}</span>
                                                                </div>
                                                            </div>
                                                            <h4 className="text-base font-black text-[#0f172a] dark:text-slate-100 uppercase leading-tight mb-1 font-black">
                                                                {t.clinicalConsultation}
                                                            </h4>
                                                            <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 italic">
                                                                {apt.prescription?.diagnosis || t.noPatientsDesc}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex gap-3">
                                                        <button
                                                            onClick={() => setViewingPrescription(apt)}
                                                            className="flex items-center gap-2 px-6 py-4 bg-white dark:bg-slate-900 text-[#0f172a] dark:text-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-blue-500 group-hover:text-white transition-all shadow-sm group-hover:shadow-blue-500/20"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                            {t.viewDetailedPDF}
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setViewingPrescription(apt);
                                                                setTimeout(() => window.print(), 500);
                                                            }}
                                                            className="p-4 bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:text-blue-500 dark:hover:text-[#38b6ff] rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-100 dark:hover:border-blue-900/30 transition-all shadow-sm"
                                                            title={t.directPrint}
                                                        >
                                                            <Printer className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Prescription Viewer Modal */}
            {viewingPrescription && (
                <PrescriptionView
                    isOpen={!!viewingPrescription}
                    onClose={() => setViewingPrescription(null)}
                    appointment={{
                        ...viewingPrescription,
                        patientData: {
                            gender: selectedPatient?.gender,
                            dateOfBirth: selectedPatient?.dateOfBirth,
                            bloodGroup: selectedPatient?.bloodGroup
                        }
                    }}
                    doctor={doctor}
                />
            )}
        </DoctorDashboardLayout>
    );
};

export default DoctorPatients;
