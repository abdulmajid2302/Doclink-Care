import { useState, useEffect } from 'react';
import {
    X, Star, MapPin, Award, Clock,
    Shield, CheckCircle, Quote,
    Briefcase, MessageSquare,
    Calendar, GraduationCap, Stethoscope, Landmark, Navigation, Users, AlertCircle, FileText
} from 'lucide-react';
import api from '../../utils/api';
import DoctorAvatar from '../doctor/DoctorAvatar';
import { useTranslation } from '../../contexts/TranslationContext';
import { getEnabledBlocks } from '../doctor/TimingsSection';

const specialtyDict = {
    // Urdu
    'ur_cardiologist': 'دل کا ڈاکٹر',
    'ur_dermatologist': 'جلد کا ڈاکٹر',
    'ur_neurologist': 'دماغ اور اعصاب کا ماہر',
    'ur_pediatrician': 'بچوں کا ڈاکٹر',
    'ur_physician': 'فزیشن',
    'ur_general physician': 'جنرل فزیشن',
    'ur_surgeon': 'سرجن',
    'ur_general surgeon': 'جنرل سرجن',
    'ur_dentist': 'ڈینٹسٹ / دانتوں کا ڈاکٹر',
    'ur_orthopedic': 'ہڈیوں کا ڈاکٹر',
    'ur_psychiatrist': 'ماہر نفسیات / دماغی صحت',
    'ur_gynecologist': 'خواتین کا ڈاکٹر (گائناکالوجسٹ)',
    'ur_ent specialist': 'ناک، کان، گلا کا ڈاکٹر',
    'ur_eye specialist': 'آنکھوں کا ڈاکٹر',
    'ur_ophthalmologist': 'آنکھوں کا ڈاکٹر',
    'ur_allergist': 'الرجی کا ماہر',
    'ur_urologist': 'گردہ و مثانہ کا ماہر',
    'ur_endocrinologist': 'شوگر اور ہارمونز کا ماہر',
    // Sindhi
    'sd_cardiologist': 'دل جو ڊاڪٽر',
    'sd_dermatologist': 'کل جو ڊاڪٽر',
    'sd_neurologist': 'دماغ ۽ نسن جو ماهر',
    'sd_pediatrician': 'ٻارن جو ڊاڪٽر',
    'sd_physician': 'فزيشن',
    'sd_general physician': 'جنرل فزيشن',
    'sd_surgeon': 'سرجن',
    'sd_general surgeon': 'جنرل سرجن',
    'sd_dentist': 'ڏندن جو ڊاڪٽر',
    'sd_orthopedic': 'هڏن جو ڊاڪٽر',
    'sd_psychiatrist': 'نفسياتي ماهر',
    'sd_gynecologist': 'عورتن جي بيمارين جي ڊاڪٽرياڻي',
    'sd_ent specialist': 'نڪ، ڪن ۽ ڳلي جو ڊاڪٽر',
    'sd_eye specialist': 'اکين جو ڊاڪٽر',
    'sd_ophthalmologist': 'اکين جو ماهر',
    'sd_allergist': 'الرجيري جو ماهر',
    'sd_urologist': 'گردن ۽ مثاني جو ماهر',
    'sd_endocrinologist': 'شوگر ۽ هارمونز جو ماهر'
};

const nameDict = {
    // Urdu
    'ur_majid': 'ماجد',
    'ur_iqbal': 'اقبال',
    'ur_ayesha': 'عائشہ',
    'ur_khan': 'خان',
    'ur_ali': 'علی',
    'ur_ahmed': 'احمد',
    'ur_hassan': 'حسن',
    'ur_fatima': 'فاطمہ',
    'ur_zainab': 'زینب',
    'ur_zara': 'زارا',
    'ur_umar': 'عمر',
    'ur_usman': 'عثمان',
    'ur_hamza': 'حمزہ',
    'ur_sara': 'سارہ',
    'ur_maryam': 'مریم',
    'ur_bilal': 'بلال',
    // Sindhi
    'sd_majid': 'ماجد',
    'sd_iqbal': 'اقبال',
    'sd_ayesha': 'عائشه',
    'sd_khan': 'خان',
    'sd_ali': 'علي',
    'sd_ahmed': 'احمد',
    'sd_hassan': 'حسن',
    'sd_fatima': 'فاطمه',
    'sd_zainab': 'زينب',
    'sd_zara': 'زارا',
    'sd_umar': 'عمر',
    'sd_usman': 'عثمان',
    'sd_hamza': 'حمزه',
    'sd_sara': 'ساره',
    'sd_maryam': 'مريم',
    'sd_bilal': 'بلال'
};

const translateName = (name, activeLang) => {
    if (activeLang === 'en' || !name) return name;
    const parts = name.toLowerCase().split(/\s+/);
    const translatedParts = parts.map(p => nameDict[`${activeLang}_${p}`] || p.charAt(0).toUpperCase() + p.slice(1));
    return translatedParts.join(' ');
};

