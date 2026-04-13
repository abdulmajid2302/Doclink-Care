import React, { useState, useEffect } from 'react';
import PatientNavbar from '../../components/patient/PatientNavbar';
import Footer from '../../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { Shield, ArrowLeft, Mail } from 'lucide-react';

const PrivacyPolicy = () => {
    const navigate = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [patientData, setPatientData] = useState(null);
    const [activeSection, setActiveSection] = useState('summary');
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
            const sections = ['summary', 'info-collection', 'usage', 'security', 'contact'];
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
        { id: 'summary', name: '1. Introduction' },
        { id: 'info-collection', name: '2. Information We Collect' },
        { id: 'usage', name: '3. How We Use Your Data' },
        { id: 'restrictions', name: '4. User Restrictions' },
        { id: 'security', name: '5. Security Controls' },
        { id: 'contact', name: '6. Contact Details' }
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
                            <Shield size={24} />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Privacy Policy
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 max-w-2xl text-lg">
                        We take your privacy seriously. This document outlines how we handle your personal data to ensure compliance, transparency, and trust across DocLink.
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

                        <div id="summary" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">1. Introduction</h2>
                            <p>
                                This privacy policy ("Privacy Policy") explains how we collect, use, share, disclose and protect Personal Information about the Users of the Services, including the Practitioners, the End-Users, and the visitors of the Website (jointly and severally referred to as "you" or "Users" in this Privacy Policy). We created this Privacy Policy to demonstrate our commitment to protecting your privacy and personal information.
                            </p>
                            <p>
                                Your use of and access to the Services is subject to this Privacy Policy and our Terms of Use. DocLink ("us," "we," or "DocLink") is committed to respecting the privacy rights of our customers, visitors, and other users of DocLink (the "Site") and related websites, applications, services, and mobile applications provided by DocLink.
                            </p>
                        </div>

                        <div id="info-collection" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">2. Information DocLink Collects</h2>
                            <p>
                                We gather various localized and required types of information in connection with the services we provide, including:
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li><strong>Personal Identification Data:</strong> Information such as your full legal name, date of birth, governmental identification (where required for verification), and contact properties (email, phone number).</li>
                                <li><strong>Protected Health Information (PHI):</strong> Medical histories, appointment notes, uploaded medical records, symptoms, and continuous healthcare logs provided to or generated by consulting health providers on the platform.</li>
                                <li><strong>Financial Information:</strong> Payment data including encrypted credit/debit card details facilitated securely by our PCI-DSS compliant third-party payment processors.</li>
                            </ul>
                        </div>

                        <div id="usage" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">3. How We Use Your Information</h2>
                            <p>
                                Our primary objective in collecting information is to provide, monitor, and improve our services to you securely. We may use your information for the following purposes:
                            </p>
                            <ul className="space-y-3 mt-4">
                                <li>To facilitate matching and scheduling with licensed medical professionals.</li>
                                <li>To establish and maintain a secure digital environment, including fraud prevention and identity verification protocols.</li>
                                <li>To process financial transactions related to scheduled or recurring clinical services.</li>
                                <li>To comply with binding legal obligations, regulatory requirements, and standard healthcare data auditing practices.</li>
                            </ul>
                        </div>

                        <div id="restrictions" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">4. User Restrictions & Data Protection</h2>
                            <p>
                                To protect the privacy of our medical professionals and the integrity of our platform data, the following activities are strictly prohibited:
                            </p>
                            <ul className="space-y-3 mt-4 text-red-600 dark:text-red-400 font-medium">
                                <li>Automated data collection, including but not limited to the use of scripts, programs, or tools devised for harvesting doctor profiles and clinical data.</li>
                                <li>Any unauthorized attempt to access the platform using non-human interfaces or automated mechanisms without our express written permission.</li>
                                <li>Bypassing or circumventing any security measures, access controls, or rate-limiting safeguards we have implemented to protect the platform.</li>
                            </ul>
                            <p className="mt-4">
                                Any unauthorized data harvesting activity will result in immediate suspension of access and potential legal action to protect platform resources.
                            </p>
                        </div>

                        <div id="security" className="scroll-mt-32 mb-16">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">5. Security Control</h2>
                            <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-xl border border-slate-200 dark:border-slate-700 my-6">
                                <p className="m-0 text-slate-700 dark:text-slate-300 font-medium">
                                    We employ commercially reasonable operational, procedural, and technological measures designed to protect your data from unauthorized access, disclosure, alteration, or destruction. This includes the implementation of AES-256 encryption at rest and TLS encryption in transit. However, no data transmission methodology over the Internet is guaranteed to be entirely secure.
                                </p>
                            </div>
                        </div>

                        <div id="contact" className="scroll-mt-32">
                            <h2 className="text-2xl border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">6. Contact Details</h2>
                            <p className="mb-6">
                                If you have questions regarding this Privacy Policy, your rights pertaining to your data, or if you wish to exercise your rights to access, manage, or delete your information, please contact our Data Protection Office.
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

export default PrivacyPolicy;
