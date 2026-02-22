import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Activity } from 'lucide-react';
import logo from '../../assets/logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';


const PatientLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });

  const returnTo = location.state?.returnTo || '/patient';
  const doctorId = location.state?.doctorId;

  useEffect(() => {
    const patientData = localStorage.getItem('patientData');
    if (patientData) {
      navigate(returnTo);
    }
  }, [navigate, returnTo]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = { email: '', password: '' };
    let isValid = true;

    if (!formData.email) {
      newErrors.email = 'Email address is required';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
      isValid = false;
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const loadingToast = toast.loading('Authenticating...');

    try {
      const data = await api('/api/patient/login', {
        method: 'POST',
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password
        }),
      });


      localStorage.setItem('token', data.token);
      localStorage.setItem('patientData', JSON.stringify({
        id: data.data?._id || data.data?.id,
        name: data.data?.name,
        email: data.data?.email || formData.email,
        role: 'patient',
        isAuthenticated: true
      }));

      toast.success(`Welcome back, ${data.data?.name || 'Patient'}!`, { id: loadingToast });

      setTimeout(() => {
        navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
      }, 800);

    } catch (error) {
      toast.error(error.message || 'Login failed', { id: loadingToast });

      const field = error.field; // New hint from backend
      if (field === 'password') {
        // Correct email, but wrong password - only red password
        setErrors(prev => ({ ...prev, password: error.message }));
      } else if (field === 'email') {
        // Email not found - show the backend message under both fields
        setErrors({
          email: error.message,
          password: error.message
        });
      } else {
        // Fallback for general errors
        setErrors({ email: 'Invalid credentials', password: 'Invalid credentials' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 dark:bg-blue-900/20 rounded-full blur-[100px] opacity-50 animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-100 dark:bg-purple-900/20 rounded-full blur-[100px] opacity-50 animate-pulse" style={{ animationDelay: '2s' }}></div>



      <div className="max-w-[450px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 shadow-lg mb-6 overflow-hidden">
              <img src={logo} alt="DocLink" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 mb-2 tracking-tight">
              <span className="text-[#38b6ff]">Patient</span> Login
            </h1>
            <p className="text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">Secure Healthcare Gateway</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-slate-500 text-gray-700 dark:text-slate-200 ${errors.email
                    ? 'border-red-400 focus:ring-red-500/10 focus:border-red-400'
                    : 'border-gray-100 dark:border-slate-700 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500'
                    }`}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-red-500 font-bold ml-1 animate-in fade-in slide-in-from-top-1">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex justify-between items-center ml-1">
                <label className="text-sm font-semibold text-gray-700 dark:text-slate-300">Password</label>
                <Link to="/forgot-password" opacity-100 className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">Forgot?</Link>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={`w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-slate-500 text-gray-700 dark:text-slate-200 ${errors.password
                    ? 'border-red-400 focus:ring-red-500/10 focus:border-red-400'
                    : 'border-gray-100 dark:border-slate-700 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-red-500 font-bold ml-1 animate-in fade-in slide-in-from-top-1">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all disabled:opacity-70 disabled:cursor-not-allowed group flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
            >
              {loading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  Sign In <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-10 text-center">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              Don't have an account?{' '}
              <Link to="/patient/signup" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 transition-colors">Create Account</Link>
            </p>
          </div>
        </div>

        {/* Floating Trust Badges */}
        <div className="mt-8 flex justify-center items-center gap-6 text-gray-400 dark:text-slate-500 opacity-60">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Activity className="h-4 w-4" /> HIPAA Compliant
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700"></div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <div className="h-4 w-4 rounded-full border-2 border-gray-400 dark:border-slate-500 flex items-center justify-center">✓</div> 256-bit Encrypted
          </div>
        </div>
      </div >
    </div >
  );
};

export default PatientLogin;

