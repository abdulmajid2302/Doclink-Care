import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Phone, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2, Search, User, MessageSquare } from 'lucide-react';
import logo from '../../assets/Transparent Logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Find & Send OTP, 2: Verify OTP, 3: Confirm Account, 4: Reset
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [accountInfo, setAccountInfo] = useState(null);
    const [formData, setFormData] = useState({
        phone: '',
        otp: '',
        newPassword: '',
        confirmPassword: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Step 1: Find Account & Send OTP
    const handleFindAndSendOTP = async (e) => {
        e.preventDefault();
        if (!/^0\d{10}$/.test(formData.phone)) {
            toast.error('Please enter a valid 11-digit phone number');
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading('Locating account & sending code...');

        try {
            // First find account (doesn't return details anymore)
            await api('/api/patient/find-account', {
                method: 'POST',
                body: JSON.stringify({ phone: formData.phone }),
            });

            // If found, send OTP
            await api('/api/patient/send-otp', {
                method: 'POST',
                body: JSON.stringify({ phone: formData.phone }),
            });

            toast.success('Account verified! OTP sent to your phone.', { id: loadingToast });
            setStep(2);
        } catch (error) {
            toast.error(error.message || 'Account not found', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Send OTP
    const handleSendOTP = async () => {
        setLoading(true);
        const loadingToast = toast.loading('Sending OTP...');

        try {
            await api('/api/patient/send-otp', {
                method: 'POST',
                body: JSON.stringify({ phone: formData.phone }),
            });
            toast.success('OTP sent to your phone!', { id: loadingToast });
            setStep(3);
        } catch (error) {
            toast.error(error.message || 'Failed to send OTP', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (formData.otp.length !== 6) {
            toast.error('Please enter 6-digit OTP');
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading('Verifying security code...');

        try {
            const response = await api('/api/patient/verify-otp', {
                method: 'POST',
                body: JSON.stringify({ phone: formData.phone, otp: formData.otp }),
            });
            // RECEIVE ACCOUNT INFO HERE SECURELY
            setAccountInfo(response.data);
            toast.success('Identity verified!', { id: loadingToast });
            setStep(3);
        } catch (error) {
            toast.error(error.message || 'Invalid or expired OTP', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Reset Password
    const handleReset = async (e) => {
        e.preventDefault();
        if (formData.newPassword !== formData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading('Updating password...');

        try {
            await api('/api/patient/reset-password', {
                method: 'POST',
                body: JSON.stringify({
                    phone: formData.phone,
                    otp: formData.otp,
                    newPassword: formData.newPassword
                }),
            });
            toast.success('Password updated successfully!', { id: loadingToast });
            setTimeout(() => navigate('/patient/login'), 2000);
        } catch (error) {
            toast.error(error.message || 'Reset failed', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 relative overflow-hidden text-gray-800">
            {/* Decorative backgrounds */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 rounded-full blur-[100px] opacity-50"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-100 rounded-full blur-[100px] opacity-50"></div>

            <div className="max-w-[450px] w-full z-10">
                <div className="bg-white dark:bg-[#0f172a] p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-black/50 border border-white/20 dark:border-blue-900/30">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white shadow-lg mb-6 overflow-hidden">
                            <img src={logo} alt="DocLink" className="w-full h-full object-cover" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            {step === 1 ? 'Recover Account' :
                                step === 2 ? 'Verify Code' :
                                    step === 3 ? 'Confirm Identity' : 'Secure Account'}
                        </h1>
                        <p className="text-gray-500 font-medium text-sm">
                            {step === 1 ? 'Enter your registered phone number' :
                                step === 2 ? `Enter the 6-digit code sent to ${formData.phone}` :
                                    step === 3 ? 'Does this look like your account?' : 'Create a new secure password'}
                        </p>
                    </div>

                    {/* Progress Dots */}
                    <div className="flex justify-center mb-8 gap-2">
                        {[1, 2, 3, 4].map((s) => (
                            <div key={s} className={`h-1.5 rounded-full transition-all duration-300 ${s === step ? 'w-8 bg-[#38b6ff]' :
                                s < step ? 'w-4 bg-green-500' : 'w-4 bg-gray-200'
                                }`}></div>
                        ))}
                    </div>

                    {step === 1 && (
                        <form onSubmit={handleFindAndSendOTP} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">Phone Number</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Phone className="h-5 w-5 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors" />
                                    </div>
                                    <input
                                        type="text"
                                        name="phone"
                                        required
                                        maxLength="11"
                                        inputMode="numeric"
                                        value={formData.phone}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/\D/g, '');
                                            setFormData({ ...formData, phone: val });
                                        }}
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-100 dark:border-[#38b6ff]/20 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all placeholder:text-gray-400 shadow-sm"
                                        placeholder="03XXXXXXXXX"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all disabled:opacity-70 flex items-center justify-center gap-2 group"
                            >
                                Send Security Code <MessageSquare className="h-5 w-5 group-hover:scale-110 transition-transform" />
                            </button>
                        </form>
                    )}

                    {step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">6-Digit OTP</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <ShieldCheck className="h-5 w-5 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors" />
                                    </div>
                                    <input
                                        type="text"
                                        name="otp"
                                        required
                                        maxLength={6}
                                        value={formData.otp}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-100 dark:border-[#38b6ff]/20 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all text-center text-2xl font-bold tracking-[0.5em] placeholder:tracking-normal placeholder:text-gray-300 shadow-sm"
                                        placeholder="000000"
                                    />
                                </div>
                                <p className="text-center text-xs text-gray-400 font-medium mt-2">The code expires in 10 minutes</p>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                            >
                                Verify Identity <CheckCircle2 className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={handleSendOTP}
                                className="w-full text-[#38b6ff] text-sm font-bold hover:text-[#2a9bdb] transition-colors"
                            >
                                Did not get the code? Resend
                            </button>
                        </form>
                    )}

                    {step === 3 && accountInfo && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <div className="bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 border border-[#38b6ff]/20 p-8 rounded-3xl text-center space-y-4 shadow-inner">
                                <div className="w-20 h-20 bg-[#38b6ff]/10 rounded-full flex items-center justify-center mx-auto ring-8 ring-[#38b6ff]/5">
                                    <User className="h-10 w-10 text-[#38b6ff]" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black text-[#38b6ff] uppercase tracking-widest mb-1">Account Found</p>
                                    <h3 className="font-black text-gray-900 dark:text-white text-xl tracking-tight uppercase">{accountInfo.name}</h3>
                                    <p className="text-sm font-medium text-gray-500">{accountInfo.email}</p>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="flex gap-4">
                                    <button
                                        onClick={() => setStep(1)}
                                        className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold py-4 rounded-2xl transition-all"
                                    >
                                        Try Again
                                    </button>
                                    <button
                                        onClick={() => setStep(4)}
                                        disabled={loading}
                                        className="flex-[2] bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                                    >
                                        Yes, It's Me <ArrowRight className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <form onSubmit={handleReset} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-all" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="newPassword"
                                        required
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-blue-900/10 border border-gray-100 dark:border-blue-900/30 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all dark:text-blue-50"
                                        placeholder="••••••••"
                                    />
                                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">Confirm New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <ShieldCheck className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-all" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        required
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-blue-900/10 border border-gray-100 dark:border-blue-900/30 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all dark:text-blue-50"
                                        placeholder="Repeat password"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                            >
                                Reset Password <CheckCircle2 className="h-5 w-5" />
                            </button>
                        </form>
                    )}

                    <div className="mt-8 text-center">
                        <Link to="/patient/login" className="text-blue-600 font-bold hover:text-blue-700 transition-colors inline-flex items-center gap-2">
                            Back to Login
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
