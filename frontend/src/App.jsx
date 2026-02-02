// In your main routing file (App.js or similar)
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/wellcomepage';
import RoleSelectionPage from './pages/role-Selection';
import PatientDashboard from './pages/patient/PatientDashboard';

import DoctorSignup from './pages/doctor/DoctorSignup';
import DoctorLogin from './pages/doctor/DoctorLogin';
import DoctorHome from './pages/doctor/DoctorHome';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorPatients from './pages/doctor/DoctorPatients';
import AdminSignup from './pages/admin/AdminSignup';
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard';
import DoctorPending from './pages/doctor/DoctorPending';
import DoctorRejected from './pages/doctor/DoctorRejected';
import DoctorProfile from './pages/doctor/DoctorProfile';
import DoctorSettings from './pages/doctor/DoctorSettings';
import ProfileSettings from './pages/doctor/ProfileSettings';
import DoctorForgotPassword from './pages/doctor/DoctorForgotPassword';
import PatientSignup from './pages/patient/PatientSignup';
import PatientLogin from './pages/patient/PatientLogin';
import ForgotPassword from './pages/patient/ForgotPassword';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminPatients from './pages/admin/AdminPatients';
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import TermsOfService from './pages/legal/TermsOfService';
import HelpCenter from './pages/legal/HelpCenter';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <Router>
      <Toaster position="top-right" reverseOrder={false} />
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
        {/* Admin Routes */}
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        {/* Legal Routes */}
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/help-center" element={<HelpCenter />} />
      </Routes>
    </Router>
  );
}

export default App;