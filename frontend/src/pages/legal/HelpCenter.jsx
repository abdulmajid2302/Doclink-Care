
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
import logo from '../../assets/Transparent Logo.png';

const HelpCenter = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeFaq, setActiveFaq] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);

    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "majidalitangri7@gmail.com";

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

    const categories = [
        {
            id: 'start',
            title: "Getting Started",
            desc: "New to DocLink? Learn how to set up your profile and start your journey.",
            icon: HelpCircle,
            color: "bg-blue-500",
            keywords: ["setup", "profile", "account", "register", "join"],
            articles: [
                { title: "How to create a Patient Account", content: "To create an account, click on 'Sign Up' in the homepage. Choose 'Patient', fill in your details, and verify your email." },
                { title: "Completing your Doctor Profile", content: "Doctors must provide PMDC verification, clinic details, and working hours to get approved by our admin team." },
                { title: "Updating Profile Picture", content: "Go to Profile Settings, click on the camera icon, and upload a professional JPG or PNG file under 5MB." }
            ]
        },
        {
            id: 'appointments',
            title: "Appointments",
            desc: "Help with booking, rescheduling, or canceling your medical sessions.",
            icon: Calendar,
            color: "bg-[#38b6ff]",
            keywords: ["booking", "schedule", "cancel", "doctor", "time", "date"],
            articles: [
                { title: "Searching for Specialists", content: "Use the 'Find Doctors' tab to filter specialists by city, experience, or consultation fees." },
                { title: "How to Cancel a Booking", content: "Navigate to 'My Appointments', find the specific visit, and click 'Cancel'. Please note our 2-hour cancellation policy." },
                { title: "Emergency Bookings", content: "For urgent care, look for doctors with the 'Instant Availability' badge in the search results." }
            ]
        },
        {
            id: 'security',
            title: "Security & Privacy",
            desc: "How we protect your data and how to manage your account security.",
            icon: ShieldCheck,
            color: "bg-indigo-500",
            keywords: ["privacy", "security", "data", "encryption", "password", "hipaa"],
            articles: [
                { title: "Data Encryption Standards", content: "All patient-doctor communications are protected by 256-bit AES encryption." },
                { title: "Resetting your Password", content: "Click 'Forgot Password' on the login screen, enter your registered email, and follow the link sent to your inbox." },
                { title: "Who can see my records?", content: "Only you and the specific doctor you have an active appointment with can view your medical history." }
            ]
        },
        {
            id: 'medical',
            title: "Medical Records",
            desc: "Accessing your prescriptions, lab reports, and medical history.",
            icon: Activity,
            color: "bg-rose-500",
            keywords: ["prescriptions", "reports", "lab", "history", "records"],
            articles: [
                { title: "Downloading Prescriptions", content: "Digital prescriptions are automatically generated after each consultation and available for PDF download." },
                { title: "Uploading Diagnostic Reports", content: "Patients can upload past lab results directly to their profile to help doctors during consultations." },
                { title: "Managing Blood Group Info", content: "Ensure your blood group is correctly set in your profile for emergency reference." }
            ]
        },
        {
            id: 'payments',
            title: "Payments",
            desc: "Understanding fees, insurance claims, and payment methods.",
            icon: Shield,
            color: "bg-emerald-500",
            keywords: ["fees", "cost", "billing", "payment", "card", "billing", "fee"],
            articles: [
                { title: "Consultation Fee Structure", content: "Fees are set by individual doctors and are clearly displayed before you confirm any booking." },
                { title: "Refund Policy", content: "Full refunds are processed if a session is cancelled within the allowed time or if the doctor fails to show up." },
                { title: "Payment Methods", content: "We support JazzCash, EasyPaisa, and all major Credit/Debit cards through our secure gateway." }
            ]
        },
        {
            id: 'tech',
            title: "Technical Support",
            desc: "Troubleshooting app issues, video call quality, and connectivity.",
            icon: Sparkles,
            color: "bg-purple-500",
            keywords: ["bug", "error", "connection", "video", "call", "audio", "mic"],
            articles: [
                { title: "Video Call Issues", content: "If your video fails, check your internet connection or ensure your browser has permission to access the camera." },
                { title: "Mobile App Loading", content: "Ensure you are using the latest version of DocLink to avoid performance lag or loading errors." },
                { title: "Clearing Browser Cache", content: "If themes or images aren't loading correctly, try clearing your browser's site data for DocLink." }
            ]
        }
    ];

    const faqs = [
        {
            q: "How do I book an appointment?",
            a: "To book an appointment, log in to your dashboard, find a doctor using the search filters (specialty, location, or name), and click the 'Book Now' button. You'll be able to choose from available time slots that fit your schedule."
        },
        {
            q: "Can I cancel or reschedule my visit?",
            a: "Yes, you can manage your appointments from the 'My Appointments' section in your dashboard. Cancellations are typically allowed up to 2 hours before the scheduled time. For rescheduling, you can cancel and book a new slot or contact the clinic directly."
        },
        {
            q: "Is my medical data secure on DocLink?",
            a: "Absolutely. We use industry-standard end-to-end encryption for all medical records and video consultations. Your data is stored in HIPAA-compliant servers and is never shared without your explicit consent."
        },
        {
            q: "How do I receive my digital prescription?",
            a: "After your consultation, your doctor will upload the prescription to your profile. You'll receive a notification, and you can view or download it from the 'Medical Records' tab anytime."
        },
        {
            q: "What if the doctor is late for a session?",
            a: "Doctors strive to be punctual, but emergencies can happen. If a doctor is more than 15 minutes late, you'll have the option to wait, reschedule for free, or request a full refund of the consultation fee."
        }
    ];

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
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 transition-colors duration-500 flex flex-col relative text-slate-900 dark:text-slate-100">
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
                                        My Dashboard
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => navigate('/role-selection')}
                                            className="px-4 py-2 text-sm font-bold text-gray-700 dark:text-gray-300 hover:text-[#38b6ff] transition-colors"
                                        >
                                            Sign In
                                        </button>
                                        <button
                                            onClick={() => navigate('/role-selection')}
                                            className="px-5 py-2.5 bg-[#38b6ff] text-white text-sm font-bold rounded-xl hover:bg-blue-600 transition-all shadow-lg active:scale-95"
                                        >
                                            Join Now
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
                            Help Knowledge Base
                        </div>
                        <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
                            How can we <span className="text-[#38b6ff]">help you</span> today?
                        </h1>

                        <div className="relative group max-w-2xl mx-auto">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#38b6ff] transition-colors" size={24} />
                            <input
                                type="text"
                                placeholder="Search for categories or questions..."
                                className="w-full pl-16 pr-14 py-5 md:py-6 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 text-lg font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-400"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <button onClick={() => setSearchTerm("")} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={20} /></button>
                            )}
                        </div>
                    </div>
                </section>

                <div className="max-w-7xl mx-auto px-6 pb-20">
                    {/* Categories Grid */}
                    <div className="mb-20">
                        <h2 className="text-2xl font-black uppercase tracking-tight mb-10">
                            {searchTerm ? `Search Results (${filteredCategories.length})` : 'Browse Categories'}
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
                                        <ArrowRight size={20} className="text-slate-300 group-hover:text-[#38b6ff] group-hover:translate-x-1 transition-all" />
                                    </div>
                                    <h3 className="text-xl font-bold mb-3 tracking-tight">{cat.title}</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-6">{cat.desc}</p>
                                    <span className="text-[#38b6ff] font-bold text-sm flex items-center gap-2">View Details <ArrowRight size={14} /></span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* FAQ */}
                    <div className="max-w-4xl mx-auto px-6 py-20 bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl border border-slate-100 dark:border-slate-800">
                        <h2 className="text-3xl font-black text-center uppercase tracking-tight mb-12">Common Questions</h2>
                        <div className="space-y-4">
                            {filteredFaqs.map((faq, i) => (
                                <div key={i} className="border-b last:border-none border-slate-100 dark:border-slate-800 pb-4">
                                    <button onClick={() => setActiveFaq(activeFaq === i ? null : i)} className="w-full flex justify-between items-center py-4 text-left">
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
                        <div className="space-y-6 text-center lg:text-left">
                            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">Still have Questions?</h2>
                            <p className="text-blue-50 text-xl font-medium max-w-md mx-auto lg:mx-0">
                                Contact our dedicated support team directly for any assistance or inquiries.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <a
                                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}&su=Help Request: DocLink Support`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-white p-8 rounded-3xl group hover:shadow-2xl hover:scale-105 transition-all text-center flex flex-col items-center"
                            >
                                <div className="w-14 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                    <Mail size={28} />
                                </div>
                                <h4 className="text-slate-900 font-black uppercase text-sm mb-2 uppercase tracking-tighter block">Email Us</h4>
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">Instant Response</p>
                            </a>

                            <a href="tel:+921234567890" className="bg-slate-950 p-8 rounded-3xl group hover:shadow-2xl hover:scale-105 transition-all text-center flex flex-col items-center">
                                <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                    <Phone size={28} />
                                </div>
                                <h4 className="text-white font-black uppercase text-sm mb-2 uppercase tracking-tighter block">Call Support</h4>
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">24/7 Helpline</p>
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
                        <div className={`p-8 md:p-12 ${selectedCategory.color} text-white flex items-center justify-between`}>
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20">
                                    <selectedCategory.icon size={32} />
                                </div>
                                <div>
                                    <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight">{selectedCategory.title}</h3>
                                    <p className="text-white/70 text-sm font-bold tracking-wide mt-1">Knowledge Base Articles</p>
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
                            <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed italic border-l-4 border-slate-100 dark:border-slate-800 pl-6">
                                "{selectedCategory.desc}"
                            </p>

                            <div className="space-y-6">
                                {selectedCategory.articles.map((article, idx) => (
                                    <div key={idx} className="group p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-transparent hover:border-blue-100 dark:hover:border-slate-700 transition-all">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-8 h-8 rounded-lg bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff]">
                                                <FileText size={16} />
                                            </div>
                                            <h4 className="text-base font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">{article.title}</h4>
                                        </div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium pl-11">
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
