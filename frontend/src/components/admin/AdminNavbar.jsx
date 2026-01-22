import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, LayoutDashboard, Stethoscope, Users, Menu, X, Bell, Settings } from 'lucide-react';
import { useState } from 'react';
import logo from '../../assets/logo.jpg';

const AdminNavbar = ({ adminName, onLogout, currentPage }) => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-[60]">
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
                ? 'bg-[#0f172a] text-white shadow-xl shadow-slate-200'
                : 'text-gray-400 hover:bg-gray-50 hover:text-[#0f172a]'
                }`}
            >
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Dashboard
            </button>
            <button
              onClick={() => navigate('/admin/doctors')}
              className={`flex items-center px-5 py-2.5 rounded-2xl transition-all font-black uppercase tracking-[0.15em] text-[10px] ${currentPage === 'doctors'
                ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20'
                : 'text-gray-400 hover:bg-gray-50 hover:text-[#0f172a]'
                }`}
            >
              <Stethoscope className="h-4 w-4 mr-2" />
              Doctors
            </button>
            <button
              onClick={() => navigate('/admin/patients')}
              className={`flex items-center px-5 py-2.5 rounded-2xl transition-all font-black uppercase tracking-[0.15em] text-[10px] ${currentPage === 'patients'
                ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20'
                : 'text-gray-400 hover:bg-gray-50 hover:text-[#0f172a]'
                }`}
            >
              <Users className="h-4 w-4 mr-2" />
              Patients
            </button>

            <div className="h-6 w-px bg-gray-200 mx-4"></div>

            <div className="flex items-center space-x-3 bg-gray-50 px-4 py-2 rounded-xl border border-gray-100">
              <div className="w-8 h-8 rounded-full bg-[#7ed957] text-white flex items-center justify-center font-black text-xs shadow-sm">
                {adminName?.charAt(0) || 'A'}
              </div>
              <span className="font-bold text-sm text-[#0f172a]">{adminName || 'Admin'}</span>
            </div>

            <button
              onClick={onLogout}
              className="p-3 text-red-500 hover:bg-red-50 rounded-2xl transition-all ml-2 border border-transparent hover:border-red-100 group active:scale-95"
              title="Logout System"
            >
              <LogOut className="h-5 w-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden flex items-center gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 bg-gray-50 text-gray-600 rounded-xl border border-gray-100 hover:bg-gray-100 transition-all"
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
        <div className={`fixed inset-y-0 left-0 w-72 bg-white z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex flex-col h-full p-6 bg-white border-r">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center">
                <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg mr-2" />
                <span className="font-black text-[#7ed957] tracking-tight">Doc<span className="text-[#38b6ff]">Link</span></span>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl mb-8 border border-gray-100">
              <div className="w-10 h-10 rounded-xl bg-[#7ed957] text-white flex items-center justify-center font-black shadow-lg shadow-green-200">
                {adminName?.charAt(0) || 'A'}
              </div>
              <div>
                <p className="font-black text-[#0f172a] text-sm">{adminName || 'Admin User'}</p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">System Controller</p>
              </div>
            </div>

            <nav className="flex-1 space-y-2">
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-4 mb-3">Management</p>
              <button
                onClick={() => { navigate('/admin/dashboard'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'dashboard' ? 'bg-[#0f172a] text-white shadow-xl shadow-slate-800/20' : 'text-gray-400 hover:bg-gray-50'
                  }`}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => { navigate('/admin/doctors'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'doctors' ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20' : 'text-gray-400 hover:bg-white/5'
                  }`}
              >
                <Stethoscope className="w-5 h-5" />
                <span>Doctors List</span>
              </button>
              <button
                onClick={() => { navigate('/admin/patients'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] ${currentPage === 'patients' ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20' : 'text-gray-400 hover:bg-white/5'
                  }`}
              >
                <Users className="w-5 h-5" />
                <span>Patient Registry</span>
              </button>
            </nav>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center space-x-3 py-4 bg-red-50 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-all active:scale-95"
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

