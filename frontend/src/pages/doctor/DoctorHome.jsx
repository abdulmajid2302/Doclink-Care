
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import toast from 'react-hot-toast';

const DoctorHome = () => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    stats: null,
    recentAppointments: []
  });
  const [activePage, setActivePage] = useState('dashboard');

  useEffect(() => {
    const checkAuthAndFetchData = async () => {
      const data = localStorage.getItem('doctorData');
      if (!data) {
        navigate('/doctor/login');
        return;
      }

      const doctorData = JSON.parse(data);

      // Check verification status
      if (!doctorData.isApproved || doctorData.verificationStatus !== 'approved') {
        if (doctorData.verificationStatus === 'rejected') {
          navigate('/doctor/rejected', {
            state: {
              message: 'Your account has been rejected.',
              rejectionReason: doctorData.rejectionReason
            }
          });
        } else {
          navigate('/doctor/pending', {
            state: { message: 'Your account is still pending approval.' }
          });
        }
        return;
      }

      setDoctor(doctorData);

      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const response = await fetch(`${API_URL}/api/doctor/dashboard-stats`, {
          credentials: 'include'
        });

        if (response.ok) {
          const result = await response.json();
          setDashboardData({
            stats: result.data.stats,
            recentAppointments: result.data.recentAppointments
          });
        }
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetchData();
  }, [navigate]);

  const handleLogout = () => {
    toast((t) => (
      <div className="flex flex-col gap-3 p-1">
        <p className="font-semibold text-gray-800">
          Do you really want to logout, <span className="text-blue-600">Dr. {doctor?.name || 'Doctor'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors capitalize"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              toast.dismiss(t.id);
              performLogout();
            }}
            className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
          >
            Logout
          </button>
        </div>
      </div>
    ), {
      duration: 5000,
      position: 'top-center',
      style: {
        borderRadius: '1.2rem',
        background: '#fff',
        color: '#333',
        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
        border: '1px solid #f1f5f9',
        padding: '12px'
      }
    });
  };

  const performLogout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/doctor/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (err) {
      // ignore
    }
    localStorage.removeItem('doctorData');
    toast.success('Logged out successfully');
    navigate('/role-selection');
  };

  const handleNavigate = (page) => {
    setActivePage(page);
    // Add logic to navigate to other pages if needed
    if (page === 'appointments') {
      navigate('/doctor/appointments');
    } else if (page === 'patients') {
      navigate('/doctor/patients');
    } else if (page === 'settings') {
      navigate('/doctor/settings');
    }
    // For dashboard, we stay here
  };

  if (!doctor || loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>;
  }

  return (
    <DoctorDashboardLayout
      doctor={doctor}
      activePage={activePage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}, Dr. {doctor.name}</h1>
        <p className="text-gray-500 mt-1">Here's what's happening with your practice today.</p>
      </div>

      <DashboardStats stats={dashboardData.stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <RecentAppointments appointments={dashboardData.recentAppointments} />
        </div>

        {/* Right Column / Sidebar Widgets */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-[#38b6ff] to-blue-600 rounded-2xl p-6 text-white shadow-lg">
            <h3 className="text-lg font-bold mb-2">Practice Settings</h3>
            <p className="text-blue-100 text-sm mb-4">Manage your availability and professional details to keep patients informed.</p>
            <button
              onClick={() => navigate('/doctor/settings')}
              className="w-full py-2 bg-white text-blue-600 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors"
            >
              Update Settings
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full py-2 px-4 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center">
                Add New Patient
              </button>
              <button className="w-full py-2 px-4 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center">
                Create Appointment
              </button>
            </div>
          </div>
        </div>
      </div>
    </DoctorDashboardLayout>
  );
};

export default DoctorHome;
