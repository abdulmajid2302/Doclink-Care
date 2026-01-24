
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const DoctorHome = () => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    stats: null,
    recentAppointments: []
  });
  const [activePage, setActivePage] = useState('dashboard');

  const fetchDashboardData = async () => {
    try {
      const result = await api('/api/doctor/dashboard-stats');

      if (result.success) {
        setDashboardData({
          stats: result.data.stats,
          recentAppointments: result.data.recentAppointments
        });
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    }
  };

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

      await fetchDashboardData();
      setLoading(false);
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
      await api('/api/doctor/logout', { method: 'POST' });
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
    } else if (page === 'profile') {
      navigate('/doctor/profile');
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
          <RecentAppointments appointments={dashboardData.recentAppointments} onRefresh={fetchDashboardData} />
        </div>

        {/* Right Column / Sidebar Widgets */}
        <div className="space-y-6">
          <div className="relative group bg-gradient-to-br from-[#38b6ff] via-[#38b6ff] to-[#7ed957] rounded-3xl p-8 text-white shadow-2xl shadow-blue-500/20 overflow-hidden">
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/20 transition-all duration-700"></div>

            <div className="relative z-10">
              <h3 className="text-xl font-black tracking-tight mb-2">Practice Settings</h3>
              <p className="text-blue-50/90 text-sm font-bold mb-6 leading-relaxed">Manage your availability and professional details to keep patients informed.</p>
              <button
                onClick={() => navigate('/doctor/settings')}
                className="w-full py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white hover:text-[#38b6ff] transition-all duration-500 shadow-lg shadow-black/5"
              >
                Update Settings
              </button>
            </div>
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
