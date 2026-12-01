import { useState, useEffect } from 'react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../contexts/TranslationContext';
import { Gavel, ArrowLeft, Mail } from 'lucide-react';

const translations = {
    en: {
        back: "Back to platform",
        title: "Terms of Service",
        desc: "These terms establish a framework of transparency and mutual responsibility. Please read them fully before utilizing our platform services.",
        effectiveDate: "Effective Date",
        docContents: "Document Contents",
        contactLegal: "Contact Legal Team",
        acceptance: "1. Acceptance of Terms",
        accText1: "Welcome to DocLink. These Terms of Service constitute a legally binding agreement between you and DocLink.",
        accText2: "By creating an account, you agree to be bound by these terms. If you do not agree, you must discontinue use immediately.",
        licenses: "2. Licenses and Operating Scope",
        licText1: "We grant you a limited, revocable license to use the Service for personal healthcare facilitation.",
        licL1: "Intellectual Property: The platform and all its content are our proprietary property.",
        licL2: "Prohibited Actions: You may not systematically harvest data or reverse engineer our software.",
        conduct: "3. User Conduct",
        condText1: "As a user, you agree to fulfill specific obligations to ensure safety and integrity:",
        condL1: "Provide accurate information about yourself and medical history.",
        condL2: "Communicate with professionals respectfully and professionally.",
        condL3: "Promptly satisfy financial obligations for consultations.",
        liability: "4. Liability Limitation",
        liabText1: "DocLink is a technology facilitator. We do not practice medicine and are not responsible for clinical decisions.",
        liabBold: "In no event will we be liable for any damages arising from your use of the platform and medical advice.",
        governance: "5. Contact and Governance",
        govText1: "To resolve complaints or receive further information, please contact our Legal and Governance department.",
        sidebar: [
            "1. Acceptance of Terms",
            "2. Licenses and Scope",
            "3. User Conduct",
            "4. Liability Limitation",
            "5. Contact and Governance"
        ]
    },
    ur: {
        back: "پلیٹ فارم پر واپس جائیں",
        title: "شرائط و ضوابط",
        desc: "یہ شرائط شفافیت اور باہمی ذمہ داری کا ایک فریم ورک قائم کرتی ہیں۔ براہ کرم ہماری پلیٹ فارم کی خدمات استعمال کرنے سے پہلے انہیں مکمل طور پر پڑھیں۔",
        effectiveDate: "مؤثر تاریخ",
        docContents: "دستاویز کے مندرجات",
        contactLegal: "قانونی ٹیم سے رابطہ کریں",
        acceptance: "1. شرائط کی قبولیت",
        accText1: "ڈاک لنک میں خوش آمدید۔ سروس کی یہ شرائط آپ اور ڈاک لنک کے درمیان قانونی طور پر پابند معاہدہ ہیں۔",
        accText2: "اکاؤنٹ بنا کر، آپ ان شرائط کے پابند ہونے سے اتفاق کرتے ہیں۔ اگر آپ متفق نہیں ہیں تو آپ کو فوری طور پر استعمال بند کر دینا چاہیے۔",
        licenses: "2. لائسنس اور آپریٹنگ دائرہ کار",
        licText1: "ہم آپ کو ذاتی صحت کی دیکھ بھال کی سہولت کے لیے سروس استعمال کرنے کا ایک محدود، قابل تنسیخ لائسنس دیتے ہیں۔",
        licL1: "دانشورانہ ملکیت: پلیٹ فارم اور اس کا تمام مواد ہماری ملکیتی جائیداد ہے۔",
        licL2: "ممنوعہ افعال: آپ ہماری اجازت کے بغیر ڈیٹا اکٹھا نہیں کر سکتے یا ہمارے سافٹ ویئر کی ریورس انجینئرنگ نہیں کر سکتے۔",
        conduct: "3. صارف کا طرز عمل",
        condText1: "بطور صارف، آپ حفاظت اور سالمیت کو یقینی بنانے کے لیے مخصوص ذمہ داریوں کو پورا کرنے سے اتفاق کرتے ہیں:",
        condL1: "اپنے اور طبی تاریخ کے بارے میں درست معلومات فراہم کریں۔",
        condL2: "طبی ماہرین کے ساتھ احترام اور پیشہ ورانہ طریقے سے بات چیت کریں۔",
        condL3: "مشاورت کے لیے مالی ذمہ داریوں کو فوری طور پر پورا کریں۔",
        liability: "4. ذمہ داری کی حد",
        liabText1: "ڈاک لنک ایک ٹیکنالوجی فراہم کنندہ ہے۔ ہم طب کی مشق نہیں کرتے اور طبی فیصلوں کے ذمہ دار نہیں ہیں۔",
        liabBold: "کسی بھی صورت میں ہم پلیٹ فارم کے استعمال اور طبی مشورے سے پیدا ہونے والے کسی بھی نقصان کے ذمہ دار نہیں ہوں گے۔",
        governance: "5. رابطہ اور گورننس",
        govText1: "شکایت کو حل کرنے یا مزید معلومات حاصل کرنے کے لیے، براہ کرم ہمارے قانونی اور گورننس ڈیپارٹمنٹ سے رابطہ کریں۔",
        sidebar: [
            "1. شرائط کی قبولیت",
            "2. لائسنس اور دائرہ کار",
            "3. صارف کا طرز عمل",
            "4. ذمہ داری کی حد",
            "5. رابطہ اور گورننس"
        ]
    },
    sd: {
        back: "پليٽ فارم تي واپس وڃو",
        title: "سروس جون شرطون",
        desc: "اهي شرطون شفافيت ۽ باهمي ذميواري جو هڪ فريم ورڪ قائم ڪن ٿيون. مهرباني ڪري اسان جي پليٽ فارم جون خدمتون استعمال ڪرڻ کان اڳ انهن کي مڪمل پڙهو.",
        effectiveDate: "مؤثر تاريخ",
        docContents: "دستاويز جا مواد",
        contactLegal: "قانوني ٽيم سان رابطو ڪريو",
        acceptance: "1. شرطن جي قبوليت",
        accText1: "ڊاڪ لنڪ ۾ ڀليڪار. سروس جون اهي شرطون توهان ۽ ڊاڪ لنڪ جي وچ ۾ قانوني طور تي لازمي معاهدو آهن.",
        accText2: "اکائونٽ ٺاهڻ سان، توهان انهن شرطن جي پابند ٿيڻ سان اتفاق ڪيو ٿا. جيڪڏهن توهان متفق ناهيو، ته توهان کي فوري طور استعمال بند ڪرڻ گهرجي.",
        licenses: "2. لائسنس ۽ آپريٽنگ دائرو",
        licText1: "اسان توهان کي ذاتي صحت جي سار سنڀال جي سهولت لاءِ سروس استعمال ڪرڻ جو هڪ محدود، قابل تنسيخ لائسنس ڏيون ٿا.",
        licL1: "ڏاهپ واري ملڪيت: پليٽ فارم ۽ ان جو سمورو مواد اسان جي ملڪيت آهي.",
        licL2: "ممنوعه عمل: توهان اسان جي اجازت کان سواءِ ڊيٽا گڏ نٿا ڪري سگهو يا اسان جي سافٽ ويئر جي ريورس انجنيئرنگ نٿا ڪري سگهو.",
        conduct: "3. واپرائيندڙ جو طرز عمل",
        condText1: "بطور واپرائيندڙ، توهان حفاظتي ۽ سالميت کي يقيني بڻائڻ لاءِ مخصوص ذميواريون پوريون ڪرڻ جو اتفاق ڪريو ٿا:",
        condL1: "پنهنجي ۽ طبي تاريخ بابت درست معلومات فراهم ڪريو.",
        condL2: "طبي ماهرن سان احترام ۽ پيشي ورانه طريقي سان ڳالهايو.",
        condL3: "مشورت لاءِ مالي ذميوارين کي فوري طور تي پورو ڪريو.",
        liability: "4. ذميواري جي حد",
        liabText1: "ڊاڪ لنڪ هڪ ٽيڪنالاجي فراهم ڪندڙ آهي. اسان طب جي مشق نٿا ڪريون ۽ طبي فيصلن جا ذميوار ناهيون.",
        liabBold: "ڪنهن به صورت ۾ اسان پليٽ فارم جي استعمال ۽ طبي مشوري مان پيدا ٿيندڙ ڪنهن به نقصان جا ذميوار نه هونداسين.",
        governance: "5. رابطو ۽ گورننس",
        govText1: "شڪايت کي حل ڪرڻ يا وڌيڪ معلومات حاصل ڪرڻ لاءِ، مهرباني ڪري اسان جي قانوني ۽ گورننس شعبي سان رابطو ڪريو.",
        sidebar: [
            "1. شرطن جي قبوليت",
            "2. لائسنس ۽ دائرو",
            "3. واپرائيندڙ جو طرز عمل",
            "4. ذميواري جي حد",
            "5. رابطو ۽ گورننس"
        ]
    }
};

