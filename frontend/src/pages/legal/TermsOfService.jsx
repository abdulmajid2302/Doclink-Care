import React, { useState, useEffect } from 'react';
import { Scale, ArrowLeft, Mail, Gavel, CheckCircle, AlertTriangle, ChevronRight, FileText, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';

const TermsOfService = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [activeSection, setActiveSection] = useState('agreement');
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "majidalitangri7@gmail.com";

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
            const sections = ['agreement', 'licenses', 'responsibilities', 'legal'];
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

    const sections = [
        { id: 'agreement', name: 'User Agreement', icon: Gavel },
        { id: 'licenses', name: 'License Terms', icon: ShieldCheck },
        { id: 'responsibilities', name: 'User Conduct', icon: UserCheck },
        { id: 'legal', name: 'Legal Matters', icon: Scale }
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
                    className="group flex items-center gap-3 px-5 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl hover:bg-[#7ed957] hover:text-white dark:hover:bg-[#7ed957] transition-all duration-300 active:scale-95"
                >
                    <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl group-hover:bg-white/20 transition-colors">
                        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                    </div>
                    <span className="font-black uppercase tracking-widest text-[10px]">Go Back</span>
                </button>
            </div>

            {/* Premium Hero Section - Legal Green Theme */}
            <div className="relative pt-20 pb-16 md:pt-32 md:pb-24 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-[#7ed957]/10 rounded-full blur-[100px] -mr-48 -mt-24 animate-pulse"></div>
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#38b6ff]/10 rounded-full blur-[100px] -ml-48 -mb-24 animate-pulse" style={{ animationDelay: '2s' }}></div>
                </div>

                <div className="max-w-7xl mx-auto px-6 relative z-10 text-center space-y-8">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 dark:bg-green-900/20 text-[#7ed957] border border-green-100 dark:border-green-800 text-xs font-black uppercase tracking-[0.2em] animate-in fade-in zoom-in duration-500">
                        <Scale size={14} />
                        Service Framework v2.0
                    </div>
                    <h1 className="text-5xl md:text-8xl font-black text-slate-900 dark:text-white tracking-tighter leading-none animate-in fade-in slide-in-from-bottom-6 duration-700">
                        Terms of <span className="text-[#7ed957] relative">
                            Service
                            <span className="absolute bottom-4 left-0 w-full h-2 bg-[#7ed957]/20 -z-10 rounded-full hidden md:block"></span>
                        </span>
                    </h1>
                    <p className="text-xl md:text-2xl text-slate-500 dark:text-slate-400 font-medium max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100 italic">
                        "Transparent, fair, and clear rules for a better healthcare ecosystem."
                    </p>
                    <div className="flex items-center justify-center gap-4 text-slate-400 font-bold uppercase tracking-widest text-[10px] animate-in fade-in duration-1000 delay-300">
                        <span>DocLink Marketplace</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        <span>Official Update: {lastUpdated}</span>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-6 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 relative">

                {/* Fixed Navigation Sidebar (Desktop) */}
                <div className="lg:col-span-3 hidden lg:block sticky top-32 h-fit">
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 ml-4">Legal Directory</p>
                        {sections.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => scrollTo(item.id)}
                                className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl transition-all duration-300 group ${activeSection === item.id
                                    ? 'bg-white dark:bg-slate-900 shadow-xl shadow-green-500/5 text-[#7ed957] ring-1 ring-slate-100 dark:ring-slate-800'
                                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50'}`}
                            >
                                <div className="flex items-center gap-4">
                                    <item.icon size={18} className={activeSection === item.id ? 'animate-pulse' : 'group-hover:scale-110 transition-transform'} />
                                    <span className="font-black text-xs uppercase tracking-wider">{item.name}</span>
                                </div>
                                <ChevronRight size={14} className={`transition-transform duration-300 ${activeSection === item.id ? 'translate-x-0' : '-translate-x-2 opacity-0'}`} />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content Column */}
                <div className="lg:col-span-9 space-y-16">

                    {/* Agreement Summary Section */}
                    <div id="agreement" className="scroll-mt-32 animate-in fade-in slide-in-from-right-8 duration-700 delay-200">
                        <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 md:p-12 shadow-2xl border border-slate-50 dark:border-slate-800 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-12 -mr-16 -mt-16 bg-[#7ed957]/5 rounded-full blur-3xl transition-all duration-700 group-hover:scale-150"></div>

                            <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center md:items-start">
                                <div className="p-6 bg-green-50 dark:bg-green-900/30 rounded-3xl text-[#7ed957] shadow-inner shrink-0 scale-110">
                                    <Gavel size={40} />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-6 flex items-center gap-3">
                                        Binding Agreement
                                        <span className="w-12 h-1 bg-[#7ed957] rounded-full"></span>
                                    </h2>
                                    <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                                        By accessing DocLink, you entered a <span className="text-slate-900 dark:text-white font-bold text-2xl uppercase tracking-tighter">Legal Accord</span>. This document governs your usage of our marketplace, software, and healthcare facilitation tools.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* License Section */}
                    <div id="licenses" className="scroll-mt-32">
                        <div className="space-y-8">
                            <div className="flex items-center gap-4 mb-2">
                                <div className="w-4 h-12 bg-[#7ed957] rounded-full shadow-[0_0_20px_rgba(126,217,87,0.4)]"></div>
                                <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">1. Operating Licenses</h2>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {[
                                    { title: "User Permit", desc: "Non-exclusive, temporary license for personal health management.", icon: ShieldCheck, color: "green" },
                                    { title: "Software Scope", desc: "Prohibition on reverse engineering or system decompilation.", icon: FileText, color: "blue" },
                                    { title: "Content Rights", desc: "All system logic and database architecture remain DocLink property.", icon: Scale, color: "amber" },
                                    { title: "Health Compliance", desc: "Users must adhere to regional healthcare regulations and laws.", icon: AlertTriangle, color: "rose" }
                                ].map((item, idx) => (
                                    <div key={idx} className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-500 group">
                                        <div className={`p-4 bg-${item.color}-50 dark:bg-${item.color}-900/20 rounded-2xl mb-6 text-${item.color === 'green' ? '[#7ed957]' : item.color + '-500'} w-fit group-hover:scale-110 transition-transform`}>
                                            <item.icon size={28} />
                                        </div>
                                        <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-3">{item.title}</h3>
                                        <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">{item.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* User Conduct Section */}
                    <div id="responsibilities" className="scroll-mt-32">
                        <div className="space-y-8">
                            <div className="flex items-center gap-4 mb-2">
                                <div className="w-4 h-12 bg-[#38b6ff] rounded-full shadow-[0_0_20px_rgba(56,182,255,0.4)]"></div>
                                <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">2. Code of Conduct</h2>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-4 md:p-12 shadow-2xl border border-slate-50 dark:border-slate-800 overflow-hidden relative group">
                                <div className="absolute bottom-0 right-0 p-32 -mr-32 -mb-32 bg-[#38b6ff]/5 rounded-full blur-[100px]"></div>

                                <div className="relative z-10 space-y-12">
                                    <p className="text-2xl text-slate-700 dark:text-slate-200 font-bold tracking-tight">
                                        "Integrity is the foundation of telemedicine."
                                    </p>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                        <div className="space-y-6">
                                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Patient Obligations</h4>
                                            <ul className="space-y-4">
                                                {['Clinical Honesty', 'Respectful Dialogue', 'Payment Sincerity'].map((txt, i) => (
                                                    <li key={i} className="flex items-start gap-4">
                                                        <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-[#38b6ff] shrink-0 font-black text-[10px]">{i + 1}</div>
                                                        <span className="text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-xs mt-1.5">{txt}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="space-y-6">
                                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">System Prohibitions</h4>
                                            <ul className="space-y-4">
                                                {['Malicious Scraping', 'Identity Fraud', 'Practice Defamation'].map((txt, i) => (
                                                    <li key={i} className="flex items-start gap-4">
                                                        <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center text-red-500 shrink-0 font-black text-[10px]">!</div>
                                                        <span className="text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-xs mt-1.5">{txt}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Legal CTA Section */}
                    <div id="legal" className="scroll-mt-32 pt-8">
                        <div className="bg-gradient-to-br from-[#7ed957] via-[#7ed957] to-[#0f172a] rounded-[3.5rem] p-8 md:p-16 shadow-[0_30px_70px_-20px_rgba(126,217,87,0.4)] relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32 transition-transform duration-1000 group-hover:scale-125"></div>

                            <div className="relative z-10 flex flex-col items-center text-center space-y-8">
                                <div className="p-5 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 shadow-xl scale-110">
                                    <Scale className="text-white w-10 h-10" />
                                </div>
                                <div className="space-y-4">
                                    <h2 className="text-4xl md:text-6xl font-black text-white tracking-tighter uppercase leading-none">Legal Queries?</h2>
                                    <p className="text-green-50/70 text-lg md:text-xl font-medium max-w-xl mx-auto">
                                        Our legal compliance team is available to clarify any contractual or liability inquiries regarding your usage of the platform.
                                    </p>
                                </div>
                                <a
                                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-10 py-5 bg-white text-[#7ed957] rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-3 ring-4 ring-white/20 active:scale-95"
                                >
                                    Initiate Legal Inquiry
                                    <ArrowRight size={18} />
                                </a>
                                <p className="text-green-200/40 font-black uppercase tracking-[0.3em] text-[9px]">Official Governance Department</p>
                            </div>
                        </div>
                    </div>

                </div>
            </main>

            <Footer role="patient" />

            <style jsx>{`
                .scroll-mt-32 {
                    scroll-margin-top: 8rem;
                }
                @keyframes pulse-soft {
                    0%, 100% { transform: scale(1); opacity: 0.1; }
                    50% { transform: scale(1.1); opacity: 0.2; }
                }
                .animate-pulse {
                    animation: pulse-soft 8s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
};

export default TermsOfService;
