import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { User, LogIn, LogOut, ChevronDown, Calendar, Settings, Menu, X, Landmark, Search, Activity, Stethoscope, Sparkles, Star, Users, Home } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import LanguageSelector from '../common/LanguageSelector';
import { useTranslation } from '../../contexts/TranslationContext';
import api from '../../utils/api';
import { clearAuthStorage } from '../../utils/authStorage';
import toast from 'react-hot-toast';

import logo from '../../assets/logo.png';


const translations = {
  en: {
    joinDoctor: "Join as Doctor",
    doctorShort: "Doctor?",
    joinAssistant: "As Assistant",
    assistantShort: "Staff?",
    ourDoctors: "Our Doctors",
    topRated: "Top Rated",
    navigation: "Navigation",
    findDoctors: "Find Doctors",
    topDoctors: "Top Doctors",
    myProfile: "My Profile",
    myAppointments: "My Appointments",
    home: "Home",
    logout: "Logout",
    signIn: "Sign In",
    signUp: "Sign Up",
    joinUs: "Join Us",
    patient: "Patient",
    verifiedAccount: "Verified Account",
    mainMenu: "Main Menu",
    byProfile: "By Profile",
    smartAssistant: "Smart Assistant",
    aiHelp: "AI Help Assistant",
    appearance: "Appearance",
    healthVault: "Health Vault",
    logoutConfirm: "Do you really want to logout,",
    cancel: "Cancel",
    sessionTerminated: "Logged out successfully"
  },
  ur: {
    joinDoctor: "ڈاکٹر کے طور پر شامل ہوں",
    doctorShort: "ڈاکٹر؟",
    joinAssistant: "اسسٹنٹ کے طور پر",
    assistantShort: "اسسٹنٹ؟",
    ourDoctors: "ہمارے ڈاکٹرز",
    topRated: "بہترین درجہ بندی",
    navigation: "نیویگیشن",
    findDoctors: "ڈاکٹرز تلاش کریں",
    topDoctors: "بہترین ڈاکٹرز",
    myProfile: "میری پروفائل",
    myAppointments: "میری اپوائنٹمنٹس",
    home: "ہوم",
    logout: "لاگ آؤٹ",
    signIn: "سائن ان کریں",
    signUp: "سائن اپ کریں",
    joinUs: "ہمارے ساتھ شامل ہوں",
    patient: "مریض",
    verifiedAccount: "تصدیق شدہ اکاؤنٹ",
    mainMenu: "مین مینو",
    byProfile: "پروفائل پر جائیں",
    smartAssistant: "ذہین معاون",
    aiHelp: "اے آئی مددگار",
    appearance: "ظاہری شکل",
    healthVault: "صحت والٹ",
    logoutConfirm: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں،",
    cancel: "منسوخ کریں",
    sessionTerminated: "کامیابی سے لاگ آؤٹ ہو گیا"
  },
  sd: {
    joinDoctor: "ڊاڪٽر طور شامل ٿيو",
    doctorShort: "ڊاڪٽر؟",
    joinAssistant: "اسسٽنٽ طور",
    assistantShort: "اسسٽنٽ؟",
    ourDoctors: "اسان جا ڊاڪٽر",
    topRated: "بهترين ريٽنگ",
    navigation: "نيويگيشن",
    findDoctors: "ڊاڪٽر ڳوليو",
    topDoctors: "بهترين ڊاڪٽر",
    myProfile: "منهنجي پروفائل",
    myAppointments: "منهنجون اپائنٽمينٽس",
    home: "هوم",
    logout: "لاگ آئوٽ",
    signIn: "سائن ان",
    signUp: "سائن اپ",
    joinUs: "اسان سان شامل ٿيو",
    patient: "مريض",
    verifiedAccount: "تصديق ٿيل اڪائونٽ",
    mainMenu: "مين مينيو",
    byProfile: "پروفائل ڏسو",
    smartAssistant: "سمارٽ مددگار",
    aiHelp: "اي آئي مددگار",
    appearance: "ظاهري شڪل",
    healthVault: "صحت والٽ",
    logoutConfirm: "ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا،",
    cancel: "رد ڪريو",
    sessionTerminated: "ڪاميابيءَ سان لاگ آئوٽ ٿي ويو"
  }
};

