import React, { useState, useEffect } from 'react';
import { HelpCircle, Search, MessageSquare, Phone, Mail, ChevronRight, BookOpen, User, Calendar, Shield, ArrowRight, Activity, Sparkles, ArrowLeft } from 'lucide-react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';

const HelpCenter = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "majidalitangri7@gmail.com";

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
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('patientData');
        setIsLoggedIn(false);
        navigate('/');
    };

    const categories = [
        { title: "Getting Started", desc: "Learn how to setup your account and book your first appointment.", icon: HelpCircle, color: "blue" },
        { title: "Managing Booking", desc: "Reschedule, cancel or view your upcoming medical sessions.", icon: Calendar, color: "emerald" },
        { title: "Profile & Security", desc: "Update your identity, blood group, or change login credentials.", icon: User, color: "amber" },
        { title: "Medical Records", desc: "How to access your prescriptions and diagnostic reports.", icon: Activity, color: "rose" },
        { title: "Payment & Billing", desc: "Understanding consultation fees and payment methods.", icon: Shield, color: "indigo" },
        { title: "App Assistance", desc: "Technical support for using the DocLink marketplace.", icon: Sparkles, color: "purple" }
    ];

    const faqs = [
        { q: "How do I book an appointment?", a: "Simply login to your dashboard, search for a doctor by specialty or name, and click 'Book Now' to select your preferred slot." },
        { q: "Can I cancel my appointment?", a: "Yes, you can cancel up to 2 hours before the scheduled time via the 'My Appointments' tab in your dashboard." },
        { q: "Are the doctors verified?", a: "Every healthcare professional on DocLink undergoes a rigorous verification process including license checks and credentials audit." }
    ];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-500 flex flex-col font-sans">
            <PatientNavbar
                isLoggedIn={isLoggedIn}
                patientName={patientData?.name}
                profileImage={patientData?.profilePic}
                onLogout={handleLogout}
            />

            {/* Premium Floating Back Button */}
            <div className="fixed top-24 left-4 md:left-8 z-[100]">
                <button
                    onClick={() => navigate(-1)}
                    className="group flex items-center gap-3 px-5 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl hover:bg-[#38b6ff] hover:text-white dark:hover:bg-[#38b6ff] transition-all duration-300 active:scale-95"
                >
                    <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl group-hover:bg-white/20 transition-colors">
                        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                    </div>
                    <span className="font-black uppercase tracking-widest text-[10px]">Go Back</span>
                </button>
            </div>

            {/* Premium Support Hero */}
            <div className="relative pt-24 pb-20 md:pt-32 md:pb-32 overflow-hidden bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
                <div className="absolute top-0 right-0 w-full h-full">
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#38b6ff]/5 rounded-full blur-[120px] -mr-64 -mt-64"></div>
                    <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#7ed957]/5 rounded-full blur-[120px] -ml-64 -mb-64"></div>
                </div>

                <div className="max-w-7xl mx-auto px-6 relative z-10 text-center space-y-12">
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800 text-xs font-black uppercase tracking-[0.2em] animate-in fade-in zoom-in duration-500">
                            <HelpCircle size={14} />
                            DocLink Support Center
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight animate-in fade-in slide-in-from-bottom-6 duration-700">
                            How can we <span className="text-[#38b6ff]">help you?</span>
                        </h1>
                        <p className="text-xl text-slate-500 dark:text-slate-400 font-medium max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
                            Search our knowledge base or browse categories below to find answers to your healthcare application questions.
                        </p>
                    </div>

                    {/* Search Bar */}
                    <div className="max-w-3xl mx-auto relative group animate-in fade-in slide-in-from-bottom-10 duration-700 delay-200">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#38b6ff] transition-colors" size={24} />
                        <input
                            type="text"
                            placeholder="Type keywords like 'booking', 'reports', 'payments'..."
                            className="w-full pl-16 pr-8 py-6 md:py-8 bg-slate-50 dark:bg-slate-800 rounded-[2rem] md:rounded-[2.5rem] shadow-2xl shadow-blue-500/10 border border-slate-200 dark:border-slate-700 text-lg md:text-xl font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-400"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-6 py-20 md:py-32 space-y-32">

                {/* Categories Grid */}
                <div className="space-y-12">
                    <div className="flex items-center justify-between">
                        <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Browse Categories</h2>
                        <button className="flex items-center gap-2 text-[#38b6ff] font-black uppercase tracking-widest text-xs hover:gap-3 transition-all">
                            View All <ArrowRight size={14} />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {categories.map((cat, i) => (
                            <div key={i} className="group p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
                                <div className={`p-4 bg-${cat.color}-50 dark:bg-${cat.color}-900/20 rounded-2xl text-${cat.color}-500 w-fit mb-6 group-hover:scale-110 transition-transform`}>
                                    <cat.icon size={28} />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-3">{cat.title}</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-6">{cat.desc}</p>
                                <button className="flex items-center gap-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px] group-hover:text-[#38b6ff] transition-colors">
                                    Explore Articles <ChevronRight size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <div className="space-y-8">
                        <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-none uppercase">Common <br /><span className="text-[#7ed957]">Questions</span></h2>
                        <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">Quick answers to frequently asked questions from our patients and doctors.</p>
                        <div className="space-y-4">
                            {faqs.map((faq, i) => (
                                <div key={i} className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-[#38b6ff] transition-colors">
                                    <h4 className="font-black text-slate-800 dark:text-slate-200 mb-2">{faq.q}</h4>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{faq.a}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="bg-gradient-to-br from-[#38b6ff] to-[#0f172a] p-12 md:p-16 rounded-[3.5rem] shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
                        <div className="relative z-10 space-y-8 text-center sm:text-left">
                            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white mb-8 border border-white/20">
                                <MessageSquare size={32} />
                            </div>
                            <h3 className="text-3xl font-black text-white uppercase tracking-tight">Still Need Support?</h3>
                            <p className="text-blue-100 text-lg">Our dedicated team is ready to assist you via call or email for urgent medical booking help.</p>
                            <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                <a href="tel:+1234567890" className="flex items-center justify-center gap-3 px-8 py-4 bg-white text-[#38b6ff] rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all">
                                    <Phone size={16} /> Call Support
                                </a>
                                <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 px-8 py-4 bg-blue-400 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all">
                                    <Mail size={16} /> Send Email
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer role="patient" />
        </div>
    );
};

export default HelpCenter;