const translateSpecialty = (spec, activeLang) => {
    if (activeLang === 'en' || !spec) return spec;
    const lower = spec.toLowerCase().trim();
    return specialtyDict[`${activeLang}_${lower}`] || spec;
};

const translations = {
    en: {
        verifiedProfile: "Verified Public Profile",
        reviews: "Reviews",
        overview: "Overview",
        clinicalInfo: "Clinical Info",
        patientExperience: "Patient Experience",
        patientReviews: "Patient Reviews",
        bookAppointment: "Book Appointment",
        chatWithDoctor: "Chat with Doctor",
        about: "About",
        specialization: "Specialization",
        academicCredentials: "Academic Credentials",
        clinicalConsultations: "Clinical Consultations",
        totalPatients: "Total Patients Treated",
        experienceYears: "Years Experience",
        ratingsAndReviews: "Ratings & Reviews",
        verifiedRatings: "Verified Ratings",
        patientRating: "Patient Rating",
        leaveReview: "Leave a Review",
        shareExperience: "Share your experience about this doctor",
        yourRating: "Your Rating",
        comment: "Comment",
        submitReview: "Submit Review",
        location: "Location",
        clinicAddress: "Clinic Address",
        getDirections: "Get Directions",
        operatingHours: "Operating Hours",
        days: {
            monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday"
        },
        dr: "Dr.",
        pkr: "PKR",
        years: "Years",
        patients: "Patients",
        rating: "Rating",
        experience: "Experience",
        currentlyAccepting: "Currently Accepting Patients",
        acceptingNote: "is available for priority consultations and online booking.",
        emergencyService: "Emergency Service Available",
        emergencyNote: "Equipped for urgent medical interventions.",
        emergencyAvailableNow: "Available for Emergency Now",
        emergencyAvailableNote: "This doctor is on duty and accepting urgent bookings right now.",
        professionalNarrative: "Professional Narrative",
        medicalDegree: "Certified Medical Degree",
        specializedPractice: "Specialized Practice in",
        pmcVerified: "PMC Verified Practitioner",
        certifiedProvider: "DocLink Certified Provider",
        primaryClinic: "Primary Clinic Venue",
        accessGPS: "Access GPS Directions",
        clinicalHours: "Clinical Timing & Hours",
        closed: "Closed",
        patientConsensus: "Patient Consensus",
        basedOnExperience: "Based on real patient experiences",
        noConsensus: "No Patient Reviews Yet",
        anonymous: "Anonymous Patient",
        consultFee: "Consultation Fee",
        feedbackVerification: "Feedback is verified for authenticity."
    },
    ur: {
        verifiedProfile: "تصدیق شدہ عوامی پروفائل",
        reviews: "تبصرے",
        overview: "جائزہ",
        clinicalInfo: "طبی معلومات",
        patientExperience: "مریض کا تجربہ",
        patientReviews: "مریضوں کی رائے",
        bookAppointment: "اپوائنٹمنٹ بک کریں",
        chatWithDoctor: "ڈاکٹر سے چیٹ کریں",
        about: "تعارف",
        specialization: "تخصص (Specialization)",
        academicCredentials: "تعلیمی اسناد",
        clinicalConsultations: "طبی مشاورت",
        totalPatients: "علاج شدہ مریض",
        experienceYears: "سال کا تجربہ",
        ratingsAndReviews: "درجہ بندی اور تبصرے",
        verifiedRatings: "تصدیق شدہ درجہ بندی",
        patientRating: "مریض کی درجہ بندی",
        leaveReview: "تبصرہ لکھیں",
        shareExperience: "اس ڈاکٹر کے بارے میں اپنا تجربہ شیئر کریں",
        yourRating: "آپ کی درجہ بندی",
        comment: "تبصرہ",
        submitReview: "تبصرہ جمع کرائیں",
        location: "مقام",
        clinicAddress: "کلینک کا پتہ",
        getDirections: "راستہ دیکھیں",
        operatingHours: "کام کے اوقات",
        days: {
            monday: "پیر", tuesday: "منگل", wednesday: "بدھ", thursday: "جمعرات", friday: "جمعہ", saturday: "ہفتہ", sunday: "اتوار"
        },
        dr: "ڈاکٹر",
        pkr: "روپے",
        years: "سال",
        patients: "مریض",
        rating: "درجہ بندی",
        experience: "تجربہ",
        currentlyAccepting: "مریضوں کے لیے دستیاب ہے",
        acceptingNote: "ترجیحی مشاورت اور آن لائن بکنگ کے لیے دستیاب ہیں۔",
        emergencyService: "ایمرجنسی سروس دستیاب ہے",
        emergencyNote: "فوری طبی امداد کے لیے لیس۔",
        emergencyAvailableNow: "ابھی ایمرجنسی کے لیے دستیاب",
        emergencyAvailableNote: "یہ ڈاکٹر ڈیوٹی پر ہیں اور فوری بکنگ قبول کر رہے ہیں۔",
        professionalNarrative: "پیشہ ورانہ تعارف",
        medicalDegree: "تصدیق شدہ میڈیکل ڈگری",
        specializedPractice: "ماہرِ ",
        pmcVerified: "PMC سے تصدیق شدہ",
        certifiedProvider: "DocLink تصدیق شدہ ڈاکٹر",
        primaryClinic: "بنیادی کلینک",
        accessGPS: "جی پی ایس راستہ دیکھیں",
        clinicalHours: "کلینک کے اوقات",
        closed: "بند ہے",
        patientConsensus: "مریضوں کی مجموعی رائے",
        basedOnExperience: "مریضوں کے حقیقی تجربات کی بنیاد پر",
        noConsensus: "ابھی تک کوئی تبصرہ نہیں ہے",
        anonymous: "نامعلوم مریض",
        consultFee: "مشاورت کی فیس",
        feedbackVerification: "تبصروں کی صداقت کی تصدیق کی جاتی ہے۔"
    },
    sd: {
        verifiedProfile: "تصديق ٿيل عوامي پروفائل",
        reviews: "ريويوز",
        overview: "جائزو",
        clinicalInfo: "طبي معلومات",
        patientExperience: "مريض جو تجربو",
        patientReviews: "مريضن جا تاثرات",
        bookAppointment: "اپائنٽمينٽ بڪ ڪريو",
        chatWithDoctor: "ڊاڪٽر سان چيٽ ڪريو",
        about: "بابت",
        specialization: "خاص مهارت",
        academicCredentials: "تعليمي اسناد",
        clinicalConsultations: "طبي مشورا",
        totalPatients: "علاج ٿيل مريض",
        experienceYears: "سالن جو تجربو",
        ratingsAndReviews: "درجا بندي ۽ ريويوز",
        verifiedRatings: "تصديق ٿيل درجا بندي",
        patientRating: "مريض جي درجا بندي",
        leaveReview: "ريويو لکو",
        shareExperience: "هن ڊاڪٽر بابت پنهنجو تجربو شيئر ڪريو",
        yourRating: "توهان جي درجا بندي",
        comment: "راءِ",
        submitReview: "ريويو موڪليو",
        location: "مقام",
        clinicAddress: "ڪلينڪ جو پتو",
        getDirections: "رستو ڏسو",
        operatingHours: "ڪم جا ڪلاڪ",
        days: {
            monday: "سومر", tuesday: "اڱارو", wednesday: "اربع", thursday: "خميس", friday: "جمعو", saturday: "ڇنڇر", sunday: "آچر"
        },
        dr: "ڊاڪٽر",
        pkr: "روپيا",
        years: "سال",
        patients: "مريضن",
        rating: "درجا بندي",
        experience: "تجربو",
        currentlyAccepting: "مريضن لاءِ دستياب",
        acceptingNote: "ترجيحي صلاح مشوري ۽ آن لائن بڪنگ لاءِ دستياب آهن.",
        emergencyService: "ايمرجنسي سروس دستياب آهي",
        emergencyNote: "فوري طبي امداد لاءِ تيار.",
        emergencyAvailableNow: "هاڻي ايمرجنسي لاءِ دستياب",
        emergencyAvailableNote: "هي ڊاڪٽر ڊيوٽي تي آهي ۽ فوري بڪنگ قبول ڪري رهيو آهي.",
        professionalNarrative: "پيشيورانه تعارف",
        medicalDegree: "تصديق ٿيل ميڊيڪل ڊگري",
        specializedPractice: "۾ ماهر",
        pmcVerified: "PMC پاران تصديق ٿيل",
        certifiedProvider: "DocLink تصديق ٿيل ڊاڪٽر",
        primaryClinic: "بنيادي ڪلينڪ",
        accessGPS: "رستو ڏسو",
        clinicalHours: "ڪلينڪ جا وقت",
        closed: "بند آهي",
        patientConsensus: "مريضن جا گڏيل تاثرات",
        basedOnExperience: "مريضن جي حقيقي تجربن جي بنياد تي",
        noConsensus: "اڃا تائين ڪو ريويو ناهي",
        anonymous: "نامعلوم مريض",
        consultFee: "مشورتي فيس",
        feedbackVerification: "تاثرات جي صداقت جي تصديق ڪئي وئي آهي."
    }
};

