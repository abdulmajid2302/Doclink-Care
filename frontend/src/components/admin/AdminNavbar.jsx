import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, LayoutDashboard, Stethoscope, Users, Menu, X, Bell, Settings, Sun, Moon } from 'lucide-react';
import logo from '../../assets/logo.jpg';

const AdminNavbar = ({ adminName, onLogout, currentPage }) => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Theme state
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Check local storage or system preference on initial load
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme) {
        return savedTheme === 'dark';
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Apply theme effect
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  return (
    <nav className="bg-white dark:bg-slate-900 shadow-md border-b border-gray-200 dark:border-slate-800 sticky top-0 z-[60] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div
            className="flex items-center cursor-pointer group"
            onClick={() => navigate('/admin/dashboard')}
          >
            <img
              src={logo}
              alt="DocLink Logo"
              className="h-10 w-10 mr-3 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tighter text-[#7ed957] leading-none">
                Doc<span className="text-[#38b6ff]">Link</span>
              </span>
              <span className="text-[10px] font-black text-[#38b6ff] uppercase tracking-[0.2em] mt-1 drop-shadow-sm">Admin Panel</span>
            </div>
          </div>

          {/* Navigation Items */}
          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            <button
              onClick={() => navigate('/admin/dashboard')}
              className={`flex items-center px-5 py-2.5 rounded-2xl transition-all font-black uppercase tracking-[0.15em] text-[10px] ${currentPage === 'dashboard'
                ? 'bg-[#0f172a] text-white shadow-xl shadow-slate-200 dark:shadow-none'
                : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white'
                }`}
            >
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Dashboard
            </button>
            <button
              onClick={() => navigate('/admin/doctors')}
              className={`flex items-center px-5 py-2.5 rounded-2xl transition-all font-black uppercase tracking-[0.15em] text-[10px] ${currentPage === 'doctors'
                ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20'
                : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white'
                }`}
            >
              <Stethoscope className="h-4 w-4 mr-2" />
              Doctors
            </button>
            <button
              onClick={() => navigate('/admin/patients')}
              className={`flex items-center px-5 py-2.5 rounded-2xl transition-all font-black uppercase tracking-[0.15em] text-[10px] ${currentPage === 'patients'
                ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20'
                : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white'
                }`}
            >
              <Users className="h-4 w-4 mr-2" />
              Patients
            </button>

            <div className="h-6 w-px bg-gray-200 dark:bg-slate-700 mx-4"></div>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl transition-all text-gray-400 hover:bg-gray-100 hover:text-[#38b6ff] dark:hover:bg-slate-800 dark:hover:text-[#38b6ff] relative overflow-hidden group"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? (
                <Sun className="h-5 w-5 transition-transform duration-500 hover:rotate-90" />
              ) : (
                <Moon className="h-5 w-5 transition-transform duration-500 hover:-rotate-12" />
              )}
            </button>

            <div className="flex items-center space-x-3 bg-gray-50 dark:bg-slate-800 px-4 py-2 rounded-xl border border-gray-100 dark:border-slate-700 transition-colors">
              <div className="w-8 h-8 rounded-full bg-[#7ed957] text-white flex items-center justify-center font-black text-xs shadow-sm">
                {adminName?.charAt(0) || 'A'}
              </div>
              <span className="font-bold text-sm text-[#0f172a] dark:text-white">{adminName || 'Admin'}</span>
            </div>

            <button
              onClick={onLogout}
              className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all ml-2 border border-transparent hover:border-red-100 dark:hover:border-red-900/30 group active:scale-95"
              title="Logout System"
            >
              <LogOut className="h-5 w-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden flex items-center gap-4">
            {/* Theme Toggle Mobile */}
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all"
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 rounded-xl border border-gray-100 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700 transition-all"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Slider / Drawer */}
      <>
        {/* Overlay */}
        <div
          className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
          onClick={() => setIsMobileMenuOpen(false)}
        />

        {/* Drawer */}
        <div className={`fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex flex-col h-full p-6 bg-white dark:bg-slate-900 border-r dark:border-slate-800 transition-colors">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center">
                <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg mr-2" />
                <span className="font-black text-[#7ed957] tracking-tight">Doc<span className="text-[#38b6ff]">Link</span></span>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl mb-8 border border-gray-100 dark:border-slate-700">
              <div className="w-10 h-10 rounded-xl bg-[#7ed957] text-white flex items-center justify-center font-black shadow-lg shadow-green-200 dark:shadow-none">
                {adminName?.charAt(0) || 'A'}
              </div>
              <div>
                <p className="font-black text-[#0f172a] dark:text-white text-sm">{adminName || 'Admin User'}</p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">System Controller</p>
              </div>
            </div>

            <nav className="flex-1 space-y-2">
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-4 mb-3">Management</p>
              <button
                onClick={() => { navigate('/admin/dashboard'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'dashboard' ? 'bg-[#0f172a] text-white shadow-xl shadow-slate-800/20' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => { navigate('/admin/doctors'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'doctors' ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20' : 'text-gray-400 hover:bg-white/5 dark:hover:bg-slate-800'
                  }`}
              >
                <Stethoscope className="w-5 h-5" />
                <span>Doctors List</span>
              </button>
              <button
                onClick={() => { navigate('/admin/patients'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'patients' ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20' : 'text-gray-400 hover:bg-white/5 dark:hover:bg-slate-800'
                  }`}
              >
                <Users className="w-5 h-5" />
                <span>Patient Registry</span>
              </button>
            </nav>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center space-x-3 py-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 dark:hover:bg-red-900/20 transition-all active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </>
    </nav>
  );
};

export default AdminNavbar;

