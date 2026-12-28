import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Mail, CheckCircle, Lock, ArrowLeft, Loader2, ShieldCheck, Eye, EyeOff, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        backToLogin: "Back to Login",
        title: "Account Recovery",
        step1Desc: "Enter your registered email to reset your password.",
        step2Desc: "We sent a verification code to your WhatsApp number, or to your email.",
        step3Desc: "Review identity and proceed.",
        step4Desc: "Create a strong new password.",
        emailLabel: "Registered Email",
        emailPlaceholder: "e.g. assistant@clinic.com",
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
        secureAuth: "HIPAA Compliant · Secured Encrypted Link",
        errors: {
            requiredFields: "Email address is required",
            accountLocated: "Account located! Verification code sent to your WhatsApp number, or to your email.",
            accountNotFound: "Account not found",
            otpRequired: "Please enter the 6-digit verification code",
            otpIdentityVerified: "Identity Verified!",
            otpInvalid: "Invalid or expired code",
            passwordsMismatch: "Passwords do not match",
            passwordMinLength: "Password must be at least 6 characters",
            resetSuccess: "Password changed successfully!",
            resetFailed: "Failed to reset password"
        }
    },
    ur: {
        backToLogin: "لاگ ان پر واپس جائیں",
        title: "اکاؤنٹ کی بحالی",
        step1Desc: "پاس ورڈ ری سیٹ کرنے کے لیے اپنی ای میل درج کریں۔",
        step2Desc: "ہم نے آپ کے ای میل پر ایک تصدیقی کوڈ بھیجا ہے۔",
        step3Desc: "شناخت کا جائزہ لیں اور آگے بڑھیں۔",
        step4Desc: "ایک مضبوط نیا پاس ورڈ بنائیں۔",
        emailLabel: "رجسٹرڈ ای میل",
        emailPlaceholder: "مثال کے طور پر assistant@clinic.com",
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
        secureAuth: "محفوظ اور تصدیق شدہ لنک",
        errors: {
            requiredFields: "ای میل ایڈریس درکار ہے",
            accountLocated: "اکاؤنٹ مل گیا! تصدیقی کوڈ بھیج دیا گیا ہے۔",
            accountNotFound: "اکاؤنٹ نہیں ملا",
            otpRequired: "تصدیقی کوڈ درج کریں",
            otpIdentityVerified: "شناخت کی تصدیق ہو گئی!",
            otpInvalid: "غلط یا میعاد ختم ہونے والا کوڈ",
            passwordsMismatch: "پاس ورڈ مماثل نہیں ہیں",
            passwordMinLength: "پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے",
            resetSuccess: "پاس ورڈ کامیابی سے تبدیل ہو گیا!",
            resetFailed: "پاس ورڈ ری سیٹ کرنے میں ناکامی"
        }
    },
    sd: {
        backToLogin: "لاگ ان ڏانهن واپس",
        title: "اڪائونٽ بحالي",
        step1Desc: "پاسورڊ ري سيٽ ڪرڻ لاءِ پنهنجي اي ميل داخل ڪريو.",
        step2Desc: "اسان توهان جي اي ميل تي تصديقي ڪوڊ موڪليو آهي.",
        step3Desc: "سڃاڻپ جو جائزو وٺو ۽ اڳتي وڌو.",
        step4Desc: "هڪ مضبوط نئون پاسورڊ ٺاهيو.",
        emailLabel: "رجسٽرڊ اي ميل",
        emailPlaceholder: "مثال طور assistant@clinic.com",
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
        secureAuth: "محفوظ لنڪ",
        errors: {
            requiredFields: "اي ميل گهربل آهي",
            accountLocated: "اڪائونٽ ملي ويو! تصديقي ڪوڊ موڪليو ويو آهي.",
            accountNotFound: "اڪائونٽ نه مليو",
            otpRequired: "تصديقي ڪوڊ داخل ڪريو",
            otpIdentityVerified: "سڃاڻپ جي تصديق ٿي وئي!",
            otpInvalid: "غلط يا ختم ٿيل ڪوڊ",
            passwordsMismatch: "پاسورڊ پاڻ ۾ نٿا ملن",
            passwordMinLength: "پاسورڊ گهٽ ۾ گهٽ 6 اکرن جو هجڻ گهرجي",
            resetSuccess: "پاسورڊ ڪاميابي سان تبديل ٿي ويو!",
            resetFailed: "پاسورڊ ري سيٽ ڪرڻ ۾ ناڪامي"
        }
    }
};

