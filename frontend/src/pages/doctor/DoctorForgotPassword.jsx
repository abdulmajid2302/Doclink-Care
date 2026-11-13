
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Smartphone, CheckCircle, Lock, ArrowLeft, Loader2, ShieldCheck, User, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';
import EmailCodeReset from '../../components/common/EmailCodeReset';
import { sendPhoneOtp, confirmPhoneOtp, getPhoneAuthErrorMessage } from '../../utils/firebasePhone';

const translations = {
    en: {
        backToLogin: "Back to Login",
        title: "Account Recovery",
        step1Desc: "Enter your registered phone number and PMDC to reset password.",
        step2Desc: "We sent a verification code by SMS to your phone.",
        step3Desc: "Review identity and proceed.",
        step4Desc: "Create a strong new password.",
        emailLabel: "Registered Phone Number",
        emailPlaceholder: "03001234567",
        pmdcLabel: "PMDC Number",
        pmdcPlaceholder: "6-10 Digit PMDC-ID",
        findAndSend: "Find & Send Verification",
        codeSentTo: "Verification code sent to",
        otpLabel: "6-Digit Code",
        otpPlaceholder: "••••••",
        verifyOTP: "Verify OTP Code",
        resendCode: "Resend Verification Code",
        identityVerified: "Identity Verified",
        cancel: "Cancel",
        thisIsMe: "This is Me",
        newPasswordLabel: "New Password",
        newPasswordPlaceholder: "••••••••",
        confirmPasswordLabel: "Confirm New Password",
        setNewPassword: "Set New Password",
        secureAuth: "Secure 256-bit encrypted authentication",
        errors: {
            requiredFields: "Both phone number and PMDC number are required",
            accountLocated: "Code sent by SMS to your phone!",
            accountNotFound: "Account not found",
            otpRequired: "Please enter the 6-digit verification code",
            otpIdentityVerified: "Identity Verified!",
            otpInvalid: "Invalid or expired code",
            passwordsMismatch: "Passwords do not match",
            passwordMinLength: "Password must be at least 8 characters",
            resetSuccess: "Password changed successfully!",
            resetFailed: "Failed to reset password"
        }
    },
    ur: {
        backToLogin: "لاگ ان پر واپس جائیں",
        title: "اکاؤنٹ کی بحالی",
        step1Desc: "پاس ورڈ ری سیٹ کرنے کے لیے اپنا رجسٹرڈ فون نمبر اور پی ایم ڈی سی درج کریں۔",
        step2Desc: "ہم نے آپ کے فون پر ایس ایم ایس کے ذریعے تصدیقی کوڈ بھیجا ہے۔",
        step3Desc: "شناخت کا جائزہ لیں اور آگے بڑھیں۔",
        step4Desc: "ایک مضبوط نیا پاس ورڈ بنائیں۔",
        emailLabel: "رجسٹرڈ فون نمبر",
        emailPlaceholder: "03001234567",
        pmdcLabel: "پی ایم ڈی سی نمبر",
        pmdcPlaceholder: "6-10 ہندسوں کا پٹ ایم ڈی سی آئی ڈی",
        findAndSend: "تلاش کریں اور تصدیق بھیجیں",
        codeSentTo: "تصدیقی کوڈ اس پر بھیجا گیا ہے",
        otpLabel: "6 ہندسوں کا کوڈ",
        otpPlaceholder: "••••••",
        verifyOTP: "او ٹی پی کوڈ کی تصدیق کریں",
        resendCode: "تصدیقی کوڈ دوبارہ بھیجیں",
        identityVerified: "شناخت کی تصدیق ہو گئی",
        cancel: "منسوخ کریں",
        thisIsMe: "یہ میں ہوں",
        newPasswordLabel: "نیا پاس ورڈ",
        newPasswordPlaceholder: "••••••••",
        confirmPasswordLabel: "نئے پاس ورڈ کی تصدیق کریں",
        setNewPassword: "نیا پاس ورڈ سیٹ کریں",
        secureAuth: "محفوظ 256 بٹ انکرپٹڈ تصدیق",
        errors: {
            requiredFields: "فون نمبر اور پی ایم ڈی سی نمبر دونوں درکار ہیں",
            accountLocated: "آپ کے فون پر ایس ایم ایس کوڈ بھیج دیا گیا ہے!",
            accountNotFound: "اکاؤنٹ نہیں ملا",
            otpRequired: "براہ کرم 6 ہندسوں کا تصدیقی کوڈ درج کریں",
            otpIdentityVerified: "شناخت کی تصدیق ہو گئی!",
            otpInvalid: "غلط یا میعاد ختم ہونے والا کوڈ",
            passwordsMismatch: "پاس ورڈ مماثل نہیں ہیں",
            passwordMinLength: "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے",
            resetSuccess: "پاس ورڈ کامیابی سے تبدیل ہو گیا!",
            resetFailed: "پاس ورڈ ری سیٹ کرنے میں ناکامی"
        }
    },
    sd: {
        backToLogin: "لاگ ان ڏانهن واپس",
        title: "اڪائونٽ بحالي",
        step1Desc: "پاسورڊ ري سيٽ ڪرڻ لاءِ پنهنجو رجسٽرڊ فون نمبر ۽ پي ايم ڊي سي داخل ڪريو.",
        step2Desc: "اسان توهان جي فون تي ايس ايم ايس ذريعي تصديقي ڪوڊ موڪليو آهي.",
        step3Desc: "سڃاڻپ جو جائزو وٺو ۽ اڳتي وڌو.",
        step4Desc: "هڪ مضبوط نئون پاسورڊ ٺاهيو.",
        emailLabel: "رجسٽرڊ فون نمبر",
        emailPlaceholder: "03001234567",
        pmdcLabel: "پي ايم ڊي سي نمبر",
        pmdcPlaceholder: "6-10 انگن جو پي ايم ڊي سي آئي ڊي",
        findAndSend: "ڳوليو ۽ تصديق موڪليو",
        codeSentTo: "تصديقي ڪوڊ هن تي موڪليو ويو آهي",
        otpLabel: "6 انگن جو ڪوڊ",
        otpPlaceholder: "••••••",
        verifyOTP: "او ٽي پي ڪوڊ جي تصديق ڪريو",
        resendCode: "تصديقي ڪوڊ ٻيهر موڪليو",
        identityVerified: "سڃاڻپ جي تصديق ٿي وئي",
        cancel: "رد ڪريو",
        thisIsMe: "هي مان آهيان",
        newPasswordLabel: "نئون پاسورڊ",
        newPasswordPlaceholder: "••••••••",
        confirmPasswordLabel: "نئين پاسورڊ جي تصديق ڪريو",
        setNewPassword: "نئون پاسورڊ سيٽ ڪريو",
        secureAuth: "محفوظ 256-bit انڪرپٽ ٿيل تصديق",
        errors: {
            requiredFields: "فون نمبر ۽ پي ايم ڊي سي نمبر ٻئي گهربل آهن",
            accountLocated: "توهان جي فون تي ايس ايم ايس ڪوڊ موڪليو ويو آهي!",
            accountNotFound: "اڪائونٽ نه مليو",
            otpRequired: "مهرباني ڪري 6 انگن جو تصديقي ڪوڊ داخل ڪريو",
            otpIdentityVerified: "سڃاڻپ جي تصديق ٿي وئي!",
            otpInvalid: "غلط يا ختم ٿيل ڪوڊ",
            passwordsMismatch: "پاسورڊ پاڻ ۾ نٿا ملن",
            passwordMinLength: "پاسورڊ گهٽ ۾ گهٽ 8 اکرن جو هجڻ گهرجي",
            resetSuccess: "پاسورڊ ڪاميابي سان تبديل ٿي ويو!",
            resetFailed: "پاسورڊ ري سيٽ ڪرڻ ۾ ناڪامي"
        }
    }
};