const DoctorPublicProfile = ({ isOpen, onClose, doctor: initialDoctor, onBook, onChat, initialTab = 'overview' }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [reviews, setReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState(initialTab); // overview, location, reviews
    const [doctorData, setDoctorData] = useState(null);

    useEffect(() => {
        if (isOpen) setActiveTab(initialTab || 'overview');
    }, [isOpen, initialTab]);

    useEffect(() => {
        if (isOpen && initialDoctor) {
            const docId = (typeof initialDoctor === 'object') ? (initialDoctor._id || initialDoctor.id) : initialDoctor;
            setReviewsLoading(true);
            setDoctorData(initialDoctor);

            const fetchAllData = async () => {
                // PHASE 1: Priority Reviews (Independent of main server)
                const tryTunnel = async () => {
                    try {
                        const tunnelRes = await api(`/api/patient/doctors/${docId}/reviews`);
                        if (tunnelRes.success && Array.isArray(tunnelRes.data)) {
                            setReviews(tunnelRes.data);
                            setReviewsLoading(false);
                            return true;
                        }
                    } catch {
                        // Silent fallback
                    }
                    return false;
                };

                // Execute Sync Pulse
                let success = await tryTunnel();
                if (!success) {
                    let attempts = 0;
                    const interval = setInterval(async () => {
                        attempts++;
                        const ok = await tryTunnel();
                        if (ok || attempts >= 3) {
                            clearInterval(interval);
                            setReviewsLoading(false);
                        }
                    }, 800);
                }

                // PHASE 2: Basic Info (Secondary - can fail silently)
                try {
                    api(`/api/doctor/${docId}`).then(res => {
                        if (res.success && res.data) setDoctorData(res.data);
                    });
                } catch {
                    // Fail silently
                }
            };
            fetchAllData();
        } else if (!isOpen) {
            setDoctorData(null);
            setReviews([]);
            setReviewsLoading(true);
        }
    }, [isOpen, initialDoctor]);

    if (!isOpen || !initialDoctor) return null;

    const doctor = doctorData || initialDoctor;

    const calculatedRating = reviews.length > 0
        ? (reviews.reduce((acc, curr) => acc + (curr.rating || 0), 0) / reviews.length)
        : (doctor.rating || doctorData?.rating || 0);
    const displayRating = Number(calculatedRating || 0).toFixed(1);
    const reviewCount = reviews.length > 0 ? reviews.length : (doctor.numReviews || 0);

    const doctorDisplayName = (doctor.name || '').replace(/^(Dr\.|Dr)\s*/i, '').trim();

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[9999] flex items-center justify-center p-3 md:p-6 animate-in fade-in duration-300">
            <div className={`bg-white dark:bg-slate-950 opacity-100 rounded-3xl md:rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 border border-slate-200/50 dark:border-slate-800 relative ${isRTL ? 'text-right local-font' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />

                {/* Sleek Medical Banner */}
                <div className="relative h-20 md:h-36 bg-gradient-to-r from-blue-50 via-sky-50 to-emerald-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex-shrink-0 border-b border-slate-100 dark:border-slate-800">
                    <button
                        onClick={onClose}
                        className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} bg-white/50 hover:bg-white text-slate-600 rounded-full p-2.5 transition-all z-10 backdrop-blur-md shadow-sm border border-slate-200/50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700`}
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <div className="absolute inset-0 opacity-[0.03] dark:opacity-10 bg-[linear-gradient(45deg,#38b6ff_1px,transparent_1px)] [background-size:20px_20px]" />
                </div>

                {/* Profile Identity Section */}
                <div className="px-4 md:px-10 flex-shrink-0 relative">
                    <div className={`flex flex-col md:flex-row items-center md:items-end mb-3 md:mb-6 gap-3 md:gap-6 relative z-10 w-full ${isRTL ? 'md:flex-row-reverse' : ''}`}>

                        {/* Avatar */}
                        <div className="relative rounded-2xl md:rounded-3xl p-1 md:p-1.5 bg-white dark:bg-slate-900 shadow-xl shrink-0 -mt-10 md:-mt-16 mx-auto md:mx-0 border border-slate-100 dark:border-slate-800">
                            <DoctorAvatar
                                doctor={doctor}
                                size="xl"
                                className="w-20 h-20 md:w-32 md:h-32 rounded-xl md:rounded-2xl object-cover"
                            />
                            <div className={`absolute -bottom-1 ${isRTL ? '-left-1' : '-right-1'} md:-bottom-2 ${isRTL ? '-left-2' : '-right-2'} bg-emerald-500 text-white p-1 md:p-1.5 rounded-xl border-4 border-white dark:border-slate-900 shadow-md`} title={t.verifiedProfile}>
                                <Shield className="w-3 h-3 md:w-4 h-4" />
                            </div>
                        </div>

                        {/* Professional Info */}
                        <div className={`flex-1 w-full text-center ${isRTL ? 'md:text-right' : 'md:text-left'} pt-1 md:pt-2 md:pb-2`}>
                            <h2 className={`text-xl md:text-3xl font-black text-slate-800 dark:text-white tracking-tight mb-0.5 md:mb-1 ${isRTL ? 'text-[28px]' : ''}`}>
                                {t.dr} {translateName(doctorDisplayName, activeLang)}
                            </h2>
                            <p className={`text-[#38b6ff] font-bold text-xs md:text-sm flex items-center justify-center ${isRTL ? 'md:justify-start flex-row-reverse' : 'md:justify-start'} gap-1.5 mb-2 md:mb-3`}>
                                <Stethoscope className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                {translateSpecialty(doctor.specialty || doctor.specialization, activeLang)}
                            </p>

                            <div className={`flex flex-wrap items-center justify-center ${isRTL ? 'md:justify-start flex-row-reverse' : 'md:justify-start'} gap-2 md:gap-4 text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400`}>
                                <span className={`flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                    {doctor.location || doctor.city}
                                </span>
                                <button
                                    onClick={() => setActiveTab('reviews')}
                                    className={`flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-amber-50 dark:hover:bg-amber-900/10 hover:border-amber-200 transition-all cursor-pointer ${isRTL ? 'flex-row-reverse' : ''}`}
                                >
                                    <Star className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                                    <span className="text-amber-600 dark:text-amber-400 font-bold">{displayRating}</span>
                                    <span className="whitespace-nowrap">({reviewCount} {t.reviews})</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Premium Tabs */}
                    <div className={`flex ${isRTL ? 'justify-end flex-row-reverse' : 'justify-start'} gap-8 border-b border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar pt-2`}>
                        {[
                            { id: 'overview', label: t.overview },
                            { id: 'location', label: t.clinicalInfo },
                            { id: 'reviews', label: t.patientReviews }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`pb-3 text-xs md:text-sm font-bold transition-all relative whitespace-nowrap ${activeTab === tab.id
                                    ? 'text-[#38b6ff]'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                                    }`}
                            >
                                {tab.label}
                                {activeTab === tab.id && (
                                    <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#38b6ff] rounded-t-full animate-in fade-in slide-in-from-bottom-2 duration-300" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Content Area - Scrollable */}
                <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8 bg-slate-50/50 dark:bg-slate-900/50 no-scrollbar">

                    {activeTab === 'overview' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className={`grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-10 ${isRTL ? 'flex-row-reverse' : ''}`}>

                                {/* Side Stats - Left Column */}
                                <div className="lg:col-span-1 space-y-4 md:space-y-6 order-2 lg:order-1">
                                    {/* Vertical Stats List */}
                                    <div className="flex flex-col gap-3">
                                        {/* Experience Card */}
                                        <div className={`flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] flex items-center justify-center shrink-0">
                                                <Briefcase className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">{t.experience}</p>
                                                <p className="text-lg font-black text-slate-800 dark:text-white leading-none">
                                                    {doctor.experience ? `${doctor.experience} ${t.years}` : "N/A"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Patients Card */}
                                        <div className={`flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 flex items-center justify-center shrink-0">
                                                <Users className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">{t.patients}</p>
                                                <p className="text-lg font-black text-slate-800 dark:text-white leading-none">
                                                    {doctor.totalPatients || doctor.completedAppointments || doctor.patientsCount || 0}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Rating Card */}
                                        <div className={`flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-500 flex items-center justify-center shrink-0">
                                                <Award className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">{t.rating}</p>
                                                <p className={`text-lg font-black text-slate-800 dark:text-white leading-none flex items-end gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                    {displayRating}
                                                    <span className="text-xs font-bold text-slate-400 mb-0.5">/ 5.0</span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Availability Status */}
                                    <div className={`bg-sky-50/50 dark:bg-blue-900/10 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-sky-100 dark:border-[#38b6ff]/10 ${isRTL ? 'text-right' : ''}`}>
                                        <div className={`flex items-center gap-2 mb-2.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                            <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">{t.currentlyAccepting}</span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed">
                                            {isRTL ? `${t.dr} ${doctorDisplayName} ${t.acceptingNote}` : `${t.dr} ${doctorDisplayName.split(' ').pop()} ${t.acceptingNote}`}
                                        </p>
                                    </div>

                                    {/* Available for Emergency Now */}
                                    {doctor.emergencyAvailableNow && (
                                        <div className={`bg-red-50/50 dark:bg-red-950/20 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-red-100 dark:border-red-900/10 shadow-sm ${isRTL ? 'text-right' : ''}`}>
                                            <div className={`flex items-center gap-2.5 mb-2.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600">
                                                    <AlertCircle className="w-3.5 h-3.5 animate-pulse" />
                                                </div>
                                                <span className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">
                                                    {t.emergencyAvailableNow}
                                                </span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed">
                                                {t.emergencyAvailableNote}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Main Info - Right Column */}
                                <div className="lg:col-span-2 space-y-8 md:space-y-10 order-1 lg:order-2">
                                    <div className="space-y-4">
                                        <h3 className={`text-lg md:text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <FileText className="w-5 h-5 text-[#38b6ff]" />
                                            {t.professionalNarrative}
                                        </h3>
                                        <p className={`text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-medium bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800 break-words break-all whitespace-pre-wrap w-full overflow-hidden ${isRTL ? 'text-right' : ''}`}>
                                            {doctor.bio || (isRTL
                                                ? `${doctorDisplayName} Ø§ÛŒÚ© ØªØ¬Ø±Ø¨Û Ú©Ø§Ø± ${doctor.specialty} ÛÛŒÚº Ø¬Ù† Ú©Û’ Ù¾Ø§Ø³ ${doctor.experience} Ø³Ø§Ù„ Ú©Ø§ ØªØ¬Ø±Ø¨Û ÛÛ’Û” ÙˆÛ Ø§Ù¾Ù†Û’ Ù…Ø±ÛŒØ¶ÙˆÚº Ú©Ùˆ Ø¬Ø¯ÛŒØ¯ Ø·Ø¨ÛŒ Ù…ÛØ§Ø±ØªÙˆÚº Ú©Û’ Ø³Ø§ØªÚ¾ Ø¨ÛØªØ±ÛŒÙ† Ø¹Ù„Ø§Ø¬ ÙØ±Ø§ÛÙ… Ú©Ø±Ù†Û’ Ú©Û’ Ù„ÛŒÛ’ Ù¾Ø±Ø¹Ø²Ù… ÛÛŒÚºÛ”`
                                                : `${t.dr} ${doctorDisplayName} is a board-certified ${doctor.specialty} with over ${doctor.experience} of experience.`)}
                                        </p>
                                    </div>

                                    <div className="space-y-5">
                                        <h3 className={`text-lg md:text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <GraduationCap className="w-6 h-6 text-[#38b6ff]" />
                                            {t.academicCredentials}
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {[
                                                { icon: <CheckCircle className="w-4 h-4" />, text: doctor.university ? (isRTL ? `${doctor.university} Ø³Û’ Ù…ÛŒÚˆÛŒÚ©Ù„ Ú©ÛŒ ÚˆÚ¯Ø±ÛŒ` : `Medical Degree from ${doctor.university}`) : t.medicalDegree, color: "text-blue-500" },
                                                { icon: <CheckCircle className="w-4 h-4" />, text: (isRTL ? `${doctor.specialty} Ù…ÛŒÚº Ø®ØµÙˆØµÛŒ Ø®Ø¯Ù…Ø§Øª` : `${t.specializedPractice} ${doctor.specialty}`), color: "text-blue-500" },
                                                { icon: <Shield className="w-4 h-4" />, text: t.pmcVerified, color: "text-emerald-500" },
                                                { icon: <Award className="w-4 h-4" />, text: t.certifiedProvider, color: "text-amber-500" }
                                            ].map((item, idx) => (
                                                <div key={idx} className={`flex items-center gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 group hover:border-[#38b6ff]/40 transition-all shadow-sm ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                    <div className={`${item.color} group-hover:scale-110 transition-transform`}>{item.icon}</div>
                                                    <span className="text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">{item.text}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Recent Reviews Preview */}
                                    <div className="space-y-6">
                                        <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <h3 className={`text-lg md:text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <MessageSquare className="w-5 h-5 text-[#38b6ff]" />
                                                {t.patientReviews}
                                            </h3>
                                            <button
                                                onClick={() => setActiveTab('reviews')}
                                                className="text-xs font-bold text-[#38b6ff] hover:underline uppercase tracking-widest"
                                            >
                                                {isRTL ? 'ØªÙ…Ø§Ù… Ø¯ÛŒÚ©Ú¾ÛŒÚº' : 'View All'}
                                            </button>
                                        </div>

                                        {reviews.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {reviews.slice(0, 4).map((review) => (
                                                    <div key={review._id} className={`p-4 md:p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm transition-all hover:border-[#38b6ff]/20 ${isRTL ? 'text-right' : ''}`}>
                                                        <div className={`flex items-center gap-3 mb-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                            <div className="flex gap-0.5 text-amber-400">
                                                                {[...Array(5)].map((_, i) => (
                                                                    <Star key={i} className={`w-2.5 h-2.5 ${i < review.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-800 opacity-20'}`} />
                                                                ))}
                                                            </div>
                                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                                                                {review.patientId?.name || review.manualPatientName || t.anonymous}
                                                            </span>
                                                        </div>
                                                        <p className="text-[13px] text-slate-600 dark:text-slate-400 font-medium italic line-clamp-2 leading-relaxed">
                                                            "{review.comment || 'Excellent treatment.'}"
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.noConsensus}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'location' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                {/* Clinic Details */}
                                <div className="space-y-6">
                                    <div className={`bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm h-full ${isRTL ? 'text-right' : ''}`}>
                                        <h3 className={`text-xl font-black text-slate-900 dark:text-slate-100 mb-8 flex items-center gap-4 uppercase italic ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <Landmark className="w-7 h-7 text-emerald-500" />
                                            {t.primaryClinic}
                                        </h3>
                                        <div className="space-y-8">
                                            <div className={`flex items-start gap-4 md:gap-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <div className="p-3 md:p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 rounded-2xl shadow-inner">
                                                    <MapPin className="w-6 h-6 md:w-8 md:h-8" />
                                                </div>
                                                <div className={isRTL ? 'text-right' : 'text-left'}>
                                                    <h4 className={`font-black text-slate-900 dark:text-slate-100 text-lg md:text-xl tracking-tight mb-2 underline decoration-emerald-500/30 decoration-4 underline-offset-4`}>{doctor.clinicName || (isRTL ? 'Ø³Ù¹ÛŒ Ù…ÛŒÚˆÛŒÚ©Ù„ Ø³ÛŒÙ†Ù¹Ø±' : 'City Medical Center')}</h4>
                                                    <p className="text-slate-600 dark:text-slate-400 font-bold text-sm md:text-base mb-1">{doctor.address || doctor.location}</p>
                                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] md:text-[10px]">{doctor.city}</p>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => {
                                                    const lat = doctor.coordinates?.coordinates?.[1] || doctor.coordinates?.[1];
                                                    const lng = doctor.coordinates?.coordinates?.[0] || doctor.coordinates?.[0];
                                                    if (lat && lng && lat !== 0 && lng !== 0) {
                                                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                                                    } else {
                                                        const query = encodeURIComponent(`${doctor.clinicName}, ${doctor.address}, ${doctor.city}`);
                                                        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                    }
                                                }}
                                                className={`w-full py-5 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-4 group ${isRTL ? 'flex-row-reverse' : ''}`}
                                            >
                                                <Navigation className="w-5 h-5 group-hover:rotate-45 transition-transform" />
                                                {t.accessGPS}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Timings */}
                                <div className="space-y-6">
                                    <div className={`bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm h-full ${isRTL ? 'text-right' : ''}`}>
                                        <h3 className={`text-xl font-black text-slate-900 dark:text-slate-100 mb-8 flex items-center gap-4 uppercase italic ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <Clock className="w-7 h-7 text-[#38b6ff]" />
                                            {t.clinicalHours}
                                        </h3>
                                        <div className="space-y-3">
                                            {(function () {
                                                const rawTimings = doctor?.timings || {};
                                                let timings = (rawTimings && typeof rawTimings === 'object' && !Array.isArray(rawTimings)) ? rawTimings : {};

                                                return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                                    const timing = timings[day] || timings[day.charAt(0).toUpperCase() + day.slice(1)];
                                                    const blocks = getEnabledBlocks(timing);
                                                    const isOpen = blocks.length > 0;

                                                    const formatTime = (time) => {
                                                        if (!time || typeof time !== 'string') return '';
                                                        const [h, m] = time.split(':');
                                                        const hour = parseInt(h);
                                                        const ampm = hour >= 12 ? (isRTL ? 'شام' : 'PM') : (isRTL ? 'صبح' : 'AM');
                                                        const hour12 = hour % 12 || 12;
                                                        return `${hour12}:${m} ${ampm}`;
                                                    };

                                                    return (
                                                        <div key={day} className={`flex justify-between items-center gap-3 px-4 md:px-6 py-3 md:py-4 rounded-xl border-2 transition-all ${isRTL ? 'flex-row-reverse' : ''} ${isOpen ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800' : 'bg-red-50/50 dark:bg-red-950/10 border-red-50 dark:border-red-900/20 opacity-60'}`}>
                                                            <span className={`font-black uppercase tracking-widest text-[9px] md:text-[10px] shrink-0 ${isOpen ? 'text-slate-900 dark:text-slate-100' : 'text-red-500'}`}>{t.days[day]}</span>
                                                            <span className={`text-xs font-black italic text-right ${isOpen ? 'text-blue-600 dark:text-blue-400' : 'text-red-400'}`} dir="ltr">
                                                                {isOpen
                                                                    ? blocks.map((b) => `${formatTime(b.start)} - ${formatTime(b.end)}`).join(' · ')
                                                                    : t.closed}
                                                            </span>
                                                        </div>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'reviews' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm ${isRTL ? 'md:flex-row-reverse' : ''}`}>
                                <div className={isRTL ? 'text-right' : 'text-left'}>
                                    <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider italic mb-1">
                                        {t.patientConsensus}
                                    </h3>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{t.basedOnExperience}</p>
                                </div>
                                <div className={`flex items-center gap-4 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-500 px-6 py-3 rounded-2xl border border-yellow-100 dark:border-yellow-900/30 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <Star className="w-6 h-6 fill-current" />
                                    <div className={`leading-none flex items-baseline ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <span className="text-2xl font-black">{displayRating}</span>
                                        <span className="text-xs font-black opacity-60 ml-1">/ 5.0</span>
                                    </div>
                                </div>
                            </div>

                            {reviewsLoading ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
                                    {[...Array(2)].map((_, i) => (
                                        <div key={i} className="bg-slate-50 dark:bg-slate-900/40 p-8 rounded-[2rem] h-48 border border-slate-100 dark:border-slate-800" />
                                    ))}
                                </div>
                            ) : reviews.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {reviews.map((review) => (
                                        <div key={review._id} className={`bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:border-[#38b6ff]/30 transition-all flex flex-col ${isRTL ? 'text-right' : 'text-left'}`}>
                                            <div className={`flex justify-between items-start mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <div className={`flex items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                    <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-200 font-black text-xl shadow-inner overflow-hidden">
                                                        {review.patientImage ? (
                                                            <img src={review.patientImage} alt={review.patientName} className="w-full h-full object-cover" />
                                                        ) : (
                                                            (review.patientName || review.manualPatientName || 'P').charAt(0)
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-900 dark:text-slate-100 tracking-tight">{review.patientName || review.patientId?.name || review.manualPatientName || t.anonymous}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{new Date(review.createdAt).toLocaleDateString(isRTL ? 'ur-PK' : undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                                                    </div>
                                                </div>
                                                <div className="flex gap-1 text-yellow-400">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-700 opacity-30'}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="relative">
                                                <Quote className="absolute -top-1 -left-1 w-8 h-8 text-slate-100 dark:text-slate-700/30 -z-0 opacity-50" />
                                                <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base leading-relaxed font-semibold italic relative z-10">
                                                    "{review.comment}"
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-16 px-6 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-[2.5rem] bg-slate-50/30 dark:bg-slate-900/10">
                                    <div className="w-20 h-20 bg-white dark:bg-slate-900 rounded-3xl shadow-sm flex items-center justify-center mb-6 border border-slate-100 dark:border-slate-800">
                                        <MessageSquare className="w-10 h-10 text-slate-200 dark:text-slate-700" />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">{t.noConsensus || 'No Patient Reviews Yet'}</h3>
                                    <p className="text-slate-400 dark:text-slate-500 max-w-xs font-semibold text-sm leading-relaxed">
                                        {t.basedOnExperience || 'Be the first to share your experience with this medical professional.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                {/* Professional Footer action */}
                <div className={`px-4 md:px-6 py-4 md:py-5 border-t border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 backdrop-blur-xl flex flex-row items-center justify-between gap-3 md:gap-4 z-20 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    {/* Doctor details: Fee, Experience, Location */}
                    <div className={`${isRTL ? 'text-right' : 'text-left'} shrink-0 min-w-min flex flex-col gap-1`}>
                        <div className={`flex items-baseline gap-1 ${isRTL ? 'flex-row-reverse' : 'justify-start'}`}>
                            <span className="text-base md:text-xl font-black text-slate-800 dark:text-white">
                                {String(doctor.fees || doctor.consultationFee || 0).replace(/\D/g, '')}
                            </span>
                            <span className="text-[10px] md:text-xs font-bold text-slate-400">{t.pkr}</span>
                            <span className="text-[9px] md:text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase ml-1">({t.consultFee})</span>
                        </div>
                        <div className={`flex flex-wrap items-center gap-1.5 text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <span className="flex items-center gap-0.5"><Briefcase className="w-2.5 h-2.5" />{doctor.experience ? `${doctor.experience} ${t.years}` : "N/A"}</span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 truncate max-w-[80px] md:max-w-[120px]"><MapPin className="w-2.5 h-2.5" />{doctor.location || doctor.city || "N/A"}</span>
                        </div>
                    </div>

                    {/* Actions: Get Directions & Book Appointment */}
                    <div className={`flex items-center gap-2 md:gap-3 flex-1 justify-end ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <button
                            onClick={() => {
                                const lat = doctor.coordinates?.coordinates?.[1] || doctor.coordinates?.[1];
                                const lng = doctor.coordinates?.coordinates?.[0] || doctor.coordinates?.[0];
                                if (lat && lng && lat !== 0 && lng !== 0) {
                                    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                                } else {
                                    const query = encodeURIComponent(`${doctor.clinicName || ''}, ${doctor.address || doctor.location || ''}, ${doctor.city || ''}`);
                                    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                }
                            }}
                            className={`px-3 md:px-5 py-3 md:py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs md:text-sm shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] ${isRTL ? 'flex-row-reverse' : ''}`}
                            title={t.getDirections}
                        >
                            <Navigation className="w-4 h-4" />
                            <span className="hidden sm:inline">{t.getDirections}</span>
                        </button>

                        <button
                            onClick={() => {
                                if (onBook) onBook();
                                else {
                                    onClose();
                                }
                            }}
                            className={`px-4 md:px-8 py-3 md:py-3.5 bg-[#38b6ff] hover:bg-blue-500 text-white rounded-xl font-bold text-xs md:text-sm shadow-lg shadow-blue-500/30 transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] ${isRTL ? 'flex-row-reverse' : ''}`}
                        >
                            <Calendar className="w-4 h-4" />
                            <span>{t.bookAppointment}</span>
                        </button>

                        {onChat && (
                            <button
                                onClick={() => {
                                    if (onChat) onChat();
                                    else onClose();
                                }}
                                className={`px-4 md:px-6 py-3 md:py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs md:text-sm transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] border border-slate-200 dark:border-slate-700 ${isRTL ? 'flex-row-reverse' : ''}`}
                                title={t.chatWithDoctor}
                            >
                                <MessageSquare className="w-4 h-4" />
                                <span className="hidden sm:inline">{t.chatWithDoctor}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div >
    );
};

export default DoctorPublicProfile;
