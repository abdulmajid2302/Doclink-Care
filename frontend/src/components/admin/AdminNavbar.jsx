import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, LayoutDashboard, Stethoscope, Users, Menu, X,
  Sun, Moon, BarChart2, Megaphone, Star, Shield, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import GoogleTranslate from '../common/GoogleTranslate';
import logo from '../../assets/logo.png';
import { ADMIN_PATH } from "../../utils/config";

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: `${ADMIN_PATH}/dashboard`, activeClass: 'bg-[#0f172a] dark:bg-white/15 text-white', accent: 'bg-slate-600', iconActive: 'bg-slate-700' },
  { key: 'doctors', label: 'Doctors', icon: Stethoscope, path: `${ADMIN_PATH}/doctors`, activeClass: 'bg-[#38b6ff] text-white', accent: 'bg-[#38b6ff]', iconActive: 'bg-blue-600' },
  { key: 'patients', label: 'Patients', icon: Users, path: `${ADMIN_PATH}/patients`, activeClass: 'bg-[#7ed957] text-white', accent: 'bg-[#7ed957]', iconActive: 'bg-green-600' },
  { key: 'analytics', label: 'Analytics', icon: BarChart2, path: `${ADMIN_PATH}/analytics`, activeClass: 'bg-indigo-500 text-white', accent: 'bg-indigo-500', iconActive: 'bg-indigo-600' },
  { key: 'broadcast', label: 'Broadcast', icon: Megaphone, path: `${ADMIN_PATH}/broadcast`, activeClass: 'bg-amber-500 text-white', accent: 'bg-amber-500', iconActive: 'bg-amber-600' },
  { key: 'reviews', label: 'Reviews', icon: Star, path: `${ADMIN_PATH}/reviews`, activeClass: 'bg-rose-500 text-white', accent: 'bg-rose-500', iconActive: 'bg-rose-600' },
  { key: 'security', label: 'Security', icon: Shield, path: `${ADMIN_PATH}/security`, activeClass: 'bg-emerald-600 text-white', accent: 'bg-emerald-600', iconActive: 'bg-emerald-700' },
];

