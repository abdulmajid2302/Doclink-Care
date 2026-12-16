import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './components/common/ProtectedRoute';
import logo from './assets/logo.png';
import { ADMIN_PATH } from "./utils/config";

// Standard Imports for sensitive routes to prevent chunk loading issues
import DoctorLogin from './pages/doctor/DoctorLogin';

// Loading component
const PageLoader = () => (
  <div className="flex flex-col items-center justify-center min-h-screen bg-[#f8fafc] dark:bg-slate-950 transition-colors duration-500">
    <div className="relative">
      <div className="w-24 h-24 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800 animate-pulse">
        <img src={logo} alt="DocLink — find doctors and book appointments in Pakistan" width={56} height={56} loading="eager" fetchPriority="high" decoding="async" className="w-14 h-14 rounded-xl object-cover" />
      </div>
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1">
        <div className="w-1.5 h-1.5 bg-[#38b6ff] rounded-full animate-bounce"></div>
        <div className="w-1.5 h-1.5 bg-[#7ed957] rounded-full animate-bounce [animation-delay:0.2s]"></div>
        <div className="w-1.5 h-1.5 bg-[#38b6ff] rounded-full animate-bounce [animation-delay:0.4s]"></div>
      </div>
    </div>
  </div>
);
// Lazy Loaded Components
const PatientShell = lazy(() => import('./components/patient/PatientShell'));
const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard'));
const PatientSignup = lazy(() => import('./pages/patient/PatientSignup'));
const PatientLogin = lazy(() => import('./pages/patient/PatientLogin'));
const ForgotPassword = lazy(() => import('./pages/patient/ForgotPassword'));
const PatientChatPage = lazy(() => import('./pages/patient/PatientChatPage'));
const PatientAskDoctorsPage = lazy(() => import('./pages/patient/PatientAskDoctorsPage'));

const DoctorSignup = lazy(() => import('./pages/doctor/DoctorSignup'));
const DoctorHome = lazy(() => import('./pages/doctor/DoctorHome'));
const DoctorAppointments = lazy(() => import('./pages/doctor/DoctorAppointments'));
const DoctorPatients = lazy(() => import('./pages/doctor/DoctorPatients'));
const DoctorPending = lazy(() => import('./pages/doctor/DoctorPending'));
const DoctorRejected = lazy(() => import('./pages/doctor/DoctorRejected'));
const DoctorProfile = lazy(() => import('./pages/doctor/DoctorProfile'));
const DoctorSettings = lazy(() => import('./pages/doctor/DoctorSettings'));
const ProfileSettings = lazy(() => import('./pages/doctor/ProfileSettings'));
const ManageClinics = lazy(() => import('./pages/doctor/ManageClinics'));
const DoctorForgotPassword = lazy(() => import('./pages/doctor/DoctorForgotPassword'));
const DoctorClinicDesk = lazy(() => import('./pages/doctor/DoctorClinicDesk'));
const DoctorReviews = lazy(() => import('./pages/doctor/DoctorReviews'));
const DoctorChats = lazy(() => import('./pages/doctor/DoctorChats'));
const DoctorEmergency = lazy(() => import('./pages/doctor/DoctorEmergency'));
const DoctorQuestions = lazy(() => import('./pages/doctor/DoctorQuestions'));
const DoctorQueue = lazy(() => import('./pages/doctor/DoctorQueue'));
const DoctorInbox = lazy(() => import('./pages/doctor/DoctorInbox'));
const DoctorTasks = lazy(() => import('./pages/doctor/DoctorTasks'));
const DoctorMemory = lazy(() => import('./pages/doctor/DoctorMemory'));
import AssistantLogin from './pages/assistant/AssistantLogin';
import AssistantForgotPassword from './pages/assistant/AssistantForgotPassword';
const AssistantDashboardLayout = lazy(() => import('./components/assistant/AssistantDashboardLayout'));
const AssistantHome = lazy(() => import('./pages/assistant/AssistantHome'));
const AssistantQueue = lazy(() => import('./pages/assistant/AssistantQueue'));
const AssistantAppointments = lazy(() => import('./pages/assistant/AssistantAppointments'));
const AssistantSlotDesk = lazy(() => import('./pages/assistant/AssistantSlotDesk'));
const AssistantWalkIn = lazy(() => import('./pages/assistant/AssistantWalkIn'));
const AssistantPatients = lazy(() => import('./pages/assistant/AssistantPatients'));
const AssistantTasks = lazy(() => import('./pages/assistant/AssistantTasks'));
const AssistantSettings = lazy(() => import('./pages/assistant/AssistantSettings'));

