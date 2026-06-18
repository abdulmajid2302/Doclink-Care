import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Mail, Lock, Eye, EyeOff, ArrowRight, Building2,
    ShieldCheck, Clock, Activity
} from 'lucide-react';
import logo from '../../assets/logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getTokenRole } from '../../utils/authStorage';
import GoogleSignInButton from '../../components/patient/GoogleSignInButton';

const AssistantLogin = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token && getTokenRole(token) === 'assistant') {
            navigate('/assistant/home');
        }
    }, [navigate]);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.email || !formData.password) {
            toast.error('Please enter your credentials');
            return;
        }
        setLoading(true);
        const loadingToast = toast.loading('Authenticating...');

        try {
            const data = await api('/api/clinic/assistant/login', {
                method: 'POST',
                skipAuth: true,
                body: {
                    email: formData.email.toLowerCase().trim(),
                    password: formData.password
                }
            });

            if (!data.token) {
                toast.error('Login failed: no session token received', { id: loadingToast });
                return;
            }

            const saved = login(data, 'assistant');
            if (!saved) {
                toast.error('Login failed: could not save session', { id: loadingToast });
                return;
            }

            toast.success(`Welcome back, ${data.data?.name}!`, { id: loadingToast });
            navigate('/assistant/home');
        } catch (error) {
            toast.error(error.message || 'Invalid credentials. Please try again.', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    const timeStr = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    const dateStr = currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const hour = currentTime.getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    return (
        <div className="min-h-screen bg-[#0f172a] flex items-stretch relative overflow-hidden">
            {/* Animated background blobs */}
            <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#7ed957]/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#38b6ff]/8 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40%] h-[40%] bg-[#7ed957]/3 rounded-full blur-[100px] pointer-events-none" />

            {/* Left Panel — Branding */}
            <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center">
                        <img src={logo} alt="DocLink" className="w-9 h-9 rounded-xl object-cover" />
                    </div>
                    <div>
                        <h1 className="text-xl font-black text-white tracking-tight">
                            <span className="text-[#7ed957]">Clinic</span>{' '}
                            <span className="text-[#38b6ff]">Desk</span>
                        </h1>
                        <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Assistant Portal</p>
                    </div>
                </div>

                <div className="space-y-8">
                    <div>
                        <p className="text-white/40 text-sm font-bold uppercase tracking-widest mb-2">{greeting}</p>
                        <h2 className="text-4xl font-black text-white leading-tight">
                            Professional<br />
                            <span className="text-[#7ed957]">Clinic</span>{' '}
                            <span className="text-[#38b6ff]">Management</span>
                        </h2>
                        <p className="text-white/50 mt-4 text-sm leading-relaxed max-w-sm">
                            Everything you need to manage walk-in patients, fixed slots,
                            and clinic appointments — all in one place.
                        </p>
                    </div>

                    {/* Live clock */}
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 inline-block">
                        <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">System Time</p>
                        <p className="text-3xl font-black text-white font-mono tracking-tight">{timeStr}</p>
                        <p className="text-xs text-white/40 mt-1">{dateStr}</p>
                    </div>

                    {/* Feature list */}
                    <div className="space-y-3">
                        {[
                            { icon: Activity, text: 'Walk-in patient registration & slot booking' },
                            { icon: Clock, text: 'Auto-computed fixed time slots from doctor schedule' },
                            { icon: ShieldCheck, text: 'Secure encrypted session management' },
                        ].map(({ icon: Icon, text }, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#7ed957]/10 border border-[#7ed957]/20 flex items-center justify-center shrink-0">
                                    <Icon className="w-4 h-4 text-[#7ed957]" />
                                </div>
                                <p className="text-white/60 text-sm font-medium">{text}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-4 text-white/30">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">HIPAA Compliant · Encrypted · Secure</span>
                </div>
            </div>

            {/* Right Panel — Login Form */}
            <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10">
                <div className="w-full max-w-md">
                    {/* Mobile Logo */}
                    <div className="flex items-center gap-3 mb-8 lg:hidden justify-center">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                            <img src={logo} alt="DocLink" className="w-9 h-9 rounded-xl object-cover" />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-white">
                                <span className="text-[#7ed957]">Clinic</span>{' '}
                                <span className="text-[#38b6ff]">Desk</span>
                            </h1>
                            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Assistant Portal</p>
                        </div>
                    </div>

                    <div className="bg-white/8 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-8 shadow-2xl">
                        {/* Header */}
                        <div className="mb-8">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#7ed957]/10 border border-[#7ed957]/20 rounded-full mb-4">
                                <Building2 className="w-3 h-3 text-[#7ed957]" />
                                <span className="text-[9px] font-black text-[#7ed957] uppercase tracking-widest">Clinic Staff Access</span>
                            </div>
                            <h2 className="text-2xl font-black text-white">Sign In</h2>
                            <p className="text-white/40 text-sm mt-1">Enter your clinic assistant credentials</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Email */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-white/60 uppercase tracking-widest ml-1">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-[#7ed957]/50 focus:bg-white/8 text-white placeholder-white/25 transition-all text-sm"
                                        placeholder="assistant@clinic.com"
                                        required
                                        autoComplete="email"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-white/60 uppercase tracking-widest ml-1">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full pl-11 pr-12 py-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-[#7ed957]/50 focus:bg-white/8 text-white placeholder-white/25 transition-all text-sm"
                                        placeholder="••••••••"
                                        required
                                        autoComplete="current-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full relative overflow-hidden bg-gradient-to-r from-[#7ed957] to-[#6bc84a] hover:from-[#6bc84a] hover:to-[#5ab03d] text-white font-black py-4 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-[#7ed957]/20 disabled:opacity-60 flex items-center justify-center gap-2 group"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        Sign In to Clinic Desk
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
                            <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-[#192135] px-4 text-white/40 font-black">Or</span></div>
                        </div>

                        <GoogleSignInButton
                            endpoint="/api/clinic/assistant/google-login"
                            role="assistant"
                            label="Sign in as Assistant"
                            onSuccess={(data) => {
                                login(data, 'assistant');
                                toast.success(`Welcome back, ${data.data?.name || 'Assistant'}!`);
                                navigate('/assistant/home');
                            }}
                        />

                        {/* Security badges */}
                        <div className="mt-8 pt-6 border-t border-white/8">
                            <div className="flex items-center justify-center gap-6">
                                {[
                                    { icon: ShieldCheck, label: 'Encrypted' },
                                    { icon: Clock, label: 'Session Managed' },
                                    { icon: Activity, label: 'Live Monitoring' },
                                ].map(({ icon: Icon, label }, i) => (
                                    <div key={i} className="flex flex-col items-center gap-1.5">
                                        <Icon className="w-4 h-4 text-white/20" />
                                        <span className="text-[9px] font-black text-white/20 uppercase tracking-wider">{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AssistantLogin;