const TermsOfService = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [activeSection, setActiveSection] = useState('agreement');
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
            const sections = ['agreement', 'licenses', 'responsibilities', 'legal', 'contact'];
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
        { id: 'agreement', name: t.sidebar[0] },
        { id: 'licenses', name: t.sidebar[1] },
        { id: 'responsibilities', name: t.sidebar[2] },
        { id: 'legal', name: t.sidebar[3] },
        { id: 'contact', name: t.sidebar[4] }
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
                            <Gavel size={24} />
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

                        <div id="agreement" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.acceptance}</h2>
                            <p>
                                {t.accText1}
                            </p>
                            <p>
                                {t.accText2}
                            </p>
                        </div>

                        <div id="licenses" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.licenses}</h2>
                            <p>
                                {t.licText1}
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>{t.licL1}</li>
                                <li>{t.licL2}</li>
                            </ul>
                        </div>

                        <div id="responsibilities" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.conduct}</h2>
                            <p>
                                {t.condText1}
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>{t.condL1}</li>
                                <li>{t.condL2}</li>
                                <li>{t.condL3}</li>
                            </ul>
                        </div>

                        <div id="legal" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.liability}</h2>
                            <p>
                                {t.liabText1}
                            </p>
                            <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200 dark:border-slate-700 my-6">
                                <p className="m-0 text-slate-700 dark:text-slate-300 font-bold uppercase text-sm tracking-wide">
                                    {t.liabBold}
                                </p>
                            </div>
                        </div>

                        <div id="contact" className="scroll-mt-32">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">{t.governance}</h2>
                            <p className="mb-6">
                                {t.govText1}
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

export default TermsOfService;