const PatientNavbar = ({ isLoggedIn, patientName, profileImage, onLogout }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuMounted, setIsMobileMenuMounted] = useState(false);
  const [isMobileMenuVisible, setIsMobileMenuVisible] = useState(false);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 640);
  const dropdownRef = useRef(null);
  const mobileMenuOpenFramesRef = useRef({ frame1: 0, frame2: 0 });

  const openMobileMenu = () => {
    setIsMobileMenuVisible(false);
    setIsMobileMenuMounted(true);
  };

  const closeMobileMenu = () => {
    if (!isMobileMenuMounted) return;
    setIsMobileMenuVisible(false);
  };

  const handleDrawerTransitionEnd = (event) => {
    if (event.propertyName !== 'transform') return;
    if (event.currentTarget !== event.target) return;
    if (event.currentTarget.classList.contains('is-open')) return;
    setIsMobileMenuMounted(false);
  };

  useEffect(() => {
    if (!isMobileMenuMounted) return undefined;

    mobileMenuOpenFramesRef.current.frame1 = requestAnimationFrame(() => {
      mobileMenuOpenFramesRef.current.frame2 = requestAnimationFrame(() => {
        setIsMobileMenuVisible(true);
      });
    });

    return () => {
      cancelAnimationFrame(mobileMenuOpenFramesRef.current.frame1);
      cancelAnimationFrame(mobileMenuOpenFramesRef.current.frame2);
    };
  }, [isMobileMenuMounted]);

  useEffect(() => {
    if (!isMobileMenuMounted || isMobileMenuVisible) return undefined;
    const fallbackTimer = window.setTimeout(() => setIsMobileMenuMounted(false), 400);
    return () => clearTimeout(fallbackTimer);
  }, [isMobileMenuMounted, isMobileMenuVisible]);

  const { language: lang } = useTranslation();
  const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
  const t = translations[activeLang];
  const isRTL = activeLang === 'ur' || activeLang === 'sd';
  const isUrdu = activeLang === 'ur';

  const formattedApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");
  const getProfileImageUrl = (img) => {
    if (!img) return null;
    if (img.startsWith('http')) return img;
    return `${formattedApiUrl}/${img.replace(/\\/g, '/').replace(/^\//, '')}`;
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth < 640);
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!isMobileMenuMounted) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMobileMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuMounted]);

  const handleLogoutWithConfirm = () => {
    setIsProfileOpen(false);
    closeMobileMenu();

    toast((toastInstance) => (
      <div className="flex flex-col gap-3 p-1 text-left" dir="ltr">
        <p className="font-semibold text-gray-800 text-sm">
          {t.logoutConfirm} <span className="text-blue-600 font-black">{patientName || 'Patient'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(toastInstance.id)}
            className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
          >
            {t.cancel}
          </button>
          <button
            onClick={async () => {
              toast.dismiss(toastInstance.id);
              try {
                await api('/api/patient/logout', { method: 'POST' });
              } catch (err) {
                // ignore
              }
              clearAuthStorage();
              if (onLogout) {
                onLogout();
              }
              toast.success(t.sessionTerminated);
              navigate('/role-selection');
            }}
            className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest active:scale-95"
          >
            {t.logout}
          </button>
        </div>
      </div>
    ), {
      duration: 5000,
      position: 'top-center',
      style: {
        borderRadius: '1.5rem',
        background: '#fff',
        color: '#333',
        boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
        border: '1px solid #f1f5f9',
        padding: '16px'
      }
    });
  };

  return (
    <nav className="bg-white dark:bg-slate-950 shadow-sm border-b border-gray-200 dark:border-slate-800 relative z-30 transition-colors duration-300 w-full max-w-full overflow-x-clip">
      <div className="max-w-[1920px] mx-auto px-3 sm:px-8 lg:px-12 w-full min-w-0">
        <div className="flex justify-between items-center h-14 sm:h-16 min-w-0 gap-1.5 sm:gap-2" dir="ltr">
          {/* Logo and Brand */}
          <div
            className="flex items-center cursor-pointer group shrink-0 min-w-0"
            onClick={() => navigate('/patient')}
          >
            <img
              src={logo}
              alt="DocLink Logo"
              className="h-7 w-7 sm:h-10 sm:w-10 mr-1 sm:mr-3 rounded-lg sm:rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform shrink-0"
            />
            <span className="text-lg sm:text-2xl font-black tracking-tight text-[#7ed957] leading-none">
              Doc<span className="text-[#38b6ff]">Link</span>
            </span>
          </div>

          {/* Navigation Items */}
          <div className={`flex items-center space-x-1 sm:space-x-2 md:space-x-8 ml-auto min-w-0 shrink ${isRTL ? 'space-x-reverse' : ''}`}>
            <div className="flex items-center">
              <LanguageSelector />
            </div>
            {isLoggedIn ? (
              <>

                {/* Theme Toggle */}
                {/* <ThemeToggle className="hidden md:flex" /> */}

                {/* Doctor/Staff links — drawer until large screens */}
                <div className={`hidden lg:flex items-center gap-1.5 sm:gap-3 shrink min-w-0 ${isRTL ? 'space-x-4 space-x-reverse' : ''}`}>
                  <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex px-2 sm:px-4 py-2 sm:py-2.5 text-[9px] sm:text-[10px] md:text-sm font-black text-[#7ed957] border-2 border-[#7ed957]/20 hover:border-[#7ed957] hover:bg-[#7ed957]/5 rounded-xl transition-all items-center gap-1 sm:gap-1.5 md:gap-2 group shrink-0"
                  >
                    <Stethoscope className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:scale-110 transition-transform shrink-0" />
                    <span className="hidden xs:inline tracking-tighter">{t.joinDoctor}</span>
                    <span className="xs:hidden">{t.doctorShort}</span>
                  </button>
                  <button
                    onClick={() => navigate('/assistant/login')}
                    className="flex px-2 sm:px-4 py-2 sm:py-2.5 text-[9px] sm:text-[10px] md:text-sm font-black text-[#38b6ff] border-2 border-[#38b6ff]/20 hover:border-[#38b6ff] hover:bg-[#38b6ff]/5 rounded-xl transition-all items-center gap-1 sm:gap-1.5 md:gap-2 group shrink-0 mr-0 sm:mr-2 lg:mr-8"
                  >
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:scale-110 transition-transform shrink-0" />
                    <span className="hidden xs:inline tracking-tighter">{t.joinAssistant}</span>
                    <span className="xs:hidden">{t.assistantShort}</span>
                  </button>
                </div>

                {/* Navigation Items - Perfectly Right Aligned */}
                <div className={`hidden lg:flex lg:items-center lg:space-x-6 xl:space-x-8 mr-2 lg:mr-4 ${isRTL ? 'text-right' : ''}`}>
                  <button
                    onClick={() => navigate('/patient#doctors')}
                    className="group flex items-center gap-2 text-[11px] font-black text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-all uppercase tracking-widest"
                  >
                    <Search className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                    <span>{t.ourDoctors}</span>
                  </button>
                  <button
                    onClick={() => navigate('/patient#top-rated')}
                    className="group flex items-center gap-2 text-[11px] font-black text-slate-500 dark:text-slate-400 hover:text-amber-500 transition-all uppercase tracking-widest"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500 group-hover:rotate-12 transition-transform" />
                    <span>{t.topRated}</span>
                  </button>
                </div>
                {/* Desktop Profile Dropdown */}
                <div className="hidden lg:block relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-gray-100 dark:hover:border-slate-700"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff] font-black text-sm border-2 border-white shadow-md overflow-hidden ring-4 ring-slate-50 dark:ring-slate-900/50">
                        {(profileImage && !profileImage.includes('dicebear')) ? (
                          <img
                            src={getProfileImageUrl(profileImage)}
                            alt="Profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-blue-50/50 flex items-center justify-center">
                            <User className="w-5 h-5 text-blue-400" />
                          </div>
                        )}
                      </div>
                      {/* Overlapping Verified Badge */}
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm">
                        <Activity className="hidden" />
                        <Landmark className="hidden" />
                        <div className="flex items-center justify-center">
                          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-white"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </div>
                      </div>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 z-[100]" dir={isRTL ? 'rtl' : 'ltr'}>
                      <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-700 mb-1">
                        <p className={`text-xs font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{t.navigation}</p>
                      </div>

                      <button
                        onClick={() => { navigate('/patient'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold ${isRTL ? 'space-x-reverse justify-start text-right' : ''}`}
                      >
                        <Search className="w-4 h-4 shrink-0" />
                        <span>{t.findDoctors}</span>
                      </button>

                      <button
                        onClick={() => { navigate('/patient#top-rated'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold ${isRTL ? 'space-x-reverse justify-start text-right' : ''}`}
                      >
                        <Star className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{t.topDoctors}</span>
                      </button>
                      <button
                        onClick={() => { navigate('/patient#profile'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold ${isRTL ? 'space-x-reverse justify-start text-right' : ''}`}
                      >
                        <User className="w-4 h-4 shrink-0" />
                        <span>{t.myProfile}</span>
                      </button>

                      {/*
                      <button
                        onClick={() => { window.dispatchEvent(new Event('openLabVault')); setIsProfileOpen(false); }}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-all text-sm font-bold ${isRTL ? 'space-x-reverse justify-start text-right' : ''}`}
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>{t.healthVault}</span>
                      </button>
                      */}

                      <div className="h-px bg-gray-50 mx-4 my-1"></div>

                      <button
                        onClick={handleLogoutWithConfirm}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all text-sm font-bold ${isRTL ? 'space-x-reverse justify-start text-right' : ''}`}
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{t.logout}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Mobile Menu Toggle */}
                <button
                  onClick={openMobileMenu}
                  className="lg:hidden p-2 text-gray-500 hover:bg-gray-50 rounded-lg transition-colors shrink-0"
                >
                  <Menu className="w-6 h-6" />
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2 sm:space-x-4">

                {/* DESKTOP VIEW: Individual Buttons */}
                <div className={`hidden lg:flex items-center space-x-3 ${isRTL ? 'space-x-reverse' : ''}`}>
                  <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex px-3 py-2 text-sm font-black text-[#7ed957] border-2 border-[#7ed957]/20 hover:border-[#7ed957] hover:bg-[#7ed957]/5 rounded-xl transition-all items-center gap-2 group"
                  >
                    <Stethoscope className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>{t.joinDoctor}</span>
                  </button>

                  <button
                    onClick={() => navigate('/assistant/login')}
                    className="flex px-3 py-2 text-sm font-black text-[#38b6ff] border-2 border-[#38b6ff]/20 hover:border-[#38b6ff] hover:bg-[#38b6ff]/5 rounded-xl transition-all items-center gap-2 group"
                  >
                    <Users className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>{t.joinAssistant}</span>
                  </button>

                  <button
                    onClick={() => navigate('/patient/login')}
                    className="px-4 py-2 text-sm font-bold text-gray-700 hover:text-[#38b6ff] transition-colors dark:text-slate-300 whitespace-nowrap"
                  >
                    {t.signIn}
                  </button>
                  <button
                    onClick={() => navigate('/patient/signup')}
                    className="px-5 py-2.5 bg-[#38b6ff] text-white text-sm font-bold rounded-xl hover:bg-[#38b6ff]/90 transition-all shadow-lg shadow-blue-100 active:scale-95 whitespace-nowrap"
                  >
                    {t.signUp}
                  </button>
                </div>

                {/* MOBILE VIEW: Compact Dropdown */}
                <div className="lg:hidden relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className={`flex items-center gap-2 px-3 py-2 bg-[#38b6ff] text-white rounded-xl font-bold shadow-lg shadow-blue-200 active:scale-95 transition-all ${isRTL ? 'flex-row-reverse' : ''}`}
                  >
                    <User className="w-4 h-4" />
                    <span className="text-xs whitespace-nowrap">{t.joinUs}</span>
                    <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-3 animate-in fade-in zoom-in duration-200 z-[100]" dir={isRTL ? 'rtl' : 'ltr'}>
                      <button
                        onClick={() => { navigate('/patient/login'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff] transition-all font-bold text-sm ${isRTL ? 'flex-row-reverse justify-end' : ''}`}
                      >
                        <LogIn className="w-4 h-4" />
                        <span>{t.signIn}</span>
                      </button>

                      <button
                        onClick={() => { navigate('/patient/signup'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff] transition-all font-bold text-sm ${isRTL ? 'flex-row-reverse justify-end' : ''}`}
                      >
                        <User className="w-4 h-4" />
                        <span>{t.signUp}</span>
                      </button>

                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-2 mx-5" />

                      <button
                        onClick={() => { navigate('/doctor/login'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-[#7ed957] hover:bg-[#7ed957]/5 transition-all font-bold text-sm ${isRTL ? 'flex-row-reverse justify-end' : ''}`}
                      >
                        <Stethoscope className="w-4 h-4" />
                        <span>{t.joinDoctor}</span>
                      </button>

                      <button
                        onClick={() => { navigate('/assistant/login'); setIsProfileOpen(false); }}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-[#38b6ff] hover:bg-[#38b6ff]/5 transition-all font-bold text-sm ${isRTL ? 'flex-row-reverse justify-end' : ''}`}
                      >
                        <Users className="w-4 h-4" />
                        <span>{t.joinAssistant}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isLoggedIn && isMobileMenuMounted && createPortal(
        <>
          <div
            className={`patient-mobile-drawer-backdrop lg:hidden ${isMobileMenuVisible ? 'is-open' : ''}`}
            onClick={closeMobileMenu}
            aria-hidden="true"
          />

          <div
            className={`patient-mobile-drawer lg:hidden ${isRTL ? 'is-rtl local-font' : ''} ${isMobileMenuVisible ? 'is-open' : ''}`}
            onTransitionEnd={handleDrawerTransitionEnd}
            dir={isRTL ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={t.mainMenu}
          >
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="flex flex-col h-full min-h-0">
              <div className={`p-6 border-b border-gray-50 dark:border-slate-800 flex items-center justify-between shrink-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className={`flex items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <img src={logo} alt="Logo" className={`w-8 h-8 rounded-lg ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  <span className="font-black text-[#7ed957] tracking-tight" dir="ltr">Doc<span className="text-[#38b6ff]">Link</span></span>
                </div>
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg active:scale-90 transition-all"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-5 py-6 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                <div className={`flex items-center space-x-3 ${isRTL ? 'space-x-reverse' : ''}`}>
                  <div className="w-14 h-14 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center text-xl font-black shadow-lg shadow-blue-500/20 overflow-hidden shrink-0">
                    {(profileImage && !profileImage.includes('dicebear')) ? (
                      <img
                        src={getProfileImageUrl(profileImage)}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-blue-500/10 flex items-center justify-center">
                        <User className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-[#0f172a] dark:text-slate-100 text-lg tracking-tight truncate">{patientName || t.patient}</p>
                    <div className={`flex items-center gap-1.5 mt-1 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-100 dark:border-emerald-500/20 w-fit ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <Activity className="w-3 h-3 text-emerald-500 shrink-0" />
                      <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest leading-none">{t.verifiedAccount}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain py-6 px-4 space-y-2 min-h-0">
                <p className={`text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2 ${isRTL ? 'text-right' : ''}`}>{t.mainMenu}</p>
                <button
                  type="button"
                  onClick={() => { navigate('/patient'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Home className="w-5 h-5 shrink-0" />
                  <span>{t.home}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { navigate('/patient#doctors'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Search className="w-5 h-5 shrink-0" />
                  <span>{t.ourDoctors}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { navigate('/patient#top-rated'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Star className="w-5 h-5 text-amber-500 shrink-0" />
                  <span>{t.topRated}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { navigate('/patient#appointments'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Calendar className="w-5 h-5 shrink-0" />
                  <span>{t.myAppointments}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { navigate('/patient#profile'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 dark:hover:bg-slate-800 hover:text-[#38b6ff] rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <User className="w-5 h-5 shrink-0" />
                  <span>{t.byProfile}</span>
                </button>

                <div className="h-px bg-gray-100 dark:bg-slate-800 my-2" />

                <p className={`text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2 ${isRTL ? 'text-right' : ''}`}>{t.smartAssistant}</p>
                <button
                  type="button"
                  onClick={() => { window.dispatchEvent(new Event('openHelpAI')); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 bg-[#38b6ff]/5 text-[#38b6ff] hover:bg-[#38b6ff]/10 border border-[#38b6ff]/10 rounded-xl transition-all font-black group ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform shrink-0" />
                  <span>{t.aiHelp}</span>
                </button>

                <div className="h-px bg-gray-100 dark:bg-slate-800 my-2" />

                <button
                  type="button"
                  onClick={() => { navigate('/doctor/login'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-[#7ed957] hover:bg-[#7ed957]/10 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Landmark className="w-5 h-5 shrink-0" />
                  <span>{t.joinDoctor}</span>
                </button>

                <button
                  type="button"
                  onClick={() => { navigate('/assistant/login'); closeMobileMenu(); }}
                  className={`w-full flex items-center space-x-4 px-4 py-3 text-[#38b6ff] hover:bg-[#38b6ff]/10 rounded-xl transition-all font-bold ${isRTL ? 'space-x-reverse justify-end' : ''}`}
                >
                  <Users className="w-5 h-5 shrink-0" />
                  <span>{t.joinAssistant}</span>
                </button>

                <div className="h-px bg-gray-100 dark:bg-slate-800 my-2" />
                <div className="px-4 py-3">
                  <p className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ${isRTL ? 'text-right' : ''}`}>Language / ٻولي</p>
                  <LanguageSelector />
                </div>

                <div className="h-px bg-gray-100 dark:bg-slate-800 my-2" />
                <div className="px-4 py-3">
                  <p className={`text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ${isRTL ? 'text-right' : ''}`}>{t.appearance}</p>
                  <ThemeToggle className="w-full" />
                </div>
              </div>

              <div className="p-4 border-t border-gray-50 dark:border-slate-800 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={handleLogoutWithConfirm}
                  className={`w-full flex items-center justify-center space-x-2 py-4 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-2xl font-bold transition-all active:scale-95 ${isRTL ? 'space-x-reverse' : ''}`}
                >
                  <LogOut className="w-5 h-5" />
                  <span>{t.logout}</span>
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </nav >
  );
};
export default PatientNavbar;

