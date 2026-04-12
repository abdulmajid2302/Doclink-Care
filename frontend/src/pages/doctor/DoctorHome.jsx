
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Shield, Calendar, Activity } from 'lucide-react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import DoctorAnalytics from '../../components/doctor/DoctorAnalytics';

import PrescriptionView from '../../components/doctor/PrescriptionView';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { DoctorDashboardSkeleton } from '../../components/patient/SkeletonLoaders';
import GoogleTranslate from '../../components/common/GoogleTranslate';
import { Languages } from 'lucide-react';

const DoctorHome = () => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    stats: null,
    recentAppointments: []
  });
  const [activePage, setActivePage] = useState('dashboard');
  const [viewingPrescription, setViewingPrescription] = useState(null);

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
      if (error.status === 401 || error.status === 403) {
        navigate('/doctor/login');
      }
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
    localStorage.removeItem('token');
    toast.success('Logged out successfully');
    navigate('/role-selection');
  };

  const handleNavigate = (page) => {
    setActivePage(page);
    // Add logic to navigate to other pages if needed
    if (page === 'appointments') {
      navigate('/doctor/appointments', { replace: false });
    } else if (page === 'patients') {
      navigate('/doctor/patients', { replace: false });
    } else if (page === 'clinics') {
      navigate('/doctor/clinics', { replace: false });
    } else if (page === 'settings') {
      navigate('/doctor/settings', { replace: false });
    } else if (page === 'profile') {
      navigate('/doctor/profile', { replace: false });
    }
    // For dashboard, we stay here
  };

  if (loading) {
    return (
      <DoctorDashboardLayout
        doctor={doctor || { name: '...' }}
        activePage={activePage}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      >
        <DoctorDashboardSkeleton />
      </DoctorDashboardLayout>
    );
  }

  return (
    <DoctorDashboardLayout
      doctor={doctor}
      activePage={activePage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      <div className="space-y-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">

        {/* 1. HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight transition-colors duration-300">
              Welcome Back, <span className="text-[#38b6ff]">Dr. {doctor.name.split(' ')[0]}</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-lg min-h-[1.75rem]">Here's your daily practice overview.</p>
          </div>

          <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-[#38b6ff]">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="pr-4">
              <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wide">Today's Date</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>

          <div className="flex items-center gap-5 bg-white dark:bg-slate-900 p-5 rounded-[2.25rem] shadow-sm border border-slate-100 dark:border-slate-800/50 transition-colors duration-300 group hover:border-[#38b6ff]/20">
            <div className="w-14 h-14 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl flex items-center justify-center text-[#38b6ff] shadow-inner transition-transform group-hover:scale-105">
              <Languages className="w-7 h-7" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.15em] mb-1">Language</p>
              <div className="relative">
                <GoogleTranslate className="scale-100 origin-left" />
              </div>
            </div>
          </div>
        </div>

        {/* 2. STATS OVERVIEW */}
        <div className="space-y-6">
          <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Quick Stats</h2>
          <DashboardStats stats={dashboardData.stats} />
        </div>

        {/* 3. ANALYTICS & ACTIVITY */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">

          {/* Main Content Area (8/12) */}
          <div className="xl:col-span-8 space-y-8">

            {/* Analytics Section */}
            {dashboardData.stats && (
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-slate-100 dark:border-slate-800 transition-colors duration-300">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-500 dark:text-indigo-400">
                      <Activity className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">Analytics</h3>
                  </div>
                </div>
                <div className="min-h-[400px]">
                  <DoctorAnalytics analytics={dashboardData.stats} />
                </div>
              </div>
            )}

            {/* Appointments List */}
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-slate-100 dark:border-slate-800 transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">Recent Appointments</h3>
                <button
                  onClick={() => navigate('/doctor/appointments')}
                  className="text-sm font-bold text-[#38b6ff] hover:text-blue-600 transition-colors"
                >
                  View All
                </button>
              </div>
              <RecentAppointments
                appointments={dashboardData.recentAppointments}
                onRefresh={fetchDashboardData}
                onViewPrescription={setViewingPrescription}
                doctor={doctor}
              />
            </div>

          </div>

          {/* Sidebar Area (4/12) */}
          <div className="xl:col-span-4 space-y-8">


            {/* Quick Actions Card */}
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#38b6ff]/20 rounded-full blur-[60px] translate-x-1/3 -translate-y-1/3 group-hover:bg-[#38b6ff]/30 transition-all duration-700"></div>

              <div className="relative z-10 space-y-6">
                <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/10">
                  <Shield className="w-7 h-7 text-[#38b6ff]" />
                </div>
                <div>
                  <h3 className="text-2xl font-black mb-2">My Profile</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">Ensure your profile details are up to date to help patients find you.</p>
                </div>
                <button
                  onClick={() => navigate('/doctor/profile')}
                  className="w-full py-4 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-[#38b6ff] hover:text-white transition-all shadow-lg active:scale-95"
                >
                  Manage Profile
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Report Viewer Modal */}
      {viewingPrescription && (
        <PrescriptionView
          isOpen={!!viewingPrescription}
          onClose={() => setViewingPrescription(null)}
          appointment={viewingPrescription}
          doctor={doctor}
        />
      )}
    </DoctorDashboardLayout>
  );
};

export default DoctorHome;