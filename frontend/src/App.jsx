// In your main routing file (App.js or similar)
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/wellcomepage';
import RoleSelectionPage from './pages/role-Selection';
import PatientDashboard from './pages/PatientDashboard';

import DoctorSignup from './pages/DoctorSignup';
import DoctorLogin from './pages/DoctorLogin';
import DoctorHome from './pages/DoctorHome';
import AdminSignup from './pages/AdminSignup';
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard';
import DoctorPending from './pages/DoctorPending';
import DoctorRejected from './pages/DoctorRejected';
import PatientSignup from './pages/PatientSignup';
import PatientLogin from './pages/PatientLogin';
import AdminDoctors from './pages/AdminDoctors';
import AdminPatients from './pages/AdminPatients';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/role-selection" element={<RoleSelectionPage />} />
        <Route path="/patient" element={<PatientDashboard />} />
        <Route path="/patient/signup" element={<PatientSignup />} />
        <Route path="/patient/login" element={<PatientLogin />} />
        <Route path="/admin/doctors" element={<AdminDoctors />} />
        <Route path="/admin/patients" element={<AdminPatients />} />

        <Route path="/doctor/signup" element={<DoctorSignup />} />
        <Route path="/doctor/login" element={<DoctorLogin />} />
        <Route path="/doctor/home" element={<DoctorHome />} />
        <Route path="/doctor/pending" element={<DoctorPending />} />
        <Route path="/doctor/rejected" element={<DoctorRejected />} />
        {/* Admin Routes */}
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;