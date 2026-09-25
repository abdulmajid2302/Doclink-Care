import React from 'react';
import { Mail, Linkedin, Instagram, ShieldCheck, FileText, HelpCircle } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ADMIN_PATH } from '../../utils/config';
import { useTranslation } from '../../contexts/TranslationContext';

/** Add more social URLs here when available — only entries with `href` are shown as links */
const SOCIAL_LINKS = [
    {
        Icon: Linkedin,
        href: 'https://www.linkedin.com/in/doclink-health-care-platform-64b166407',
        label: 'DocLink on LinkedIn',
    },
    {
        Icon: Instagram,
        href: 'https://www.instagram.com/doclink.life',
        label: 'DocLink on Instagram',
    },
    // { Icon: Facebook, href: '', label: 'DocLink on Facebook' },
    // { Icon: Twitter, href: '', label: 'DocLink on X' },
];

const FooterNavLink = ({ to, children, className }) => {
    const navigate = useNavigate();
    const location = useLocation();

    if (!to || to === '#') {
        return <span className={`${className} opacity-50 cursor-not-allowed`}>{children}</span>;
    }

    if (to.startsWith('http://') || to.startsWith('https://')) {
        return (
            <a href={to} target="_blank" rel="noopener noreferrer" className={className}>
                {children}
            </a>
        );
    }

    if (to.startsWith('mailto:')) {
        return <a href={to} className={className}>{children}</a>;
    }

    const hashIndex = to.indexOf('#');
    if (hashIndex !== -1) {
        const pathname = to.slice(0, hashIndex) || '/';
        const hash = to.slice(hashIndex + 1);

        const handleClick = (e) => {
            e.preventDefault();
            if (location.pathname === pathname) {
                window.location.hash = hash;
            } else {
                navigate(`${pathname}#${hash}`);
            }
        };

        return (
            <a href={to} onClick={handleClick} className={className}>
                {children}
            </a>
        );
    }

    return <Link to={to} className={className}>{children}</Link>;
};

