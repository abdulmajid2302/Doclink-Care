import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Loading component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
  </div>
);

// Lazy Loaded Components
const WelcomePage = lazy(() => import('./pages/wellcomepage'));
const RoleSelectionPage = lazy(() => import('./pages/role-Selection'));
const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard'));
const PatientSignup = lazy(() => import('./pages/patient/PatientSignup'));
const PatientLogin = lazy(() => import('./pages/patient/PatientLogin'));
const ForgotPassword = lazy(() => import('./pages/patient/ForgotPassword'));

const DoctorSignup = lazy(() => import('./pages/doctor/DoctorSignup'));
const DoctorLogin = lazy(() => import('./pages/doctor/DoctorLogin'));
const DoctorHome = lazy(() => import('./pages/doctor/DoctorHome'));
const DoctorAppointments = lazy(() => import('./pages/doctor/DoctorAppointments'));
const DoctorPatients = lazy(() => import('./pages/doctor/DoctorPatients'));
const DoctorPending = lazy(() => import('./pages/doctor/DoctorPending'));
const DoctorRejected = lazy(() => import('./pages/doctor/DoctorRejected'));
const DoctorProfile = lazy(() => import('./pages/doctor/DoctorProfile'));
const DoctorSettings = lazy(() => import('./pages/doctor/DoctorSettings'));
const ProfileSettings = lazy(() => import('./pages/doctor/ProfileSettings'));
const DoctorForgotPassword = lazy(() => import('./pages/doctor/DoctorForgotPassword'));

const AdminSignup = lazy(() => import('./pages/admin/AdminSignup'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDoctors = lazy(() => import('./pages/admin/AdminDoctors'));
const AdminPatients = lazy(() => import('./pages/admin/AdminPatients'));

const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService'));
const HelpCenter = lazy(() => import('./pages/legal/HelpCenter'));

function App() {
  return (
    <Router>
      <Toaster position="top-right" reverseOrder={false} />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/role-selection" element={<RoleSelectionPage />} />
          <Route path="/patient" element={<PatientDashboard />} />
          <Route path="/patient/signup" element={<PatientSignup />} />
          <Route path="/patient/login" element={<PatientLogin />} />
          <Route path="/patient/forgot-password" element={<ForgotPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/admin/doctors" element={<AdminDoctors />} />
          <Route path="/admin/patients" element={<AdminPatients />} />

          <Route path="/doctor/signup" element={<DoctorSignup />} />
          <Route path="/doctor/login" element={<DoctorLogin />} />
          <Route path="/doctor/home" element={<DoctorHome />} />
          <Route path="/doctor/appointments" element={<DoctorAppointments />} />
          <Route path="/doctor/patients" element={<DoctorPatients />} />
          <Route path="/doctor/pending" element={<DoctorPending />} />
          <Route path="/doctor/rejected" element={<DoctorRejected />} />
          <Route path="/doctor/profile" element={<DoctorProfile />} />
          <Route path="/doctor/settings" element={<DoctorSettings />} />
          <Route path="/doctor/profile-settings" element={<ProfileSettings />} />
          <Route path="/doctor/forgot-password" element={<DoctorForgotPassword />} />

          <Route path="/admin/signup" element={<AdminSignup />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />

          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/help-center" element={<HelpCenter />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;