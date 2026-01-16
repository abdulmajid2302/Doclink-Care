import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, LayoutDashboard, Stethoscope, Users } from 'lucide-react';
import logo from '../../assets/logo.jpg';

const AdminNavbar = ({ adminName, onLogout, currentPage }) => {
  const navigate = useNavigate();

  return (
    <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div 
            className="flex items-center cursor-pointer"
            onClick={() => navigate('/admin/dashboard')}
          >
            <img 
              src={logo} 
              alt="DocLink Logo" 
              className="h-10 w-10 mr-3 rounded-full object-cover"
            />
            <span className="text-2xl font-bold text-blue-600">
              Doc<span className="text-sky-400">Link</span>
              <span className="text-sm text-gray-500 ml-2">Admin</span>
            </span>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/admin/dashboard')}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'dashboard' 
                  ? 'bg-blue-100 text-blue-600' 
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <LayoutDashboard className="h-5 w-5 mr-2" />
              Dashboard
            </button>
            <button
              onClick={() => navigate('/admin/doctors')}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'doctors' 
                  ? 'bg-blue-100 text-blue-600' 
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Stethoscope className="h-5 w-5 mr-2" />
              Doctors
            </button>
            <button
              onClick={() => navigate('/admin/patients')}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'patients' 
                  ? 'bg-blue-100 text-blue-600' 
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Users className="h-5 w-5 mr-2" />
              Patients
            </button>
            
            <div className="h-6 w-px bg-gray-300 mx-2"></div>
            
            <div className="flex items-center space-x-2 text-gray-700">
              <User className="h-5 w-5" />
              <span className="font-medium">{adminName || 'Admin'}</span>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center px-4 py-2 text-gray-700 hover:text-red-600 transition-colors"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;

