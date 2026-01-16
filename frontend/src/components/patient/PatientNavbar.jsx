import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogIn, LogOut } from 'lucide-react';
import logo from '../../assets/logo.jpg';

const PatientNavbar = ({ isLoggedIn, patientName, onLogout }) => {
  const navigate = useNavigate();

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
              <>
                <div className="flex items-center space-x-2 text-gray-700">
                  <User className="h-5 w-5" />
                  <span className="font-medium">{patientName || 'Patient'}</span>
                </div>
                <button
                  onClick={onLogout}
                  className="flex items-center px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors"
                >
                  <LogOut className="h-5 w-5 mr-2" />
                  Logout
                </button>
              </>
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

