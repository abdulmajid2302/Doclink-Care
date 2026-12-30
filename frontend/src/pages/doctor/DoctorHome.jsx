import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Calendar, Activity, Languages, ChevronDown } from 'lucide-react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DashboardStats from '../../components/doctor/DashboardStats';
import RecentAppointments from '../../components/doctor/RecentAppointments';
import DoctorAnalytics from '../../components/doctor/DoctorAnalytics';
import TodayCommandCenter from '../../components/doctor/TodayCommandCenter';

import PrescriptionView from '../../components/doctor/PrescriptionView';
import toast from 'react-hot-toast';
import { beginLogoutOnce, showLogoutConfirmToast, showLogoutSuccessToast } from '../../utils/toastMessages';
import api from '../../utils/api';
import { DoctorDashboardSkeleton } from '../../components/patient/SkeletonLoaders';
import { useTranslation } from '../../contexts/TranslationContext';
import { formatDoctorName } from '../../utils/doctorName';

const translations = {
  en: {
    welcome: "Welcome Back,",
    dailyOverview: "Here's your daily practice overview.",
    todaysDate: "Today's Date",
    quickStats: "Quick Stats",
    analytics: "Analytics",
    recentAppointments: "Recent Appointments",
    viewAll: "View All",
    myProfile: "My Profile",
    profileDesc: "Ensure your profile details are up to date to help patients find you.",
    manageProfile: "Manage Profile",
    logoutConfirm: "Do you really want to logout,",
    cancel: "Cancel",
    logout: "Logout",
    dr: "Dr.",
    language: "Language"
  },
  ur: {
    welcome: "خوش آمدید،",
    dailyOverview: "یہ آپ کی روزانہ کی پریکٹس کا جائزہ ہے۔",
    todaysDate: "آج کی تاریخ",
    quickStats: "فوری اعداد و شمار",
    analytics: "تجزیہ",
    recentAppointments: "حالیہ ملاقاتیں",
    viewAll: "تمام دیکھیں",
    myProfile: "میرا پروفائل",
    profileDesc: "مریضوں کو آپ تک پہنچنے میں مدد کے لیے اپنے پروفائل کی معلومات کو اپ ٹو ڈیٹ رکھیں۔",
    manageProfile: "پروفائل کا انتظام کریں",
    logoutConfirm: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں،",
    cancel: "منسوخ کریں",
    logout: "لاگ آؤٹ",
    dr: "ڈاکٹر",
    language: "زبان"
  },
  sd: {
    welcome: "ڀلي ڪري آيا،",
    dailyOverview: "هي توهان جي روزاني پريڪٽس جو جائزو آهي.",
    todaysDate: "اڄ جي تاريخ",
    quickStats: "فوري انگ اکر",
    analytics: "تجزيو",
    recentAppointments: "تازو ملاقاتون",
    viewAll: "سڀ ڏسو",
    myProfile: "منهنجو پروفائل",
    profileDesc: "مريضن کي توهان کي ڳولڻ ۾ مدد لاء پنهنجي پروفائل جي تفصيلن کي اپڊيٽ رکو.",
    manageProfile: "پروفائل جو انتظام ڪريو",
    logoutConfirm: "ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا،",
    cancel: "رد ڪريو",
    logout: "لاگ آئوٽ",
    dr: "ڊاڪٽر",
    language: "ٻولي"
  }
};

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
  const { language, setLanguage } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];
  const isLocal = language === 'ur' || language === 'sd';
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
    showLogoutConfirmToast((toastItem) => (
      <div className="flex flex-col gap-3 p-1">
        <p className="font-semibold text-gray-800 text-sm">
          {t.logoutConfirm} <span className="text-blue-600 font-black text-left">{formatDoctorName(doctor?.name) || 'Doctor'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(toastItem.id)}
            className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
          >
            {t.cancel}
          </button>
          <button
            onClick={() => {
              toast.dismiss(toastItem.id);
              performLogout();
            }}
            className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest active:scale-95"
          >
            {t.logout}
          </button>
        </div>
      </div>
    ));
  };

  const performLogout = async () => {
    if (!beginLogoutOnce()) return;
    try {
      await api('/api/doctor/logout', { method: 'POST' });
    } catch (err) {
      // ignore error
      console.log('Logout API call failed, continuing with local logout');
    }
    localStorage.removeItem('doctorData');
    localStorage.removeItem('token');
    showLogoutSuccessToast('Logged out successfully');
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
    } else if (page === 'clinicDesk') {
      navigate('/doctor/clinic-desk', { replace: false });
    } else if (page === 'reviews') {
      navigate('/doctor/reviews', { replace: false });
    } else if (page === 'chats') {
      navigate('/doctor/chats', { replace: false });
    } else if (page === 'emergency') {
      navigate('/doctor/emergency', { replace: false });
    } else if (page === 'questions') {
      navigate('/doctor/questions', { replace: false });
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
      <div className={`space-y-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700 ${isLocal ? 'local-font' : ''}`}>

        {/* 1. HEADER SECTION */}
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 ${isLocal ? 'flex-row-reverse' : ''}`}>
          <div className={`space-y-2 ${isLocal ? 'text-right' : 'text-left'}`}>
            <h1 className={`text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight transition-colors duration-300 flex items-center gap-2 ${isLocal ? 'flex-row-reverse' : ''}`} dir={isLocal ? 'rtl' : 'ltr'}>
              <span>{t.welcome}</span>
              <span className="text-[#38b6ff]">{formatDoctorName(doctor.name).split(' ').slice(0, 2).join(' ')}</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-lg min-h-[1.75rem]">{t.dailyOverview}</p>
          </div>

          <div className={`flex items-center gap-4 ${isLocal ? 'flex-row-reverse' : ''}`}>
            {/* Date Card */}
            <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-3 px-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
              <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-[#38b6ff]">
                <Calendar className="w-5 h-5" />
              </div>
              <div className={isLocal ? 'text-right' : 'text-left'}>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wide">{t.todaysDate}</p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{new Date().toLocaleDateString(activeLang === 'en' ? 'en-US' : (activeLang === 'ur' ? 'ur-PK' : 'sd-PK'), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>

            {/* Language Card with Dropdown */}
            <div className="relative group">
              <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-3 px-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all duration-300 hover:border-[#38b6ff]/30 hover:shadow-md cursor-pointer">
                <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-[#38b6ff]">
                  <Languages className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wide">{t.language}</p>
                  <select
                    value={activeLang}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-transparent text-sm font-bold text-slate-900 dark:text-slate-100 outline-none cursor-pointer appearance-none pr-6"
                  >
                    <option value="en" className="dark:bg-slate-900">ENGLISH (EN)</option>
                    <option value="ur" className="dark:bg-slate-900">URDU (اردو)</option>
                    <option value="sd" className="dark:bg-slate-900">SINDHI (سنڌي)</option>
                  </select>
                </div>
                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. TODAY: queue, requests, schedule, inbox */}
        <TodayCommandCenter language={activeLang} isLocal={isLocal} onChanged={fetchDashboardData} />

        {/* 2. STATS OVERVIEW */}
        <div className={`space-y-6 ${isLocal ? 'text-right' : 'text-left'}`}>
          <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">{t.quickStats}</h2>
          <DashboardStats stats={dashboardData.stats} language={language} isLocal={isLocal} />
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
                    <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">{t.analytics}</h3>
                  </div>
                </div>
                <div className="min-h-[400px]">
                  <DoctorAnalytics analytics={dashboardData.stats} language={language} isLocal={isLocal} />
                </div>
              </div>
            )}

            {/* Appointments List */}
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-slate-100 dark:border-slate-800 transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">{t.recentAppointments}</h3>
                <button
                  onClick={() => navigate('/doctor/appointments')}
                  className="text-sm font-bold text-[#38b6ff] hover:text-blue-600 transition-colors"
                >
                  {t.viewAll}
                </button>
              </div>
              <RecentAppointments
                appointments={dashboardData.recentAppointments}
                onRefresh={fetchDashboardData}
                onViewPrescription={setViewingPrescription}
                doctor={doctor}
                language={language}
                isLocal={isLocal}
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
                <div className={`${isLocal ? 'text-right' : 'text-left'}`}>
                  <h3 className="text-2xl font-black mb-2">{t.myProfile}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{t.profileDesc}</p>
                </div>
                <button
                  onClick={() => navigate('/doctor/profile')}
                  className="w-full py-4 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-[#38b6ff] hover:text-white transition-all shadow-lg active:scale-95"
                >
                  {t.manageProfile}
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