const DoctorForgotPassword = () => {
    const navigate = useNavigate();
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];

    const [method, setMethod] = useState('email'); // 'email' (default) or 'sms'
    const [step, setStep] = useState(1); // 1: Phone+PMDC, 2: SMS code, 3: Confirm, 4: Reset
    const [loading, setLoading] = useState(false);

    const [phone, setPhone] = useState('');
    const [pmdcNumber, setPmdcNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [otpConfirmation, setOtpConfirmation] = useState(null);
    const [idToken, setIdToken] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [doctorInfo, setDoctorInfo] = useState(null);

    // Guards against duplicate SMS sends (double-click race + impatient resends)
    const otpSendingRef = useRef(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (resendCooldown <= 0) return undefined;
        const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    // Step 1: Send SMS code via Firebase to the phone the doctor entered
    const handleSendCode = async (e) => {
        e.preventDefault();
        if (!phone || !pmdcNumber) {
            toast.error(t.errors.requiredFields);
            return;
        }
        if (otpSendingRef.current || resendCooldown > 0) return;
        otpSendingRef.current = true;
        setLoading(true);
        try {
            const confirmation = await sendPhoneOtp(phone);
            setOtpConfirmation(confirmation);
            setOtp('');
            setResendCooldown(60);
            toast.success(t.errors.accountLocated);
            setStep(2);
        } catch (error) {
            toast.error(getPhoneAuthErrorMessage(error));
        } finally {
            otpSendingRef.current = false;
            setLoading(false);
        }
    };

    // Step 2: Confirm the SMS code with Firebase, then match phone + PMDC
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (!otp || otp.trim().length !== 6) {
            toast.error(t.errors.otpRequired);
            return;
        }

        setLoading(true);
        try {
            const token = await confirmPhoneOtp(otpConfirmation, otp);
            const res = await api('/api/doctor/verify-phone-reset', {
                method: 'POST',
                body: JSON.stringify({ idToken: token, pmdcNumber })
            });
            if (res.success) {
                setIdToken(token);
                setDoctorInfo(res.data); // SECURELY RECEIVE INFO HERE
                toast.success(t.errors.otpIdentityVerified);
                setStep(3);
            }
        } catch (error) {
            const message = error?.code ? getPhoneAuthErrorMessage(error) : getErrorMessage(error, t.errors.otpInvalid);
            toast.error(message);
            if (error?.code === 'auth/code-expired') {
                setOtpConfirmation(null);
                setStep(1);
            }
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Reset Password with the Firebase-verified phone
    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error(t.errors.passwordsMismatch);
            return;
        }
        if (newPassword.length < 8) {
            toast.error(t.errors.passwordMinLength);
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/doctor/reset-password-phone', {
                method: 'POST',
                body: JSON.stringify({ idToken, pmdcNumber, newPassword })
            });
            if (res.success) {
                toast.success(t.errors.resetSuccess);
                navigate('/doctor/login');
            }
        } catch (error) {
            toast.error(getErrorMessage(error, t.errors.resetFailed));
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
                    {t.backToLogin}
                </button>

                <div className="bg-white dark:bg-[#0f172a] rounded-[2.5rem] shadow-2xl shadow-blue-900/10 dark:shadow-black/50 p-10 relative overflow-hidden border border-transparent dark:border-blue-900/30 transition-colors duration-300">
                    <div className="w-16 h-16 bg-blue-50 dark:bg-[#38b6ff]/10 rounded-2xl flex items-center justify-center mb-8">
                        <ShieldCheck className="w-8 h-8 text-[#38b6ff]" />
                    </div>

                    <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 mb-2">{t.title}</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mb-10">
                        {method === 'email' ? 'Enter your email and PMDC number. We will email you a code.' : step === 1 ? t.step1Desc :
                            step === 2 ? t.step2Desc :
                                step === 3 ? t.step3Desc : t.step4Desc}
                    </p>

                    {/* How to reset: email code (works everywhere) or SMS */}
                    <div className="grid grid-cols-2 gap-2 p-1 mb-6 rounded-2xl bg-slate-100 dark:bg-slate-800" role="tablist" aria-label="Reset method">
                        {[['email', 'Email code'], ['sms', 'SMS code']].map(([key, label]) => (
                            <button key={key} type="button" role="tab" aria-selected={method === key} onClick={() => setMethod(key)}
                                className={`py-2.5 rounded-xl text-sm font-black transition-colors ${method === key ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow' : 'text-slate-500'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                    {method === 'email' && <EmailCodeReset role="doctor" onDone={() => navigate('/doctor/login')} />}

                    {/* Step 1: Phone + PMDC */}
                    {method === 'sms' && step === 1 && (
                        <form onSubmit={handleSendCode} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.emailLabel}</label>
                                    <div className="relative">
                                        <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder={t.emailPlaceholder}
                                            autoComplete="tel"
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 shadow-sm"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.pmdcLabel}</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="text"
                                            value={pmdcNumber}
                                            onChange={(e) => setPmdcNumber(e.target.value)}
                                            placeholder={t.pmdcPlaceholder}
                                            className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-100 dark:focus:border-blue-900/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 uppercase shadow-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || resendCooldown > 0}
                                className="w-full py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-slate-200 dark:shadow-slate-950/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : resendCooldown > 0 ? `${resendCooldown}s` : t.findAndSend}
                            </button>
                        </form>
                    )}

                    {method === 'sms' && step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                            <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 mb-6 text-center">
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                    {t.codeSentTo} <br /><span className="text-slate-950 dark:text-white font-black text-sm" dir="ltr">{phone}</span>
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 text-center block">{t.otpLabel}</label>
                                <input
                                    type="text"
                                    maxLength="6"
                                    value={otp}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                    placeholder={t.otpPlaceholder}
                                    className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-[#38b6ff]/30 focus:bg-white dark:focus:bg-slate-700 rounded-2xl outline-none transition-all font-black text-2xl text-center text-slate-700 dark:text-slate-100 placeholder:text-slate-200 dark:placeholder:text-slate-700 tracking-[0.5em] shadow-sm"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : t.verifyOTP}
                            </button>

                            <button
                                type="button"
                                onClick={() => { setOtpConfirmation(null); setOtp(''); setStep(1); }}
                                className="w-full text-slate-400 text-xs font-bold hover:text-[#38b6ff] transition-colors"
                            >
                                {resendCooldown > 0 ? `${t.resendCode} (${resendCooldown}s)` : t.resendCode}
                            </button>
                        </form>
                    )}

                    {method === 'sms' && step === 3 && doctorInfo && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <div className="p-8 bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 rounded-3xl border border-[#38b6ff]/20 dark:border-[#38b6ff]/10 text-center space-y-4">
                                <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-[2rem] flex items-center justify-center mx-auto shadow-xl shadow-blue-500/5 ring-8 ring-[#38b6ff]/5">
                                    <CheckCircle className="w-10 h-10 text-[#38b6ff]" />
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#38b6ff] font-black uppercase tracking-[0.2em] mb-1">{t.identityVerified}</p>
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1 uppercase tracking-tight">Dr. {doctorInfo.name}</h3>
                                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{doctorInfo.email}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-sm uppercase tracking-widest transition-all"
                                >
                                    {t.cancel}
                                </button>
                                <button
                                    onClick={() => setStep(4)}
                                    className="flex-[2] py-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.05] active:scale-[0.95] transition-all"
                                >
                                    {t.thisIsMe}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 4: New Password */}
                    {method === 'sms' && step === 4 && (
                        <form onSubmit={handleResetPassword} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.newPasswordLabel}</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-[#38b6ff]/50" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder={t.newPasswordPlaceholder}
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
                                    <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1 block">{t.confirmPasswordLabel}</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-[#38b6ff]/50" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder={t.newPasswordPlaceholder}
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
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : t.setNewPassword}
                            </button>
                        </form>
                    )}

                    {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
                    <div id="recaptcha-container"></div>
                </div>

                <p className="mt-8 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    {t.secureAuth}
                </p>
            </div>
        </div>
    );
};

export default DoctorForgotPassword;
