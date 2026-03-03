import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogIn, LogOut, ChevronDown, Calendar, Settings, Menu, X, Landmark, Search, Activity } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import GoogleTranslate from '../common/GoogleTranslate';
import { useState, useRef, useEffect } from 'react';
import logo from '../../assets/Transparent Logo.png';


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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                {/* Theme Toggle */}
                {/* <ThemeToggle className="hidden md:flex" /> */}

                <div className="flex items-center">
                  <GoogleTranslate className="scale-75 sm:scale-100 origin-right mr-1 sm:mr-4" />
                </div>
                {/* Desktop Profile Dropdown */}
                <div className="hidden md:block relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-gray-100 dark:hover:border-slate-700"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#38b6ff]/10 flex items-center justify-center text-[#38b6ff] font-black text-sm border-2 border-white shadow-sm overflow-hidden">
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
                    <div className="text-left">
                      <p className="text-sm font-bold text-gray-800 dark:text-slate-200 leading-none">{patientName || 'Patient'}</p>
                      <p className="text-[10px] text-[#7ed957] font-black mt-1 uppercase tracking-wider">Verified Account</p>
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
                        onClick={() => { navigate('/patient#appointments'); setIsProfileOpen(false); }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all text-sm font-bold"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>My Appointments</span>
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
              <div className="flex items-center space-x-1 sm:space-x-3">
                <GoogleTranslate className="scale-75 sm:scale-100 origin-right" />
                <button
                  onClick={() => navigate('/patient/login')}
                  className="px-2 sm:px-4 py-2 text-xs sm:text-sm font-bold text-gray-700 hover:text-[#38b6ff] transition-colors dark:text-slate-300 whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/patient/signup')}
                  className="px-3 sm:px-5 py-2 sm:py-2.5 bg-[#38b6ff] text-white text-[10px] sm:text-sm font-bold rounded-lg sm:rounded-xl hover:bg-[#38b6ff]/90 transition-all shadow-lg shadow-blue-100 active:scale-95 whitespace-nowrap"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isLoggedIn && (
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
                    <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest mt-1 uppercase">Verified Client</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2">Main Menu</p>
                <button
                  onClick={() => { navigate('/patient'); setIsMobileMenuOpen(false); }}
                  className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold"
                >
                  <Search className="w-5 h-5" />
                  <span>Find Doctors</span>
                </button>
                <button
                  onClick={() => { navigate('/patient#appointments'); setIsMobileMenuOpen(false); }}
                  className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] dark:hover:bg-slate-800 rounded-xl transition-all font-bold"
                >
                  <Calendar className="w-5 h-5" />
                  <span>My Appointments</span>
                </button>
                <button
                  onClick={() => { navigate('/patient#profile'); setIsMobileMenuOpen(false); }}
                  className="w-full flex items-center space-x-4 px-4 py-3 text-gray-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 dark:hover:bg-slate-800 hover:text-[#38b6ff] rounded-xl transition-all font-bold"
                >
                  <User className="w-5 h-5" />
                  <span>My Profile</span>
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
          </div>
        </>
      )}
    </nav>
  );
};

export default PatientNavbar;

