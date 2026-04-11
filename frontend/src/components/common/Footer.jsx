import { Mail, Phone, Facebook, Twitter, Instagram, Linkedin, Heart, ShieldCheck, FileText, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADMIN_PATH } from '../../utils/config';

const Footer = ({ role }) => {
    const currentYear = new Date().getFullYear();
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";

    const getQuickLinks = () => {
        switch (role) {
            case 'doctor':
                return [
                    { name: 'Practice Dashboard', link: '/doctor/home' },
                    { name: 'Manage Appointments', link: '/doctor/appointments' },
                    { name: 'Patient Directory', link: '/doctor/patients' },
                    { name: 'Doctor Profile', link: '/doctor/profile' }
                ];
            case 'admin':
                return [
                    { name: 'System Overview', link: `${ADMIN_PATH}/dashboard` },
                    { name: 'Doctor Verifications', link: `${ADMIN_PATH}/doctors` },
                    { name: 'Patient Directory', link: `${ADMIN_PATH}/patients` },
                    { name: 'System Analytics', link: `${ADMIN_PATH}/analytics` }
                ];
            case 'patient':
                return [
                    { name: 'Find Doctors', link: '/patient#doctors' },
                    { name: 'Book Sessions', link: '/patient#doctors' },
                    { name: 'Appointment History', link: '/patient#appointments' },
                    { name: 'Patient Profile', link: '/patient#profile' },
                    { name: 'Doctor Portal', link: '/doctor/login' }
                ];
            default:
                return [
                    { name: 'Find a Doctor', link: '#' },
                    { name: 'Book Appointment', link: '#' },
                    { name: 'Our Services', link: '#' },
                    { name: 'Contact Support', link: '#' }
                ];
        }
    };

    const quickLinks = getQuickLinks();

    return (
        <footer className="w-full bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 transition-colors duration-300">
            <div className="max-w-[1920px] mx-auto px-4 py-12 md:px-8 lg:px-12 ">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
                    {/* Brand Section */}
                    <div className="space-y-6">
                        <Link to="/" className="flex items-center space-x-2">
                            <span className="text-2xl font-black tracking-tight">
                                <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
                            </span>
                        </Link>
                        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-xs transition-all duration-500">
                            {role === 'doctor'
                                ? 'Dedicated tools for modern practices. Manage your appointments and grow your professional presence.'
                                : role === 'admin'
                                    ? 'Central command for DocLink Marketplace. Ensuring quality, security, and professional standards across the platform.'
                                    : 'Connecting patients with the best healthcare professionals instantly. Your health, our priority.'}
                        </p>
                        <div className="flex space-x-4">
                            {[Facebook, Twitter, Instagram, Linkedin].map((Icon, index) => (
                                <a
                                    key={index}
                                    href="#"
                                    className="p-2 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-[#38b6ff] hover:text-white dark:hover:bg-[#38b6ff] dark:hover:text-white transition-all duration-300"
                                >
                                    <Icon size={18} />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-6">
                            {role ? `${role.charAt(0).toUpperCase() + role.slice(1)} Portal` : 'Quick Links'}
                        </h3>
                        <ul className="space-y-4">
                            {quickLinks.map((item) => (
                                <li key={item.name}>
                                    <Link to={item.link} className="text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] text-sm transition-colors duration-200 font-medium">
                                        {item.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Legal & Support */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-6">
                            Legal & Support
                        </h3>
                        <ul className="space-y-4">
                            <li>
                                <Link to="/privacy-policy" className="flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors">
                                    <ShieldCheck size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className="text-sm font-medium">Privacy Policy</span>
                                </Link>
                            </li>
                            <li>
                                <Link to="/terms-of-service" className="flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors">
                                    <FileText size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className="text-sm font-medium">Terms of Service</span>
                                </Link>
                            </li>
                            <li>
                                <button
                                    onClick={() => window.dispatchEvent(new Event('openHelpAI'))}
                                    className="flex items-center space-x-3 group text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-colors w-full"
                                >
                                    <HelpCircle size={18} className="text-[#38b6ff] shrink-0 transform group-hover:scale-110 transition-transform" />
                                    <span className="text-sm font-medium">Help Center</span>
                                </button>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-6">
                            Contact Us
                        </h3>
                        <ul className="space-y-4">
                            <li className="flex items-center space-x-3 group text-slate-500 dark:text-slate-400">
                                <Mail size={18} className="text-[#38b6ff] shrink-0" />
                                <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-[#38b6ff] transition-colors">{supportEmail}</a>
                            </li>
                        </ul>
                    </div>

                </div>

                <div className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                    <p className="text-slate-500 dark:text-slate-400 text-xs">
                        © {currentYear} DocLink Marketplace. All rights reserved.
                    </p>
                    {/* <div className="flex items-center space-x-1 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-widest font-bold">
                        <span>Made </span>
                        <span>for a healthier world</span>
                    </div> */}
                    <div className="flex space-x-6">
                        <Link to="/privacy-policy" className="text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] text-xs transition-colors">Privacy Policy</Link>
                        <Link to="/terms-of-service" className="text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] text-xs transition-colors">Terms of Service</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