const translations = {
    en: {
        brandDescDoctor: 'Dedicated tools for modern practices. Manage your appointments and grow your professional presence.',
        brandDescAdmin: 'Central command for DocLink Marketplace. Ensuring quality, security, and professional standards across the platform.',
        brandDescPatient: 'Connecting patients with the best healthcare professionals instantly. Your health, our priority.',
        quickLinksDoctor: [
            { name: 'Practice Dashboard', link: '/doctor/home' },
            { name: 'Manage Appointments', link: '/doctor/appointments' },
            { name: 'Clinic Desk', link: '/doctor/clinic-desk' },
            { name: 'Patient Directory', link: '/doctor/patients' },
            { name: 'Doctor Profile', link: '/doctor/profile' },
            { name: 'Patient Dashboard', link: '/patient' }
        ],
        quickLinksAdmin: [
            { name: 'System Overview', link: `${ADMIN_PATH}/dashboard` },
            { name: 'Doctor Verifications', link: `${ADMIN_PATH}/doctors` },
            { name: 'Patient Directory', link: `${ADMIN_PATH}/patients` },
            { name: 'System Analytics', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: 'Find Doctors', link: '/patient#doctors' },
            { name: 'Book Sessions', link: '/patient#appointments' },
            { name: 'Appointment History', link: '/patient#appointments' },
            { name: 'Patient Profile', link: '/patient#profile' },
            { name: 'Doctor Portal', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: 'Find a Doctor', link: '/patient#doctors' },
            { name: 'Book Appointment', link: '/patient#appointments' },
            { name: 'Help Center', link: '/help-center' },
            { name: 'Doctor Portal', link: '/doctor/login' },
        ],
        quickLinksAssistant: [
            { name: 'Assistant Dashboard', link: '/assistant/home' },
            { name: 'Walk-in Desk', link: '/assistant/walk-in' },
            { name: 'Fixed Slots', link: '/assistant/slots' },
            { name: 'Appointments', link: '/assistant/appointments' },
            { name: 'Patient Portal', link: '/patient' },
        ],
        portalTitleSuffix: 'Portal',
        quickLinksTitle: 'Quick Links',
        legalSupportTitle: 'Legal & Support',
        privacyPolicy: 'Privacy Policy',
        termsOfService: 'Terms of Service',
        helpCenter: 'Help Center',
        contactUsTitle: 'Contact Us',
        copyright: '© {year} DocLink Marketplace. All rights reserved.'
    },
    ur: {
        brandDescDoctor: '???? ?????? ?? ??? ????? ????? ???? ??????????? ?? ?????? ???? ??? ???? ???? ????? ??????? ?? ????????',
        brandDescAdmin: '??? ??? ?????? ???? ?? ??? ????? ??????? ???? ???? ??? ??? ?????? ?????? ??? ???? ????? ??????? ?? ????? ??????',
        brandDescPatient: '?????? ?? ???? ??? ?? ?????? ??? ?? ???? ???? ?? ???? ?? ????? ?? ?????? ?? ?? ???? ????? ????? ???',
        quickLinksDoctor: [
            { name: '?????? ??? ????', link: '/doctor/home' },
            { name: '??????????? ?? ??????', link: '/doctor/appointments' },
            { name: '????? ????', link: '/doctor/clinic-desk' },
            { name: '?????? ?? ?????', link: '/doctor/patients' },
            { name: '????? ???????', link: '/doctor/profile' },
            { name: '???? ??? ????', link: '/patient' }
        ],
        quickLinksAdmin: [
            { name: '???? ?? ?????', link: `${ADMIN_PATH}/dashboard` },
            { name: '?????? ?? ?????', link: `${ADMIN_PATH}/doctors` },
            { name: '?????? ?? ?????', link: `${ADMIN_PATH}/patients` },
            { name: '???? ??????', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: '?????? ???? ????', link: '/patient#doctors' },
            { name: '???? ?? ????', link: '/patient#appointments' },
            { name: '?????????? ?? ?????', link: '/patient#appointments' },
            { name: '???? ?? ???????', link: '/patient#profile' },
            { name: '????? ?????', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: '????? ???? ????', link: '/patient#doctors' },
            { name: '?????????? ?? ????', link: '/patient#appointments' },
            { name: '???? ?????', link: '/help-center' },
            { name: '????? ?????', link: '/doctor/login' },
        ],
        quickLinksAssistant: [
            { name: '?????? ??? ????', link: '/assistant/home' },
            { name: '??? ?? ????', link: '/assistant/walk-in' },
            { name: '???? ?????', link: '/assistant/slots' },
            { name: '???????????', link: '/assistant/appointments' },
            { name: '???? ?????', link: '/patient' },
        ],
        portalTitleSuffix: '?????',
        quickLinksTitle: '??? ????',
        legalSupportTitle: '?????? ??? ?????',
        privacyPolicy: '????????? ??????',
        termsOfService: '???? ?? ?????',
        helpCenter: '???? ?????',
        contactUsTitle: '?? ?? ????? ????',
        copyright: '© {year} ??? ??? ?????? ????? ???? ???? ????? ????'
    },
    sd: {
        brandDescDoctor: '???? ?????? ???? ????? ????. ?????? ??????????? ?? ?????? ???? ? ?????? ???? ????? ??????? ?? ?????.',
        brandDescAdmin: '??? ??? ?????? ???? ???? ????? ??????. ??? ???? ???? ?? ?????? ???????? ? ???? ????? ?????? ?? ????? ?????.',
        brandDescPatient: '????? ?? ???? ??? ?? ?????? ??? ?? ??? ????? ?? ???? ?? ????? ??? ????. ????? ?? ???? ???? ?? ????? ???.',
        quickLinksDoctor: [
            { name: '?????? ??? ????', link: '/doctor/home' },
            { name: '??????????? ?? ??????', link: '/doctor/appointments' },
            { name: '????? ????', link: '/doctor/clinic-desk' },
            { name: '????? ?? ?????', link: '/doctor/patients' },
            { name: '????? ????????', link: '/doctor/profile' },
            { name: '???? ??? ????', link: '/patient' }
        ],
        quickLinksAdmin: [
            { name: '???? ?? ?????', link: `${ADMIN_PATH}/dashboard` },
            { name: '?????? ?? ?????', link: `${ADMIN_PATH}/doctors` },
            { name: '????? ?? ?????', link: `${ADMIN_PATH}/patients` },
            { name: '???? ?? ?????', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: '????? ?????', link: '/patient#doctors' },
            { name: '???? ?? ????', link: '/patient#appointments' },
            { name: '?????????? ?? ?????', link: '/patient#appointments' },
            { name: '???? ?? ????????', link: '/patient#profile' },
            { name: '????? ?????', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: '????? ?????', link: '/patient#doctors' },
            { name: '?????????? ?? ????', link: '/patient#appointments' },
            { name: '???? ?????', link: '/help-center' },
            { name: '????? ?????', link: '/doctor/login' },
        ],
        quickLinksAssistant: [
            { name: '?????? ??? ????', link: '/assistant/home' },
            { name: '??? ?? ????', link: '/assistant/walk-in' },
            { name: '???? ?????', link: '/assistant/slots' },
            { name: '???????????', link: '/assistant/appointments' },
            { name: '???? ?????', link: '/patient' },
        ],
        portalTitleSuffix: '?????',
        quickLinksTitle: '??? ????',
        legalSupportTitle: '?????? ? ?????',
        privacyPolicy: '????????? ??????',
        termsOfService: '???? ??? ?????',
        helpCenter: '???? ?????',
        contactUsTitle: '???? ??? ????? ????',
        copyright: '© {year} ??? ??? ?????? ????. ????? ?? ????? ???.'
    }
};

