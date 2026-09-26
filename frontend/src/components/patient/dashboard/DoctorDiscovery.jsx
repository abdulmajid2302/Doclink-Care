import React, { useState, useEffect } from 'react';
import {
    Search, MapPin, Sparkles, Star, ShieldCheck,
    Calendar, Navigation, User, ChevronDown,
    Phone, Activity, ArrowRight, Stethoscope, MessageSquare,
    LocateFixed, Compass, Map as MapIcon, Globe, Languages, FileText, Bot, FileUp,
    AlertCircle
} from 'lucide-react';
import { DoctorCardSkeleton } from '../SkeletonLoaders';
import toast from 'react-hot-toast';
import { useTranslation } from '../../../contexts/TranslationContext';
import aiHeroImage from "../../../assets/AI_image.png";
import doctorConsultImage from "../../../assets/doctor_consult.png";
import carePathwayPortrait from "../../../assets/care_pathway_portrait.png";
import {
    doctorMatchesSearch,
    isLikelySpecialtySearch,
    getMatchingSpecialtyLabel,
    matchesSpecialtyQuery,
} from '../../../utils/doctorSearch';
import OptimizedImage from '../../common/OptimizedImage';
import { getProfileImageUrl } from '../../../utils/imageUrl';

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
        allSpecialties: "All Specialties",
        smartAIDiscovery: "Smart Discovery",
        findPerfectExpert: "AI Disease <br /> <span class=\"text-[#38b6ff]\">Detector</span>",
        aiDescription: "Describe your symptoms and our system connects you with the right specialist.",
        iFeel: "What brings you in today?",
        askAI: "Ask AI",
        talkToDoctor: "Live Teleconsults",
        instantConsultHub: "Instant Expert Access",
        openConsultHub: "Open Consult Hub",
        yourJourney: "Health Roadmap",
        smartPathway: "Smart Pathway",
        step: "Step",
        ourTopChoice: "Elite Specialists",
        highlyRecommended: "Highly recommended by patients based on clinical outcomes.",
        consultFee: "Consult Fee",
        bookNow: "Book Now",
        clinicMap: "Clinic Map",
        availableSpecialists: "Medical Directory",
        specializedProfessionalsFound: "Showing {count} verified experts",
        noMatchingExperts: "No matching professionals found",
        noDoctorsForSpecialty: "No doctors found for \"{specialty}\"",
        noDoctorsForSpecialtyHint: "Try a different specialty, check spelling, or browse all doctors below.",
        clearSearch: "Clear Filters",
        available: "Available",
        reviews: "Reviews",
        experience: "Experience+",
        years: "Years",
        verified: "Verified",
        viewEntireFaculty: "View Entire Directory",
        dr: "Dr.",
        pkr: "PKR",
        healthIntelligence: "Health Intelligence",
        labReport: "Lab Report",
        analyzerPro: "Analyzer Pro",
        labDescription: "Upload medical reports or blood tests. Get instant summaries translated into <span class=\"font-bold text-white border-b-2 border-emerald-500/50 pb-0.5\">Urdu & Sindhi</span> automatically.",
        uploadReport: "Upload Report",
        openAIVision: "OpenAI Vision",
        biomarkers: "Biomarkers",
        analysisTime: "Analysis Time",
        emergencyNow: "Emergency Now",
        emergencyOnDuty: "On Emergency Duty",
        emergencyOnly: "Showing emergency-available doctors",
        urgentBook: "Urgent"
    },
    ur: {
        allSpecialties: "تمام طبی شعبے",
        smartAIDiscovery: "اے آئی (AI) تلاش",
        findPerfectExpert: "بہترین ماہرین سے <br /> <span class=\"text-[#38b6ff]\">فوری طور پر ملیں</span>",
        aiDescription: "اپنی علامات کے بارے میں بتائیں اور اے آئی (AI) کے ذریعے اپنے لیے موزوں ڈاکٹر کا انتخاب کریں",
        iFeel: "آپ کی کیسی طبیعت ہے؟ یہاں لکھیں",
        askAI: "اے آئی سے بات کریں",
        talkToDoctor: "آن لائن مشورہ",
        instantConsultHub: "ماہرین سے فوری رابطہ",
        openConsultHub: "مشاورتی مرکز",
        yourJourney: "صحت کا سفر",
        smartPathway: "سمارٹ راستہ",
        step: "مرحلہ",
        ourTopChoice: "بہترین ماہرین کا انتخاب",
        highlyRecommended: "مریضوں کی رائے کی بنیاد پر منتخب بہترین ماہرین",
        consultFee: "مشورہ فیس",
        bookNow: "اپوائنٹمنٹ بک کریں",
        clinicMap: "کلینک کا نقشہ",
        availableSpecialists: "دستیاب ماہرین",
        specializedProfessionalsFound: "دستیاب ہیں {count} تصدیق شدہ ماہرین",
        noMatchingExperts: "کوئی بھی ماہر نہیں ملا",
        noDoctorsForSpecialty: "\"{specialty}\" کے لیے کوئی ڈاکٹر نہیں ملا",
        noDoctorsForSpecialtyHint: "کوئی اور تخصص تلاش کریں، ہجے درست کریں، یا نیچے تمام ڈاکٹروں کو دیکھیں۔",
        clearSearch: "فلٹرز صاف کریں",
        available: "دستیاب",
        reviews: "تبصرے",
        experience: "تجربہ",
        years: "سال",
        verified: "تصدیق شدہ",
        viewEntireFaculty: "تمام ڈاکٹروں کو دیکھیں",
        dr: "ڈاکٹر",
        pkr: "روپے",
        healthIntelligence: "صحت کی معلومات",
        labReport: "لیب رپورٹ",
        analyzerPro: "تجزیہ کار پرو",
        labDescription: "میڈیکل رپورٹس یا خون کے ٹیسٹ اپ لوڈ کریں۔ سسٹم خودکار طور پر اس کا آسان <span class=\"font-bold text-white border-b-2 border-emerald-500/50 pb-0.5\">اردو اور سندھی</span> میں خلاصہ پیش کرے گا۔",
        uploadReport: "رپورٹ اپ لوڈ کریں",
        openAIVision: "اوپن اے آئی وژن",
        biomarkers: "بائیومارکرز",
        analysisTime: "تجزیے کا وقت",
        emergencyNow: "ایمرجنسی اب",
        emergencyOnDuty: "ایمرجنسی ڈیوٹی پر",
        emergencyOnly: "صرف ایمرجنسی دستیاب ڈاکٹر",
        urgentBook: "فوری"
    },
    sd: {
        allSpecialties: "تمام طبي شعبا",
        smartAIDiscovery: "اي آئي (AI) ڳولا",
        findPerfectExpert: "بهترين ماهرن سان <br /> <span class=\"text-[#38b6ff]\">فوري طور ملو</span>",
        aiDescription: "پنهنجي علامن جي باري ۾ ٻڌايو ۽ اي آئي (AI) جي ذريعي مناسب ڊاڪٽر جو انتخاب ڪريو",
        iFeel: "توهان جي ڪيئن طبيعت آهي؟ هتي لکيو",
        askAI: "اي آئي سان ڳالهايو",
        talkToDoctor: "آن لائن مشورو",
        instantConsultHub: "ماهرن سان فوري رابطو",
        openConsultHub: "مشورتي مرڪز",
        yourJourney: "صحت جو سفر",
        smartPathway: "سمارٽ رستو",
        step: "مرحلو",
        ourTopChoice: "بهترين ماهرن جي چونڊ",
        highlyRecommended: "مريضن جي راءِ جي بنياد تي چونڊيل بهترين ماهر",
        consultFee: "مشورو فيس",
        bookNow: "اپائنٽمينٽ بڪ ڪيو",
        clinicMap: "ڪلينڪ جو نقشو",
        availableSpecialists: "موجود ماهر",
        specializedProfessionalsFound: "موجود آهن {count} تصديق ٿيل ماهر",
        noMatchingExperts: "ڪو به ماهر نه مليو",
        noDoctorsForSpecialty: "\"{specialty}\" لاءِ ڪو به ڊاڪٽر نه مليو",
        noDoctorsForSpecialtyHint: "ٻيو تخصص ڳوليو، هجي درست ڪريو، يا هيٺ سڀ ڊاڪٽر ڏسو.",
        clearSearch: "فلٽر صاف ڪريو",
        available: "موجود",
        reviews: "ريويو",
        experience: "تجربو",
        years: "سال",
        verified: "تصديق ٿيل",
        viewEntireFaculty: "تمام ڊاڪٽرن کي ڏسو",
        dr: "ڊاڪٽر",
        pkr: "روپيا",
        healthIntelligence: "صحت جي ڄاڻ",
        labReport: "ليب رپورٽ",
        analyzerPro: "تجزيو ڪندڙ پرو",
        labDescription: "ميڊيڪل رپورٽون يا رت جا ٽيسٽ اپ لوڊ ڪريو. سسٽم پاڻمرادو ان جو آسان <span class=\"font-bold text-white border-b-2 border-emerald-500/50 pb-0.5\">سنڌي ۽ اردو</span> ۾ خلاصو پيش ڪندو.",
        uploadReport: "رپورٽ اپ لوڊ ڪيو",
        openAIVision: "اوپن اي آءِ ويزن",
        biomarkers: "بائيو مارڪرز",
        analysisTime: "تجزئي جو وقت",
        emergencyNow: "ايمرجنسي هاڻي",
        emergencyOnDuty: "ايمرجنسي ڊيوٽي تي",
        emergencyOnly: "صرف ايمرجنسي دستياب ڊاڪٽر",
        urgentBook: "فوري"
    }
};

