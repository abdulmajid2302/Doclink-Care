import { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Activity, ShieldCheck } from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import logo from "../../assets/logo.png";


const DoctorLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [successMessage, setSuccessMessage] = useState('');

  // Use location state if redirected from pending
  useEffect(() => {
    if (location.state?.approved) {
      setSuccessMessage(location.state.message || 'Your account has been approved! Please login to continue.');
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Check for session storage errors (e.g., from deleted account auto-logout)
  useEffect(() => {
    const errorMsg = sessionStorage.getItem('authError');
    if (errorMsg) {
      toast.error(errorMsg, { duration: 6000 });
      sessionStorage.removeItem('authError');
    }
  }, []);

  // If already logged in, skip login page
  useEffect(() => {
    const doctorData = localStorage.getItem('doctorData');
    if (doctorData) {
      navigate('/doctor/home');
    }
  }, [navigate]);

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
      newErrors.email = 'Professional email is required';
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
    setErrors({ email: '', password: '' });

    if (!validateForm()) return;

    setLoading(true);
    const loadingToast = toast.loading('Authenticating...');

    try {
      const data = await api('/api/doctor/login', {
        method: 'POST',
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password
        })
      });

      // Success response - doctor is approved
      if (data.success && data.data) {
        const doctorData = data.data;

        if (doctorData.isApproved === true || doctorData.verificationStatus === 'approved') {
          // Use global login helper to sync state immediately
          login(data, 'doctor');

          toast.success(`Welcome back, Dr. ${doctorData.name}!`, { id: loadingToast });

          setTimeout(() => {
            navigate('/doctor/home');
          }, 100);
        } else {
          toast.dismiss(loadingToast);
          navigate('/doctor/pending', {
            state: {
              message: 'Your account is still pending approval. Please wait for admin verification.',
              email: doctorData.email
            }
          });
        }
      } else {
        toast.error(data.message || 'Login failed', { id: loadingToast });
        setErrors({ email: 'Invalid credentials', password: 'Invalid credentials' });
      }
    } catch (err) {
      const data = err.data;
      if (data) {
        if (data.verificationStatus === 'rejected') {
          toast.dismiss(loadingToast);
          navigate('/doctor/rejected', {
            state: {
              message: data.message,
              rejectionReason: data.rejectionReason
            }
          });
          return;
        } else if (data.verificationStatus === 'pending') {
          toast.dismiss(loadingToast);
          navigate('/doctor/pending', {
            state: {
              message: data.message || 'Your account is pending admin approval.',
              email: formData.email
            }
          });
          return;
        }
      }
      toast.error(err.message || 'Login failed', { id: loadingToast });

      const field = err.field; // New hint from backend
      if (field === 'password') {
        // Correct email, but wrong password - only red password
        setErrors(prev => ({ ...prev, password: err.message }));
      } else if (field === 'email') {
        // Email not found - red both fields
        setErrors({
          email: 'Invalid email',
          password: 'Check your credentials'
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
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-slate-900/5 dark:bg-slate-800/10 rounded-full blur-[100px] opacity-50 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-50 dark:bg-blue-900/10 rounded-full blur-[100px] opacity-50 pointer-events-none" style={{ animationDelay: '2s' }}></div>




      <div className="max-w-[450px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white dark:bg-slate-800 shadow-xl mb-6 overflow-hidden p-1 border border-gray-50 dark:border-slate-700">
              <img src={logo} alt="DocLink" className="w-full h-full object-cover rounded-[1.8rem]" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-[#7ed957] mb-1">
              Doc<span className="text-[#38b6ff]">Link</span>
            </h1>
            <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-[0.2em] drop-shadow-sm">Medical Professional Portal</p>
          </div>

          {successMessage && (
            <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 px-4 py-3 rounded-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Professional Email</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="doctor@example.com"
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
                <Link to="/doctor/forgot-password" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">Forgot Password?</Link>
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
              className="w-full relative group overflow-hidden bg-[#0f172a] hover:shadow-2xl hover:shadow-blue-500/10 text-white font-black py-4 rounded-2xl transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-xs border border-white/10"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#38b6ff] to-[#2a9bdb] opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[length:200%_100%] group-hover:animate-gradient-x"></div>
              <span className="relative flex items-center justify-center gap-2 group-hover:text-white transition-colors">
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    Enter Clinical Portal <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Footer */}
          <div className="mt-10 text-center">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              Don't have an account?{' '}
              <Link to="/doctor/signup" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 transition-colors">Register Here</Link>
            </p>
          </div>
        </div>

        {/* Floating Trust Badges */}
        <div className="mt-8 flex justify-center items-center gap-6 text-gray-400 dark:text-slate-500 opacity-60">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" /> PMDC Verified
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700"></div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Activity className="h-4 w-4" /> Professional Data Protection
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;
