import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Smartphone, ShieldCheck, ChevronLeft } from 'lucide-react';
import logo from "../../assets/logo.png";
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import GoogleSignInButton from '../../components/patient/GoogleSignInButton';
import { useAuth } from '../../contexts/AuthContext';
import { sendPhoneOtp, confirmPhoneOtp, getPhoneAuthErrorMessage } from '../../utils/firebasePhone';


const PatientLogin = () => {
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

  // Phone OTP login (Firebase Phone Auth)
  const [authMode, setAuthMode] = useState('email'); // 'email' | 'phone'
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState(null);
  const [otpLoading, setOtpLoading] = useState(false);
  // Guards against duplicate SMS sends (double-click race + impatient resends)
  const otpSendingRef = useRef(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const returnTo = location.state?.returnTo || '/patient';
  const doctorId = location.state?.doctorId;

  // Show deletion/auth error message if redirected here by api.js
  useEffect(() => {
    const authError = sessionStorage.getItem('authError');
    if (authError) {
      sessionStorage.removeItem('authError');
      toast.error(getErrorMessage(authError, 'Your session has expired. Please sign in again.'), { duration: 6000, icon: '🚫' });
    }
  }, []);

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

      login(data, 'patient');

      toast.success(`Welcome back, ${data.data?.name || 'Patient'}!`, { id: loadingToast });
      setTimeout(() => {
        navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
      }, 800);

    } catch (error) {
      toast.error(getErrorMessage(error, 'Sign-in failed. Please check your email and password.'), { id: loadingToast });
      const field = error.field;
      if (field === 'password') {
        setErrors(prev => ({ ...prev, password: error.message }));
      } else if (field === 'email') {
        setErrors({ email: error.message, password: error.message });
      } else {
        setErrors({ email: 'Invalid credentials', password: 'Invalid credentials' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    // Ref-based guard: state updates are async, so a fast double-click can
    // pass the `otpLoading` check twice and send two SMS. The ref flips
    // synchronously, so the second click is always ignored.
    if (otpSendingRef.current || resendCooldown > 0) return;
    otpSendingRef.current = true;
    setOtpLoading(true);
    const loadingToast = toast.loading('Sending SMS code...');
    try {
      const confirmation = await sendPhoneOtp(phone);
      setOtpConfirmation(confirmation);
      setOtpCode('');
      setResendCooldown(60); // block resends for 60s — SMS can take a minute to arrive
      toast.success('Code sent! Check your SMS messages.', { id: loadingToast });
    } catch (err) {
      toast.error(getPhoneAuthErrorMessage(err), { id: loadingToast });
    } finally {
      otpSendingRef.current = false;
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otpCode.trim().length < 6) {
      toast.error('Enter the 6-digit code from the SMS');
      return;
    }
    setOtpLoading(true);
    const loadingToast = toast.loading('Verifying code...');
    try {
      const idToken = await confirmPhoneOtp(otpConfirmation, otpCode);
      const data = await api('/api/patient/phone-login', {
        method: 'POST',
        body: JSON.stringify({ idToken })
      });
      login(data, 'patient');
      toast.success(`Welcome back, ${data.data?.name || 'Patient'}!`, { id: loadingToast });
      setTimeout(() => {
        navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
      }, 800);
    } catch (err) {
      // Firebase errors have a code; backend errors come from api()
      const message = err?.code ? getPhoneAuthErrorMessage(err) : getErrorMessage(err, 'Phone sign-in failed. Please try again.');
      toast.error(message, { id: loadingToast });
      if (err?.code === 'auth/code-expired') {
        setOtpConfirmation(null);
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setOtpConfirmation(null);
    setOtpCode('');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 dark:bg-blue-900/20 rounded-full blur-[100px] opacity-50 animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-100 dark:bg-purple-900/20 rounded-full blur-[100px] opacity-50 animate-pulse" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-[450px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 shadow-lg mb-6 overflow-hidden">
              <img src={logo} alt="DocLink" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 mb-2 tracking-tight">
              <span className="text-[#38b6ff]">Patient</span> Login
            </h1>
            <p className="text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">Secure Healthcare Gateway</p>
          </div>

          {authMode === 'email' ? (
          <>
          <form onSubmit={handleSubmit} className="space-y-5">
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
                  className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all text-gray-700 dark:text-slate-200 ${errors.email
                    ? 'border-red-400 focus:ring-red-500/10 focus:border-red-400'
                    : 'border-gray-100 dark:border-slate-700 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500'
                    }`}
                />
              </div>
              {errors.email && <p className="text-[11px] text-red-500 font-bold ml-1">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center ml-1">
                <label className="text-sm font-semibold text-gray-700 dark:text-slate-300">Password</label>
                <Link to="/forgot-password" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">Forgot?</Link>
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
                  className={`w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all text-gray-700 dark:text-slate-200 ${errors.password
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
              {errors.password && <p className="text-[11px] text-red-500 font-bold ml-1">{errors.password}</p>}
            </div>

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

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100 dark:border-slate-800"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-white dark:bg-slate-900 px-4 text-gray-400 font-black">Or</span></div>
          </div>

          <GoogleSignInButton
            onSuccess={(data) => {
              login(data, 'patient');
              setTimeout(() => {
                navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
              }, 600);
            }}
          />

          <button
            type="button"
            onClick={() => switchAuthMode('phone')}
            className="mt-3 w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl font-bold text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700/60 hover:border-gray-300 dark:hover:border-slate-600 transition-all"
          >
            <Smartphone className="h-5 w-5 text-[#38b6ff]" />
            Sign in with Phone (SMS code)
          </button>
          </>
          ) : (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => switchAuthMode('email')}
              className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Back to email login
            </button>

            {!otpConfirmation ? (
              <form onSubmit={handleSendOtp} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Phone Number</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Smartphone className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03001234567"
                      autoComplete="tel"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-gray-700 dark:text-slate-200"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-slate-500 ml-1">We&apos;ll send a 6-digit code by SMS to the number on your account.</p>
                </div>

                <button
                  type="submit"
                  disabled={otpLoading || !phone.trim() || resendCooldown > 0}
                  className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all disabled:opacity-70 disabled:cursor-not-allowed group flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
                >
                  {otpLoading ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : resendCooldown > 0 ? (
                    <>Wait {resendCooldown}s to resend</>
                  ) : (
                    <>
                      Send SMS Code <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Verification Code</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <ShieldCheck className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      autoComplete="one-time-code"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-gray-700 dark:text-slate-200 tracking-[0.4em] font-bold text-center"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-slate-500 ml-1">Code sent to <span className="font-bold text-gray-600 dark:text-slate-300">{phone}</span></p>
                </div>

                <button
                  type="submit"
                  disabled={otpLoading || otpCode.length < 6}
                  className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
                >
                  {otpLoading ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>Verify &amp; Sign In</>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => { setOtpConfirmation(null); setOtpCode(''); }}
                  className="w-full text-center text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                >
                  {resendCooldown > 0
                    ? `Didn't get it? You can resend in ${resendCooldown}s`
                    : "Didn't get it? Change number or resend"}
                </button>
              </form>
            )}
          </div>
          )}

          {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
          <div id="recaptcha-container"></div>

          <div className="mt-10 text-center">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              Don't have an account?{' '}
              <Link to="/patient/signup" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 transition-colors">Create Account</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientLogin;
