import { useState, useEffect } from 'react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../contexts/TranslationContext';
import { Shield, ArrowLeft, Mail } from 'lucide-react';

const translations = {
    en: {
        back: "Back to platform",
        title: "Privacy Policy",
        desc: "We take your privacy seriously. This document outlines how we handle your personal data to ensure compliance, transparency, and trust across DocLink.",
        effectiveDate: "Effective Date",
        docContents: "Document Contents",
        contactLegal: "Contact Legal Team",
        introduction: "1. Introduction",
        introText1: "This privacy policy explains how we collect, use, share, disclose and protect Personal Information about the Users of the Services.",
        introText2: "Your use of and access to the Services is subject to this Privacy Policy and our Terms of Use.",
        infoCollect: "2. Information DocLink Collects",
        infoText1: "We gather various localized and required types of information in connection with the services we provide, including:",
        infoL1: "Personal Identification Data: Information such as your full legal name, date of birth, and contact properties.",
        infoL2: "Protected Health Information (PHI): Medical histories, appointment notes, and medical records.",
        infoL3: "Financial Information: Payment data facilitated securely by our third-party processors.",
        usage: "3. How We Use Your Information",
        usageText1: "Our primary objective is to provide, monitor, and improve our services to you securely.",
        usageL1: "To facilitate matching and scheduling with medical professionals.",
        usageL2: "To establish a secure environment and prevent fraud.",
        usageL3: "To process financial transactions.",
        usageL4: "To comply with legal and healthcare regulatory obligations.",
        restrictions: "4. User Restrictions & Data Protection",
        restrictText1: "To protect the privacy of our medical professionals and platform integrity, the following are prohibited:",
        restrictL1: "Automated data collection or harvesting doctor profiles.",
        restrictL2: "Unauthorized access using non-human interfaces.",
        restrictL3: "Bypassing security measures or rate-limiting safeguards.",
        restrictNote: "Unauthorized harvesting will result in immediate suspension and potential legal action.",
        security: "5. Security Control",
        securityText: "We employ commercially reasonable measures to protect your data, including AES-256 encryption. However, no internet transmission is entirely secure.",
        contact: "6. Contact Details",
        contactText: "If you have questions regarding this policy or wish to manage your data, please contact our Data Protection Office.",
        sidebar: [
            "1. Introduction",
            "2. Information We Collect",
            "3. How We Use Your Data",
            "4. User Restrictions",
            "5. Security Controls",
            "6. Contact Details"
        ]
    },
    ur: {
        back: "پلیٹ فارم پر واپس جائیں",
        title: "پرائیویسی پالیسی",
        desc: "ہم آپ کی رازداری کو سنجیدگی سے لیتے ہیں۔ یہ دستاویز بتاتی ہے کہ ہم آپ کے ذاتی ڈیٹا کو کس طرح سنبھالتے ہیں تاکہ ڈاک لنک پر اعتماد اور شفافیت کو یقینی بنایا جا سکے۔",
        effectiveDate: "مؤثر تاریخ",
        docContents: "دستاویز کے مندرجات",
        contactLegal: "قانونی ٹیم سے رابطہ کریں",
        introduction: "1. تعارف",
        introText1: "یہ پرائیویسی پالیسی بتاتی ہے کہ ہم خدمات کے صارفین کی ذاتی معلومات کو کس طرح جمع، استعمال، شیئر اور محفوظ کرتے ہیں۔",
        introText2: "خدمات کا آپ کا استعمال اس پرائیویسی پالیسی اور ہماری شرائط و ضوابط کے تابع ہے۔",
        infoCollect: "2. وہ معلومات جو ڈاک لنک جمع کرتا ہے",
        infoText1: "ہم اپنی فراہم کردہ خدمات کے سلسلے میں مختلف قسم کی معلومات جمع کرتے ہیں، بشمول:",
        infoL1: "ذاتی شناختی ڈیٹا: آپ کا پورا قانونی نام، تاریخ پیدائش، اور رابطے کی تفصیلات جیسی معلومات۔",
        infoL2: "محفوظ شدہ صحت کی معلومات (PHI): طبی تاریخ، اپوائنٹمنٹ نوٹس، اور طبی ریکارڈ۔",
        infoL3: "مالی معلومات: ہمارے تھرڈ پارٹی پروسیسرز کے ذریعے محفوظ طریقے سے فراہم کردہ ادائیگی کا ڈیٹا۔",
        usage: "3. ہم آپ کی معلومات کا استعمال کیسے کرتے ہیں",
        usageText1: "ہمارا بنیادی مقصد آپ کو محفوظ طریقے سے اپنی خدمات فراہم کرنا، نگرانی کرنا اور بہتر بنانا ہے۔",
        usageL1: "طبی ماہرین کے ساتھ میچنگ اور شیڈولنگ کی سہولت فراہم کرنا۔",
        usageL2: "ایک محفوظ ماحول قائم کرنا اور دھوکہ دہی کو روکنا۔",
        usageL3: "مالی لین دین پر کارروائی کرنا۔",
        usageL4: "قانونی اور صحت کی دیکھ بھال کی ریگولیٹری ذمہ داریوں کی تعمیل کرنا۔",
        restrictions: "4. صارف کی پابندیاں اور ڈیٹا کا تحفظ",
        restrictText1: "اپنے طبی ماہرین کی رازداری اور پلیٹ فارم کی سالمیت کے تحفظ کے لیے درج ذیل سرگرمیاں ممنوع ہیں:",
        restrictL1: "خودکار ڈیٹا اکٹھا کرنا یا ڈاکٹروں کے پروفائلز حاصل کرنا۔",
        restrictL2: "غیر انسانی انٹرفیس کا استعمال کرتے ہوئے غیر مجاز رسائی۔",
        restrictL3: "سیکیورٹی اقدامات یا ریٹ لمٹنگ حفاظتی اقدامات کو نظر انداز کرنا۔",
        restrictNote: "غیر مجاز ڈیٹا حاصل کرنے کی سرگرمی کے نتیجے میں فوری معطلی اور ممکنہ قانونی کارروائی ہوگی۔",
        security: "5. سیکیورٹی کنٹرول",
        securityText: "ہم آپ کے ڈیٹا کے تحفظ کے لیے AES-256 انکرپشن سمیت تجارتی طور پر معقول اقدامات کرتے ہیں۔ تاہم، انٹرنیٹ پر ڈیٹا کی منتقلی مکمل طور پر محفوظ ہونے کی ضمانت نہیں دی جا سکتی۔",
        contact: "6. رابطے کی تفصیلات",
        contactText: "اگر آپ کے پاس اس پالیسی کے بارے میں سوالات ہیں یا آپ اپنے ڈیٹا کا انتظام کرنا چاہتے ہیں، تو براہ کرم ہمارے ڈیٹا پروٹیکشن آفس سے رابطہ کریں۔",
        sidebar: [
            "1. تعارف",
            "2. وہ معلومات جو ہم جمع کرتے ہیں",
            "3. ہم آپ کا ڈیٹا کیسے استعمال کرتے ہیں",
            "4. صارف کی پابندیاں",
            "5. سیکیورٹی کنٹرول",
            "6. رابطے کی تفصیلات"
        ]
    },
    sd: {
        back: "پليٽ فارم تي واپس وڃو",
        title: "پرائيويسي پاليسي",
        desc: "اسان توهان جي رازداري کي سنجيدگي سان وٺون ٿا. هي دستاويز ٻڌائي ٿو ته اسان توهان جي ذاتي ڊيٽا کي ڪيئن سنڀالينداسين ته جيئن ڊاڪ لنڪ تي اعتماد ۽ شفافيت کي يقيني بڻائي سگهجي.",
        effectiveDate: "مؤثر تاريخ",
        docContents: "دستاويز جا مواد",
        contactLegal: "قانوني ٽيم سان رابطو ڪريو",
        introduction: "1. تعارف",
        introText1: "هي پرائيويسي پاليسي ٻڌائي ٿي ته اسان خدمتن جي واپرائيندڙن جي ذاتي معلومات کي ڪيئن گڏ، استعمال، شيئر ۽ محفوظ ڪريون ٿا.",
        introText2: "خدمتن جو توهان جو استعمال هن پرائيويسي پاليسي ۽ اسان جي شرطن ۽ ضوابطن جي تابع آهي.",
        infoCollect: "2. معلومات جيڪا ڊاڪ لنڪ گڏ ڪري ٿي",
        infoText1: "اسان پنهنجي فراهم ڪيل خدمتن جي سلسلي ۾ مختلف قسم جي معلومات گڏ ڪريون ٿا، بشمول:",
        infoL1: "ذاتي سڃاڻپ ڊيٽا: توهان جو پورو قانوني نالو، ڄمڻ جي تاريخ، ۽ رابطي جا تفصيل.",
        infoL2: "محفوظ ڪيل صحت جي معلومات (PHI): طبي تاريخ، اپائنٽمينٽ نوٽس، ۽ طبي رڪارڊ.",
        infoL3: "مالي معلومات: اسان جي ٿرڊ پارٽي پروسيسرز ذريعي محفوظ طريقي سان فراهم ڪيل ادائيگي جي ڊيٽا.",
        usage: "3. اسان توهان جي معلومات کي ڪيئن استعمال ڪريون ٿا",
        usageText1: "اسان جو بنيادي مقصد توهان کي محفوظ طريقي سان پنهنجون خدمتون فراهم ڪرڻ، نگراني ڪرڻ ۽ بهتر بڻائڻ آهي.",
        usageL1: "طبي ماهرن سان ملائڻ ۽ شيڊيولنگ جي سهولت فراهم ڪرڻ.",
        usageL2: "هڪ محفوظ ماحول قائم ڪرڻ ۽ دوکي کي روڪڻ.",
        usageL3: "مالي ڏي وٺ تي عمل ڪرڻ.",
        usageL4: "قانوني ۽ صحت جي سار سنڀال جي ريگيوليٽري ذميوارين جي تعميل ڪرڻ.",
        restrictions: "4. واپرائيندڙ جون پابنديون ۽ ڊيٽا جو تحفظ",
        restrictText1: "پنهنجي طبي ماهرن جي رازداري ۽ پليٽ فارم جي سالميت جي تحفظ لاءِ هيٺيون سرگرميون ممنوع آهن:",
        restrictL1: "خودڪار طريقن سان ڊيٽا گڏ ڪرڻ يا ڊاڪٽرن جا پروفائيل حاصل ڪرڻ.",
        restrictL2: "غير انساني انٽرفيس جو استعمال ڪندي غير مجاز رسائي.",
        restrictL3: "سڪيورٽي قدمن يا ريٽ لمٽنگ حفاظتي قدمن کي نظرانداز ڪرڻ.",
        restrictNote: "غير مجاز ڊيٽا حاصل ڪرڻ جي صورت ۾ فوري معطلي ۽ ممڪنه قانوني ڪارروائي ڪئي ويندي.",
        security: "5. سڪيورٽي ڪنٽرول",
        securityText: "اسان توهان جي ڊيٽا جي تحفظ لاءِ AES-256 انڪرپشن سميت تجارتي طور تي مناسب اپاءُ وٺون ٿا. تنهن هوندي، انٽرنيٽ تي ڊيٽا جي منتقلي مڪمل طور تي محفوظ هجڻ جي ضمانت نٿي ڏئي سگهجي.",
        contact: "6. رابطي جا تفصيل",
        contactText: "جيڪڏهن توهان وٽ هن پاليسي بابت سوال آهن يا توهان پنهنجي ڊيٽا کي منظم ڪرڻ چاهيو ٿا، ته مهرباني ڪري اسان جي ڊيٽا پروٽيڪشن آفيس سان رابطو ڪريو.",
        sidebar: [
            "1. تعارف",
            "2. معلومات جيڪا اسان گڏ ڪريون ٿا",
            "3. اسان توهان جي ڊيٽا کي ڪيئن استعمال ڪريون ٿا",
            "4. واپرائيندڙ جون پابنديون",
            "5. سڪيورٽي ڪنٽرول",
            "6. رابطي جا تفصيل"
        ]
    }
};

