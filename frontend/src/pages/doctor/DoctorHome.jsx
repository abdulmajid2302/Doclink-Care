
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Shield, Calendar, Activity } from 'lucide-react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import DoctorAnalytics from '../../components/doctor/DoctorAnalytics';
import BannerSlider from '../../components/doctor/BannerSlider';
import PrescriptionView from '../../components/doctor/PrescriptionView';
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
      {/* 1. ARCHITECTURAL HEADER */}
      <div className="mb-12 animate-in fade-in slide-in-from-top-6 duration-1000">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-gray-100">
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-1">
              <div className="px-3 py-1 bg-[#38b6ff]/10 text-[#38b6ff] text-[10px] font-black uppercase tracking-[0.2em] rounded-full border border-[#38b6ff]/20">
                Practice Management System
              </div>
              <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                <div className="w-2 h-2 rounded-full bg-[#7ed957] animate-pulse"></div>
                System Live • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-gray-900 tracking-tighter leading-none">
              Control <span className="text-[#38b6ff]">Center.</span>
            </h1>
          </div>

          <div className="flex items-center gap-6 bg-white p-4 rounded-3xl shadow-xl shadow-slate-200/40 border border-gray-50 group hover:shadow-2xl transition-all duration-500">
            <div className="text-right">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Doctor ID: {doctor._id.slice(-6).toUpperCase()}</p>
              <p className="text-xl font-black text-gray-900 leading-none">Dr. {doctor.name.split(' ')[0]}</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-[#38b6ff] group-hover:scale-110 transition-transform">
              <Shield className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-16 pb-24">
        {/* 2. PRIMARY ACTION SYSTEM (Stats Cards as Buttons) */}
        <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <div className="flex items-center justify-between mb-8 px-2">
            <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] italic leading-none">Management Insight</h2>
            <div className="flex-1 h-[1px] bg-gray-100 mx-8"></div>
          </div>
          <DashboardStats stats={dashboardData.stats} />
        </div>

        {/* 3. CLINICAL INTELLIGENCE CORE (Analytics Graph) */}
        {dashboardData.stats && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
            <div className="bg-white rounded-[4rem] p-6 md:p-14 shadow-2xl shadow-blue-500/5 border-[8px] border-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-[#3b82f6]/5 via-transparent to-[#10b981]/5 pointer-events-none opacity-40 group-hover:opacity-100 transition-opacity duration-1000"></div>

              <div className="relative z-10 space-y-12">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-blue-50 rounded-full border border-blue-100">
                    <Activity className="w-4 h-4 text-blue-500 animate-pulse" />
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] leading-none">Real-time Performance Analysis</span>
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Practice Intelligence Core</h2>
                  <div className="w-24 h-2 bg-gradient-to-r from-[#38b6ff] via-indigo-500 to-[#7ed957] mx-auto rounded-full"></div>
                </div>

                <div className="min-h-[600px] transform group-hover:scale-[1.01] transition-transform duration-700">
                  <DoctorAnalytics analytics={dashboardData.stats} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. OPERATIONAL FLOW (Listings and Live Feed) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-12 items-start">

          {/* Section Header for Bottom Area */}
          <div className="xl:col-span-12 flex items-center gap-6">
            <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] italic whitespace-nowrap">Operational Queue</h2>
            <div className="flex-1 h-[1px] bg-gray-100"></div>
          </div>

          {/* Live Appointment Stream (8/12) */}
          <div className="xl:col-span-8 space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-500">
            <div className="flex items-center justify-between bg-white p-6 rounded-[2.5rem] border border-gray-50 shadow-sm">
              <h3 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                <div className="w-1.5 h-7 bg-[#38b6ff] rounded-full"></div>
                Live Appointment Stream
              </h3>
              <button
                onClick={() => navigate('/doctor/appointments')}
                className="px-8 py-3 bg-[#0f172a] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-[#38b6ff] transition-all duration-500 shadow-xl shadow-slate-900/10 active:scale-95"
              >
                Full Schedule View
              </button>
            </div>

            <div className="bg-white rounded-[3.5rem] shadow-2xl shadow-slate-200/40 border border-gray-100 overflow-hidden min-h-[400px]">
              <RecentAppointments
                appointments={dashboardData.recentAppointments}
                onRefresh={fetchDashboardData}
                onViewPrescription={setViewingPrescription}
              />
            </div>
          </div>

          {/* Personal Insights & Banner (4/12) */}
          <div className="xl:col-span-4 space-y-10 animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-700">
            <BannerSlider />

            <div className="bg-[#0f172a] rounded-[3.5rem] p-12 text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-[-20%] right-[-20%] w-72 h-72 bg-[#38b6ff]/20 rounded-full blur-[80px] group-hover:bg-[#38b6ff]/30 transition-all duration-1000"></div>
              <div className="relative z-10 space-y-10">
                <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center border border-white/20">
                  <Shield className="w-8 h-8 text-[#38b6ff]" />
                </div>
                <div className="space-y-4">
                  <h3 className="text-3xl font-black tracking-tight uppercase leading-none italic">System<br />Management</h3>
                  <p className="text-gray-400 text-sm font-bold leading-relaxed">Secure practice control interface. Manage your shifts, patient filters, and clinic preferences.</p>
                </div>
                <button
                  onClick={() => navigate('/doctor/settings')}
                  className="w-full py-5 bg-white text-[#0f172a] hover:bg-[#38b6ff] hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-500 shadow-2xl shadow-black/40"
                >
                  Configure OS
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* Report Viewer Modal */}
      {
        viewingPrescription && (
          <PrescriptionView
            isOpen={!!viewingPrescription}
            onClose={() => setViewingPrescription(null)}
            appointment={viewingPrescription}
            doctor={doctor}
          />
        )
      }
    </DoctorDashboardLayout >
  );
};

export default DoctorHome;