const AdminSignup = lazy(() => import('./pages/admin/AdminSignup'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDoctors = lazy(() => import('./pages/admin/AdminDoctors'));
const AdminPatients = lazy(() => import('./pages/admin/AdminPatients'));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics'));
const AdminBroadcast = lazy(() => import('./pages/admin/AdminBroadcast'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));
const AdminSecurity = lazy(() => import('./pages/admin/AdminSecurity'));

const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService'));
const HelpCenter = lazy(() => import('./pages/legal/HelpCenter'));

import DeferredGlobalAssistants from './components/common/DeferredGlobalAssistants';

import ScrollToTop from './components/common/ScrollToTop';
import IdleSessionGuard from './components/common/IdleSessionGuard';
import { DeviceVerificationHost } from './components/common/DeviceVerification';
import PWAInstallPrompt from './components/common/PWAInstallPrompt';
import UrlNormalizer from './components/common/UrlNormalizer';
import SmartRedirect from './components/common/SmartRedirect';
import { Sparkles, HelpCircle } from 'lucide-react';

function AppContent() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const handleChange = (event) => setIsMobile(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <>
      <ScrollToTop />
      <UrlNormalizer />
      <IdleSessionGuard />
      <DeviceVerificationHost />
      <PWAInstallPrompt />
      <Toaster
        position={isMobile ? 'top-center' : 'top-right'}
        containerStyle={{
          zIndex: 100001,
          ...(isMobile ? { left: 12, right: 12, top: 12 } : {}),
        }}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#ffffff',
            color: '#1e293b',
            padding: '10px 16px',
            borderRadius: '1rem',
            fontSize: '11px',
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
            border: '1px solid #f1f5f9',
            opacity: 1,
            minWidth: 'auto',
            maxWidth: isMobile ? '100%' : '420px',
          },
          success: {
            style: {
              borderLeft: '4px solid #7ed957',
            },
          },
          error: {
            style: {
              borderLeft: '4px solid #ff4b4b',
            },
          },
        }}
      />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public /admin is a decoy — real admin UI lives at ADMIN_PATH only */}
          <Route path="/admin/*" element={<Navigate to="/patient" replace />} />
          <Route path="/" element={<Navigate to="/patient" replace />} />
          <Route path="/welcome" element={<Navigate to="/patient" replace />} />
          <Route path="/role-selection" element={<Navigate to="/patient" replace />} />

          {/* Patient Routes — everything lives inside the PatientShell app layout */}
          <Route path="/patient" element={<PatientShell />}>
            <Route index element={<PatientDashboard />} />
            <Route
              path="chat"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="ask"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientAskDoctorsPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="/patient/signup" element={<PatientSignup />} />
          {/* Direct link to "My Appointments" (same as the app's /patient/appointments). */}
          <Route path="/patient/appointments" element={<Navigate to="/patient#appointments" replace />} />
          <Route path="/patient/login" element={<PatientLogin />} />
          <Route path="/patient/forgot-password" element={<ForgotPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Doctor Routes */}
          <Route path="/doctor/signup" element={<DoctorSignup />} />
          <Route path="/doctor/login" element={<DoctorLogin />} />
          <Route path="/doctor/home" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorHome /></ProtectedRoute>} />
          <Route path="/doctor/appointments" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAppointments /></ProtectedRoute>} />
          <Route path="/doctor/patients" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPatients /></ProtectedRoute>} />
          <Route path="/doctor/pending" element={<DoctorPending />} />
          <Route path="/doctor/rejected" element={<DoctorRejected />} />
          <Route path="/doctor/profile" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorProfile /></ProtectedRoute>} />
          <Route path="/doctor/settings" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorSettings /></ProtectedRoute>} />
          <Route path="/doctor/profile-settings" element={<ProtectedRoute allowedRoles={['doctor']}><ProfileSettings /></ProtectedRoute>} />
          <Route path="/doctor/clinics" element={<ProtectedRoute allowedRoles={['doctor']}><ManageClinics /></ProtectedRoute>} />
          <Route path="/doctor/clinic-desk" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorClinicDesk /></ProtectedRoute>} />
          <Route path="/doctor/reviews" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorReviews /></ProtectedRoute>} />
          <Route path="/doctor/chats" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorChats /></ProtectedRoute>} />
          <Route path="/doctor/emergency" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorEmergency /></ProtectedRoute>} />
          <Route path="/doctor/questions" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorQuestions /></ProtectedRoute>} />
          <Route path="/doctor/queue" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorQueue /></ProtectedRoute>} />
          <Route path="/doctor/inbox" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorInbox /></ProtectedRoute>} />
          <Route path="/doctor/tasks" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorTasks /></ProtectedRoute>} />
          <Route path="/doctor/memory" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorMemory /></ProtectedRoute>} />
          <Route path="/doctor/forgot-password" element={<DoctorForgotPassword />} />

          {/* Assistant / Clinic Desk Routes */}
          <Route path="/assistant/login" element={<AssistantLogin />} />
          <Route path="/assistant/forgot-password" element={<AssistantForgotPassword />} />
          <Route path="/assistant/dashboard" element={<Navigate to="/assistant/home" replace />} />
          <Route path="/assistant/register" element={<Navigate to="/assistant/walk-in" replace />} />
          <Route
            path="/assistant"
            element={
              <ProtectedRoute allowedRoles={['assistant']}>
                <AssistantDashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="home" replace />} />
            <Route path="home" element={<AssistantHome />} />
            <Route path="queue" element={<AssistantQueue />} />
            <Route path="walk-in" element={<AssistantWalkIn />} />
            <Route path="slots" element={<AssistantSlotDesk />} />
            <Route path="appointments" element={<AssistantAppointments />} />
            <Route path="patients" element={<AssistantPatients />} />
            <Route path="tasks" element={<AssistantTasks />} />
            <Route path="settings" element={<AssistantSettings />} />
          </Route>

          {/* Admin Routes — obscure path (default /master-panel). Keep explicit paths so SW/env glitches can't 404. */}
          <Route path="/master-panel/signup" element={<AdminSignup />} />
          <Route path="/master-panel/login" element={<AdminLogin />} />
          <Route path="/master-panel/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/master-panel/doctors" element={<ProtectedRoute allowedRoles={['admin']}><AdminDoctors /></ProtectedRoute>} />
          <Route path="/master-panel/patients" element={<ProtectedRoute allowedRoles={['admin']}><AdminPatients /></ProtectedRoute>} />
          <Route path="/master-panel/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
          <Route path="/master-panel/broadcast" element={<ProtectedRoute allowedRoles={['admin']}><AdminBroadcast /></ProtectedRoute>} />
          <Route path="/master-panel/reviews" element={<ProtectedRoute allowedRoles={['admin']}><AdminReviews /></ProtectedRoute>} />
          <Route path="/master-panel/security" element={<ProtectedRoute allowedRoles={['admin']}><AdminSecurity /></ProtectedRoute>} />
          {ADMIN_PATH !== '/master-panel' && (
            <>
              <Route path={`${ADMIN_PATH}/signup`} element={<AdminSignup />} />
              <Route path={`${ADMIN_PATH}/login`} element={<AdminLogin />} />
              <Route path={`${ADMIN_PATH}/dashboard`} element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/doctors`} element={<ProtectedRoute allowedRoles={['admin']}><AdminDoctors /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/patients`} element={<ProtectedRoute allowedRoles={['admin']}><AdminPatients /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/analytics`} element={<ProtectedRoute allowedRoles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/broadcast`} element={<ProtectedRoute allowedRoles={['admin']}><AdminBroadcast /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/reviews`} element={<ProtectedRoute allowedRoles={['admin']}><AdminReviews /></ProtectedRoute>} />
              <Route path={`${ADMIN_PATH}/security`} element={<ProtectedRoute allowedRoles={['admin']}><AdminSecurity /></ProtectedRoute>} />
            </>
          )}

          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/help-center" element={<HelpCenter />} />

          {/* Catch-all: correct mistaken URLs instead of showing 404 */}
          <Route path="*" element={<SmartRedirect />} />
        </Routes>
        <DeferredGlobalAssistants />
      </Suspense>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;