const PrivacyPolicy = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [activeSection, setActiveSection] = useState('summary');
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    // Same layout in every language: only the words change.
    const isRTL = false;
    const isLocal = activeLang === 'ur' || activeLang === 'sd';
    const t = translations[activeLang];
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";

    const lastUpdated = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    useEffect(() => {
        const stored = localStorage.getItem('patientData');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                if (parsed.isAuthenticated) {
                    setIsLoggedIn(true);
                    setPatientData(parsed);
                }
            } catch (err) {
                console.error('Failed to parse patient data', err);
            }
        }

        const handleScroll = () => {
            const sections = ['summary', 'info-collection', 'usage', 'restrictions', 'security', 'contact'];
            const current = sections.find(id => {
                const el = document.getElementById(id);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    return rect.top <= 200 && rect.bottom >= 200;
                }
                return false;
            });
            if (current) setActiveSection(current);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollTo = (id) => {
        const el = document.getElementById(id);
        if (el) {
            window.scrollTo({
                top: el.offsetTop - 100,
                behavior: 'smooth'
            });
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('patientData');
        setIsLoggedIn(false);
        navigate('/');
    };

    const sidebarItems = [
        { id: 'summary', name: t.sidebar[0] },
        { id: 'info-collection', name: t.sidebar[1] },
        { id: 'usage', name: t.sidebar[2] },
        { id: 'restrictions', name: t.sidebar[3] },
        { id: 'security', name: t.sidebar[4] },
        { id: 'contact', name: t.sidebar[5] }
    ];

    return (
        <div className={`min-h-screen bg-slate-50 dark:bg-[#0B1120] font-sans flex flex-col ${isLocal ? 'local-font ' : ''}text-left`} dir={isRTL ? 'rtl' : 'ltr'}>
            <PatientNavbar
                isLoggedIn={isLoggedIn}
                patientName={patientData?.name}
                profileImage={patientData?.profilePic}
                onLogout={handleLogout}
            />

            {/* Premium Page Header */}
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 pt-10 pb-10 px-6 md:px-12 xl:px-24 relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-green-50 dark:bg-green-900/10 rounded-full blur-3xl opacity-50"></div>
                <div className="w-full relative z-10">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center text-sm font-medium text-slate-500 hover:text-green-600 dark:hover:text-green-400 mb-8 transition-colors group"
                    >
                        <ArrowLeft size={16} className={`${isRTL ? 'ml-0 mr-2 rotate-180 group-hover:translate-x-1' : 'mr-2 group-hover:-translate-x-1'} transition-transform`} />
                        {t.back}
                    </button>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center text-green-600 dark:text-green-400">
                            <Shield size={24} />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
                            {t.title}
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 max-w-2xl text-lg">
                        {t.desc}
                    </p>
                    <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mt-6">
                        {t.effectiveDate}: {lastUpdated}
                    </p>
                </div>
            </header>

            <main className="flex-grow w-full px-6 md:px-12 xl:px-24 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">

                {/* Structured Sidebar Navigation */}
                <div className="md:col-span-4 lg:col-span-3 hidden md:block">
                    <div className="sticky top-24">
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
                            {t.docContents}
                        </p>
                        <nav className="flex flex-col space-y-1">
                            {sidebarItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => scrollTo(item.id)}
                                    className={`${isRTL ? 'text-right border-r-2 border-l-0' : 'text-left border-l-2 border-r-0'} px-4 py-2.5 rounded-lg text-sm transition-all font-medium ${activeSection === item.id
                                        ? 'border-green-600 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
                                        }`}
                                >
                                    {item.name}
                                </button>
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Professional Content Area */}
                <div className="md:col-span-8 lg:col-span-9 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-8 md:p-12">
                    <div className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-slate-900 dark:prose-headings:text-white prose-p:text-slate-600 dark:prose-p:text-slate-300 prose-p:leading-relaxed">

                        <div id="summary" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.introduction}</h2>
                            <p>
                                {t.introText1}
                            </p>
                            <p>
                                {t.introText2}
                            </p>
                        </div>

                        <div id="info-collection" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.infoCollect}</h2>
                            <p>
                                {t.infoText1}
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>{t.infoL1}</li>
                                <li>{t.infoL2}</li>
                                <li>{t.infoL3}</li>
                            </ul>
                        </div>

                        <div id="usage" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.usage}</h2>
                            <p>
                                {t.usageText1}
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>{t.usageL1}</li>
                                <li>{t.usageL2}</li>
                                <li>{t.usageL3}</li>
                                <li>{t.usageL4}</li>
                            </ul>
                        </div>

                        <div id="restrictions" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.restrictions}</h2>
                            <p>
                                {t.restrictText1}
                            </p>
                            <ul className="space-y-3 mt-4 text-red-600 dark:text-red-400 font-medium">
                                <li>{t.restrictL1}</li>
                                <li>{t.restrictL2}</li>
                                <li>{t.restrictL3}</li>
                            </ul>
                            <p className="mt-4 italic">
                                {t.restrictNote}
                            </p>
                        </div>

                        <div id="security" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.security}</h2>
                            <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200 dark:border-slate-700 my-6">
                                <p className="m-0 text-slate-700 dark:text-slate-300 font-medium">
                                    {t.securityText}
                                </p>
                            </div>
                        </div>

                        <div id="contact" className="scroll-mt-32">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.contact}</h2>
                            <p className="mb-6">
                                {t.contactText}
                            </p>
                            <a
                                href={`mailto:${supportEmail}`}
                                className="inline-flex items-center px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-sm"
                            >
                                <Mail size={16} className={isRTL ? 'ml-2' : 'mr-2'} />
                                {t.contactLegal}
                            </a>
                        </div>

                    </div>
                </div>
            </main>

            <Footer role="patient" />
            <style jsx>{`
                html {
                    scroll-behavior: smooth;
                }
            `}</style>
        </div>
    );
};

export default PrivacyPolicy;