const Footer = ({ role }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];

    // Allow RTL for all roles if local language is selected for better UX
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';
    const isLocal = activeLang === 'ur' || activeLang === 'sd';

    const currentYear = new Date().getFullYear();
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";

    const getQuickLinks = () => {
        switch (role) {
            case 'doctor': return t.quickLinksDoctor;
            case 'admin': return t.quickLinksAdmin;
            case 'patient': return t.quickLinksPatient;
            case 'assistant': return t.quickLinksAssistant;
            default: return t.quickLinksGuest;
        }
    };

    const getBrandDesc = () => {
        switch (role) {
            case 'doctor': return t.brandDescDoctor;
            case 'admin': return t.brandDescAdmin;
            case 'assistant': return t.brandDescPatient;
            case 'patient': return t.brandDescPatient;
            default: return t.brandDescPatient;
        }
    };

    const quickLinksList = getQuickLinks();

    // Mapping roles for Urdu specifically if needed, otherwise capitalize english
    const translateRole = (r) => {
        if (!r) return '';
        if (!isLocal) return r.charAt(0).toUpperCase() + r.slice(1) + ' ' + t.portalTitleSuffix;

        switch (r) {
            case 'doctor': return isUrdu ? '????? ?????' : '????? ?????';
            case 'patient': return isUrdu ? '???? ?????' : '???? ?????';
            case 'admin': return isUrdu ? '????? ?????' : '????? ?????';
            case 'assistant': return isUrdu ? '?????? ?????' : '?????? ?????';
            default: return r;
        }
    }

    return (
        <footer className={`w-full bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 transition-colors duration-300 ${isLocal ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{
                __html: `
                    .local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }
                `
            }} />
            <div className="max-w-[1920px] mx-auto px-4 py-12 md:px-8 lg:px-12 ">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
                    {/* Brand Section */}
                    <div className="space-y-6">
                        <Link to="/" className={`flex items-center space-x-2 ${isLocal ? 'flex-row-reverse space-x-reverse' : ''}`}>
                            <span className="text-2xl font-black tracking-tight" dir="ltr">
                                <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
                            </span>
                        </Link>
                        <p className={`text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs transition-all duration-500 ${isLocal ? 'text-[16px] font-medium' : 'text-sm'}`}>
                            {getBrandDesc()}
                        </p>
                        <div className="flex space-x-4">
                            {SOCIAL_LINKS.filter((item) => item.href).map(({ Icon, href, label }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={label}
                                    title={label}
                                    className={`p-2 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-[#38b6ff] hover:text-white dark:hover:text-white transition-all duration-300 ${isLocal ? 'ml-4 mr-0' : ''}`}
                                >
                                    <Icon size={18} />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className={`font-bold text-slate-900 dark:text-white uppercase mb-6 ${isLocal ? 'text-[18px]' : 'text-sm tracking-wider'}`}>
                            {role ? translateRole(role) : t.quickLinksTitle}
                        </h3>
                        <ul className="space-y-4">
                            {quickLinksList.map((item) => (
                                <li key={item.name}>
                                    <FooterNavLink
                                        to={item.link}
                                        className={`text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-colors duration-200 font-medium ${isLocal ? 'text-[15px]' : 'text-sm'}`}
                                    >
                                        {item.name}
                                    </FooterNavLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Legal & Support */}
                    <div>
                        <h3 className={`font-bold text-slate-900 dark:text-white uppercase mb-6 ${isLocal ? 'text-[18px]' : 'text-sm tracking-wider'}`}>
                            {t.legalSupportTitle}
                        </h3>
                        <ul className="space-y-4">
                            <li>
                                <Link to="/privacy-policy" className={`flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors ${isLocal ? 'flex-row-reverse space-x-reverse justify-end' : ''}`}>
                                    <ShieldCheck size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className={`font-medium ${isLocal ? 'text-[15px]' : 'text-sm'}`}>{t.privacyPolicy}</span>
                                </Link>
                            </li>
                            <li>
                                <Link to="/terms-of-service" className={`flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors ${isLocal ? 'flex-row-reverse space-x-reverse justify-end' : ''}`}>
                                    <FileText size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className={`font-medium ${isLocal ? 'text-[15px]' : 'text-sm'}`}>{t.termsOfService}</span>
                                </Link>
                            </li>
                            <li>
                                <button
                                    onClick={() => window.dispatchEvent(new Event('openHelpAI'))}
                                    className={`flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors w-full ${isLocal ? 'flex-row-reverse space-x-reverse justify-end text-right' : 'text-left'}`}
                                >
                                    <HelpCircle size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className={`font-medium ${isLocal ? 'text-[15px]' : 'text-sm'}`}>{t.helpCenter}</span>
                                </button>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 className={`font-bold text-slate-900 dark:text-white uppercase mb-6 ${isLocal ? 'text-[18px]' : 'text-sm tracking-wider'}`}>
                            {t.contactUsTitle}
                        </h3>
                        <ul className="space-y-4">
                            <li className={`flex items-center space-x-3 group text-slate-500 dark:text-slate-400 ${isLocal ? 'flex-row-reverse space-x-reverse justify-end' : ''}`}>
                                <Mail size={18} className="text-[#38b6ff] shrink-0" />
                                <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}`} target="_blank" rel="noopener noreferrer" className={`font-medium hover:text-[#38b6ff] transition-colors ${isLocal ? 'text-[15px]' : 'text-sm'}`}>{supportEmail}</a>
                            </li>
                        </ul>
                    </div>

                </div>

                <div className={`mt-16 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 ${isLocal ? 'md:flex-row-reverse' : ''}`}>
                    <p className={`text-slate-500 dark:text-slate-400 ${isLocal ? 'text-[14px]' : 'text-xs'}`}>
                        {t.copyright.replace('{year}', currentYear)}
                    </p>
                    <div className="flex space-x-6">
                        <Link to="/privacy-policy" className={`text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors font-medium ${isLocal ? 'text-[14px]' : 'text-xs'}`}>{t.privacyPolicy}</Link>
                        <Link to="/terms-of-service" className={`text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors font-medium ${isLocal ? 'text-[14px]' : 'text-xs'}`}>{t.termsOfService}</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
