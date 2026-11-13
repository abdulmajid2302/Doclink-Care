
import React, { useState, useEffect, useMemo } from 'react';
import {
    HelpCircle, Search, MessageSquare, Phone, Mail,
    ChevronRight, BookOpen, User, Calendar, Shield,
    ArrowRight, Activity, Sparkles, ArrowLeft,
    CheckCircle2, Globe, ShieldCheck, X, ChevronDown,
    FileText
} from 'lucide-react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../contexts/TranslationContext';
import logo from '../../assets/logo.png';

const translations = {
    en: {
        helpHero: "How can we help you today?",
        howToHelp: "How can we help you",
        today: "today?",
        searchPlaceholder: "Search knowledge base...",
        startAIGuidance: "Start AI Guidance",
        helpKnowledgeBase: "Help Knowledge Base",
        browseCategories: "Browse Categories",
        searchResults: "Search Results",
        commonQuestions: "Common Questions",
        stillHaveQuestions: "Still have Questions?",
        contactSupportNote: "Contact our dedicated support team directly for any assistance or inquiries.",
        emailUs: "Email Us",
        instantResponse: "Instant Response Team",
        photoPreview: "Photo Preview",
        knowledgeArticles: "Knowledge Base Articles",
        viewDetails: "View Details",
        signIn: "Sign In",
        joinNow: "Join Now",
        myDashboard: "My Dashboard"
    },
    ur: {
        helpHero: "آج ہم آپ کی کیا مدد کر سکتے ہیں؟",
        howToHelp: "آج ہم آپ کی",
        today: "کیا مدد کر سکتے ہیں؟",
        searchPlaceholder: "نالج بیس تلاش کریں...",
        startAIGuidance: "AI رہنمائی شروع کریں",
        helpKnowledgeBase: "ہیلپ نالج بیس",
        browseCategories: "اقسام دیکھیں",
        searchResults: "تلاش کے نتائج",
        commonQuestions: "عام سوالات",
        stillHaveQuestions: "ابھی بھی سوالات ہیں؟",
        contactSupportNote: "کسی بھی مدد یا انکوائری کے لئے ہماری سپورٹ ٹیم سے براہ راست رابطہ کریں۔",
        emailUs: "ہمیں ای میل کریں",
        instantResponse: "فوری رسپانس ٹیم",
        photoPreview: "تصویر کا پیش نظارہ",
        knowledgeArticles: "نالج بیس مضامین",
        viewDetails: "تفصیلات دیکھیں",
        signIn: "سائن ان",
        joinNow: "ابھی شامل ہوں",
        myDashboard: "میرا ڈیش بورڈ"
    },
    sd: {
        helpHero: "اڄ اسان توهان جي ڪهڙي مدد ڪري سگهون ٿا؟",
        howToHelp: "اڄ اسان توهان جي",
        today: "ڪهڙي مدد ڪري سگهون ٿا؟",
        searchPlaceholder: "نالج بيس ڳوليون...",
        startAIGuidance: "AI رهنمائي شروع ڪريو",
        helpKnowledgeBase: "هيلپ نالج بيس",
        browseCategories: "قسم ڏسو",
        searchResults: "ڳولا جا نتيجا",
        commonQuestions: "عام سوال",
        stillHaveQuestions: "اڃا به سوال آهن؟",
        contactSupportNote: "ڪنهن به مدد يا انڪوائري لاءِ اسان جي سپورٽ ٽيم سان سڌو رابطو ڪريو.",
        emailUs: "اسان کي اي ميل ڪريو",
        instantResponse: "فوري رسپانس ٽيم",
        photoPreview: "تصوير جو پيش نظارو",
        knowledgeArticles: "نالج بيس مضمون",
        viewDetails: "تفصيل ڏسو",
        signIn: "سائين ان",
        joinNow: "هاڻي شامل ٿيو",
        myDashboard: "منهنجو ڊيش بورڊ"
    }
};

