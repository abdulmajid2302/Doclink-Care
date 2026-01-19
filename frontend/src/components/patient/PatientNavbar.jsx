import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogIn, LogOut, ChevronDown, Calendar, Settings } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import logo from '../../assets/logo.jpg';

const PatientNavbar = ({ isLoggedIn, patientName, onLogout, onViewChange }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div
            className="flex items-center cursor-pointer"
            onClick={() => navigate('/patient')}
          >
            <img
              src={logo}
              alt="DocLink Logo"
              className="h-10 w-10 mr-3 rounded-full object-cover"
            />
            <span className="text-2xl font-bold text-blue-600">
              Doc<span className="text-sky-400">Link</span>
            </span>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded-xl transition-all border border-transparent hover:border-gray-100"
                >
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-black text-sm border-2 border-white shadow-sm">
                    {patientName?.charAt(0) || 'P'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-bold text-gray-800 leading-none">{patientName || 'Patient'}</p>
                    <p className="text-[10px] text-gray-400 font-medium mt-1 uppercase tracking-wider">Verified Account</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 animate-in fade-in zoom-in duration-200 z-[100]">
                    <div className="px-4 py-3 border-b border-gray-50 mb-1">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Navigation</p>
                    </div>

                    <button
                      onClick={() => { onViewChange('doctors'); navigate('/patient'); setIsProfileOpen(false); }}
                      className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all text-sm font-bold"
                    >
                      <User className="w-4 h-4" />
                      <span>Find Doctors</span>
                    </button>

                    <button
                      onClick={() => { onViewChange('profile'); navigate('/patient'); setIsProfileOpen(false); }}
                      className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all text-sm font-bold"
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile</span>
                    </button>

                    <button
                      onClick={() => { onViewChange('appointments'); navigate('/patient'); setIsProfileOpen(false); }}
                      className="w-full flex items-center space-x-3 px-4 py-2.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all text-sm font-bold"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>My Appointments</span>
                    </button>

                    <div className="h-px bg-gray-50 mx-4 my-1"></div>

                    <button
                      onClick={() => { onLogout(); setIsProfileOpen(false); }}
                      className="w-full flex items-center space-x-3 px-4 py-2.5 text-red-500 hover:bg-red-50 transition-all text-sm font-bold"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  onClick={() => navigate('/patient/login')}
                  className="flex items-center px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors"
                >
                  <LogIn className="h-5 w-5 mr-2" />
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/patient/signup')}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                >
                  <User className="h-5 w-5 mr-2" />
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default PatientNavbar;

