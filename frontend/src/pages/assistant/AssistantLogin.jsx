import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Building2, User } from 'lucide-react';
import logo from '../../assets/logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { useAuth } from '../../contexts/AuthContext';
import { getTokenRole } from '../../utils/authStorage';
import { confirmNewDevice, withDevice } from '../../components/common/DeviceVerification';
import GoogleSignInButton from '../../components/patient/GoogleSignInButton';
import { useT } from '../../i18n/useT';
import LanguageToggle from '../../components/common/LanguageToggle';

const AssistantLogin = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const authError = sessionStorage.getItem('authError');
        if (authError) {
            sessionStorage.removeItem('authError');
            toast.error(getErrorMessage(authError, TOAST.sessionExpired), { duration: 6000, icon: '🚫' });
        }
    }, []);

    useEffect(() => {
        const token = sessionStorage.getItem('token') || localStorage.getItem('token');
        if (token && getTokenRole(token) === 'assistant') {
            navigate('/assistant/home');
        }
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.email || !formData.password) {
            toast.error(t('Please enter your email and password.'));
            return;
        }
        setLoading(true);
        const loadingToast = toast.loading(t('Authenticating...'));

        try {
            let data = await api('/api/clinic/assistant/login', {
                method: 'POST',
                skipAuth: true,
                body: withDevice({
                    email: formData.email.toLowerCase().trim(),
                    password: formData.password
                })
            });

            // New device: confirm the emailed code before the session starts.
            if (data?.requiresDeviceVerification) {
                toast.dismiss(loadingToast);
                data = await confirmNewDevice(data);
                if (!data) return;
            }

            if (!data.token) {
                toast.error(TOAST.signInFailed, { id: loadingToast });
                return;
            }

            const saved = login(data, 'assistant');
            if (!saved) {
                toast.error(TOAST.signInFailed, { id: loadingToast });
                return;
            }

            toast.success(`Welcome back, ${data.data?.name}!`, { id: loadingToast });
            navigate('/assistant/home');
        } catch (error) {
            toast.error(getErrorMessage(error, t('Invalid email or password. Please try again.')), { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
            <div className="absolute top-4 right-4 z-20"><LanguageToggle /></div>
            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#7ed957]/5 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#38b6ff]/5 rounded-full blur-[100px] pointer-events-none" />

            {/* Centralized Card container */}
            <div className="w-full max-w-md relative z-10">
                {/* Branding / Header */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-lg shadow-black/30 mb-4 hover:scale-105 transition-transform duration-300">
                        <img src={logo} alt={t('DocLink')} className="w-11 h-11 rounded-xl object-cover" />
                    </div>
                    <h1 className="text-2xl font-black tracking-tight text-white">
                        {t('Doc')}<span className="text-[#38b6ff]">{t('Link')}</span> <span className="text-slate-400 font-medium text-lg ml-1">{t('Clinic Desk')}</span>
                    </h1>
                    <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-black">{t('Staff Assistant Portal')}</p>
                </div>

                {/* Login Form Card */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#7ed957] to-[#38b6ff]" />
                    
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-white">{t('Sign In')}</h2>
                        <p className="text-slate-400 text-xs mt-1">{t('Enter email and password provided by the doctor')}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Email */}
                        <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                {t('Email Address')}
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full pl-11 pr-4 py-3.5 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-600 transition-all text-sm"
                                    placeholder="assistant@clinic.com"
                                    required
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-1">
                            <div className="flex justify-between items-center">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                    {t('Password')}
                                </label>
                                <Link
                                    to="/assistant/forgot-password"
                                    className="text-[10px] font-black text-[#38b6ff] hover:text-[#2aa3eb] transition-colors uppercase tracking-widest mr-1"
                                >
                                    {t('Forgot Password?')}
                                </Link>
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full pl-11 pr-12 py-3.5 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-600 transition-all text-sm"
                                    placeholder={t('Enter your password')}
                                    required
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-[#38b6ff]/10 disabled:opacity-60 flex items-center justify-center gap-2 group mt-6"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    {t('Sign In to Clinic Desk')}
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
                        <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-slate-900 px-4 text-slate-500 font-black">{t('Or')}</span></div>
                    </div>

                    {/* Google Login Option */}
                    <GoogleSignInButton
                        endpoint="/api/clinic/assistant/google-login"
                        role="assistant"
                        label="Sign in with Google"
                        onSuccess={(data) => {
                            login(data, 'assistant');
                            toast.success(`Welcome back, ${data.data?.name || 'Assistant'}!`);
                            navigate('/assistant/home');
                        }}
                    />
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/patient')}
                    className="mt-6 w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-slate-800 bg-slate-900/40 hover:border-[#38b6ff]/50 hover:bg-[#38b6ff]/5 transition-all group text-left"
                >
                    <div className="w-12 h-12 rounded-xl bg-[#38b6ff]/10 group-hover:bg-[#38b6ff] flex items-center justify-center transition-colors shrink-0">
                        <User className="w-6 h-6 text-[#38b6ff] group-hover:text-white transition-colors" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-white">{t('Continue as Patient')}</p>
                        <p className="text-[10px] text-slate-500 font-bold mt-0.5">{t('Book appointments & connect with doctors')}</p>
                    </div>
                </button>

                {/* Footer security message */}
                <div className="mt-8 text-center text-[10px] text-slate-600 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                    <Building2 className="w-3.5 h-3.5" /> {t('HIPAA Compliant · Secured Encrypted Link')}
                </div>
            </div>
        </div>
    );
};

export default AssistantLogin;