const AdminNavbar = ({ adminName, onLogout, currentPage }) => {
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const currentAccent = NAV_ITEMS.find(n => n.key === currentPage)?.accent || 'bg-[#38b6ff]';

  // No inline styles needed — CSS classes handle scrollbars

  return (
    <>
      {/* ═══════════════════════════════════════════
          TOP BAR  —  Logo · Avatar · Controls
      ═══════════════════════════════════════════ */}
      <nav className="sticky top-0 z-[60]">
        <div className="bg-white dark:bg-[#0f172a] border-b border-gray-200 dark:border-white/5 shadow-sm dark:shadow-black/20 transition-colors duration-300">
          <div className="w-full px-3 sm:px-5">
            <div className="flex items-center justify-between h-14 gap-2">

              {/* Logo */}
              <button
                onClick={() => navigate(`${ADMIN_PATH}/dashboard`)}
                className="flex items-center gap-2 sm:gap-2.5 shrink-0 group"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-[#38b6ff]/20 dark:bg-[#38b6ff]/30 rounded-xl blur-md group-hover:blur-lg transition-all pointer-events-none" />
                  <img src={logo} alt="DocLink" className="relative h-7 w-7 sm:h-9 sm:w-9 rounded-xl object-cover shadow" />
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-sm sm:text-lg font-black tracking-tighter text-[#0f172a] dark:text-white">
                    Doc<span className="text-[#38b6ff]">Link</span>
                  </span>
                  <span className="hidden xs:flex text-[8px] sm:text-[9px] font-black text-[#38b6ff] uppercase tracking-[0.25em] mt-0.5 items-center gap-0.5">
                    <Shield className="w-2 h-2" /> Admin
                  </span>
                </div>
              </button>

              {/* Right controls */}
              <div className="flex items-center gap-0.5 sm:gap-1.5 font-sans">
                {/* Google Translate — hidden on small */}
                <div className="hidden md:block">
                  <GoogleTranslate />
                </div>

                {/* Theme toggle — hidden on mobile top bar */}
                <button
                  onClick={toggleTheme}
                  title={isDark ? 'Light Mode' : 'Dark Mode'}
                  className="hidden sm:block p-2 sm:p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-all"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Admin avatar/badge */}
                <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 p-1 sm:pl-1.5 sm:pr-3 sm:py-1.5 rounded-xl">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[#7ed957] to-[#55b832] flex items-center justify-center text-white font-black text-[10px] sm:text-xs shadow">
                    {adminName?.charAt(0)?.toUpperCase() || 'A'}
                  </div>
                  <span className="hidden md:block text-[#0f172a] dark:text-white font-black text-xs leading-none">
                    {adminName || 'Admin'}
                  </span>
                </div>

                {/* Logout — hidden on mobile top bar */}
                <button
                  onClick={onLogout}
                  title="Logout"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 border border-red-100 dark:border-red-500/20 text-red-500 dark:text-red-400 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest group active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  <span className="hidden lg:block">Logout</span>
                </button>

                {/* Hamburger — always visible */}
                <button
                  onClick={() => setDrawerOpen(true)}
                  className="p-2 sm:p-2.5 text-slate-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-[#0f172a] dark:hover:text-white rounded-xl transition-all"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════
            HORIZONTAL SCROLL NAV STRIP
            Visible on all screen sizes — swipe/scroll
        ═══════════════════════════════════════════ */}
        <div className="hidden sm:block bg-white dark:bg-[#0f172a] border-b border-gray-200 dark:border-white/5 transition-colors duration-300">
          {/* scroll container */}
          <div className="admin-scroll">
            {/* inner flex row — min-w keeps items from wrapping */}
            <div className="flex items-stretch px-2 sm:px-4 min-w-max">
              {NAV_ITEMS.map(({ key, label, icon: Icon, path, iconActive }) => {
                const isActive = currentPage === key;
                return (
                  <button
                    key={key}
                    onClick={() => navigate(path)}
                    className={`
                      relative flex items-center gap-2 px-3 sm:px-4 py-3
                      text-[10px] sm:text-[11px] font-black uppercase tracking-widest whitespace-nowrap
                      transition-all duration-200 border-b-2 group
                      ${isActive
                        ? 'text-[#38b6ff] dark:text-[#38b6ff] border-[#38b6ff]'
                        : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-[#0f172a] dark:hover:text-white hover:border-gray-300 dark:hover:border-white/20'
                      }
                    `}
                  >
                    {/* Icon pill */}
                    <span
                      className={`
                        p-1.5 rounded-lg transition-all shrink-0
                        ${isActive
                          ? `${iconActive} shadow-sm`
                          : 'bg-gray-100 dark:bg-white/5 group-hover:bg-gray-200 dark:group-hover:bg-white/10'
                        }
                      `}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'transition-colors'}`} />
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active accent line */}
          <div className={`h-0.5 w-full ${currentAccent} opacity-60 transition-all duration-300`} />
        </div>
      </nav>


      {/* ═══════════════════════════════════════════
          MOBILE DRAWER
      ═══════════════════════════════════════════ */}

      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm z-[70] transition-opacity duration-300 ${drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setDrawerOpen(false)}
      />

      {/* Drawer panel */}
      <div
        className={`fixed inset-y-0 left-0 w-72 z-[80] transform transition-all duration-300 ease-in-out ${drawerOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 invisible'}`}
      >
        <div className="flex flex-col h-full bg-white dark:bg-[#0f172a] border-r border-gray-200 dark:border-white/5 overflow-y-auto shadow-2xl">

          {/* Drawer header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/5">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="DocLink" className="h-8 w-8 rounded-xl object-cover shadow" />
              <div>
                <p className="text-[#0f172a] dark:text-white font-black text-base tracking-tight leading-none">
                  Doc<span className="text-[#38b6ff]">Link</span>
                </p>
                <p className="text-[9px] font-black text-[#38b6ff] uppercase tracking-widest mt-0.5">Admin Panel</p>
              </div>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Admin card */}
          <div className="mx-4 mt-4 p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7ed957] to-[#55b832] flex items-center justify-center text-white font-black text-sm shadow">
              {adminName?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div>
              <p className="text-[#0f172a] dark:text-white font-black text-sm leading-none">{adminName || 'Admin User'}</p>
              <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">System Controller</p>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-4 mt-5 space-y-1">
            <p className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.3em] px-3 mb-3">Navigation</p>
            {NAV_ITEMS.map(({ key, label, icon: Icon, path, activeClass, iconActive }) => {
              const isActive = currentPage === key;
              return (
                <button
                  key={key}
                  onClick={() => { navigate(path); setDrawerOpen(false); }}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl
                    transition-all duration-200 text-[10px] font-black uppercase tracking-widest text-left group
                    ${isActive
                      ? `${activeClass} shadow-md`
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/8'
                    }
                  `}
                >
                  <div className={`p-2 rounded-xl ${isActive ? iconActive : 'bg-gray-100 dark:bg-white/5 group-hover:bg-gray-200 dark:group-hover:bg-white/10'} transition-all`}>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : ''}`} />
                  </div>
                  <span className="flex-1">{label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white/70 shrink-0" />}
                </button>
              );
            })}
          </nav>

          {/* Footer controls */}
          <div className="p-4 border-t border-gray-100 dark:border-white/5 space-y-3">
            {/* Theme  */}
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Theme</span>
              <button
                onClick={toggleTheme}
                className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-slate-400 hover:text-[#38b6ff] transition-all"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="text-[10px] font-bold">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
            {/* Translate */}
            <div className="px-1">
              <GoogleTranslate />
            </div>
            {/* Logout */}
            <button
              onClick={() => { setDrawerOpen(false); onLogout(); }}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 border border-red-100 dark:border-red-500/20 text-red-500 dark:text-red-400 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>

        </div>
      </div>
    </>
  );
};

export default AdminNavbar;
