
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import DoctorAnalytics from '../../components/doctor/DoctorAnalytics';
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
        <p className="font-semibold text-gray-800 text-sm">
          Do you really want to logout, <span className="text-blue-600 font-black">Dr. {doctor?.name || 'Doctor'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              toast.dismiss(t.id);
              performLogout();
            }}
            className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest active:scale-95"
          >
            Logout
          </button>
        </div>
      </div>
    ), {
      duration: 5000,
      position: 'top-center',
      style: {
        borderRadius: '1.5rem',
        background: '#fff',
        color: '#333',
        boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
        border: '1px solid #f1f5f9',
        padding: '16px'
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
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-[3px] border-blue-100 border-t-blue-600"></div>
        <p className="text-gray-400 font-black uppercase tracking-[0.2em] text-[10px]">Loading Dashboard</p>
      </div>
    </div>;
  }

  return (
    <DoctorDashboardLayout
      doctor={doctor}
      activePage={activePage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}, <span className="text-[#38b6ff]">Dr. {doctor.name.split(' ')[0]}</span>
          </h1>
          <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#7ed957] animate-pulse"></span>
            Practice Status: Active & Operational
          </p>
        </div>
        <button
          onClick={() => navigate('/doctor/appointments')}
          className="px-6 py-3.5 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-800 transition-all shadow-xl shadow-black/5 active:scale-95"
        >
          View Schedule
        </button>
      </div>

      <DashboardStats stats={dashboardData.stats} />

      {dashboardData.stats && (
        <div className="mb-10 lg:mb-16">
          <DoctorAnalytics analytics={dashboardData.stats} />
        </div>
      )}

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
