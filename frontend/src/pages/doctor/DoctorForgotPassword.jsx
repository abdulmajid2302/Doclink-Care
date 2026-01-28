
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Phone, CheckCircle, Lock, ArrowLeft, Loader2, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import ThemeToggle from '../../components/common/ThemeToggle';

const DoctorForgotPassword = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Find Account, 2: OTP, 3: Reset Password
    const [loading, setLoading] = useState(false);

    const [phone, setPhone] = useState('');
    const [pmdcNumber, setPmdcNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [doctorInfo, setDoctorInfo] = useState(null);

    // Step 1: Find Account
    const handleFindAccount = async (e) => {
        e.preventDefault();
        if (!phone && !pmdcNumber) {
            toast.error('Please enter either your Phone or PMDC number');
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/doctor/find-account', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber })
            });
            if (res.success) {
                setDoctorInfo(res.data);
                toast.success('Doctor account found!');
                handleSendOTP();
            }
        } catch (error) {
            toast.error(error.message || 'Account not found');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Send OTP
    const handleSendOTP = async () => {
        setLoading(true);
        try {
            const res = await api('/api/doctor/send-otp', {
                method: 'POST',
                body: JSON.stringify({ phone, pmdcNumber })
            });
            if (res.success) {
                toast.success('OTP sent to your registered mobile number');
                setStep(2);
            }
        } catch (error) {
            toast.error(error.message || 'Failed to send OTP');
        } finally {
            setLoading(false);
        }
    };

    // Step 3: Verify OTP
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
                toast.success('OTP Verified!');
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
            <div className="absolute top-6 right-6 z-50">
                <ThemeToggle />
            </div>
            <div className="max-w-md w-full">
                {/* Back Button */}
                <button
                    onClick={() => navigate('/doctor/login')}
                    className="flex items-center text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#38b6ff] font-bold text-sm mb-8 transition-colors group"
                >
                    <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                </button>

                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 dark:shadow-slate-950/50 p-10 relative overflow-hidden border border-transparent dark:border-slate-800 transition-colors duration-300">
                    {/* Header Icon */}
                    <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center mb-8">
                        <ShieldCheck className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    </div>

                    <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 mb-2">Account Recovery</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mb-10">
                        {step === 1 ? 'Find your practice profile to reset password.' :
                            step === 2 ? 'We sent a verification code to your phone.' :
                                'Create a strong new password for your account.'}
                    </p>

                    {/* Step 1: Find Account */}
                    {step === 1 && (
                        <form onSubmit={handleFindAccount} className="space-y-6">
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
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600"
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
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-slate-200 dark:shadow-slate-950/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Search Account'}
                            </button>
                        </form>
                    )}

                    {/* Step 2: OTP Verification */}
                    {step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                            <div className="p-6 bg-blue-50/50 dark:bg-blue-900/20 rounded-3xl border border-blue-100/50 dark:border-blue-800/50 mb-6">
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center shadow-sm">
                                        <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-900 dark:text-white">Dr. {doctorInfo?.name}</p>
                                        <p className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Account Found</p>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                    Verification code sent to <span className="text-slate-900 dark:text-white font-bold">{phone || doctorInfo?.phone}</span>
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">6-Digit Code</label>
                                <input
                                    type="text"
                                    maxLength="6"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    placeholder="••••••"
                                    className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-black text-2xl text-center text-slate-700 dark:text-slate-100 placeholder:text-slate-200 dark:placeholder:text-slate-700 tracking-[0.5em]"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Verify Code'}
                            </button>

                            <button
                                type="button"
                                onClick={handleSendOTP}
                                className="w-full text-slate-400 text-xs font-bold hover:text-blue-600 transition-colors"
                            >
                                Didn't receive code? Resend
                            </button>
                        </form>
                    )}

                    {/* Step 3: New Password */}
                    {step === 3 && (
                        <form onSubmit={handleResetPassword} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Confirm New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Reset Password'}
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
