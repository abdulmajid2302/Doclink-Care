// In your main routing file (App.js or similar)
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/wellcomepage';
import RoleSelectionPage from './pages/role-Selection';
import PatientDashboard from './pages/PatientDashboard';

import DoctorSignup from './pages/DoctorSignup';
import AdminSignup from './pages/AdminSignup';
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard';
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/role-selection" element={<RoleSelectionPage />} />
         <Route path="/patient" element={<PatientDashboard />} />

        <Route path="/doctor/signup" element={<DoctorSignup />} />
        {/* Admin Routes */}
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;