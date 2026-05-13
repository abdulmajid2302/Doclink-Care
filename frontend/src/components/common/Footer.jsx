import React from 'react';
import { Mail, Phone, Facebook, Twitter, Instagram, Linkedin, Heart, ShieldCheck, FileText, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADMIN_PATH } from '../../utils/config';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        brandDescDoctor: 'Dedicated tools for modern practices. Manage your appointments and grow your professional presence.',
        brandDescAdmin: 'Central command for DocLink Marketplace. Ensuring quality, security, and professional standards across the platform.',
        brandDescPatient: 'Connecting patients with the best healthcare professionals instantly. Your health, our priority.',
        quickLinksDoctor: [
            { name: 'Practice Dashboard', link: '/doctor/home' },
            { name: 'Manage Appointments', link: '/doctor/appointments' },
            { name: 'Patient Directory', link: '/doctor/patients' },
            { name: 'Doctor Profile', link: '/doctor/profile' }
        ],
        quickLinksAdmin: [
            { name: 'System Overview', link: `${ADMIN_PATH}/dashboard` },
            { name: 'Doctor Verifications', link: `${ADMIN_PATH}/doctors` },
            { name: 'Patient Directory', link: `${ADMIN_PATH}/patients` },
            { name: 'System Analytics', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: 'Find Doctors', link: '/patient#doctors' },
            { name: 'Book Sessions', link: '/patient#doctors' },
            { name: 'Appointment History', link: '/patient#appointments' },
            { name: 'Patient Profile', link: '/patient#profile' },
            { name: 'Doctor Portal', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: 'Find a Doctor', link: '#' },
            { name: 'Book Appointment', link: '#' },
            { name: 'Our Services', link: '#' },
            { name: 'Contact Support', link: '#' }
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
        brandDescDoctor: 'جدید پریکٹس کے لئے مخصوص ٹولز۔ اپنے اپوائنٹمنٹس کا انتظام کریں اور اپنی پیشہ ورانہ موجودگی کو بڑھائیں۔',
        brandDescAdmin: 'ڈاک لنک مارکیٹ پلیس کے لئے مرکزی کنٹرول۔ پلیٹ فارم بھر میں معیار، سلامتی اور پیشہ ورانہ معیارات کو یقینی بنانا۔',
        brandDescPatient: 'مریضوں کو فوری طور پر بہترین صحت کی دیکھ بھال کے پیشہ ور افراد سے جوڑنا۔ آپ کی صحت، ہماری ترجیح ہے۔',
        quickLinksDoctor: [
            { name: 'پریکٹس ڈیش بورڈ', link: '/doctor/home' },
            { name: 'اپوائنٹمنٹس کا انتظام', link: '/doctor/appointments' },
            { name: 'مریضوں کی فہرست', link: '/doctor/patients' },
            { name: 'ڈاکٹر پروفائل', link: '/doctor/profile' }
        ],
        quickLinksAdmin: [
            { name: 'سسٹم کا جائزہ', link: `${ADMIN_PATH}/dashboard` },
            { name: 'ڈاکٹرز کی تصدیق', link: `${ADMIN_PATH}/doctors` },
            { name: 'مریضوں کی فہرست', link: `${ADMIN_PATH}/patients` },
            { name: 'سسٹم تجزیات', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: 'ڈاکٹرز تلاش کریں', link: '/patient#doctors' },
            { name: 'سیشن بک کریں', link: '/patient#doctors' },
            { name: 'اپوائنٹمنٹ کی تاریخ', link: '/patient#appointments' },
            { name: 'مریض کی پروفائل', link: '/patient#profile' },
            { name: 'ڈاکٹر پورٹل', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: 'ڈاکٹر تلاش کریں', link: '#' },
            { name: 'اپوائنٹمنٹ بک کریں', link: '#' },
            { name: 'ہماری خدمات', link: '#' },
            { name: 'سپورٹ سے رابطہ کریں', link: '#' }
        ],
        portalTitleSuffix: 'پورٹل',
        quickLinksTitle: 'اہم لنکس',
        legalSupportTitle: 'قانونی اور سپورٹ',
        privacyPolicy: 'پرائیویسی پالیسی',
        termsOfService: 'سروس کی شرائط',
        helpCenter: 'ہیلپ سینٹر',
        contactUsTitle: 'ہم سے رابطہ کریں',
        copyright: '© {year} ڈاک لنک مارکیٹ پلیس۔ جملہ حقوق محفوظ ہیں۔'
    },
    sd: {
        brandDescDoctor: 'جديد پريڪٽس لاءِ مخصوص ٽولز. پنهنجي اپائنٽمينٽس جو انتظام ڪريو ۽ پنهنجي پيشي ورانه موجودگي کي وڌايو.',
        brandDescAdmin: 'ڊاڪ لنڪ مارڪيٽ پليس لاءِ مرڪزي ڪنٽرول. پور پليٽ فارم تي معيار، سيڪيورٽي ۽ پيشي ورانه معيارن کي يقيني بڻائڻ.',
        brandDescPatient: 'مريضن کي فوري طور تي بهترين صحت جي سار سنڀال جي پيشي ور ماهرن سان ڳنڍڻ. توهان جي صحت، اسان جي ترجيح آهي.',
        quickLinksDoctor: [
            { name: 'پريڪٽس ڊيش بورڊ', link: '/doctor/home' },
            { name: 'اپائنٽمينٽس جو انتظام', link: '/doctor/appointments' },
            { name: 'مريضن جي فهرست', link: '/doctor/patients' },
            { name: 'ڊاڪٽر پروفائيل', link: '/doctor/profile' }
        ],
        quickLinksAdmin: [
            { name: 'سسٽم جو جائزو', link: `${ADMIN_PATH}/dashboard` },
            { name: 'ڊاڪٽرن جي تصديق', link: `${ADMIN_PATH}/doctors` },
            { name: 'مريضن جي فهرست', link: `${ADMIN_PATH}/patients` },
            { name: 'سسٽم جا تجزيا', link: `${ADMIN_PATH}/analytics` }
        ],
        quickLinksPatient: [
            { name: 'ڊاڪٽر ڳوليو', link: '/patient#doctors' },
            { name: 'سيشن بڪ ڪريو', link: '/patient#doctors' },
            { name: 'اپائنٽمينٽ جي تاريخ', link: '/patient#appointments' },
            { name: 'مريض جي پروفائيل', link: '/patient#profile' },
            { name: 'ڊاڪٽر پورٽل', link: '/doctor/login' }
        ],
        quickLinksGuest: [
            { name: 'ڊاڪٽر ڳوليو', link: '#' },
            { name: 'اپائنٽمينٽ بڪ ڪريو', link: '#' },
            { name: 'اسان جون خدمتون', link: '#' },
            { name: 'سپورٽ سان رابطو ڪريو', link: '#' }
        ],
        portalTitleSuffix: 'پورٽل',
        quickLinksTitle: 'اهم لنڪس',
        legalSupportTitle: 'قانوني ۽ سپورٽ',
        privacyPolicy: 'پرائيويسي پاليسي',
        termsOfService: 'سروس جون شرطون',
        helpCenter: 'هيلپ سينٽر',
        contactUsTitle: 'اسان سان رابطو ڪريو',
        copyright: '© {year} ڊاڪ لنڪ مارڪيٽ پليس. سمورا حق محفوظ آهن.'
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
            default: return t.quickLinksGuest;
        }
    };

    const getBrandDesc = () => {
        switch (role) {
            case 'doctor': return t.brandDescDoctor;
            case 'admin': return t.brandDescAdmin;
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
            case 'doctor': return isUrdu ? 'ڈاکٹر پورٹل' : 'ڊاڪٽر پورٽل';
            case 'patient': return isUrdu ? 'مریض پورٹل' : 'مريض پورٽل';
            case 'admin': return isUrdu ? 'ایڈمن پورٹل' : 'ايڊمن پورٽل';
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
                        <Link to="/" className="flex items-center space-x-2">
                            <span className="text-2xl font-black tracking-tight" dir="ltr">
                                <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
                            </span>
                        </Link>
                        <p className={`text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs transition-all duration-500 ${isLocal ? 'text-[16px] font-medium' : 'text-sm'}`}>
                            {getBrandDesc()}
                        </p>
                        <div className="flex space-x-4">
                            {[Facebook, Twitter, Instagram, Linkedin].map((Icon, index) => (
                                <a
                                    key={index}
                                    href="#"
                                    className={`p-2 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-[#38b6ff] hover:text-white dark:hover:bg-[#38b6ff] dark:hover:text-white transition-all duration-300 ${isLocal ? 'ml-4 mr-0' : ''}`}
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
                                    <Link to={item.link} className={`text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-colors duration-200 font-medium ${isLocal ? 'text-[15px]' : 'text-sm'}`}>
                                        {item.name}
                                    </Link>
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
