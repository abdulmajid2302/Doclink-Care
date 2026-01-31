import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../../utils/api';

const DoctorPending = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const message = location.state?.message || 'Your information has been sent to the admin team for review.';
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Check if doctor is already logged in
  useEffect(() => {
    const doctorData = localStorage.getItem('doctorData');
    if (doctorData) {
      try {
        const data = JSON.parse(doctorData);
        if (data.isApproved && data.verificationStatus === 'approved') {
          navigate('/doctor/home');
          return;
        }
      } catch (err) {
        // Ignore parse errors
      }
    }
  }, [navigate]);

  // Check approval status periodically if email is available
  useEffect(() => {
    if (!email) return;

    const checkApprovalStatus = async () => {
      try {
        setCheckingStatus(true);
        const response = await api(`/api/doctor/check-status?email=${encodeURIComponent(email)}`);

        // Response from api is the data object directly (after json parsing)
        // Adjusting logic: api returns { success: true, data: { ... } } or throws error

        if (response.success && response.data) {
          const data = response.data;

          if (data.isApproved && data.verificationStatus === 'approved') {
            // Doctor is approved - redirect to login
            navigate('/doctor/login', {
              state: {
                message: 'Your account has been approved! Please login to continue.',
                approved: true
              }
            });
            return;
          } else if (data.verificationStatus === 'rejected') {
            // Doctor is rejected - redirect to rejected page
            navigate('/doctor/rejected', {
              state: {
                message: 'Your account has been rejected.',
                rejectionReason: data.rejectionReason
              }
            });
            return;
          }
        }
      } catch (error) {
        console.error('Error checking status:', error);
      } finally {
        setCheckingStatus(false);
      }
    };

    // Check immediately
    checkApprovalStatus();

    // Then check every 10 seconds
    const interval = setInterval(checkApprovalStatus, 10000);

    return () => clearInterval(interval);
  }, [email, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 px-4 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-900 shadow-lg rounded-xl p-8 max-w-lg w-full text-center border border-gray-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-2">
          Request Submitted
        </h1>
        <p className="text-gray-600 dark:text-slate-400 mb-4">
          {message}
        </p>
        <div className="flex items-center justify-center mb-6">
          <div className="w-12 h-12 border-4 border-[#38b6ff] border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-gray-700 dark:text-slate-300">
          We will notify you once your account is approved. {email ? `Status updates will be sent to ${email}.` : ''}
        </p>
        {checkingStatus && (
          <p className="text-xs text-gray-500 dark:text-slate-500 mt-2">
            Checking approval status...
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <button
            onClick={() => navigate('/doctor/login')}
            className="px-6 py-3 bg-[#38b6ff] text-white rounded-lg font-medium hover:bg-[#2ea3e6] transition"
          >
            Check Status / Login
          </button>
          <button
            onClick={() => navigate('/role-selection')}
            className="px-6 py-2 text-gray-600 dark:text-slate-500 hover:text-gray-800 dark:hover:text-slate-300 underline"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoctorPending;