const DoctorDiscovery = ({
    doctors,
    loading,
    onBookAppointment,
    onShowAIModal,
    onViewProfile,
    searchTerm,
    setSearchTerm,
    selectedSpecialty,
    setSelectedSpecialty,
    showNearbyOnly,
    setShowNearbyOnly,
    userCoords,
    setUserCoords,
    hideHero = false,
    showInstantDoctorCard = false,
    onInstantDoctorClick = null,
    showCareJourneyCard = false,
    showLabAnalyzerCard = false,
    onShowLabModal = null,
    onAskDoctorClick = null,
    onAskAllDoctorsClick = null,
    showHealthInsightsCard = false,
    limitCount = null,
    onShowMoreDoctors = null,
    eliteDoctors = [],
    eliteLoading = false,
    onEmergencyBook = null
}) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const [showEmergencyOnly, setShowEmergencyOnly] = useState(false);

    // Calculate distance for all doctors if nearby only is active
    const doctorsWithDistance = doctors.map(d => {
        if (showNearbyOnly && userCoords) {
            const docLat = d.coordinates?.coordinates?.[1] || d.coordinates?.[1] || d.lat;
            const docLng = d.coordinates?.coordinates?.[0] || d.coordinates?.[0] || d.lng;
            if (docLat && docLng) {
                const R = 6371;
                const dLat = (docLat - userCoords.lat) * Math.PI / 180;
                const dLon = (docLng - userCoords.lng) * Math.PI / 180;
                const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(userCoords.lat * Math.PI / 180) * Math.cos(docLat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                const distance = R * c;
                return { ...d, distance };
            }
        }
        return d;
    });

    const currentSpecialties = [t.allSpecialties, ...new Set(doctorsWithDistance.map(d => d.specialty || d.specialization).filter(Boolean))];
    const knownSpecialties = [...new Set(doctorsWithDistance.map(d => d.specialty || d.specialization).filter(Boolean))];

    const filtered = doctorsWithDistance.map(d => {
        // 1. Specialty dropdown filter (supports partial match)
        const docSpec = d.specialty || d.specialization || '';
        const selectedSpec = (selectedSpecialty || 'all').toLowerCase();
        const allLabel = t.allSpecialties.toLowerCase();
        if (
            selectedSpec !== 'all' &&
            selectedSpec !== allLabel &&
            !matchesSpecialtyQuery(docSpec, selectedSpecialty)
        ) {
            return null;
        }

        // 2. Location Filter
        if (showNearbyOnly && userCoords) {
            if (d.distance !== undefined) {
                if (d.distance > 3) return null;
            } else {
                return null;
            }
        }

        // 3. Emergency duty filter (client-side; does not change API payload)
        if (showEmergencyOnly && !d.emergencyAvailableNow) {
            return null;
        }

        // 4. Search bar - name, specialty (partial), city, clinic
        const query = searchTerm.trim();
        const onDutyBoost = d.emergencyAvailableNow ? 50 : 0;
        if (!query) return { ...d, _score: 1 + onDutyBoost };

        const { match, score } = doctorMatchesSearch(d, query);
        return match ? { ...d, _score: score + onDutyBoost } : null;
    })
        .filter(Boolean)
        .sort((a, b) => b._score - a._score);

    const trimmedSearch = searchTerm.trim();
    const specialtySearch = trimmedSearch.length >= 2 && isLikelySpecialtySearch(trimmedSearch, knownSpecialties);
    const emptySpecialtyLabel = specialtySearch
        ? getMatchingSpecialtyLabel(trimmedSearch, knownSpecialties)
        : '';

    const eliteList = (eliteDoctors && eliteDoctors.length > 0)
        ? [...eliteDoctors].map(d => {
            if (showNearbyOnly && userCoords && d.distance === undefined) {
                const docLat = d.coordinates?.coordinates?.[1] || d.coordinates?.[1] || d.lat;
                const docLng = d.coordinates?.coordinates?.[0] || d.coordinates?.[0] || d.lng;
                if (docLat && docLng) {
                    const R = 6371;
                    const dLat = (docLat - userCoords.lat) * Math.PI / 180;
                    const dLon = (docLng - userCoords.lng) * Math.PI / 180;
                    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(userCoords.lat * Math.PI / 180) * Math.cos(docLat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
                    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                    return { ...d, distance: R * c };
                }
            }
            return d;
        }).sort((a, b) => {
            const ratingA = Number(a.rating || 0);
            const ratingB = Number(b.rating || 0);
            if (ratingB !== ratingA) return ratingB - ratingA;
            return (b.numReviews || 0) - (a.numReviews || 0);
        })
        : (doctorsWithDistance.filter(d => (d.rating || 0) >= 4.0).length > 0)
            ? doctorsWithDistance.filter(d => (d.rating || 0) >= 4.0).sort((a, b) => (b.rating || 0) - (a.rating || 0))
            : doctorsWithDistance.slice(0, 5);

    const isUrdu = activeLang === 'ur';

    return (
        <div className={`space-y-4 md:space-y-8 relative ${isRTL ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{
                __html: `
                    .no-scrollbar::-webkit-scrollbar { display: none; }
                    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    @keyframes float {
                        0%, 100% { transform: translateY(0px); }
                        50% { transform: translateY(-15px); }
                    }
                    .animate-float { animation: float 5s ease-in-out infinite; }
                    .local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }
                `
            }} />

            {/* AI HERO WIDGET */}
            {!hideHero && (
                <div className="relative mb-4 sm:mb-8 flex flex-col items-center px-2 sm:px-4 mt-2 sm:mt-0 md:mt-0 space-y-4 md:space-y-6 w-full max-w-7xl mx-auto">
                    {/* 1. AI DISEASE DETECTOR (SMART DISCOVERY) - SOLID DARK HERO */}
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={onShowAIModal}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onShowAIModal?.();
                            }
                        }}
                        aria-label={t.askAI}
                        className="relative z-10 overflow-hidden bg-[#0f172a] rounded-2xl sm:rounded-[2rem] p-4 sm:p-5 md:p-8 text-white shadow-xl border border-white/5 hover:border-[#38b6ff]/30 w-full max-w-5xl transition-all duration-300 cursor-pointer group hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-10px_rgba(26,115,232,0.25)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38b6ff]/50"
                    >
                        <div className={`relative z-20 flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6 lg:gap-8`}>
                            <div className={`flex-1 w-full space-y-2 sm:space-y-3 md:space-y-4 ${isRTL ? 'text-right' : 'text-center md:text-left'}`}>
                                <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full backdrop-blur-xl">
                                    <Sparkles size={12} className="text-[#7ed957] animate-pulse shrink-0" />
                                    <span className="text-[9px] sm:text-xs font-black uppercase tracking-widest text-[#7ed957]">{t.smartAIDiscovery}</span>
                                </div>
                                <h2
                                    className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tight leading-snug sm:leading-tight md:leading-none text-white drop-shadow-lg"
                                    dangerouslySetInnerHTML={{ __html: t.findPerfectExpert }}
                                />
                                <p className="text-slate-400 group-hover:text-slate-300 font-medium text-xs sm:text-sm md:text-base max-w-md mx-auto md:mx-0 leading-relaxed transition-colors">
                                    {t.aiDescription}
                                </p>
                                <div className="pt-1 space-y-2">
                                    <div className="group/input relative flex flex-col sm:flex-row items-stretch sm:items-center bg-[#1e293b]/80 backdrop-blur-md group-hover:bg-[#1e293b] border border-white/10 group-hover:border-[#7ed957]/40 rounded-2xl sm:rounded-full p-2 gap-2 sm:gap-0 transition-all duration-300 shadow-xl max-w-md w-full mx-auto md:mx-0">
                                        <span className="flex-1 px-3 sm:px-4 py-1.5 sm:py-0 text-slate-400 group-hover:text-white font-bold truncate text-xs sm:text-sm text-center sm:text-left transition-colors">{t.iFeel}</span>
                                        <span className="bg-[#38b6ff] group-hover:bg-[#2a9de6] text-white px-4 sm:px-6 py-2.5 rounded-xl sm:rounded-full font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#38b6ff]/30 transition-all flex items-center justify-center gap-2 w-full sm:w-auto shrink-0">
                                            <Bot size={14} /> {t.askAI}
                                        </span>
                                    </div>
                                    {onAskDoctorClick && (
                                        <div className="flex items-center gap-2 justify-center md:justify-start">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onAskDoctorClick();
                                                }}
                                                className="bg-[#7ed957] hover:bg-[#22c55e] text-white px-4 py-2 rounded-full font-black uppercase text-[10px] tracking-wider shadow-md shadow-[#7ed957]/20 transition-all flex items-center gap-1.5 active:scale-95"
                                            >
                                                <Stethoscope size={13} /> Chat with a Doctor
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="hidden lg:flex relative w-72 h-72 xl:w-80 xl:h-80 shrink-0 items-center justify-center pointer-events-none -mr-4">
                                <OptimizedImage
                                    src={aiHeroImage}
                                    alt="DocLink AI health assistant - symptom analysis and doctor recommendations"
                                    title="AI Health Assistant"
                                    width={320}
                                    height={320}
                                    loading="lazy"
                                    className="w-full h-full object-contain relative z-10 animate-float drop-shadow-2xl scale-[1.15] group-hover:scale-[1.2] transition-transform duration-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 2. LAB REPORT ANALYZER PRO - DEEP EMERALD GLASS */}
                    {showLabAnalyzerCard && (
                        <div
                            onClick={onShowLabModal}
                            className="relative overflow-hidden bg-slate-900 rounded-[2rem] p-5 md:p-8 text-white shadow-2xl border border-emerald-500/20 w-full max-w-7xl cursor-pointer group transition-all duration-500 hover:border-emerald-500/40 hover:-translate-y-1 hover:shadow-[0_15px_40px_-10px_rgba(16,185,129,0.3)]"
                        >
                            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-emerald-500/10 blur-[100px] -mr-20 -mt-20 group-hover:bg-emerald-500/20 transition-colors duration-700 pointer-events-none" />
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/5 blur-[80px] -ml-20 -mb-20 pointer-events-none" />

                            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
                                <div className={`flex-1 space-y-4 ${isRTL ? 'text-right' : 'text-center md:text-left'} max-w-xl`}>
                                    <div className="inline-flex items-center gap-3">
                                        <div className="px-4 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                            <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-emerald-400">{t.healthIntelligence}</span>
                                        </div>
                                    </div>

                                    <h2 className="text-3xl md:text-4xl font-black tracking-tight leading-tight text-white uppercase drop-shadow-sm">
                                        {t.labReport}<br />
                                        <span className="text-emerald-400">{t.analyzerPro}</span>
                                    </h2>

                                    <p
                                        className="text-slate-300 font-medium text-sm md:text-base leading-relaxed"
                                        dangerouslySetInnerHTML={{ __html: t.labDescription }}
                                    />

                                    <div className="flex flex-wrap items-center gap-4 pt-1 justify-center md:justify-start">
                                        <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-900 px-6 py-3 rounded-full font-black uppercase text-[10px] tracking-widest shadow-xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center gap-2">
                                            <FileUp className="w-4 h-4" /> {t.uploadReport}
                                        </button>
                                        <span className="text-[10px] font-bold text-slate-300 tracking-widest uppercase flex items-center gap-1.5 bg-white/5 border border-white/5 px-4 py-2.5 rounded-full">
                                            <Sparkles className="w-3 h-3 text-emerald-400" /> {t.openAIVision}
                                        </span>
                                    </div>
                                </div>

                                {/* MIDDLE STATS - Fills the empty space */}
                                <div className="hidden md:flex flex-col gap-4 mx-auto border-l border-white/10 pl-8">
                                    <div className="flex flex-col">
                                        <span className="text-xl font-bold text-white">100+</span>
                                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">{t.biomarkers}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xl font-bold text-emerald-400">0.5s</span>
                                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">{t.analysisTime}</span>
                                    </div>
                                </div>

                                {/* RIGHT ICON BOX */}
                                <div className="hidden md:flex relative w-40 h-40 shrink-0 items-center justify-center bg-white/5 border border-white/10 rounded-3xl shadow-2xl backdrop-blur-xl transform rotate-3 group-hover:rotate-0 transition-all duration-500">
                                    <div className="absolute inset-0 bg-emerald-500/10 rounded-3xl" />
                                    <FileText className="w-16 h-16 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)] z-10" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* QUICK HELP CARDS */}
            {(showInstantDoctorCard || showCareJourneyCard || onAskDoctorClick || onAskAllDoctorsClick) && (
                <div className={`max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 mb-10 lg:mb-16`}>
                    {onAskAllDoctorsClick && (
                        <div
                            onClick={onAskAllDoctorsClick}
                            className="group relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-6 text-slate-900 dark:text-white cursor-pointer shadow-sm border border-slate-200 dark:border-slate-800 transition-all duration-300 ease-out hover:shadow-lg hover:border-[#7ed957]/30 flex flex-col min-h-[200px]"
                        >
                            <div className={`relative z-10 flex-1 flex flex-col justify-between ${isRTL ? 'text-right' : 'text-left'}`}>
                                <div>
                                    <div className={`flex items-center justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <div className="w-12 h-12 bg-[#7ed957]/10 border border-[#7ed957]/20 rounded-2xl flex items-center justify-center text-[#7ed957]">
                                            <MessageSquare size={22} />
                                        </div>
                                        <span className="px-3 py-1 rounded-full bg-[#7ed957]/10 border border-[#7ed957]/20 text-[#7ed957] font-black text-[9px] uppercase tracking-wider">
                                            Multi-Expert
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-black uppercase tracking-tight leading-tight">Ask All Doctors</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-2 leading-relaxed">
                                        Post one question - get answers from every verified doctor. Your identity stays hidden.
                                    </p>
                                </div>
                                <div className="pt-4 mt-auto">
                                    <button type="button" className="bg-[#38b6ff] hover:bg-[#2a9de6] text-white px-5 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 active:scale-95">
                                        <span>Ask Now</span>
                                        <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    {onAskDoctorClick && (
                        <div
                            onClick={onAskDoctorClick}
                            className="group relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-6 text-slate-900 dark:text-white cursor-pointer shadow-sm border border-slate-200 dark:border-slate-800 transition-all duration-300 ease-out hover:shadow-lg hover:border-[#38b6ff]/30 flex flex-col min-h-[200px]"
                        >
                            <div className={`relative z-10 flex-1 flex flex-col justify-between ${isRTL ? 'text-right' : 'text-left'}`}>
                                <div>
                                    <div className={`flex items-center justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <div className="w-12 h-12 bg-[#38b6ff]/10 border border-[#38b6ff]/20 rounded-2xl flex items-center justify-center text-[#38b6ff]">
                                            <Stethoscope size={22} />
                                        </div>
                                        <span className="px-3 py-1 rounded-full bg-[#38b6ff]/10 border border-[#38b6ff]/20 text-[#38b6ff] font-black text-[9px] uppercase tracking-wider">
                                            Identity Hidden
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-black uppercase tracking-tight leading-tight">Chat with a Doctor</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-2 leading-relaxed">
                                        Message a doctor privately for trusted advice. Only your age and gender are shared.
                                    </p>
                                </div>
                                <div className="pt-4 mt-auto">
                                    <button type="button" className="bg-[#7ed957] hover:bg-[#22c55e] text-white px-5 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider shadow-md shadow-green-500/20 transition-all flex items-center gap-1.5 active:scale-95">
                                        <span>Start Chat</span>
                                        <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    {showInstantDoctorCard && (
                        <div
                            onClick={onInstantDoctorClick}
                            className="group relative overflow-hidden bg-white dark:from-[#7ed957]/10 dark:via-slate-900 dark:to-[#7ed957]/5 rounded-2xl p-6 text-slate-900 dark:text-white cursor-pointer shadow-sm border border-slate-200 dark:border-[#7ed957]/20 transition-all duration-300 ease-out hover:shadow-lg hover:border-[#38b6ff]/30 flex flex-col min-h-[200px]"
                        >
                            <div className={`absolute bottom-0 w-1/2 h-full opacity-10 pointer-events-none ${isRTL ? 'left-0 scale-x-[-1]' : 'right-0'}`}>
                                <OptimizedImage
                                    src={doctorConsultImage}
                                    alt="Doctor consultation - instant telehealth support"
                                    loading="lazy"
                                    className="object-cover h-full w-full"
                                />
                            </div>
                            <div className={`relative z-10 flex-1 flex flex-col justify-between ${isRTL ? 'text-right' : 'text-left'}`}>
                                <div>
                                    <div className="mb-4">
                                        <div className="w-12 h-12 bg-[#7ed957]/10 border border-[#7ed957]/20 rounded-2xl flex items-center justify-center text-[#7ed957]">
                                            <Phone size={22} />
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-black uppercase tracking-tight leading-tight text-slate-900 dark:text-white">{t.talkToDoctor}</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-2 leading-relaxed">{t.instantConsultHub}</p>
                                </div>
                                <div className="pt-4 mt-auto">
                                    <button type="button" className="bg-[#7ed957] hover:bg-[#22c55e] text-white px-5 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider shadow-md shadow-green-500/20 transition-all flex items-center gap-1.5 active:scale-95">
                                        <span>Open Consult</span>
                                        <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    {showCareJourneyCard && (
                        <div className={`group relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 ease-out hover:shadow-lg hover:border-[#38b6ff]/30 flex flex-col min-h-[200px] ${isRTL ? 'text-right' : 'text-left'}`}>
                            <div className={`absolute top-0 w-40 h-full opacity-10 ${isRTL ? 'left-0 scale-x-[-1]' : 'right-0'}`}>
                                <OptimizedImage
                                    src={carePathwayPortrait}
                                    alt="Patient care journey - from symptoms to appointment"
                                    loading="lazy"
                                    className="object-cover h-full"
                                />
                            </div>
                            <div className="relative z-10 flex-1 flex flex-col justify-between">
                                <div>
                                    <div className={`flex items-center gap-3 mb-4 ${isRTL ? 'justify-end' : ''}`}>
                                        <div className="w-8 h-8 rounded-xl bg-[#7ed957]/10 flex items-center justify-center">
                                            <ShieldCheck className="text-[#7ed957]" size={18} />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t.yourJourney}</span>
                                    </div>
                                    <h3 className="text-xl font-black uppercase tracking-tight leading-tight text-slate-900 dark:text-white">{t.yourJourney}</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-2 leading-relaxed">From symptoms to care - we guide you every step.</p>
                                </div>
                                <div className={`flex gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    {[
                                        { Icon: Activity, name: isRTL ? 'علامات' : 'Symptoms', color: 'text-[#38b6ff]' },
                                        { Icon: User, name: isRTL ? 'ڈاکٹر' : 'Match', color: 'text-[#7ed957]' },
                                        { Icon: Search, name: isRTL ? 'تلاش' : 'Book', color: 'text-[#38b6ff]' },
                                        { Icon: Calendar, name: isRTL ? 'وقت' : 'Care', color: 'text-[#7ed957]' }
                                    ].map(({ Icon, name, color }, i) => (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                                            <div className={`w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-center ${color} shrink-0`}>
                                                <Icon size={14} />
                                            </div>
                                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-wide truncate max-w-full">{name}</span>
                                            <span className="text-[7px] font-bold text-slate-300">0{i + 1}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            )}


            {/* TOP CHOICE CAROUSEL */}
            {
                !hideHero && eliteList.length > 0 && (
                    <div className="w-screen relative right-1/2 left-1/2 mr-[-50vw] ml-[-50vw] mb-20 overflow-hidden">
                        <div className="flex items-center justify-between mb-12 px-4 md:px-8">
                            <div className="flex items-center gap-6">
                                <div className="relative">
                                    <div className="w-16 h-16 rounded-[1.5rem] bg-amber-500 flex items-center justify-center text-white shadow-[0_20px_40px_-10px_rgba(245,158,11,0.4)] md:-rotate-3">
                                        <Star size={28} className="fill-white" />
                                    </div>
                                    <div className={`absolute -top-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm ${isRTL ? '-left-1' : '-right-1'}`}>
                                        <Sparkles size={12} className="text-amber-500 animate-pulse" />
                                    </div>
                                </div>
                                <div className={isRTL ? 'text-right' : 'text-left'}>
                                    <h3 className="text-3xl md:text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{t.ourTopChoice}</h3>
                                    <p className={`text-[10px] sm:text-[11px] font-black text-amber-500 uppercase tracking-[0.3em] mt-2 flex items-center gap-2 ${isRTL ? 'justify-end' : ''}`}>
                                        <span className="w-8 h-[2px] bg-amber-500/40"></span>
                                        {t.highlyRecommended}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-6 overflow-x-auto pb-10 no-scrollbar snap-x px-4 md:px-8">
                            {eliteList.map((doc) => (
                                <div
                                    key={doc.id}
                                    onClick={() => onViewProfile(doc)}
                                    className="snap-start shrink-0 w-[260px] md:w-[300px] group relative overflow-hidden rounded-3xl border border-amber-100/80 p-6 shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer flex flex-col items-center text-center gap-5 bg-amber-50"
                                >
                                    <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-amber-200/25 blur-2xl" />
                                    <div className="pointer-events-none absolute -bottom-12 -left-8 w-32 h-32 rounded-full bg-orange-100/30 blur-2xl" />
                                    <div className="relative z-10 w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-white/90 shadow-md group-hover:scale-105 transition-transform duration-500 bg-white">
                                        {doc.profileImage ? (
                                            <OptimizedImage
                                                src={getProfileImageUrl(doc.profileImage, { width: 224 })}
                                                alt={`Dr. ${doc.name} - ${doc.specialization || doc.specialty || 'medical specialist'}`}
                                                title={`Dr. ${doc.name}`}
                                                width={112}
                                                height={112}
                                                loading="lazy"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                <User size={32} />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-1 relative z-10">
                                        <div className={`flex items-center justify-center gap-2 mb-1 flex-wrap ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <div className={`flex items-center gap-1.5 px-3 py-1 bg-amber-100 rounded-full w-fit ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <Star size={12} className="text-amber-500 fill-amber-500" />
                                                <span className="text-xs font-bold text-amber-700" dir="ltr">{Number(doc.rating || 0).toFixed(1)}</span>
                                            </div>
                                            {doc.emergencyAvailableNow && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (onEmergencyBook) onEmergencyBook(doc, true);
                                                        else onBookAppointment(doc, true);
                                                    }}
                                                    className="flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full w-fit border border-red-200 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all cursor-pointer shadow-sm hover:shadow-md hover:shadow-red-500/20 active:scale-95"
                                                    dir="ltr"
                                                    title="Tap to book emergency appointment"
                                                >
                                                    <AlertCircle size={10} className="animate-pulse" />
                                                    <span className="text-[10px] font-bold uppercase">{t.urgentBook}</span>
                                                    <span className="text-[8px] font-medium opacity-70 hidden sm:inline">Tap to book</span>
                                                </button>
                                            )}
                                            {doc.distance !== undefined && doc.distance !== null && (
                                                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full w-fit border border-amber-200" dir="ltr">
                                                    <MapPin size={10} className="text-amber-500" />
                                                    <span className="text-xs font-bold">{doc.distance.toFixed(1)} km</span>
                                                </div>
                                            )}
                                        </div>
                                        <h4 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight leading-tight group-hover:text-amber-600 transition-colors line-clamp-1">
                                            {t.dr} {translateName(doc.name.replace(/^(Dr\.|Dr)\s*/i, ''), activeLang)}
                                        </h4>
                                        <p className="text-[10px] sm:text-xs font-bold text-amber-500 uppercase tracking-widest">{translateSpecialty(doc.specialty, activeLang)}</p>
                                    </div>

                                    <div className={`relative z-10 w-full pt-5 border-t border-amber-100/70 flex items-center justify-between mt-auto ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <div className={isRTL ? 'text-right' : 'text-left'}>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{t.consultFee}</p>
                                            <p className="text-base font-black text-slate-900 leading-none" dir="ltr">{doc.fees || 0} {t.pkr}</p>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                            className="bg-amber-500 text-white px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-bold uppercase tracking-widest hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/20 active:scale-95"
                                        >
                                            {t.bookNow}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )
            }

            {/* RESULTS LIST */}
            <div className="w-full mx-auto px-4 md:px-8 pt-4 pb-8" id="doctors">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 sm:gap-6 px-2 sm:px-4">
                    <div className="flex items-center gap-4 sm:gap-5 flex-row">
                        <div className="relative">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-[1.5rem] sm:rounded-[2rem] bg-[#38b6ff] flex items-center justify-center text-white shadow-[0_20px_40px_-10px_rgba(26,115,232,0.4)] -rotate-3">
                                <Stethoscope size={24} className="sm:w-[28px] sm:h-[28px]" />
                            </div>
                            <div className={`absolute -top-1 w-5 h-5 sm:w-6 sm:h-6 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-sm ${isRTL ? '-left-1' : '-right-1'}`}>
                                <Sparkles size={10} className="sm:w-[12px] sm:h-[12px] text-[#38b6ff] animate-pulse" />
                            </div>
                        </div>
                        <div className={isRTL ? 'text-right' : 'text-left'}>
                            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">{t.availableSpecialists}</h3>
                            <p className={`text-[9px] sm:text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] sm:tracking-[0.4em] mt-1.5 sm:mt-2 flex items-center gap-1.5 sm:gap-2 ${isRTL ? 'justify-end' : ''}`}>
                                <span className="w-6 sm:w-8 h-[2px] bg-slate-200 dark:bg-slate-700"></span>
                                {showEmergencyOnly
                                    ? t.emergencyOnly
                                    : t.specializedProfessionalsFound.replace('{count}', filtered.length)}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowEmergencyOnly(prev => !prev)}
                        className={`self-start md:self-center flex items-center gap-2 px-4 py-2.5 rounded-full border transition-all text-[10px] font-black uppercase tracking-widest shadow-sm hover:shadow-md ${
                            showEmergencyOnly
                                ? 'bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/25 hover:bg-red-600'
                                : 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/40 hover:bg-red-50 hover:border-red-300'
                        }`}
                        title={showEmergencyOnly ? 'Show all doctors' : 'Show only emergency-available doctors'}
                    >
                        <AlertCircle className={`w-3.5 h-3.5 ${showEmergencyOnly ? 'animate-pulse' : ''}`} />
                        {t.emergencyNow}
                    </button>
                </div>

                <div className={`grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 p-2 sm:p-4 w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                    {loading ? (
                        Array(limitCount || 4).fill(0).map((_, i) => <DoctorCardSkeleton key={i} />)
                    ) : filtered.length === 0 ? (
                        <div className="col-span-full py-16 sm:py-20 text-center bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] sm:rounded-[4rem] border-2 border-dashed border-slate-200 dark:border-slate-800 px-6">
                            <p className="text-xl sm:text-2xl font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                {specialtySearch
                                    ? t.noDoctorsForSpecialty.replace('{specialty}', emptySpecialtyLabel)
                                    : t.noMatchingExperts}
                            </p>
                            {specialtySearch && (
                                <p className="mt-3 text-sm font-medium text-slate-400 dark:text-slate-500 max-w-md mx-auto">
                                    {t.noDoctorsForSpecialtyHint}
                                </p>
                            )}
                            <button
                                onClick={() => { setSearchTerm(''); setSelectedSpecialty(t.allSpecialties); }}
                                className="mt-6 px-6 sm:px-8 py-2.5 sm:py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl font-black uppercase text-[10px] sm:text-[12px] shadow-sm"
                            >
                                {t.clearSearch}
                            </button>
                        </div>
                    ) : (
                        filtered.map((doc) => (
                            <div
                                key={doc.id}
                                onClick={() => onViewProfile(doc)}
                                className="group relative rounded-2xl border border-slate-200 p-4 flex flex-col hover:shadow-lg hover:border-[#38b6ff]/30 transition-all duration-300 cursor-pointer overflow-hidden bg-white dark:bg-slate-900 justify-between"
                            >
                                 <div className={`flex items-start gap-4 relative z-10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    {/* Simplified Avatar */}
                                    <div className="shrink-0 relative">
                                        <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-800 border-2 border-white/90 dark:border-slate-800 shadow-sm">
                                            {doc.profileImage ? (
                                                <OptimizedImage
                                                    src={getProfileImageUrl(doc.profileImage, { width: 192 })}
                                                    alt={`Dr. ${doc.name} - ${doc.specialization || doc.specialty || 'medical specialist'}`}
                                                    title={`Dr. ${doc.name}`}
                                                    width={96}
                                                    height={96}
                                                    loading="lazy"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <User size={28} />
                                                </div>
                                            )}
                                        </div>
                                         <div className={`absolute -bottom-1 ${isRTL ? '-left-1' : '-right-1'} bg-[#38b6ff] text-white p-1 rounded-lg border-2 border-white dark:border-slate-900 shadow-md`}>
                                            <ShieldCheck size={12} />
                                        </div>
                                    </div>

                                    {/* Header Info */}
                                    <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                                        <div className={`flex flex-wrap items-center gap-2 mb-2 ${isRTL ? 'justify-end' : ''}`}>
                                            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#dcfce7] text-[#16a34a] rounded-lg text-[9px] font-black uppercase tracking-wider border border-[#86efac]">
                                                <div className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                                                {t.available}
                                            </div>
                                            {doc.emergencyAvailableNow && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (onEmergencyBook) onEmergencyBook(doc, true);
                                                        else onBookAppointment(doc, true);
                                                    }}
                                                    className="flex items-center gap-1.5 px-2 py-0.5 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg text-[9px] font-black uppercase tracking-wider border border-red-200 dark:border-red-500/30 hover:bg-red-500 hover:text-white hover:border-red-500 dark:hover:bg-red-500 dark:hover:text-white transition-all cursor-pointer shadow-sm hover:shadow-md hover:shadow-red-500/20 active:scale-95"
                                                    title="Tap to book emergency appointment"
                                                >
                                                    <AlertCircle size={10} className="animate-pulse" />
                                                    {t.emergencyOnDuty}
                                                </button>
                                            )}
                                            {doc.distance !== undefined && doc.distance !== null && (
                                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#e6f5ff] dark:bg-[#38b6ff]/10 text-[#38b6ff] dark:text-slate-300 rounded-lg text-[9px] font-black uppercase tracking-wider border border-[#38b6ff]/20 dark:border-[#38b6ff]/20" dir="ltr">
                                                    <MapPin size={10} className="text-[#38b6ff]" />
                                                    <span>{doc.distance.toFixed(1)} km</span>
                                                </div>
                                            )}
                                            {Number(doc.rating) > 0 && (
                                                <div className="flex items-center gap-1 text-amber-500 font-bold text-xs" dir="ltr">
                                                    <Star size={12} className="fill-amber-500" />
                                                    {Number(doc.rating).toFixed(1)}
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight line-clamp-1 mb-1">
                                            {t.dr} {translateName(doc.name.replace(/^(Dr\.|Dr)\s*/i, ''), activeLang)}
                                        </h3>
                                         <p className="text-xs font-semibold text-[#16a34a] dark:text-[#7ed957] uppercase tracking-wide mb-2">
                                            {translateSpecialty(doc.specialty, activeLang)}
                                        </p>

                                        {/* Simple Linear Stats */}
                                        <div className={`flex items-center gap-3 text-slate-400 text-[10px] font-bold uppercase tracking-tight ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <div className="flex items-center gap-1">
                                                <Activity size={12} className="text-slate-300" />
                                                <span>{doc.experience}+ {t.years}</span>
                                            </div>
                                            <div className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                                            <div
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onViewProfile(doc, 'reviews');
                                                }}
                                                 className="flex items-center gap-1 hover:text-[#38b6ff] transition-colors cursor-pointer"
                                            >
                                                <MessageSquare size={12} className="text-slate-300" />
                                                <span>{doc.numReviews} {t.reviews}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* Footer Area */}
                                <div className={`relative z-10 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/50 flex flex-wrap items-center justify-between gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <div className={isRTL ? 'text-right' : 'text-left'}>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t.consultFee}</p>
                                        <div className="flex items-baseline gap-1" dir="ltr">
                                            <span className="text-xl font-black text-slate-900 dark:text-white">{doc.fees}</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">{t.pkr}</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 min-w-0">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const query = encodeURIComponent(`${doc.clinicName || 'Clinic'}, ${doc.address || ''} ${doc.city || ''} (Dr. ${doc.name.replace(/^(Dr\.|Dr)\s*/i, '')})`);
                                                window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener,noreferrer');
                                            }}
                                            className="w-11 h-11 flex items-center justify-center bg-white/70 dark:bg-slate-800 text-[#38b6ff] hover:bg-[#e6f5ff] rounded-xl transition-all border border-slate-200 dark:border-slate-700 active:scale-95"
                                            title={t.clinicMap}
                                        >
                                            <MapPin size={18} />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                            className="px-6 h-11 bg-[#38b6ff] dark:bg-[#38b6ff] text-white font-black uppercase text-[10px] tracking-widest rounded-xl hover:bg-[#2a9de6] hover:text-white transition-all shadow-xl shadow-[#38b6ff]/20 active:scale-95 flex items-center gap-2 whitespace-nowrap"
                                        >
                                            {t.bookNow}
                                            <ArrowRight size={14} className={isRTL ? 'rotate-180' : ''} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {limitCount && filtered.length > limitCount && (
                    <div className="flex justify-center py-16">
                        <button
                            onClick={onShowMoreDoctors}
                            className={`bg-white dark:bg-slate-900 px-10 py-5 rounded-full border-2 border-slate-200 dark:border-slate-800 hover:border-[#38b6ff] hover:bg-[#e6f5ff] transition-all shadow-2xl font-black uppercase text-[10px] tracking-[0.3em] flex items-center gap-6 group hover:-translate-y-2 ${isRTL ? 'flex-row-reverse' : ''}`}
                        >
                            {t.viewEntireFaculty}
                            <ArrowRight className={`transition-transform ${isRTL ? 'rotate-180 group-hover:-translate-x-2' : 'group-hover:translate-x-2'}`} />
                        </button>
                    </div>
                )}
            </div>
        </div >
    );
};

export default DoctorDiscovery;