const AssistantForgotPassword = () => {
    const navigate = useNavigate();
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];

    const [step, setStep] = useState(1); // 1: Search, 2: OTP, 3: Confirm, 4: Reset
    const [loading, setLoading] = useState(false);

    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [assistantInfo, setAssistantInfo] = useState(null);

    // Step 1: Find Account & Send OTP
    const handleFindAndSendOTP = async (e) => {
        e?.preventDefault();
        if (!email) {
            toast.error(t.errors.requiredFields);
            return;
        }

        setLoading(true);
        try {
            // Find account
            await api('/api/clinic/assistant/find-account', {
                method: 'POST',
                skipAuth: true,
                body: { email }
            });

            // Send OTP
            await api('/api/clinic/assistant/send-otp', {
                method: 'POST',
                skipAuth: true,
                body: { email }
            });

            toast.success(t.errors.accountLocated);
            setStep(2);
        } catch (error) {
            toast.error(getErrorMessage(error, t.errors.accountNotFound));
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (!otp) {
            toast.error(t.errors.otpRequired);
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/clinic/assistant/verify-otp', {
                method: 'POST',
                skipAuth: true,
                body: { email, otp }
            });
            if (res.success) {
                setAssistantInfo(res.data);
                toast.success(t.errors.otpIdentityVerified);
                setStep(3);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, t.errors.otpInvalid));
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Reset Password
    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error(t.errors.passwordsMismatch);
            return;
        }
        if (newPassword.length < 6) {
            toast.error(t.errors.passwordMinLength);
            return;
        }

        setLoading(true);
        try {
            const res = await api('/api/clinic/assistant/reset-password', {
                method: 'POST',
                skipAuth: true,
                body: { email, otp, newPassword }
            });
            if (res.success) {
                toast.success(t.errors.resetSuccess);
                navigate('/assistant/login');
            }
        } catch (error) {
            toast.error(getErrorMessage(error, t.errors.resetFailed));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans text-slate-100">
            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#7ed957]/5 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#38b6ff]/5 rounded-full blur-[100px] pointer-events-none" />

            <div className="max-w-md w-full relative z-10">
                {/* Back Button */}
                <button
                    onClick={() => navigate('/assistant/login')}
                    className="flex items-center text-slate-400 hover:text-[#38b6ff] font-bold text-sm mb-6 transition-colors group bg-transparent border-none cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                    {t.backToLogin}
                </button>

                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#7ed957] to-[#38b6ff]" />

                    <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                        <ShieldCheck className="w-6 h-6 text-[#38b6ff]" />
                    </div>

                    <h1 className="text-2xl font-black tracking-tight text-white mb-2">{t.title}</h1>
                    <p className="text-slate-400 text-xs font-medium mb-8">
                        {step === 1 ? t.step1Desc :
                            step === 2 ? t.step2Desc :
                                step === 3 ? t.step3Desc : t.step4Desc}
                    </p>

                    {/* Step 1: Find Account */}
                    {step === 1 && (
                        <form onSubmit={handleFindAndSendOTP} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.emailLabel}</label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder={t.emailPlaceholder}
                                        className="w-full pl-11 pr-4 py-3.5 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-600 transition-all text-sm font-bold"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-[#38b6ff]/10 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t.findAndSend}
                            </button>
                        </form>
                    )}

                    {/* Step 2: OTP Verification */}
                    {step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                            <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-2xl text-center">
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                    {t.codeSentTo} <br /><span className="text-[#38b6ff] font-black text-sm">{email}</span>
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 text-center block">{t.otpLabel}</label>
                                <input
                                    type="text"
                                    maxLength="6"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    placeholder={t.otpPlaceholder}
                                    className="w-full px-4 py-4 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-800 transition-all font-black text-2xl text-center tracking-[0.5em]"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-[#38b6ff]/10 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t.verifyOTP}
                            </button>

                            <button
                                type="button"
                                onClick={handleFindAndSendOTP}
                                className="w-full text-slate-500 text-xs font-bold hover:text-[#38b6ff] transition-colors bg-transparent border-none cursor-pointer"
                            >
                                {t.resendCode}
                            </button>
                        </form>
                    )}

                    {/* Step 3: Identity Confirmed */}
                    {step === 3 && assistantInfo && (
                        <div className="space-y-6">
                            <div className="p-6 bg-slate-950/40 border border-slate-800 rounded-2xl text-center space-y-4">
                                <div className="w-16 h-16 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center mx-auto shadow-md">
                                    <CheckCircle className="w-8 h-8 text-[#7ed957]" />
                                </div>
                                <div>
                                    <p className="text-[9px] text-[#7ed957] font-black uppercase tracking-[0.2em] mb-1">{t.identityVerified}</p>
                                    <h3 className="text-lg font-black text-white uppercase tracking-tight">{assistantInfo.name}</h3>
                                    <p className="text-xs font-medium text-slate-400">{assistantInfo.email}</p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer border-none"
                                >
                                    {t.cancel}
                                </button>
                                <button
                                    onClick={() => setStep(4)}
                                    className="flex-[2] bg-[#38b6ff] hover:bg-[#2aa3eb] text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-[#38b6ff]/10 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border-none"
                                >
                                    {t.thisIsMe}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Reset Password */}
                    {step === 4 && (
                        <form onSubmit={handleResetPassword} className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.newPasswordLabel}</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder={t.newPasswordPlaceholder}
                                            className="w-full pl-11 pr-12 py-3.5 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-600 transition-all text-sm font-bold"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors bg-transparent border-none cursor-pointer"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{t.confirmPasswordLabel}</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder={t.newPasswordPlaceholder}
                                            className="w-full pl-11 pr-12 py-3.5 bg-slate-950/60 border border-slate-800 rounded-xl outline-none focus:border-[#38b6ff]/50 focus:bg-slate-950 text-white placeholder-slate-600 transition-all text-sm font-bold"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#38b6ff] hover:bg-[#2aa3eb] text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-[#38b6ff]/10 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer border-none"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t.setNewPassword}
                            </button>
                        </form>
                    )}
                </div>

                <div className="mt-8 text-center text-[10px] text-slate-600 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                    <Building2 className="w-3.5 h-3.5" /> {t.secureAuth}
                </div>
            </div>
        </div>
    );
};

export default AssistantForgotPassword;
