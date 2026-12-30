import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { User, Mail, Phone, Lock, Calendar, Eye, EyeOff, ArrowRight, Check, ShieldCheck, MapPin, Droplet, ChevronDown, X } from 'lucide-react';
import logo from "../../assets/logo.png";
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import GoogleSignInButton from '../../components/patient/GoogleSignInButton';
import { useAuth } from '../../contexts/AuthContext';
import TurnstileWidget from '../../components/common/TurnstileWidget';
import { useT } from '../../i18n/useT';

const PatientSignup = () => {
    const { t } = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const calculateStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[@$!%*?&]/.test(pass)) score++;
    return score;
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [turnstileToken, setTurnstileToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const returnTo = location.state?.returnTo || '/patient';
  const doctorId = location.state?.doctorId;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      if (value.includes('+')) {
        toast.error(TOAST.phoneUseLocalFormat);
        return;
      }
      if (value.startsWith('92')) {
        toast.error(TOAST.phoneNoCountryCode);
        return;
      }
      const numericValue = value.replace(/\D/g, '');
      if (numericValue.length > 0 && numericValue[0] !== '0') {
        toast.error(TOAST.phoneMustStartWithZero);
        return;
      }
      setFormData(prev => ({ ...prev, [name]: numericValue }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'password') {
      setPasswordStrength(calculateStrength(value));
    }
  };

  const validate = () => {
    if (formData.name.trim().length < 2) {
      toast.error(t('Name must be at least 2 characters'));
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error(t('Please enter a valid email address'));
      return false;
    }
    const cleanPhone = formData.phone.trim();
    if (!cleanPhone || cleanPhone.length !== 11 || !cleanPhone.startsWith('0')) {
      toast.error(t('Please enter a complete 11-digit Pakistani phone number starting with 0'));
      return false;
    }
    if (formData.password.length < 6) {
      toast.error(t('Password must be at least 6 characters long'));
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error(t('Passwords do not match'));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    const loadingToast = toast.loading(t('Creating your account...'));

    try {
      const data = await api('/api/patient/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.toLowerCase().trim(),
          phone: formData.phone.trim(),
          password: formData.password,
          role: 'patient',
          turnstileToken: turnstileToken || 'development-bypass-token'
        }),
      });

      login(data, 'patient');

      toast.success(t('Account created successfully!'), { id: loadingToast });
      setTimeout(() => {
        navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
      }, 800);

    } catch (error) {
      console.error('Signup error:', error);
      if (error.message && error.message.includes('E11000')) {
        if (error.message.includes('email')) toast.error(t('Email address is already in use'), { id: loadingToast });
        else if (error.message.includes('phone')) toast.error(t('Phone number is already in use'), { id: loadingToast });
        else toast.error(t('User already exists with these details'), { id: loadingToast });
      } else {
        toast.error(getErrorMessage(error, TOAST.registrationFailed), { id: loadingToast });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 py-12 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 dark:bg-blue-900/20 rounded-full blur-[100px] opacity-50"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-green-100 dark:bg-green-900/20 rounded-full blur-[100px] opacity-50"></div>

      <div className="max-w-[550px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 shadow-lg mb-6 overflow-hidden">
              <img src={logo} alt={t('DocLink')} className="w-full h-full object-cover" />
            </div>
            <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 mb-2 tracking-tight">
              {t('Join')} <span className="text-[#7ed957]">{t('Doc')}</span><span className="text-[#38b6ff]">{t('Link')}</span>
            </h1>
            <p className="text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">{t('Create your healthcare profile')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 focus-within:z-10">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">{t('Full Name')}</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder={t('John Doe')}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 focus-within:z-10">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">{t('Phone (11 Digits)')}</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    inputMode="numeric"
                    maxLength="11"
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder={t('03XXXXXXXXX')}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2 focus-within:z-10">
                <div className="flex flex-col gap-1 ml-1 mb-1">
                  <span className="text-[10px] text-blue-500 font-bold uppercase tracking-wider">{t('Verification Required')}</span>
                  <p className="text-[11px] text-gray-400 font-medium">{t('Please use an email address that is currently in use by you.')}</p>
                </div>
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">{t('Email')}</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder="email@example.com"
                    autoComplete="off"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 focus-within:z-10">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">{t('Password')}</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={t('Enter your password')}
                  className="w-full pl-10 pr-12 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {formData.password && (
                <div className="space-y-2 mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">{t('Security Strength')}</span>
                    <span className={`text-[10px] uppercase tracking-wider font-bold ${passwordStrength >= 5 ? 'text-green-500' : passwordStrength >= 3 ? 'text-orange-500' : 'text-red-500'}`}>
                      {passwordStrength >= 5 ? 'Strong' : passwordStrength >= 3 ? 'Moderate' : 'Weak'}
                    </span>
                  </div>
                  <div className="flex gap-1.5 h-1.5">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`flex-1 rounded-full transition-all duration-500 ${level <= passwordStrength
                          ? passwordStrength >= 5 ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]'
                            : passwordStrength >= 3 ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]'
                              : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                          : 'bg-gray-100 dark:bg-slate-800'}`}
                      ></div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 focus-within:z-10">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">{t('Confirm Password')}</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <ShieldCheck className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder={t('Repeat your password')}
                  className="w-full pl-10 pr-12 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {formData.confirmPassword && formData.password === formData.confirmPassword && !showConfirmPassword && (
                  <div className="absolute inset-y-0 right-8 flex items-center text-green-500">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </div>
            </div>

            <TurnstileWidget onVerify={setTurnstileToken} />

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 bg-[#38b6ff] hover:bg-[#2a9de6] text-white font-black py-5 rounded-2xl shadow-2xl shadow-blue-500/20 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all disabled:opacity-70 disabled:cursor-not-allowed group flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
            >
              {loading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  {t('Create Account')} <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100 dark:border-slate-800"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-white dark:bg-slate-900 px-4 text-gray-400 font-black">{t('Or')}</span></div>
          </div>

          <GoogleSignInButton
            turnstileToken={turnstileToken}
            onSuccess={(data) => {
              login(data, 'patient');
              setTimeout(() => {
                navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
              }, 600);
            }}
          />

          <div className="mt-8 text-center text-sm">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              {t('Already have an account?')}{' '}
              <Link to="/patient/login" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300">{t('Sign In')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientSignup;
