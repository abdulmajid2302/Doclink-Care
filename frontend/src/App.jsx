// In your main routing file (App.js or similar)
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/wellcomepage';
import RoleSelectionPage from './pages/role-Selection';


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/role-selection" element={<RoleSelectionPage />} />
      </Routes>
    </Router>
  );
}

export default App;