const HelpCenter = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeFaq, setActiveFaq] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    // Same layout in every language: only the words change.
    const isRTL = false;
    const isLocal = activeLang === 'ur' || activeLang === 'sd';
    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';
    const t = translations[activeLang];

    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";

    useEffect(() => {
        const patientStored = localStorage.getItem('patientData');
        const doctorStored = localStorage.getItem('doctorData');

        if (patientStored) {
            try {
                const parsed = JSON.parse(patientStored);
                setUser(parsed);
                setRole('patient');
            } catch (err) { console.error(err); }
        } else if (doctorStored) {
            try {
                const parsed = JSON.parse(doctorStored);
                setUser(parsed);
                setRole('doctor');
            } catch (err) { console.error(err); }
        }
    }, []);

    const handleLogout = () => {
        if (role === 'patient') localStorage.removeItem('patientData');
        if (role === 'doctor') localStorage.removeItem('doctorData');
        localStorage.removeItem('token');
        setUser(null);
        setRole(null);
        navigate('/');
    };

    const categories = useMemo(() => [
        {
            id: 'start',
            title: isUrdu ? "شروعات کریں" : isSindhi ? "شروعات ڪريو" : "Getting Started",
            desc: isUrdu ? "ڈاک لنک پر نئے ہیں؟ اپنا پروفائل سیٹ کرنے اور اپنا سفر شروع کرنے کا طریقہ جانیں۔" : isSindhi ? "ڊاڪ لنڪ تي نوان آهيو؟ پنهنجو پروفائيل سيٽ ڪرڻ ۽ پنهنجو سفر شروع ڪرڻ جو طريقو ڄاڻو." : "New to DocLink? Learn how to set up your profile and start your journey.",
            icon: HelpCircle,
            color: "bg-blue-500",
            keywords: ["setup", "profile", "account", "register", "join", "شروع", "پروفائل", "سفر"],
            articles: [
                { title: isUrdu ? "مریض کا اکاؤنٹ کیسے بنایا جائے" : isSindhi ? "مريض جو اکائونٽ ڪيئن ٺاهجي" : "How to create a Patient Account", content: isUrdu ? "اکاؤنٹ بنانے کے لیے، ہوم پیج پر 'سائن اپ' پر کلک کریں۔ 'مریض' کا انتخاب کریں، اپنی تفصیلات درج کریں اور اپنی ای میل کی تصدیق کریں۔" : isSindhi ? "اکائونٽ ٺاهڻ لاءِ، هوم پيج تي 'سائن اپ' تي ڪلڪ ڪريو. 'مريض' چونڊيو، پنهنجا تفصيل داخل ڪريو ۽ پنهنجي اي ميل جي تصديق ڪيو." : "To create an account, click on 'Sign Up' in the homepage. Choose 'Patient', fill in your details, and verify your email." },
                { title: isUrdu ? "ڈاکٹر پروفائل مکمل کرنا" : isSindhi ? "ڊاڪٽر پروفائيل مڪمل ڪرڻ" : "Completing your Doctor Profile", content: isUrdu ? "ڈاکٹروں کو ہماری ایڈمن ٹیم سے منظوری حاصل کرنے کے لیے PMDC تصدیق، کلینک کی تفصیلات اور کام کے اوقات فراہم کرنے چاہئیں۔" : isSindhi ? "ڊاڪٽرن کي اسان جي ايڊمن ٽيم کان منظوري حاصل ڪرڻ لاءِ PMDC تصديق، ڪلينڪ جا تفصيل ۽ ڪم جا ڪلاڪ مهيا ڪرڻ گهرجن." : "Doctors must provide PMDC verification, clinic details, and working hours to get approved by our admin team." },
                { title: isUrdu ? "پروفائل تصویر اپ ڈیٹ کرنا" : isSindhi ? "پروفائيل تصوير اپڊيٽ ڪرڻ" : "Updating Profile Picture", content: isUrdu ? "پروفائل کی ترتیبات پر جائیں، کیمرے کے آئیکن پر کلک کریں، اور 5MB سے کم کی ایک پیشہ ور تصویر اپ لوڈ کریں۔" : isSindhi ? "پروفائيل سيٽنگز تي وڃو، ڪئميرا جي آئڪن تي ڪلڪ ڪريو، ۽ 5MB کان گهٽ هڪ پيشي ورانه تصوير اپ لوڊ ڪريو." : "Go to Profile Settings, click on the camera icon, and upload a professional JPG or PNG file under 5MB." }
            ]
        },
        {
            id: 'appointments',
            title: isUrdu ? "اپوائنٹمنٹس" : isSindhi ? "اپائنٽمينٽس" : "Appointments",
            desc: isUrdu ? "طبی سیشنز کی بکنگ، دوبارہ شیڈولنگ یا منسوخی میں مدد حاصل کریں۔" : isSindhi ? "طبي سيشنن جي بکنگ، ٻيهر شيڊولنگ يا منسوخي ۾ مدد حاصل ڪريو." : "Help with booking, rescheduling, or canceling your medical sessions.",
            icon: Calendar,
            color: "bg-[#38b6ff]",
            keywords: ["booking", "schedule", "cancel", "doctor", "time", "date", "بکنگ", "وقت", "تاريخ"],
            articles: [
                { title: isUrdu ? "ماہرین کی تلاش" : isSindhi ? "ماهرن جي ڳولا" : "Searching for Specialists", content: isUrdu ? "شہر، تجربہ یا مشاورت کی فیس کے لحاظ سے ماہرین کو فلٹر کرنے کے لیے 'ڈاکٹرز تلاش کریں' ٹیب کا استعمال کریں۔" : isSindhi ? "شھر، تجربي يا مشوري جي فيس جي لحاظ سان ماهرن کي فلٽر ڪرڻ لاءِ 'ڊاڪٽر ڳوليو' ٽيب استعمال ڪريو." : "Use the 'Find Doctors' tab to filter specialists by city, experience, or consultation fees." },
                { title: isUrdu ? "بکنگ کیسے منسوخ کی جائے" : isSindhi ? "بڪنگ ڪيئن منسوخ ڪجي" : "How to Cancel a Booking", content: isUrdu ? "'میری اپوائنٹمنٹس' پر جائیں، مخصوص وزٹ تلاش کریں اور 'منسوخ کریں' پر کلک کریں۔ براہ کرم ہماری 2 گھنٹے کی منسوخی کی پالیسی نوٹ کریں۔" : isSindhi ? "'منهنجون اپائنٽمينٽس' تي وڃو، مخصوص وزٽ ڳوليو ۽ 'منسوخ ڪريو' تي ڪلڪ ڪريو. مهرباني ڪري اسان جي 2 ڪلاڪن جي منسوخي جي پاليسي نوٽ ڪيو." : "Navigate to 'My Appointments', find the specific visit, and click 'Cancel'. Please note our 2-hour cancellation policy." },
                { title: isUrdu ? "ہنگامی بکنگ" : isSindhi ? "هنگامي بڪنگ" : "Emergency Bookings", content: isUrdu ? "فوری دیکھ بھال کے لیے، تلاش کے نتائج میں 'فوری دستیابی' بیج کے حامل ڈاکٹروں کو تلاش کریں۔" : isSindhi ? "فوري سار سنڀال لاءِ، ڳولا جي نتيجن ۾ 'فوري دستياب' بيج رکندڙ ڊاڪٽرن کي ڳوليو." : "For urgent care, look for doctors with the 'Instant Availability' badge in the search results." }
            ]
        },
        {
            id: 'security',
            title: isUrdu ? "سیکیورٹی اور پرائیویسی" : isSindhi ? "سڪيورٽي ۽ پرائيويسي" : "Security & Privacy",
            desc: isUrdu ? "ہم آپ کے ڈیٹا کی حفاظت کیسے کرتے ہیں اور آپ کی اکاؤنٹ سیکیورٹی کا انتظام کیسے کرتے ہیں۔" : isSindhi ? "اسان توهان جي ڊيٽا جي حفاظت ڪيئن ڪريون ٿا ۽ توهان جي اکائونٽ سڪيورٽي کي ڪيئن منظم ڪريون ٿا." : "How we protect your data and how to manage your account security.",
            icon: ShieldCheck,
            color: "bg-indigo-500",
            keywords: ["privacy", "security", "data", "encryption", "password", "hipaa", "حفاظت", "ڊيٽا", "پاسورڊ"],
            articles: [
                { title: isUrdu ? "ڈیٹا کی خفیہ کاری (انکرپشن)" : isSindhi ? "ڊيٽا جي انڪرپشن" : "Data Encryption Standards", content: isUrdu ? "تمام مریض اور ڈاکٹر کے درمیان مواصلات 256-bit AES انکرپشن کے ذریعہ محفوظ ہیں۔" : isSindhi ? "سموريون مريض ۽ ڊاڪٽر جي وچ ۾ گفتگو 256-bit AES انڪرپشن ذريعي محفوظ آهن." : "All patient-doctor communications are protected by 256-bit AES encryption." },
                { title: isUrdu ? "اپنا پاس ورڈ ری سیٹ کرنا" : isSindhi ? "پنهنجو پاسورڊ ريسٽ ڪرڻ" : "Resetting your Password", content: isUrdu ? "لاگ ان اسکرین پر 'پاس ورڈ بھول گئے' پر کلک کریں، اپنی رجسٹرڈ ای میل درج کریں، اور اپنی ان باکس میں بھیجا گیا لنک فالو کریں۔" : isSindhi ? "لاگ ان اسڪرين تي 'پاسورڊ وسري ويو' تي ڪلڪ ڪريو، پنهنجي رجسٽرڊ اي ميل داخل ڪريو، ۽ پنهنجي انباڪس ۾ موڪليل لنڪ فالو ڪريو." : "Click 'Forgot Password' on the login screen, enter your registered email, and follow the link sent to your inbox." },
                { title: isUrdu ? "میرا ریکارڈ کون دیکھ سکتا ہے؟" : isSindhi ? "منهنجو رڪارڊ ڪير ڏسي سگهي ٿو؟" : "Who can see my records?", content: isUrdu ? "صرف آپ اور وہ مخصوص ڈاکٹر جسے آپ نے اپوائنٹمنٹ دی ہے، آپ کی طبی تاریخ دیکھ سکتے ہیں۔" : isSindhi ? "صرف توهان ۽ اهو مخصوص ڊاڪٽر جنهن سان توهان جي اپائنٽمينٽ آهي، توهان جي طبي تاريخ ڏسي سگهو ٿا." : "Only you and the specific doctor you have an active appointment with can view your medical history." }
            ]
        },
        {
            id: 'medical',
            title: isUrdu ? "طبی ریکارڈ" : isSindhi ? "طبي رڪارڊ" : "Medical Records",
            desc: isUrdu ? "اپنی نسخہ جات، لیب رپورٹس اور طبی تاریخ تک رسائی حاصل کریں۔" : isSindhi ? "پنهنجي نسخن، ليب رپورٽن ۽ طبي تاريخ تائين پهچ حاصل ڪريو." : "Accessing your prescriptions, lab reports, and medical history.",
            icon: Activity,
            color: "bg-rose-500",
            keywords: ["prescriptions", "reports", "lab", "history", "records", "ریکارڈ", "نسخو", "رپورٽ"],
            articles: [
                { title: isUrdu ? "نسخہ جات ڈاؤن لوڈ کرنا" : isSindhi ? "نسخا ڊائون لوڊ ڪرڻ" : "Downloading Prescriptions", content: isUrdu ? "ڈیجیٹل نسخے ہر مشاورت کے بعد خود بخود تیار ہو جاتے ہیں اور PDF ڈاؤن لوڈ کے لیے دستیاب ہوتے ہیں۔" : isSindhi ? "ڊجيٽل نسخا هر مشوري کان پوءِ پاڻمرادو تيار ٿي ويندا آهن ۽ PDF ڊائون لوڊ لاءِ دستياب هوندا آهن." : "Digital prescriptions are automatically generated after each consultation and available for PDF download." },
                { title: isUrdu ? "تشخیصی رپورٹس اپ لوڈ کرنا" : isSindhi ? "تشخيصي رپورٽون اپ لوڊ ڪرڻ" : "Uploading Diagnostic Reports", content: isUrdu ? "مریض مشاورت کے دوران ڈاکٹروں کی مدد کے لیے اپنی پچھلی لیب رپورٹس براہ راست اپنے پروفائل پر اپ لوڈ کر سکتے ہیں۔" : isSindhi ? "مريض مشوري دوران ڊاڪٽرن جي مدد لاءِ پنهنجون پراڻيون ليب رپورٽون سڌو پنهنجي پروفائيل تي اپ لوڊ ڪري سگهن ٿا." : "Patients can upload past lab results directly to their profile to help doctors during consultations." },
                { title: isUrdu ? "خون کے گروپ کی معلومات" : isSindhi ? "رت جي گروپ جي معلومات" : "Managing Blood Group Info", content: isUrdu ? "ہنگامی حوالہ کے لیے یقینی بنائیں کہ آپ کے پروفائل میں آپ کا خون کا گروپ درست طریقے سے سیٹ ہے۔" : isSindhi ? "هنگامي حوالي لاءِ يقيني بڻايو ته توهان جي پروفائيل ۾ رت جو گروپ صحيح طرح سيٽ ٿيل آهي." : "Ensure your blood group is correctly set in your profile for emergency reference." }
            ]
        },
        {
            id: 'payments',
            title: isUrdu ? "ادائیگیاں" : isSindhi ? "ادائيگيون" : "Payments",
            desc: isUrdu ? "فیس، انشورنس کلیمز، اور ادائیگی کے طریقے سمجھنا۔" : isSindhi ? "فيس، انشورنس ڪليمن، ۽ ادائيگي جا طريقا سمجهڻ." : "Understanding fees, insurance claims, and payment methods.",
            icon: Shield,
            color: "bg-emerald-500",
            keywords: ["fees", "cost", "billing", "payment", "card", "billing", "fee", "فیس", "ادائيگي", "ڪارڊ"],
            articles: [
                { title: isUrdu ? "مشاورتی فیس کا ڈھانچہ" : isSindhi ? "مشورتي فيس جو ڍانچو" : "Consultation Fee Structure", content: isUrdu ? "فیس انفرادی ڈاکٹروں کے ذریعہ مقرر کی جاتی ہے اور کسی بھی بکنگ کی تصدیق سے پہلے واضح طور پر ظاہر کی جاتی ہے۔" : isSindhi ? "فيس انفرادي ڊاڪٽرن پاران مقرر ڪئي ويندي آهي ۽ ڪنهن به بڪنگ جي تصديق کان اڳ واضح طور تي ظاهر ڪئي ويندي آهي." : "Fees are set by individual doctors and are clearly displayed before you confirm any booking." },
                { title: isUrdu ? "رقم کی واپسی کی پالیسی" : isSindhi ? "رقم جي واپسي جي پاليسي" : "Refund Policy", content: isUrdu ? "اگر سیشن مقررہ وقت کے اندر منسوخ کر دیا جائے یا ڈاکٹر نہ آئے تو مکمل ریفنڈ دیا جاتا ہے۔" : isSindhi ? "جيڪڏهن سيشن مقرر ٿيل وقت اندر منسوخ ڪيو وڃي يا ڊاڪٽر نه اچي ته مڪمل ريفنڊ ڏنو ويندو آهي." : "Full refunds are processed if a session is cancelled within the allowed time or if the doctor fails to show up." },
                { title: isUrdu ? "ادائیگی کے طریقے" : isSindhi ? "ادائيگي جا طريقا" : "Payment Methods", content: isUrdu ? "ہم اپنے محفوظ گیٹ وے کے ذریعے JazzCash، EasyPaisa اور تمام بڑے کریڈٹ/ڈیبٹ کارڈز کی حمایت کرتے ہیں۔" : isSindhi ? "اسان پنهنجي محفوظ گيٽ وي ذريعي JazzCash، EasyPaisa ۽ تمام وڏن ڪريڊٽ/ڊيبٽ ڪارڊن جي حمايت ڪريون ٿا." : "We support JazzCash, EasyPaisa, and all major Credit/Debit cards through our secure gateway." }
            ]
        },
        {
            id: 'tech',
            title: isUrdu ? "تکنیکی مدد" : isSindhi ? "تڪنيڪي مدد" : "Technical Support",
            desc: isUrdu ? "ایپ کے مسائل، ویڈیو کال کا معیار اور کنیکٹیویٹی کا حل۔" : isSindhi ? "ايپ جا مسئلا، وڊيو ڪال جو معيار ۽ ڪنيڪشن جو حل." : "Troubleshooting app issues, video call quality, and connectivity.",
            icon: Sparkles,
            color: "bg-purple-500",
            keywords: ["bug", "error", "connection", "video", "call", "audio", "mic", "مسئلو", "مدد", "ايپ"],
            articles: [
                { title: isUrdu ? "ویڈیو کال کے مسائل" : isSindhi ? "وڊيو ڪال جا مسئلا" : "Video Call Issues", content: isUrdu ? "اگر آپ کی ویڈیو ناکام ہو جاتی ہے، تو اپنا انٹرنیٹ کنکشن چیک کریں یا یقینی بنائیں کہ آپ کے براؤزر کو کیمرے تک رسائی کی اجازت ہے۔" : isSindhi ? "جيڪڏهن توهان جي وڊيو ناڪام ٿئي ٿي، ته پنهنجو انٽرنيٽ ڪنيڪشن چيڪ ڪريو يا يقيني بڻايو ته توهان جي براءوزر کي ڪئميرا تائين پهچ جي اجازت آهي." : "If your video fails, check your internet connection or ensure your browser has permission to access the camera." },
                { title: isUrdu ? "موبائل ایپ لوڈنگ" : isSindhi ? "موبائل ايپ لوڊنگ" : "Mobile App Loading", content: isUrdu ? "کارکردگی کی کمی یا لوڈنگ کی غلطیوں سے بچنے کے لیے یقینی بنائیں کہ آپ ڈاک لنک کا تازہ ترین ورژن استعمال کر رہے ہیں۔" : isSindhi ? "پرفارمنس جي گهٽتائي يا لوڊنگ جي غلطين کان بچڻ لاءِ يقيني بڻايو ته توهان ڊاڪ لنڪ جو تازو ورجن استعمال ڪري رهيا آهيو." : "Ensure you are using the latest version of DocLink to avoid performance lag or loading errors." },
                { title: isUrdu ? "براؤزر کیشے صاف کرنا" : isSindhi ? "براءوزر ڪيش صاف ڪرڻ" : "Clearing Browser Cache", content: isUrdu ? "اگر تھیمز یا تصاویر درست طریقے سے لوڈ نہیں ہو رہی ہیں، تو ڈاک لنک کے لیے اپنے براؤزر کا سائٹ ڈیٹا صاف کرنے کی کوشش کریں۔" : isSindhi ? "جيڪڏهن ٿيمز يا تصويرون صحيح طرح لوڊ نه ٿي رهيون آهن، ته ڊاڪ لنڪ لاءِ پنهنجي براءوزر جو سائيٽ ڊيٽا صاف ڪرڻ جي ڪوشش ڪريو." : "If themes or images aren't loading correctly, try clearing your browser's site data for DocLink." }
            ]
        }
    ], [isUrdu, isSindhi]);

    const faqs = useMemo(() => [
        {
            q: isUrdu ? "میں اپوائنٹمنٹ کیسے بک کروں؟" : isSindhi ? "مان اپائنٽمينٽ ڪيئن بڪ ڪريان؟" : "How do I book an appointment?",
            a: isUrdu ? "اپوائنٹمنٹ بک کرنے کے لیے، اپنے ڈیش بورڈ میں لاگ ان کریں، سرچ فلٹرز (تخصص، مقام یا نام) کا استعمال کرتے ہوئے ڈاکٹر تلاش کریں، اور 'ابھی بک کریں' کے بٹن پر کلک کریں۔ آپ ان ٹائم سلاٹس میں سے انتخاب کر سکیں گے جو آپ کے شیڈول کے مطابق ہوں۔" : isSindhi ? "اپائنٽمينٽ بڪ ڪرڻ لاءِ، پنهنجي ڊيش بورڊ ۾ لاگ ان ٿيو، سرچ فلٽر استعمال ڪندي ڊاڪٽر ڳوليو، ۽ 'هاڻي بڪ ڪريو' بٽڻ تي ڪلڪ ڪريو. توهان دستياب وقت مان چونڊي سگهندؤ." : "To book an appointment, log in to your dashboard, find a doctor using the search filters (specialty, location, or name), and click the 'Book Now' button. You'll be able to choose from available time slots that fit your schedule."
        },
        {
            q: isUrdu ? "کیا میں اپنا وزٹ منسوخ یا ری شیڈول کر سکتا ہوں؟" : isSindhi ? "ڇا مان پنهنجو وزٽ منسوخ يا ري شيڊول ڪري سگهان ٿو؟" : "Can I cancel or reschedule my visit?",
            a: isUrdu ? "جی ہاں، آپ اپنے ڈیش بورڈ میں 'میری اپوائنٹمنٹس' سیکشن سے اپنی اپوائنٹمنٹس کا انتظام کر سکتے ہیں۔ منسوخی کی اجازت عام طور پر مقررہ وقت سے 2 گھنٹے پہلے تک ہوتی ہے۔" : isSindhi ? "ها، توهان پنهنجي ڊيش بورڊ مان پنهنجون اپائنٽمينٽس منظم ڪري سگهو ٿا. منسوخي جي اجازت عام طور تي مقرر وقت کان 2 ڪلاڪ اڳ تائين هوندي آهي." : "Yes, you can manage your appointments from the 'My Appointments' section in your dashboard. Cancellations are typically allowed up to 2 hours before the scheduled time. For rescheduling, you can cancel and book a new slot or contact the clinic directly."
        },
        {
            q: isUrdu ? "کیا میرا طبی ڈیٹا ڈاک لنک پر محفوظ ہے؟" : isSindhi ? "ڇا منهنجو طبي ڊيٽا ڊاڪ لنڪ تي محفوظ آهي؟" : "Is my medical data secure on DocLink?",
            a: isUrdu ? "بالکل۔ ہم تمام طبی ریکارڈز اور ویڈیو مشاورت کے لیے بین الاقوامی معیار کی اینڈ ٹو اینڈ انکرپشن استعمال کرتے ہیں۔ آپ کا ڈیٹا محفوظ سرورز میں محفوظ ہے اور آپ کی اجازت کے بغیر کبھی شیئر نہیں کیا جاتا۔" : isSindhi ? "بلڪل. اسان سمورن طبي رڪارڊز ۽ وڊيو مشورن لاءِ بين الاقوامي معيار جي انڪرپشن استعمال ڪريون ٿا. توهان جو ڊيٽا محفوظ آهي." : "Absolutely. We use industry-standard end-to-end encryption for all medical records and video consultations. Your data is stored in HIPAA-compliant servers and is never shared without your explicit consent."
        },
        {
            q: isUrdu ? "میں اپنا ڈیجیٹل نسخہ کیسے حاصل کروں؟" : isSindhi ? "مان پنهنجو ڊجيٽل نسخو ڪيئن حاصل ڪريان؟" : "How do I receive my digital prescription?",
            a: isUrdu ? "مشاورت کے بعد، آپ کا ڈاکٹر آپ کے پروفائل پر نسخہ اپ لوڈ کر دے گا۔ آپ کو ایک اطلاع موصول ہوگی، اور آپ اسے کسی بھی وقت 'طبی ریکارڈ' کے ٹیب سے دیکھ یا ڈاؤن لوڈ کر سکتے ہیں۔" : isSindhi ? "مشوري کان پوءِ، ڊاڪٽر نسخو اپ لوڊ ڪندو. توهان کي اطلاع ملندو، ۽ توهان ان کي 'طبي رڪارڊ' ٽيب مان ڏسي سگهو ٿا." : "After your consultation, your doctor will upload the prescription to your profile. You'll receive a notification, and you can view or download it from the 'Medical Records' tab anytime."
        },
        {
            q: isUrdu ? "اگر ڈاکٹر سیشن کے لیے لیٹ ہو جائے تو کیا ہوگا؟" : isSindhi ? "جيڪڏهن ڊاڪٽر سيشن لاءِ ليٽ ٿي وڃي ته ڇا ٿيندو؟" : "What if the doctor is late for a session?",
            a: isUrdu ? "ڈاکٹر وقت کی پابندی کی کوشش کرتے ہیں، لیکن ہنگامی حالات ہو سکتے ہیں۔ اگر کوئی ڈاکٹر 15 منٹ سے زیادہ لیٹ ہے، تو آپ کے پاس انتظار کرنے، مفت ری شیڈول کرنے، یا مکمل ریفنڈ کی درخواست کرنے کا اختیار ہوگا۔" : isSindhi ? "ڊاڪٽر وقت جي پابندي ڪندا آهن، پر هنگامي حالتون ٿي سگهن ٿيون. جيڪڏهن ڊاڪٽر 15 منٽن کان وڌيڪ ليٽ هجي ته توهان ريفنڊ گهري سگهو ٿا." : "Doctors strive to be punctual, but emergencies can happen. If a doctor is more than 15 minutes late, you'll have the option to wait, reschedule for free, or request a full refund of the consultation fee."
        }
    ], [isUrdu, isSindhi]);

    // Search Logic
    const filteredCategories = useMemo(() => {
        if (!searchTerm) return categories;
        const lowTerm = searchTerm.toLowerCase();
        return categories.filter(cat =>
            cat.title.toLowerCase().includes(lowTerm) ||
            cat.desc.toLowerCase().includes(lowTerm) ||
            cat.keywords.some(k => k.toLowerCase().includes(lowTerm))
        );
    }, [searchTerm, categories]);

    const filteredFaqs = useMemo(() => {
        if (!searchTerm) return faqs;
        const lowTerm = searchTerm.toLowerCase();
        return faqs.filter(faq =>
            faq.q.toLowerCase().includes(lowTerm) ||
            faq.a.toLowerCase().includes(lowTerm)
        );
    }, [searchTerm, faqs]);

    return (
        <div className={`min-h-screen bg-[#f8fafc] dark:bg-slate-950 transition-colors duration-500 flex flex-col relative text-slate-900 dark:text-slate-100 ${isLocal ? 'local-font ' : ''}text-left`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            {/* Unified Navbar */}
            {role === 'patient' ? (
                <PatientNavbar
                    isLoggedIn={true}
                    patientName={user?.name}
                    profileImage={user?.profileImage}
                    onLogout={handleLogout}
                />
            ) : (
                <nav className="bg-white dark:bg-slate-950 shadow-md border-b border-gray-200 dark:border-slate-800 sticky top-0 z-[100] transition-colors duration-300">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex justify-between items-center h-16">
                            <div
                                className="flex items-center cursor-pointer group"
                                onClick={() => navigate(role === 'doctor' ? '/doctor/home' : '/')}
                            >
                                <img
                                    src={logo}
                                    alt="DocLink Logo"
                                    className="h-10 w-10 mr-3 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform"
                                />
                                <span className="text-2xl font-black tracking-tight text-[#7ed957] leading-none">
                                    Doc<span className="text-[#38b6ff]">Link</span>
                                </span>
                            </div>

                            <div className="flex items-center space-x-3">
                                {role === 'doctor' ? (
                                    <button
                                        onClick={() => navigate('/doctor/home')}
                                        className="px-5 py-2.5 bg-[#38b6ff] text-white text-sm font-bold rounded-xl hover:bg-blue-600 transition-all shadow-lg active:scale-95"
                                    >
                                        {t.myDashboard}
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => navigate('/role-selection')}
                                            className="px-4 py-2 text-sm font-bold text-gray-700 dark:text-gray-300 hover:text-[#38b6ff] transition-colors"
                                        >
                                            {t.signIn}
                                        </button>
                                        <button
                                            onClick={() => navigate('/role-selection')}
                                            className="px-5 py-2.5 bg-[#38b6ff] text-white text-sm font-bold rounded-xl hover:bg-blue-600 transition-all shadow-lg active:scale-95"
                                        >
                                            {t.joinNow}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </nav>
            )}

            <main className="flex-1">
                {/* Search Hero */}
                <section className="relative pt-12 pb-20 px-6">
                    <div className="absolute top-0 right-0 w-[40%] h-[60%] bg-blue-100/30 dark:bg-blue-900/10 rounded-full blur-[120px] pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-[40%] h-[60%] bg-green-100/30 dark:bg-green-900/10 rounded-full blur-[120px] pointer-events-none"></div>

                    <div className="max-w-4xl mx-auto text-center relative z-10 space-y-8">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800 text-[10px] font-black uppercase tracking-[0.2em]">
                            <BookOpen size={12} />
                            {t.helpKnowledgeBase}
                        </div>
                        <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
                            {isLocal ? t.helpHero : <>How can we <span className="text-[#38b6ff]">help you</span> today?</>}
                        </h1>

                        <div className={`flex flex-col md:flex-row gap-4 justify-center ${isRTL ? 'md:flex-row-reverse' : ''}`}>
                            <button
                                onClick={() => window.dispatchEvent(new Event('openHelpAI'))}
                                className="px-8 py-5 bg-gradient-to-r from-[#38b6ff] to-[#7ed957] text-white rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 shadow-2xl hover:scale-105 active:scale-95 transition-all group"
                            >
                                <Sparkles size={20} className="group-hover:rotate-12 transition-transform" />
                                {t.startAIGuidance}
                            </button>

                            <div className="relative group flex-1 max-w-lg">
                                <Search className={`absolute ${isRTL ? 'right-6' : 'left-6'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#38b6ff] transition-colors`} size={24} />
                                <input
                                    type="text"
                                    placeholder={t.searchPlaceholder}
                                    className={`w-full ${isRTL ? 'pr-16 pl-14' : 'pl-16 pr-14'} py-5 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 text-lg font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-400`}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <div className="max-w-7xl mx-auto px-6 pb-20">
                    {/* Categories Grid */}
                    <div className="mb-20">
                        <h2 className="text-2xl font-black uppercase tracking-tight mb-10">
                            {searchTerm ? `${t.searchResults} (${filteredCategories.length})` : t.browseCategories}
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredCategories.map((cat) => (
                                <div
                                    key={cat.id}
                                    className="group p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 cursor-pointer"
                                    onClick={() => setSelectedCategory(cat)}
                                >
                                    <div className="flex justify-between items-start mb-6">
                                        <div className={`w-14 h-14 ${cat.color} rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:rotate-6 transition-transform`}>
                                            <cat.icon size={28} />
                                        </div>
                                        <ArrowRight size={20} className={`text-slate-300 group-hover:text-[#38b6ff] transition-all ${isRTL ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`} />
                                    </div>
                                    <h3 className="text-xl font-bold mb-3 tracking-tight">{cat.title}</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-6">{cat.desc}</p>
                                    <span className="text-[#38b6ff] font-bold text-sm flex items-center gap-2">{t.viewDetails} <ArrowRight size={14} className={isRTL ? 'rotate-180' : ''} /></span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* FAQ */}
                    <div className="max-w-4xl mx-auto px-6 py-20 bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl border border-slate-100 dark:border-slate-800">
                        <h2 className="text-3xl font-black text-center uppercase tracking-tight mb-12">{t.commonQuestions}</h2>
                        <div className="space-y-4">
                            {filteredFaqs.map((faq, i) => (
                                <div key={i} className="border-b last:border-none border-slate-100 dark:border-slate-800 pb-4">
                                    <button onClick={() => setActiveFaq(activeFaq === i ? null : i)} className={`w-full flex justify-between items-center py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                                        <span className={`text-lg font-bold ${activeFaq === i ? 'text-[#38b6ff]' : ''}`}>{faq.q}</span>
                                        <ChevronDown size={18} className={`transition-transform ${activeFaq === i ? 'rotate-180 text-[#38b6ff]' : 'text-slate-400'}`} />
                                    </button>
                                    {activeFaq === i && (
                                        <div className="py-2 text-slate-600 dark:text-slate-400 font-medium leading-relaxed">{faq.a}</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Contact CTA Section */}
                <section className="max-w-7xl mx-auto px-6 py-20 bg-[#38b6ff] rounded-[3rem] mb-20 text-white relative overflow-hidden shadow-2xl mx-6">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
                    <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center p-8">
                        <div className={`space-y-6 text-center ${isRTL ? 'lg:text-right' : 'lg:text-left'}`}>
                            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">{t.stillHaveQuestions}</h2>
                            <p className="text-blue-50 text-xl font-medium max-w-md mx-auto lg:mx-0">
                                {t.contactSupportNote}
                            </p>
                        </div>

                        <div className="flex justify-center">
                            <a
                                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}&su=Help Request: DocLink Support`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-white p-8 md:p-12 rounded-[2.5rem] group hover:shadow-2xl hover:scale-105 transition-all text-center flex flex-col items-center max-w-sm w-full"
                            >
                                <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-inner">
                                    <Mail size={36} />
                                </div>
                                <h4 className="text-slate-900 font-black uppercase text-xl mb-2 tracking-tighter block">{t.emailUs}</h4>
                                <p className="text-slate-500 text-xs font-black uppercase tracking-widest mt-1">{t.instantResponse}</p>
                            </a>
                        </div>
                    </div>
                </section>
            </main>

            {/* Global Category Modal */}
            {selectedCategory && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-6 overflow-hidden">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300"
                        onClick={() => setSelectedCategory(null)}
                    ></div>

                    {/* Modal Content */}
                    <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in zoom-in slide-in-from-bottom-10 duration-500">
                        {/* Modal Header */}
                        <div className={`p-8 md:p-12 ${selectedCategory.color} text-white flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex items-center gap-6 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20">
                                    <selectedCategory.icon size={32} />
                                </div>
                                <div>
                                    <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight">{selectedCategory.title}</h3>
                                    <p className="text-white/70 text-sm font-bold tracking-wide mt-1">{t.knowledgeArticles}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all active:scale-95"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Modal Articles */}
                        <div className="p-8 md:p-12 max-h-[60vh] overflow-y-auto space-y-8 scrollbar-hide">
                            <p className={`text-slate-500 dark:text-slate-400 font-medium leading-relaxed italic border-slate-100 dark:border-slate-800 ${isRTL ? 'border-r-4 pr-6' : 'border-l-4 pl-6'}`}>
                                "{selectedCategory.desc}"
                            </p>

                            <div className="space-y-6">
                                {selectedCategory.articles.map((article, idx) => (
                                    <div key={idx} className="group p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-transparent hover:border-blue-100 dark:hover:border-slate-700 transition-all">
                                        <div className={`flex items-center gap-3 mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <div className="w-8 h-8 rounded-lg bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff]">
                                                <FileText size={16} />
                                            </div>
                                            <h4 className="text-base font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">{article.title}</h4>
                                        </div>
                                        <p className={`text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium ${isRTL ? 'pr-11' : 'pl-11'}`}>
                                            {article.content}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>


                    </div>
                </div>
            )}

            <Footer role={role || 'patient'} />
        </div>
    );
};

export default HelpCenter;
