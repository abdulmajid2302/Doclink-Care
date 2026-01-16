import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const DoctorHome = () => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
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
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/doctor/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (err) {
      // ignore
    }
    localStorage.removeItem('doctorData');
    navigate('/role-selection');
  };

  if (!doctor) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {doctor.name || 'Doctor'}</h1>
            <p className="text-gray-600 text-sm">You are logged in.</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm"
          >
            Logout
          </button>
        </div>

        <div className="space-y-2 text-gray-700 text-sm">
          <p>Email: {doctor.email}</p>
          {doctor.specialization && <p>Specialization: {doctor.specialization}</p>}
          <p className="text-green-600 font-semibold">Status: Approved</p>
        </div>
      </div>
    </div>
  );
};

export default DoctorHome;

