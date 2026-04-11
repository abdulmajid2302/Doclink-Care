import React, { useState, useEffect } from 'react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { Gavel, ArrowLeft, Mail } from 'lucide-react';

const TermsOfService = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [activeSection, setActiveSection] = useState('agreement');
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
        { id: 'agreement', name: '1. Acceptance of Terms' },
        { id: 'licenses', name: '2. Licenses and Scope' },
        { id: 'responsibilities', name: '3. User Conduct' },
        { id: 'legal', name: '4. Liability Limitation' },
        { id: 'contact', name: '5. Contact and Governance' }
    ];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] font-sans flex flex-col">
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
                        <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-1 transition-transform" />
                        Back to platform
                    </button>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center text-green-600 dark:text-green-400">
                            <Gavel size={24} />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Terms of Service
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 max-w-2xl text-lg">
                        These terms establish a framework of transparency and mutual responsibility. Please read them fully before utilizing our platform services.
                    </p>
                    <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mt-6">
                        Effective Date: {lastUpdated}
                    </p>
                </div>
            </header>

            <main className="flex-grow w-full px-6 md:px-12 xl:px-24 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">

                {/* Structured Sidebar Navigation */}
                <div className="md:col-span-4 lg:col-span-3 hidden md:block">
                    <div className="sticky top-24">
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
                            Document Contents
                        </p>
                        <nav className="flex flex-col space-y-1">
                            {sidebarItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => scrollTo(item.id)}
                                    className={`text-left px-4 py-2.5 rounded-lg text-sm transition-all font-medium border-l-2 ${activeSection === item.id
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
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">1. Acceptance of Terms</h2>
                            <p>
                                Welcome to DocLink. These Terms of Service constitute a legally binding agreement made between you and DocLink concerning your access to and use of our platform, applications, and any other associated services.
                            </p>
                            <p>
                                By creating an account or accessing the platform, you agree that you have read, understood, and agreed to be bound by all of these Terms of Service. If you do not agree with all of these terms, you are expressly prohibited from using the platform and must discontinue use immediately.
                            </p>
                        </div>

                        <div id="licenses" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">2. Licenses and Operating Scope</h2>
                            <p>
                                Subject strictly to your compliance with these Terms, we grant you a limited, non-exclusive, non-transferable, and revocable license to access and use the Service for your personal, non-commercial healthcare facilitation.
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li><strong>Intellectual Property Rights:</strong> Unless otherwise indicated, the platform is our proprietary property. All source code, databases, functionality, software, website designs, audio, video, text, photographs, and graphics on the platform are owned or controlled by us.</li>
                                <li><strong>Prohibited Actions:</strong> You may not systematically retrieve data or other content from the platform to create or compile, directly or indirectly, a collection, compilation, database, or directory without written permission from us. You may not decipher, decompile, disassemble, or reverse engineer any of the software comprising or in any way making up a part of the platform.</li>
                            </ul>
                        </div>

                        <div id="responsibilities" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">3. User Conduct and Responsibilities</h2>
                            <p>
                                As a user of the platform, you agree to fulfill specific obligations to ensure the safety, efficiency, and integrity of the service environment. You agree to:
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>Provide true, accurate, current, and complete information about yourself and your medical history as requested during registration and consultation processes.</li>
                                <li>Communicate with all medical professionals, staff, and customer service representatives respectfully and professionally.</li>
                                <li>Promptly satisfy any financial obligations or payment invoices associated with scheduled consultations.</li>
                            </ul>
                        </div>

                        <div id="legal" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">4. Liability Limitation</h2>
                            <p>
                                DocLink fundamentally operates as a technology facilitator bridging patients with independent, certified medical practitioners. DocLink does not practice medicine and is not responsible for the clinical decisions or medical advice rendered by the professionals utilizing this platform.
                            </p>
                            <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200 dark:border-slate-700 my-6">
                                <p className="m-0 text-slate-700 dark:text-slate-300 font-bold uppercase text-sm tracking-wide">
                                    In no event will we or our directors, employees, or agents be liable to you or any third party for any direct, indirect, consequential, exemplary, incidental, special, or punitive damages arising from your use of the platform, including for any medical negligence on behalf of an independent practitioner.
                                </p>
                            </div>
                        </div>

                        <div id="contact" className="scroll-mt-32">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">5. Contact and Governance</h2>
                            <p className="mb-6">
                                To resolve a complaint regarding the Service or to receive further information regarding the use of the Service, please contact our Legal and Governance department.
                            </p>
                            <a
                                href={`mailto:${supportEmail}`}
                                className="inline-flex items-center px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-sm"
                            >
                                <Mail size={16} className="mr-2" />
                                Contact Legal Team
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
