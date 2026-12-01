import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Smartphone, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2, User, MessageSquare } from 'lucide-react';
import logo from "../../assets/logo.png";
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import EmailCodeReset from '../../components/common/EmailCodeReset';
import { sendPhoneOtp, confirmPhoneOtp, getPhoneAuthErrorMessage } from '../../utils/firebasePhone';
import { useT } from '../../i18n/useT';

const ForgotPassword = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const [method, setMethod] = useState('email'); // 'email' (default) or 'sms'
    const [step, setStep] = useState(1); // 1: Phone, 2: SMS code, 3: Confirm account, 4: New password
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [accountInfo, setAccountInfo] = useState(null);
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpConfirmation, setOtpConfirmation] = useState(null);
    const [idToken, setIdToken] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Guards against duplicate SMS sends (double-click race + impatient resends)
    const otpSendingRef = useRef(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (resendCooldown <= 0) return undefined;
        const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    // Step 1: Send SMS code via Firebase to the phone the user entered
    const handleSendCode = async (e) => {
        e.preventDefault();
        if (otpSendingRef.current || resendCooldown > 0) return;
        otpSendingRef.current = true;
        setLoading(true);
        const loadingToast = toast.loading(t('Sending SMS code...'));
        try {
            const confirmation = await sendPhoneOtp(phone);
            setOtpConfirmation(confirmation);
            setOtp('');
            setResendCooldown(60);
            toast.success(t('Code sent! Check your SMS messages.'), { id: loadingToast });
            setStep(2);
        } catch (err) {
            toast.error(getPhoneAuthErrorMessage(err), { id: loadingToast });
        } finally {
            otpSendingRef.current = false;
            setLoading(false);
        }
    };

    // Step 2: Confirm the SMS code with Firebase, then check the account exists
    const handleVerifyCode = async (e) => {
        e.preventDefault();
        if (otp.trim().length !== 6) {
            toast.error(t('Please enter the 6-digit code from the SMS'));
            return;
        }
        setLoading(true);
        const loadingToast = toast.loading(t('Verifying code...'));
        try {
            const token = await confirmPhoneOtp(otpConfirmation, otp);
            const response = await api('/api/patient/verify-phone-reset', {
                method: 'POST',
                body: JSON.stringify({ idToken: token }),
            });
            setIdToken(token);
            setAccountInfo(response.data);
            toast.success(t('Identity verified!'), { id: loadingToast });
            setStep(3);
        } catch (err) {
            const message = err?.code ? getPhoneAuthErrorMessage(err) : getErrorMessage(err, t('The code is incorrect or has expired. Please try again.'));
            toast.error(message, { id: loadingToast });
            if (err?.code === 'auth/code-expired') {
                setOtpConfirmation(null);
                setStep(1);
            }
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Reset password using the Firebase-verified phone
    const handleReset = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error(t('Passwords do not match'));
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading(t('Updating password...'));

        try {
            await api('/api/patient/reset-password-phone', {
                method: 'POST',
                body: JSON.stringify({ idToken, newPassword }),
            });
            toast.success(t('Password updated successfully!'), { id: loadingToast });
            setTimeout(() => navigate('/patient/login'), 2000);
        } catch (error) {
            toast.error(getErrorMessage(error, t('Could not reset your password. Please try again.')), { id: loadingToast });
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
                            <img src={logo} alt={t('DocLink')} className="w-full h-full object-cover" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            {step === 1 ? 'Recover Account' :
                                step === 2 ? 'Verify Code' :
                                    step === 3 ? 'Confirm Identity' : 'Secure Account'}
                        </h1>
                        <p className="text-gray-500 font-medium text-sm">
                            {method === 'email' ? 'Get a code by email and choose a new password' : step === 1 ? 'Enter your registered phone number' :
                                step === 2 ? `Enter the 6-digit code sent by SMS to ${phone}` :
                                    step === 3 ? 'Does this look like your account?' : 'Create a new secure password'}
                        </p>
                    </div>

                    {/* How to reset: email code (works everywhere) or SMS */}
                    <div className="grid grid-cols-2 gap-2 p-1 mb-6 rounded-2xl bg-slate-100 dark:bg-slate-800" role="tablist" aria-label={t('Reset method')}>
                        {[['email', 'Email code'], ['sms', 'SMS code']].map(([key, label]) => (
                            <button key={key} type="button" role="tab" aria-selected={method === key} onClick={() => setMethod(key)}
                                className={`py-2.5 rounded-xl text-sm font-black transition-colors ${method === key ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow' : 'text-slate-500'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                    {method === 'email' && <EmailCodeReset role="patient" onDone={() => navigate('/patient/login')} />}

                    {/* Progress Dots */}
                    {method === 'sms' && <div className="flex justify-center mb-8 gap-2">
                        {[1, 2, 3, 4].map((s) => (
                            <div key={s} className={`h-1.5 rounded-full transition-all duration-300 ${s === step ? 'w-8 bg-[#38b6ff]' :
                                    s < step ? 'w-4 bg-green-500' : 'w-4 bg-gray-200'
                                } `}></div>
                        ))}
                    </div>}

                    {method === 'sms' && step === 1 && (
                        <form onSubmit={handleSendCode} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">{t('Phone Number')}</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Smartphone className="h-5 w-5 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors" />
                                    </div>
                                    <input
                                        type="tel"
                                        name="phone"
                                        required
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        autoComplete="tel"
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-100 dark:border-[#38b6ff]/20 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all placeholder:text-gray-400 shadow-sm"
                                        placeholder="03001234567"
                                    />
                                </div>
                                <p className="text-[11px] text-gray-400 font-medium ml-1">{t("We'll send a 6-digit code by SMS to the number registered on your account.")}</p>
                            </div>
                            <button
                                type="submit"
                                disabled={loading || !phone.trim() || resendCooldown > 0}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all disabled:opacity-70 flex items-center justify-center gap-2 group"
                            >
                                {resendCooldown > 0 ? `Wait ${resendCooldown}s to resend` : (<>{t('Send SMS Code')} <MessageSquare className="h-5 w-5 group-hover:scale-110 transition-transform" /></>)}
                            </button>
                        </form>
                    )}

                    {method === 'sms' && step === 2 && (
                        <form onSubmit={handleVerifyCode} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">{t('6-Digit Code')}</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <ShieldCheck className="h-5 w-5 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors" />
                                    </div>
                                    <input
                                        type="text"
                                        name="otp"
                                        required
                                        maxLength={6}
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-100 dark:border-[#38b6ff]/20 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all text-center text-2xl font-bold tracking-[0.5em] placeholder:tracking-normal placeholder:text-gray-300 shadow-sm"
                                        placeholder="000000"
                                    />
                                </div>
                                <p className="text-center text-xs text-gray-400 font-medium mt-2">{t('Enter the code from the SMS we just sent')}</p>
                            </div>
                            <button
                                type="submit"
                                disabled={loading || otp.length < 6}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                            >
                                {t('Verify Identity')} <CheckCircle2 className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => { setOtpConfirmation(null); setOtp(''); setStep(1); }}
                                className="w-full text-[#38b6ff] text-sm font-bold hover:text-[#2a9bdb] transition-colors"
                            >
                                {resendCooldown > 0
                                    ? `Didn't get it? You can resend in ${resendCooldown}s`
                                    : 'Did not get the code? Change number or resend'}
                            </button>
                        </form>
                    )}

                    {method === 'sms' && step === 3 && accountInfo && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <div className="bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 border border-[#38b6ff]/20 p-8 rounded-3xl text-center space-y-4 shadow-inner">
                                <div className="w-20 h-20 bg-[#38b6ff]/10 rounded-full flex items-center justify-center mx-auto ring-8 ring-[#38b6ff]/5">
                                    <User className="h-10 w-10 text-[#38b6ff]" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black text-[#38b6ff] uppercase tracking-widest mb-1">{t('Account Found')}</p>
                                    <h3 className="font-black text-gray-900 dark:text-white text-xl tracking-tight uppercase">{accountInfo.name}</h3>
                                    <p className="text-sm font-medium text-gray-500">{accountInfo.email}</p>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="flex gap-4">
                                    <button
                                        onClick={() => { setOtpConfirmation(null); setOtp(''); setIdToken(null); setStep(1); }}
                                        className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold py-4 rounded-2xl transition-all"
                                    >
                                        {t('Try Again')}
                                    </button>
                                    <button
                                        onClick={() => setStep(4)}
                                        disabled={loading}
                                        className="flex-[2] bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                                    >
                                        {t("Yes, It's Me")} <ArrowRight className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {method === 'sms' && step === 4 && (
                        <form onSubmit={handleReset} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">{t('New Password')}</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-all" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="newPassword"
                                        required
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-blue-900/10 border border-gray-100 dark:border-blue-900/30 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all dark:text-blue-50"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-[#38b6ff] dark:hover:text-[#38b6ff] transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 ml-1">{t('Confirm New Password')}</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <ShieldCheck className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-all" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-blue-900/10 border border-gray-100 dark:border-blue-900/30 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all dark:text-blue-50"
                                        placeholder={t('Repeat password')}
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                            >
                                {t('Reset Password')} <CheckCircle2 className="h-5 w-5" />
                            </button>
                        </form>
                    )}

                    {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
                    <div id="recaptcha-container"></div>

                    <div className="mt-8 text-center">
                        <Link to="/patient/login" className="text-blue-600 font-bold hover:text-blue-700 transition-colors inline-flex items-center gap-2">
                            {t('Back to Login')}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
