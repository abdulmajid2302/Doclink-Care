import { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Activity, ShieldCheck, Languages } from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import { getStoredAuth } from '../../utils/authStorage';
import toast from 'react-hot-toast';
import logo from '../../assets/logo.png';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
  en: {
    portalTitle: "Medical Professional Portal",
    successRedirect: "Your account has been approved! Please login to continue.",
    authError: "Authenticating...",
    welcome: (name) => `Welcome back, Dr. ${name}!`,
    pendingMessage: "Your account is still pending approval. Please wait for admin verification.",
    loginFailed: "Login failed",
    invalidCredentials: "Invalid credentials",
    invalidEmail: "Invalid email",
    checkCredentials: "Check your credentials",
    emailLabel: "Professional Email",
    emailPlaceholder: "doctor@example.com",
    emailRequired: "Professional email is required",
    validEmail: "Please enter a valid email address",
    passwordLabel: "Password",
    passwordPlaceholder: "••••••••",
    passwordRequired: "Password is required",
    passwordMinLength: "Password must be at least 6 characters",
    forgotPassword: "Forgot Password?",
    enterPortal: "Enter Clinical Portal",
    noAccount: "Don't have an account?",
    registerHere: "Register Here",
    pmdcVerified: "PMDC Verified",
    dataProtection: "Professional Data Protection",
    language: "Language"
  },
  ur: {
    portalTitle: "میڈیکل پروفیشنل پورٹل",
    successRedirect: "آپ کا اکاؤنٹ منظور ہو گیا ہے! براہ کرم جاری رکھنے کے لیے لاگ ان کریں۔",
    authError: "تصدیق ہو رہی ہے...",
    welcome: (name) => `خوش آمدید، ڈاکٹر ${name}!`,
    pendingMessage: "آپ کا اکاؤنٹ ابھی تک منظوری کا منتظر ہے۔ براہ کرم ایڈمن کی تصدیق کا انتظار کریں۔",
    loginFailed: "لاگ ان ناکام ہو گیا",
    invalidCredentials: "غلط معلومات",
    invalidEmail: "غلط ای میل",
    checkCredentials: "اپنی معلومات چیک کریں",
    emailLabel: "پیشہ ورانہ ای میل",
    emailPlaceholder: "doctor@example.com",
    emailRequired: "پیشہ ورانہ ای میل درکار ہے",
    validEmail: "براہ کرم درست ای میل ایڈریس درج کریں",
    passwordLabel: "پاس ورڈ",
    passwordPlaceholder: "••••••••",
    passwordRequired: "پاس ورڈ درکار ہے",
    passwordMinLength: "پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے",
    forgotPassword: "پاس ورڈ بھول گئے؟",
    enterPortal: "کلینیکل پورٹل میں داخل ہوں",
    noAccount: "اکاؤنٹ نہیں ہے؟",
    registerHere: "یہاں رجسٹر کریں",
    pmdcVerified: "پی ایم ڈی سی سے تصدیق شدہ",
    dataProtection: "پیشہ ورانہ ڈیٹا کا تحفظ",
    language: "زبان"
  },
  sd: {
    portalTitle: "ميڊيڪل پروفیشنل پورٽل",
    successRedirect: "توهان جو اڪائونٽ منظور ٿي ويو آهي! مهرباني ڪري جاري رکڻ لاءِ لاگ ان ٿيو.",
    authError: "تصديق ٿي رهي آهي...",
    welcome: (name) => `ڀليڪار، ڊاڪٽر ${name}!`,
    pendingMessage: "توهان جو اڪائونٽ اڃا تائين منظوري جو انتظار ڪري رهيو آهي. مهرباني ڪري ايڊمن جي تصديق جو انتظار ڪريو.",
    loginFailed: "لاگ ان ناڪام ٿي ويو",
    invalidCredentials: "غلط معلومات",
    invalidEmail: "غلط اي ميل",
    checkCredentials: "پنهنجي معلومات چيڪ ڪريو",
    emailLabel: "پيشيورانه اي ميل",
    emailPlaceholder: "doctor@example.com",
    emailRequired: "پيشيورانه اي ميل گهربل آهي",
    validEmail: "مهرباني ڪري درست اي ميل ائڊريس داخل ڪريو",
    passwordLabel: "پاسورڊ",
    passwordPlaceholder: "••••••••",
    passwordRequired: "پاسورڊ گهربل آهي",
    passwordMinLength: "پاسورڊ گهٽ ۾ گهٽ 6 اکرن جو هجڻ گهرجي",
    forgotPassword: "پاسورڊ وساري ويٺا؟",
    enterPortal: "ڪلينڪل پورٽل ۾ داخل ٿيو",
    noAccount: "اڪائونٽ ناهي؟",
    registerHere: "هتي رجسٽر ٿيو",
    pmdcVerified: "پي ايم ڊي سي تصديق ٿيل",
    dataProtection: "پيشيورانه ڊيٽا جو تحفظ",
    language: "ٻولي"
  }
};

const DoctorLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { language, setLanguage } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (location.state?.approved) {
      setSuccessMessage(location.state.message || t.successRedirect);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, t.successRedirect]);

  useEffect(() => {
    const errorMsg = sessionStorage.getItem('authError');
    if (errorMsg) {
      toast.error(errorMsg, { duration: 6000 });
      sessionStorage.removeItem('authError');
    }
  }, []);

  useEffect(() => {
    const { token, role } = getStoredAuth();
    if (token && role === 'doctor') {
      navigate('/doctor/home');
    }
  }, [navigate]);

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
      newErrors.email = t.emailRequired;
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t.validEmail;
      isValid = false;
    }

    if (!formData.password) {
      newErrors.password = t.passwordRequired;
      isValid = false;
    } else if (formData.password.length < 6) {
      newErrors.password = t.passwordMinLength;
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
    const loadingToast = toast.loading(t.authError);

    try {
      const data = await api('/api/doctor/login', {
        method: 'POST',
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password
        })
      });

      if (data.success && data.data) {
        const doctorData = data.data;

        if (doctorData.isApproved === true || doctorData.verificationStatus === 'approved') {
          login(data, 'doctor');
          toast.success(t.welcome(doctorData.name), { id: loadingToast });
          setTimeout(() => {
            navigate('/doctor/home');
          }, 100);
        } else {
          toast.dismiss(loadingToast);
          navigate('/doctor/pending', {
            state: {
              message: t.pendingMessage,
              email: doctorData.email
            }
          });
        }
      } else {
        toast.error(data.message || t.loginFailed, { id: loadingToast });
        setErrors({ email: t.invalidCredentials, password: t.invalidCredentials });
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
              message: data.message || t.pendingMessage,
              email: formData.email
            }
          });
          return;
        }
      }
      toast.error(err.message || t.loginFailed, { id: loadingToast });

      const field = err.field;
      if (field === 'password') {
        setErrors(prev => ({ ...prev, password: err.message }));
      } else if (field === 'email') {
        setErrors({
          email: t.invalidEmail,
          password: t.checkCredentials
        });
      } else {
        setErrors({ email: t.invalidCredentials, password: t.invalidCredentials });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-slate-900/5 dark:bg-slate-800/10 rounded-full blur-[100px] opacity-50 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-50 dark:bg-blue-900/10 rounded-full blur-[100px] opacity-50 pointer-events-none" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-[450px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          <div className="flex justify-center mb-4">
            <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <Languages className="w-4 h-4 text-[#38b6ff]" />
              <div className="flex gap-2">
                {['en', 'ur', 'sd'].map((l) => (
                  <button
                    key={l}
                    onClick={() => setLanguage(l)}
                    className={`text-[9px] font-black px-2 py-1 rounded-lg transition-all ${activeLang === l ? 'bg-[#38b6ff] text-white' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white dark:bg-slate-800 shadow-xl mb-6 overflow-hidden p-1 border border-gray-50 dark:border-slate-700">
              <img src={logo} alt="DocLink" className="w-full h-full object-cover rounded-[1.8rem]" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-[#7ed957] mb-1">
              Doc<span className="text-[#38b6ff]">Link</span>
            </h1>
            <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-[0.2em] drop-shadow-sm">{t.portalTitle}</p>
          </div>

          {successMessage && (
            <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 px-4 py-3 rounded-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1 block">{t.emailLabel}</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t.emailPlaceholder}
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

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">{t.passwordLabel}</label>
                <Link to="/doctor/forgot-password" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">{t.forgotPassword}</Link>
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
                  placeholder={t.passwordPlaceholder}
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
                    {t.enterPortal} <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </span>
            </button>
          </form>

          <div className="mt-10 text-center">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              {t.noAccount}{' '}
              <Link to="/doctor/signup" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 transition-colors">{t.registerHere}</Link>
            </p>
          </div>
        </div>

        <div className="mt-8 flex justify-center items-center gap-6 text-gray-400 dark:text-slate-500 opacity-60">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" /> {t.pmdcVerified}
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700"></div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Activity className="h-4 w-4" /> {t.dataProtection}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;
