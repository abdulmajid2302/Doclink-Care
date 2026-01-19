import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/api';

const DoctorLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // If already logged in, skip login page
  useEffect(() => {
    const doctorData = localStorage.getItem('doctorData');
    if (doctorData) {
      navigate('/doctor/home');
    }
  }, [navigate]);

  // Check if coming from pending page with approval message
  useEffect(() => {
    if (location.state?.approved) {
      setSuccessMessage(location.state.message || 'Your account has been approved! Please login to continue.');
      // Clear the state to prevent showing message on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await api('/api/doctor/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      // Success response - doctor is approved
      if (data.success && data.data) {
        const doctorData = data.data;

        if (doctorData.isApproved === true || doctorData.verificationStatus === 'approved') {
          // Save doctor info locally
          localStorage.setItem('doctorData', JSON.stringify(doctorData));
          navigate('/doctor/home');
        } else {
          // Fallback: if somehow not approved, redirect to pending
          console.warn('Doctor login successful but not approved:', doctorData);
          navigate('/doctor/pending', {
            state: {
              message: 'Your account is still pending approval. Please wait for admin verification.',
              email: doctorData.email
            }
          });
        }
      } else {
        console.error('Unexpected login response:', data);
        setError(data.message || 'Login failed. Please try again.');
      }
    } catch (err) {
      const data = err.data;
      if (data) {
        if (data.verificationStatus === 'rejected') {
          navigate('/doctor/rejected', {
            state: {
              message: data.message,
              rejectionReason: data.rejectionReason
            }
          });
          return;
        } else if (data.verificationStatus === 'pending') {
          navigate('/doctor/pending', {
            state: {
              message: data.message || 'Your account is pending admin approval. Please wait for verification.',
              email: email
            }
          });
          return;
        }
      }
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white shadow-md rounded-xl p-8 w-full max-w-md border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Doctor Login</h1>
        <p className="text-gray-600 mb-6">Access your account</p>

        {successMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded">
            {successMessage}
          </div>
        )}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300"
              placeholder="doctor@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300"
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#38b6ff] text-white rounded-lg font-semibold disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => navigate('/doctor/forgot-password')}
              className="text-sm text-gray-500 hover:text-[#38b6ff] font-medium"
            >
              Forgot password?
            </button>
          </div>
        </form>

        <div className="mt-4 text-sm text-center text-gray-600">
          New doctor?{' '}
          <button
            type="button"
            onClick={() => navigate('/doctor/signup')}
            className="text-[#38b6ff] hover:underline"
          >
            Sign up
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;

