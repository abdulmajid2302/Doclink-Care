
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Phone, CheckCircle, Lock, ArrowLeft, Loader2, ShieldCheck, User, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';


const DoctorForgotPassword = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Search, 2: OTP, 3: Confirm, 4: Reset
    const [loading, setLoading] = useState(false);

    const [phone, setPhone] = useState('');
    const [pmdcNumber, setPmdcNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [doctorInfo, setDoctorInfo] = useState(null);

    // Step 1: Find Account & Send OTP
    const handleFindAndSendOTP = async (e) => {
        e.preventDefault();
        if (!phone && !pmdcNumber) {
            toast.error('Please enter either your Phone or PMDC number');
            return;
        }

        setLoading(true);
        try {
            // Find account
            await api('/api/doctor/find-account', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber })
            });

            // Send OTP
            await api('/api/doctor/send-otp', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber })
            });

            toast.success('Account located! Verification code sent.');
            setStep(2);
        } catch (error) {
            toast.error(error.message || 'Account not found');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (!otp) {
            toast.error('Please enter the 6-digit OTP');
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/doctor/verify-otp', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber, otp })
            });
            if (res.success) {
                setDoctorInfo(res.data); // SECURELY RECEIVE INFO HERE
                toast.success('Identity Verified!');
                setStep(3);
            }
        } catch (error) {
            toast.error(error.message || 'Invalid or expired OTP');
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Reset Password
    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        if (newPassword.length < 8) {
            toast.error('Password must be at least 8 characters');
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/doctor/reset-password', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber, otp, newPassword })
            });
            if (res.success) {
                toast.success('Password changed successfully!');
                navigate('/doctor/login');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to reset password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-12 transition-colors duration-300 relative">

            <div className="max-w-md w-full">
                {/* Back Button */}
                <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex items-center text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#38b6ff] font-bold text-sm mb-8 transition-colors group"
                >
                    <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                </button>

                <div className="bg-white dark:bg-[#0f172a] rounded-[2.5rem] shadow-2xl shadow-blue-900/10 dark:shadow-black/50 p-10 relative overflow-hidden border border-transparent dark:border-blue-900/30 transition-colors duration-300">
                    {/* Header Icon */}
                    <div className="w-16 h-16 bg-blue-50 dark:bg-[#38b6ff]/10 rounded-2xl flex items-center justify-center mb-8">
                        <ShieldCheck className="w-8 h-8 text-[#38b6ff]" />
                    </div>

                    <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 mb-2">Account Recovery</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mb-10">
                        {step === 1 ? 'Find your practice profile to reset password.' :
                            step === 2 ? 'We sent a verification code to your phone.' :
                                step === 3 ? 'Review identity and proceed.' : 'Create a strong new password.'}
                    </p>

                    {/* Step 1: Find Account */}
                    {step === 1 && (
                        <form onSubmit={handleFindAndSendOTP} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Registered Phone</label>
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="text"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="e.g. 03001234567"
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 shadow-sm"
                                        />
                                    </div>
                                </div>

                                <div className="relative py-4">
                                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-slate-800"></div></div>
                                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-white dark:bg-slate-900 px-2 text-slate-400 dark:text-slate-500 font-black tracking-widest">OR</span></div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">PMDC Number</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="text"
                                            value={pmdcNumber}
                                            onChange={(e) => setPmdcNumber(e.target.value)}
                                            placeholder="6-10 Digit PMDC-ID"
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 uppercase shadow-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-slate-200 dark:shadow-slate-950/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Find & Send OTP'}
                            </button>
                        </form>
                    )}

                    {step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                            <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 mb-6 text-center">
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                    Verification code sent to <br /><span className="text-slate-950 dark:text-white font-black text-sm">{phone || pmdcNumber}</span>
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 text-center block">6-Digit Code</label>
                                <input
                                    type="text"
                                    maxLength="6"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    placeholder="••••••"
                                    className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-[#38b6ff]/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-black text-2xl text-center text-slate-700 dark:text-slate-100 placeholder:text-slate-200 dark:placeholder:text-slate-700 tracking-[0.5em] shadow-sm"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Verify OTP Code'}
                            </button>

                            <button
                                type="button"
                                onClick={handleFindAndSendOTP}
                                className="w-full text-slate-400 text-xs font-bold hover:text-[#38b6ff] transition-colors"
                            >
                                Resend Verification Code
                            </button>
                        </form>
                    )}

                    {step === 3 && doctorInfo && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <div className="p-8 bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 rounded-3xl border border-[#38b6ff]/20 dark:border-[#38b6ff]/10 text-center space-y-4">
                                <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-[2rem] flex items-center justify-center mx-auto shadow-xl shadow-blue-500/5 ring-8 ring-[#38b6ff]/5">
                                    <CheckCircle className="w-10 h-10 text-[#38b6ff]" />
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#38b6ff] font-black uppercase tracking-[0.2em] mb-1">Identity Verified</p>
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1 uppercase tracking-tight">Dr. {doctorInfo.name}</h3>
                                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{doctorInfo.email}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-sm uppercase tracking-widest transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => setStep(4)}
                                    className="flex-[2] py-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.05] active:scale-[0.95] transition-all"
                                >
                                    This is Me
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 4: New Password */}
                    {step === 4 && (
                        <form onSubmit={handleResetPassword} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-[#38b6ff]/50" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-blue-900/10 border-2 border-transparent focus:border-[#38b6ff]/30 focus:bg-white dark:focus:bg-blue-900/20 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-blue-50 placeholder:text-slate-300 dark:placeholder:text-blue-900/50 shadow-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="h-5 w-5" />}
                                        </button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Confirm New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-[#38b6ff]/50" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-blue-900/10 border-2 border-transparent focus:border-[#38b6ff]/30 focus:bg-white dark:focus:bg-blue-900/20 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-blue-50 placeholder:text-slate-300 dark:placeholder:text-blue-900/50 shadow-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Set New Password'}
                            </button>
                        </form>
                    )}
                </div>

                {/* Security Note */}
                <p className="mt-8 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    Secure 256-bit encrypted authentication
                </p>
            </div>
        </div>
    );
};

export default DoctorForgotPassword;
