import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogIn, LogOut, ChevronDown, Calendar, Settings, Menu, X, Landmark, Search, Activity, Stethoscope, Sparkles, Star } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import GoogleTranslate from '../common/GoogleTranslate';

import logo from '../../assets/logo.png';


const PatientNavbar = ({ isLoggedIn, patientName, profileImage, onLogout }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 640);
  const dropdownRef = useRef(null);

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

  return (
    <nav className="bg-white dark:bg-slate-950 shadow-md border-b border-gray-200 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div
            className="flex items-center cursor-pointer group"
            onClick={() => navigate('/patient')}
          >
            <img
              src={logo}
              alt="DocLink Logo"
              className="h-8 w-8 sm:h-10 sm:w-10 mr-1.5 sm:mr-3 rounded-lg sm:rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform"
            />
            <span className="text-xl sm:text-2xl font-black tracking-tight text-[#7ed957] leading-none">
              Doc<span className="text-[#38b6ff]">Link</span>
            </span>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-6 sm:space-x-8 ml-auto">
            {isLoggedIn ? (
              <>

                {/* Theme Toggle */}
                {/* <ThemeToggle className="hidden md:flex" /> */}

                <div className="flex items-center">
                  <GoogleTranslate className="scale-75 sm:scale-100 origin-right mr-1 sm:mr-4" />



                  <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex px-4 py-2.5 text-[10px] sm:text-sm font-black text-[#7ed957] border-2 border-[#7ed957]/20 hover:border-[#7ed957] hover:bg-[#7ed957]/5 rounded-xl transition-all items-center gap-1.5 sm:gap-2 group mr-4 lg:mr-8"
                  >
                    <Stethoscope className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span className="hidden xs:inline tracking-tighter">Join as Doctor</span>
                    <span className="xs:hidden">Doctor?</span>
                  </button>
                </div>

                {/* Navigation Items - Perfectly Right Aligned */}
                <div className="hidden md:flex md:items-center md:space-x-6 lg:space-x-8 mr-2 lg:mr-4">
                  <button
                    onClick={() => navigate('/patient#doctors')}
                    className="group flex items-center gap-2 text-[11px] font-black text-slate-500 dark:text-slate-400 hover:text-[#38b6ff] transition-all uppercase tracking-widest"
                  >
                    <Search className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                    <span>Our Doctors</span>
                  </button>
                  <button
                    onClick={() => navigate('/patient#top-rated')}
                    className="group flex items-center gap-2 text-[11px] font-black text-slate-500 dark:text-slate-400 hover:text-amber-500 transition-all uppercase tracking-widest"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500 group-hover:rotate-12 transition-transform" />
                    <span>Top Rated</span>
                  </button>
                </div>
                {/* Desktop Profile Dropdown */}
                <div className="hidden md:block relative" ref={dropdownRef}>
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
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 z-[100]">
                      <div className="px-4 py-3 border-b border-gray-50 dark:border-slate-700 mb-1">
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Navigation</p>
                      </div>

                      <button
                        onClick={() => { navigate('/patient'); setIsProfileOpen(false); }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                      >
                        <Search className="w-4 h-4" />
                        <span>Find Doctors</span>
                      </button>

                      <button
                        onClick={() => { navigate('/patient#top-rated'); setIsProfileOpen(false); }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                      >
                        <Star className="w-4 h-4 text-amber-500" />
                        <span>Top Doctors</span>
                      </button>



                      <button
                        onClick={() => { navigate('/patient#profile'); setIsProfileOpen(false); }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                      >
                        <User className="w-4 h-4" />
                        <span>My Profile</span>
                      </button>

                      <div className="h-px bg-gray-50 mx-4 my-1"></div>

                      <button
                        onClick={() => { onLogout(); setIsProfileOpen(false); }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all text-sm font-bold"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Mobile Menu Toggle */}
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="md:hidden p-2 text-gray-500 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Menu className="w-6 h-6" />
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2 sm:space-x-4">
                <GoogleTranslate className="scale-[0.8] sm:scale-100 origin-right" />

                {/* DESKTOP VIEW: Individual Buttons */}
                <div className="hidden sm:flex items-center space-x-3">
                  <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex px-3 py-2 text-sm font-black text-[#7ed957] border-2 border-[#7ed957]/20 hover:border-[#7ed957] hover:bg-[#7ed957]/5 rounded-xl transition-all items-center gap-2 group"
                  >
                    <Stethoscope className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>Join as Doctor</span>
                  </button>

                  <button
                    onClick={() => navigate('/patient/login')}
                    className="px-4 py-2 text-sm font-bold text-gray-700 hover:text-[#38b6ff] transition-colors dark:text-slate-300 whitespace-nowrap"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => navigate('/patient/signup')}
                    className="px-5 py-2.5 bg-[#38b6ff] text-white text-sm font-bold rounded-xl hover:bg-[#38b6ff]/90 transition-all shadow-lg shadow-blue-100 active:scale-95 whitespace-nowrap"
                  >
                    Sign Up
                  </button>
                </div>

                {/* MOBILE VIEW: Compact Dropdown */}
                <div className="sm:hidden relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 px-3 py-2 bg-[#38b6ff] text-white rounded-xl font-bold shadow-lg shadow-blue-200 active:scale-95 transition-all"
                  >
                    <User className="w-4 h-4" />
                    <span className="text-xs whitespace-nowrap">Join Us</span>
                    <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-3 animate-in fade-in zoom-in duration-200 z-[100]">
                      <button
                        onClick={() => { navigate('/patient/login'); setIsProfileOpen(false); }}
                        className="w-full flex items-center gap-3 px-5 py-3 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff] transition-all font-bold text-sm"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Sign In</span>
                      </button>

                      <button
                        onClick={() => { navigate('/patient/signup'); setIsProfileOpen(false); }}
                        className="w-full flex items-center gap-3 px-5 py-3 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff] transition-all font-bold text-sm"
                      >
                        <User className="w-4 h-4" />
                        <span>Sign Up</span>
                      </button>

                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-2 mx-5" />

                      <button
                        onClick={() => { navigate('/doctor/login'); setIsProfileOpen(false); }}
                        className="w-full flex items-center gap-3 px-5 py-3 text-[#7ed957] hover:bg-[#7ed957]/5 transition-all font-bold text-sm"
                      >
                        <Stethoscope className="w-4 h-4" />
                        <span>Join as Doctor</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {
        isLoggedIn && (
          <>
            {/* Overlay */}
            <div
              className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity duration-300 md:hidden ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Drawer */}
            <div className={`fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 z-[60] transform transition-transform duration-300 ease-in-out md:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
              <div className="flex flex-col h-full">
                <div className="p-6 border-b border-gray-50 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center">
                    <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg mr-2" />
                    <span className="font-black text-[#7ed957] tracking-tight">Doc<span className="text-[#38b6ff]">Link</span></span>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 text-gray-400 hover:text-gray-600 active:scale-90 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="px-5 py-8 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="flex items-center space-x-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center text-xl font-black shadow-lg shadow-blue-500/20 overflow-hidden">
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
                    <div>
                      <p className="font-black text-[#0f172a] dark:text-slate-100 text-lg tracking-tight">{patientName || 'Patient'}</p>
                      <div className="flex items-center gap-1.5 mt-1 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-100 dark:border-emerald-500/20 w-fit">
                        <Activity className="w-3 h-3 text-emerald-500" />
                        <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest leading-none">Verified Account</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2">Main Menu</p>
                  <button
                    onClick={() => { navigate('/patient#doctors'); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold"
                  >
                    <Search className="w-5 h-5" />
                    <span>Our Doctors</span>
                  </button>
                  <button
                    onClick={() => { navigate('/patient#top-rated'); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold"
                  >
                    <Star className="w-5 h-5 text-amber-500" />
                    <span>Top Rated Doctors</span>
                  </button>
                  <button
                    onClick={() => { navigate('/patient#profile'); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 dark:hover:bg-slate-800 hover:text-[#38b6ff] rounded-xl transition-all font-bold"
                  >
                    <User className="w-5 h-5" />
                    <span>By Profile</span>
                  </button>

                  <div className="h-px bg-gray-100 dark:bg-slate-800 my-2"></div>

                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2">Smart Assistant</p>
                  <button
                    onClick={() => { window.dispatchEvent(new Event('openHelpAI')); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center space-x-4 px-4 py-3 bg-[#38b6ff]/5 text-[#38b6ff] hover:bg-[#38b6ff]/10 border border-[#38b6ff]/10 rounded-xl transition-all font-black group"
                  >
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                    <span>AI Help Assistant</span>
                  </button>

                  <div className="h-px bg-gray-100 dark:bg-slate-800 my-2"></div>

                  <button
                    onClick={() => { navigate('/doctor/login'); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center space-x-4 px-4 py-3 text-[#7ed957] hover:bg-[#7ed957]/10 rounded-xl transition-all font-bold"
                  >
                    <Landmark className="w-5 h-5" />
                    <span>Join as Doctor</span>
                  </button>

                  <div className="h-px bg-gray-100 dark:bg-slate-800 my-2"></div>
                  <div className="px-4 py-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Appearance</p>
                    <ThemeToggle className="w-full" />
                  </div>

                  <div className="px-4 py-3 border-t border-gray-50 dark:border-slate-800">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Language</p>
                    <GoogleTranslate className="w-full justify-start" />
                  </div>
                </div>

                <div className="p-4 border-t border-gray-50 dark:border-slate-800">
                  <button
                    onClick={() => { onLogout(); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center justify-center space-x-2 py-4 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-2xl font-bold transition-all active:scale-95"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div >
          </>
        )}
    </nav >
  );
};
export default PatientNavbar;

