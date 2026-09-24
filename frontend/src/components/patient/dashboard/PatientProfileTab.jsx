import React, { useState, useRef, useEffect } from 'react';
import { Camera, Moon, Sun, User, XCircle, ShieldCheck, Mail, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { useTranslation } from '../../../contexts/TranslationContext';
import api, { API_URL } from '../../../utils/api';
import { compressImage } from '../../../utils/imageCompression';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../../utils/toastMessages';
import ActiveSessionsPanel from '../../common/ActiveSessionsPanel';

const PatientProfileTab = ({ patient, setPatient, patientData }) => {
    const PAKISTANI_CITIES = [
        'Karachi', 'Lahore', 'Faisalabad', 'Rawalpindi', 'Gujranwala',
        'Peshawar', 'Multan', 'Hyderabad', 'Islamabad', 'Quetta',
        'Bahawalpur', 'Sargodha', 'Sialkot', 'Sukkur', 'Larkana',
        'Sheikhupura', 'Rahim Yar Khan', 'Jhang', 'Dera Ghazi Khan',
        'Gujrat', 'Sahiwal', 'Wah Cantt', 'Mardan', 'Kasur'
    ];
    const { isDark, toggleTheme } = useTheme();
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const translations = {
        en: {
            title: "Patient Profile",
            fullName: "Full Name",
            emailLabel: "Email Address (Non-Updatable)",
            securityNote: "Security: Email can only be updated by contact in footer",
            phoneLabel: "Phone Number",
            locationLabel: "City / Location",
            genderLabel: "Gender",
            bloodLabel: "Blood Type",
            cityPlaceholder: "Enter your city",
            selectBlood: "Select Blood Type",
            saveChanges: "Save Profile Changes",
            processing: "Processing...",
            guestNoteTitle: "You are browsing as a guest",
            guestNoteBody: "Please log in or sign up to save your profile and book appointments.",
            appearanceTitle: "Appearance Settings",
            themeMode: "Theme Mode",
            currently: "Currently:",
            dark: "Dark",
            light: "Light",
            photoPreview: "Photo Preview",
            photoPreviewNote: "Looks good? Confirm to update your profile photo.",
            cancel: "Cancel",
            updatePhoto: "Update Photo",
            updating: "Updating...",
            securityCheck: "Security Check",
            protectingProfile: "Protecting your profile",
            identityVerifyNote: "You are updating your profile information. Please verify your identity via email OTP to proceed.",
            verifyViaEmail: "Verify via Email",
            sendCode: "Send Verification Code",
            sending: "Sending...",
            enterCode: "Enter 6-Digit Code",
            verifyAndSave: "Verify & Save Profile",
            verifying: "Verifying...",
            changeEmailResend: "Change email or Resend code",
            profileSaved: "Profile saved successfully!",
            verificationSent: "Verification code sent to your email",
            identityVerified: "Identity verified!",
            errorProcessImage: "Failed to process image",
            photoUpdated: "Profile photo updated!",
            failSendCode: "Failed to send code",
            enterValidOTP: "Please enter valid 6-digit code",
            invalidCode: "Invalid code",
            verifyFail: "Verification failed",
            failUpdateProfile: "Failed to update profile",
            genders: { male: "Male", female: "Female", other: "Other" }
        },
        ur: {
            title: "مریض کا پروفائل",
            fullName: "مکمل نام",
            emailLabel: "ای میل ایڈریس (نا قابلِ تبدیلی)",
            securityNote: "سیکیورٹی: ای میل صرف فوٹر میں موجود رابطے کے ذریعے تبدیل کی جا سکتی ہے",
            phoneLabel: "فون نمبر",
            locationLabel: "شہر / مقام",
            genderLabel: "جنس",
            bloodLabel: "خون کا گروپ",
            cityPlaceholder: "اپنے شہر کا نام درج کریں",
            selectBlood: "خون کے گروپ کا انتخاب کریں",
            saveChanges: "پروفائل کی تبدیلیاں محفوظ کریں",
            processing: "کارروائی ہو رہی ہے...",
            guestNoteTitle: "آپ بطور مہمان براؤز کر رہے ہیں",
            guestNoteBody: "اپنا پروفائل محفوظ کرنے اور اپوائنٹمنٹس بک کرنے کے لیے براہ کرم لاگ ان یا سائن اپ کریں۔",
            appearanceTitle: "ظاہری شکل کی ترتیبات",
            themeMode: "تھیم موڈ",
            currently: "فی الحال:",
            dark: "ڈارک",
            light: "لائٹ",
            photoPreview: "تصویر کا پیش نظارہ",
            photoPreviewNote: "ٹھیک ہے؟ اپنی پروفائل فوٹو اپ ڈیٹ کرنے کے لیے تصدیق کریں۔",
            cancel: "منسوخ کریں",
            updatePhoto: "تصویر اپ ڈیٹ کریں",
            updating: "اپ ڈیٹ ہو رہا ہے...",
            securityCheck: "سیکیورٹی چیک",
            protectingProfile: "آپ کے پروفائل کی حفاظت",
            identityVerifyNote: "آپ اپنی پروفائل کی معلومات اپ ڈیٹ کر رہے ہیں۔ آگے بڑھنے کے لیے براہ کرم ای میل OTP کے ذریعے اپنی شناخت کی تصدیق کریں۔",
            verifyViaEmail: "ای میل کے ذریعے تصدیق کریں",
            sendCode: "تصدیقی کوڈ بھیجیں",
            sending: "بھیجا جا رہا ہے...",
            enterCode: "6 ہندسوں کا کوڈ درج کریں",
            verifyAndSave: "تصدیق اور پروفائل محفوظ کریں",
            verifying: "تصدیق ہو رہی ہے...",
            changeEmailResend: "ای میل تبدیل کریں یا کوڈ دوبارہ بھیجیں",
            profileSaved: "پروفائل کامیابی سے محفوظ ہو گیا!",
            verificationSent: "تصدیقی کوڈ آپ کے ای میل پر بھیج دیا گیا ہے",
            identityVerified: "شناخت کی تصدیق ہو گئی!",
            errorProcessImage: "تصویر پر کارروائی کرنے میں ناکامی",
            photoUpdated: "پروفائل فوٹو اپ ڈیٹ ہو گئی!",
            failSendCode: "کوڈ بھیجنے میں ناکامی",
            enterValidOTP: "براہ کرم درست 6 ہندسوں کا کوڈ درج کریں",
            invalidCode: "غلط کوڈ",
            verifyFail: "تصدیق میں ناکامی",
            failUpdateProfile: "پروفائل اپ ڈیٹ کرنے میں ناکامی",
            genders: { male: "مرد", female: "خواتین", other: "دیگر" }
        },
        sd: {
            title: "مريض جو پروفائيل",
            fullName: "پورو نالو",
            emailLabel: "اي ميل ايڊريس (غير تبديل ٿيندڙ)",
            securityNote: "سيڪيورٽي: اي ميل صرف فوٽر ۾ موجود رابطي جي ذريعي تبديل ٿي سگهي ٿي",
            phoneLabel: "فون نمبر",
            locationLabel: "شهر / مقام",
            genderLabel: "جنس",
            bloodLabel: "رت جو گروپ",
            cityPlaceholder: "پنهنجي شهر جو نالو لکو",
            selectBlood: "رت جو گروپ چونڊيو",
            saveChanges: "پروفائيل ۾ تبديليون محفوظ ڪريو",
            processing: "ڪم جاري آهي...",
            guestNoteTitle: "توهان مهمان طور براؤز ڪري رهيا آهيو",
            guestNoteBody: "پنهنجي پروفائيل کي محفوظ ڪرڻ ۽ اپائنٽمينٽ بڪ ڪرڻ لاءِ مهرباني ڪري لاگ ان ڪريو.",
            appearanceTitle: "ظاهري شڪل جون ترتيبون",
            themeMode: "ٿيم موڊ",
            currently: "في الحال:",
            dark: "ڊارڪ",
            light: "لائيٽ",
            photoPreview: "فوٽو جو پيش نظارو",
            photoPreviewNote: "ٺيڪ آهي؟ پنهنجي پروفائيل فوٽو اپڊيٽ ڪرڻ لاءِ تصديق ڪريو.",
            cancel: "رد ڪريو",
            updatePhoto: "فوٽو اپڊيٽ ڪريو",
            updating: "اپڊيٽ ٿي رهيو آهي...",
            securityCheck: "سيڪيورٽي چيڪ",
            protectingProfile: "توهان جي پروفائيل جي حفاظت",
            identityVerifyNote: "توهان پنهنجي پروفائيل جي معلومات اپڊيٽ ڪري رهيا آهيو. اڳتي وڌڻ لاءِ مهرباني ڪري اي ميل OTP ذريعي تصديق ڪريو.",
            verifyViaEmail: "اي ميل ذريعي تصديق ڪريو",
            sendCode: "تصديقي ڪوڊ موڪليو",
            sending: "موڪليو پيو وڃي...",
            enterCode: "6 هندسن جو ڪوڊ لکو",
            verifyAndSave: "تصديق ۽ پروفائيل محفوظ ڪريو",
            verifying: "تصديق ٿي رهي آهي...",
            changeEmailResend: "اي ميل تبديل ڪريو يا ڪوڊ ٻيهر موڪليو",
            profileSaved: "پروفائيل ڪاميابي سان محفوظ ٿي ويو!",
            verificationSent: "تصديقي ڪوڊ توهان جي اي ميل تي موڪليو ويو آهي",
            identityVerified: "سڃاڻپ جي تصديق ٿي وئي!",
            errorProcessImage: "فوٽو تي ڪم ڪرڻ ۾ ناڪامي ٿي",
            photoUpdated: "پروفائيل فوٽو اپڊيٽ ٿي وئي!",
            failSendCode: "ڪوڊ موڪلڻ ۾ ناڪامي",
            enterValidOTP: "مهرباني ڪري صحيح 6 هندسن جو ڪوڊ لکو",
            invalidCode: "غلط ڪوڊ",
            verifyFail: "تصديق ۾ ناڪامي",
            failUpdateProfile: "پروفائيل اپڊيٽ ڪرڻ ۾ ناڪامي",
            genders: { male: "مرد", female: "عورت", other: "ٻيا" }
        }
    };

    const t = translations[activeLang];
    const fileInputRef = useRef(null);

    const [patientEdit, setPatientEdit] = useState({ ...patient });
    const [saving, setSaving] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [showVerificationModal, setShowVerificationModal] = useState(false);
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [verifying, setVerifying] = useState(false);

    const getProfileImageUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        const baseUrl = (API_URL || 'http://localhost:5000').replace(/\/$/, "");
        return `${baseUrl}/${url.replace(/\\/g, '/').replace(/^\//, '')}`;
    };

    useEffect(() => {
        setPatientEdit({ ...patient });
    }, [patient]);

    const handleSendOTP = async () => {
        try {
            setVerifying(true);
            const result = await api('/api/patient/send-otp', {
                method: 'POST',
                body: JSON.stringify({ email: patientData?.email })
            });

            if (result.success) {
                setOtpSent(true);
                toast.success(t.verificationSent);
            } else {
                toast.error(getErrorMessage(result, t.failSendCode));
            }
        } catch (error) {
            toast.error(t.failSendCode);
        } finally {
            setVerifying(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp || otp.length !== 6) {
            toast.error('Please enter valid 6-digit code');
            return;
        }

        try {
            setVerifying(true);
            const result = await api('/api/patient/verify-otp', {
                method: 'POST',
                body: JSON.stringify({
                    email: patientData?.email,
                    otp
                })
            });

            if (result.success) {
                setShowVerificationModal(false);
                setOtp('');
                setOtpSent(false);
                toast.success(t.identityVerified);
                performUpdate();
            } else {
                toast.error(getErrorMessage(result, t.invalidCode));
            }
        } catch (error) {
            toast.error(t.verifyFail);
        } finally {
            setVerifying(false);
        }
    };

    const handleUpdateProfile = (e) => {
        if (e) e.preventDefault();
        const fields = ['name', 'phone', 'location', 'gender', 'bloodGroup'];
        let hasChanges = false;

        for (const field of fields) {
            let oldVal = patient[field];
            let newVal = patientEdit[field];

            if (field === 'phone') {
                oldVal = (oldVal || '').toString().replace(/^\+92/, '').trim();
                newVal = (newVal || '').toString().replace(/^\+92/, '').trim();
            }

            const nOld = oldVal === null || oldVal === undefined ? '' : String(oldVal).trim();
            const nNew = newVal === null || newVal === undefined ? '' : String(newVal).trim();

            if (nOld !== nNew) {
                hasChanges = true;
                break;
            }
        }

        if (hasChanges) {
            setShowVerificationModal(true);
            return;
        }

        performUpdate();
    };

    const performUpdate = async () => {
        setSaving(true);
        try {
            const res = await api('/api/patient/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    name: patientEdit.name,
                    phone: patientEdit.phone ? (patientEdit.phone.startsWith('+92') ? patientEdit.phone : '+92' + patientEdit.phone.replace(/^0+/, '')) : '',
                    city: patientEdit.location,
                    gender: patientEdit.gender,
                    bloodGroup: patientEdit.bloodGroup
                })
            });
            if (res.success) {
                const updated = {
                    ...patientEdit,
                    bloodGroup: res.data?.bloodGroup ?? patientEdit.bloodGroup,
                    gender: res.data?.gender ?? patientEdit.gender,
                    phone: res.data?.phone ?? patientEdit.phone,
                    name: res.data?.name ?? patientEdit.name,
                };
                setPatient(updated);
                setPatientEdit(updated);
                const stored = JSON.parse(localStorage.getItem('patientData') || '{}');
                localStorage.setItem('patientData', JSON.stringify({
                    ...stored,
                    ...res.data,
                    role: 'patient',
                    isAuthenticated: true
                }));
                window.dispatchEvent(new Event('patientProfileUpdated'));
                toast.success(t.profileSaved);
            }
        } catch (err) {
            toast.error(getErrorMessage(err, t.failUpdateProfile));
        } finally {
            setSaving(false);
        }
    };

    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const compressedFile = await compressImage(file, {
                    maxWidth: 1024,
                    maxHeight: 1024,
                    quality: 0.7
                });

                setPreviewUrl(URL.createObjectURL(compressedFile));
                setSelectedFile(compressedFile);
                setShowPreviewModal(true);
            } catch (error) {
                console.error('Compression error:', error);
                toast.error(t.errorProcessImage);
            }
        }
    };

    return (
        <>
            <div className={`animate-in fade-in slide-in-from-bottom-8 duration-700 ${isRTL ? 'text-right local-font' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
                <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
                <div className="bg-white dark:bg-slate-900 rounded-3xl md:rounded-[3rem] p-6 md:p-12 shadow-xl border border-slate-50 dark:border-slate-800 max-w-4xl mx-auto mt-20 md:mt-32">
                    <div className="text-center mb-10">
                        <div className="relative inline-block mb-10 md:mb-14 -mt-[5rem] md:-mt-[7rem] z-10">
                            {patient.profileImage && !patient.profileImage.includes('dicebear') ? (
                                <img
                                    src={getProfileImageUrl(patient.profileImage)}
                                    alt="Profile"
                                    className="w-24 h-24 md:w-36 md:h-36 rounded-full object-cover shadow-2xl bg-white"
                                />
                            ) : (
                                <div className="w-24 h-24 md:w-36 md:h-36 rounded-full shadow-2xl flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
                                    <User className="w-12 h-12 md:w-20 md:h-20 text-blue-200" />
                                </div>
                            )}
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className={`absolute bottom-1 right-1 md:bottom-2 md:right-2 p-3 md:p-4 bg-[#1a73e8] text-white rounded-full hover:bg-[#7ed957] hover:scale-110 hover:shadow-[0_0_20px_rgba(126,217,87,0.6)] active:scale-90 transition-all shadow-xl z-20 ${isRTL ? 'right-auto left-1 md:left-2' : ''}`}
                            >
                                <Camera className="w-5 h-5 md:w-6 md:h-6" />
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
                        </div>
                        <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">{patient.name}</h2>
                        {patientData?.email && <p className="text-xs md:text-sm text-slate-400 font-bold">{patientData.email}</p>}
                    </div>

                    <div className="space-y-8">
                        <div>
                            <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.fullName}</label>
                            <input
                                type="text"
                                value={patientEdit.name}
                                onChange={(e) => setPatientEdit({ ...patientEdit, name: e.target.value })}
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 shadow-sm border border-slate-100 dark:border-slate-700"
                            />
                        </div>

                        {patientData?.email && (
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.emailLabel}</label>
                                <div className="relative group">
                                    <input
                                        type="email"
                                        value={patientData.email}
                                        disabled
                                        className="w-full px-6 py-4 bg-slate-100/50 dark:bg-slate-800/50 rounded-2xl font-bold text-slate-500 dark:text-slate-400 cursor-not-allowed border-2 border-slate-100 dark:border-slate-800 mb-1 shadow-inner"
                                    />
                                    <div className={`flex items-center gap-1.5 ml-2 mr-2 text-[10px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest opacity-80 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <AlertCircle className="w-3 h-3 shrink-0" />
                                        <span>{t.securityNote}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.phoneLabel}</label>
                                <div className={`flex shadow-sm rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <div className={`inline-flex items-center px-4 py-4 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 font-black text-xs ${isRTL ? 'border-l' : 'border-r'}`} dir="ltr">
                                        +92
                                    </div>
                                    <input
                                        type="tel"
                                        value={patientEdit.phone?.replace(/^\+92/, '') || ''}
                                        onChange={(e) => setPatientEdit({ ...patientEdit, phone: e.target.value })}
                                        maxLength="11"
                                        className="flex-1 px-6 py-4 bg-slate-50 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                        placeholder="03XXXXXXXXX"
                                        dir="ltr"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.locationLabel}</label>
                                <input
                                    type="text"
                                    list="pakistani-cities"
                                    value={patientEdit.location}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, location: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 shadow-sm border border-slate-100 dark:border-slate-700"
                                    placeholder={t.cityPlaceholder}
                                />
                                <datalist id="pakistani-cities">
                                    {PAKISTANI_CITIES.map(city => (
                                        <option key={city} value={city} />
                                    ))}
                                </datalist>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.genderLabel}</label>
                                <select
                                    value={patientEdit.gender}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, gender: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 shadow-sm border border-slate-100 dark:border-slate-700"
                                >
                                    <option value="male">{t.genders.male}</option>
                                    <option value="female">{t.genders.female}</option>
                                    <option value="other">{t.genders.other}</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2 mr-2">{t.bloodLabel}</label>
                                <select
                                    value={patientEdit.bloodGroup || ''}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, bloodGroup: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 shadow-sm border border-slate-100 dark:border-slate-700"
                                >
                                    <option value="">{t.selectBlood}</option>
                                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                                </select>
                            </div>
                        </div>

                        {/* PREFERRED SAVE ACTION POSITION: AT THE END OF FORM INFORMATION */}
                        <div className="pt-6">
                            {patientData?.email ? (
                                <button
                                    onClick={handleUpdateProfile}
                                    disabled={saving}
                                    className="w-full py-5 md:py-6 bg-gradient-to-r from-[#1a73e8] to-[#0f172a] hover:from-[#7ed957] hover:to-[#6bc24a] text-white rounded-[2rem] font-black uppercase tracking-widest hover:scale-[1.01] active:scale-[0.98] transition-all shadow-[0_20px_50px_-15px_rgba(56,182,255,0.4)] hover:shadow-[0_20px_50px_-15px_rgba(126,217,87,0.4)] text-sm md:text-xl border-b-[6px] border-black/20"
                                >
                                    {saving ? t.processing : t.saveChanges}
                                </button>
                            ) : (
                                <div className="p-8 bg-blue-50/50 dark:bg-blue-900/10 rounded-[2rem] border-2 border-dashed border-blue-200 dark:border-blue-800 text-center">
                                    <p className="text-sm font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">{t.guestNoteTitle}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-bold italic">{t.guestNoteBody}</p>
                                </div>
                            )}
                        </div>

                        {/* Appearance Settings Section */}
                        <div className="mt-12 pt-10 border-t-2 border-slate-100 dark:border-slate-800">
                            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight mb-6 flex items-center gap-3">
                                <Sparkles className={`w-6 h-6 text-[#38b6ff] ${isRTL ? 'ml-3' : 'mr-3'}`} />
                                {t.appearanceTitle}
                            </h3>
                            <div className="flex items-center justify-between p-4 md:p-8 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-700 shadow-sm group">
                                <div className={`flex items-center gap-4 md:gap-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <div className={`w-12 h-12 md:w-16 md:h-16 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center transition-all duration-500 ${isDark ? 'bg-blue-500/20 text-blue-400 shadow-lg shadow-blue-500/10' : 'bg-amber-100 text-amber-600 shadow-lg shadow-amber-500/10'}`}>
                                        {isDark ? <Moon className="w-6 h-6 md:w-8 md:h-8" /> : <Sun className="w-6 h-6 md:w-8 md:h-8" />}
                                    </div>
                                    <div>
                                        <p className="text-base md:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">{t.themeMode}</p>
                                        <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                                            {t.currently} <span className={isDark ? 'text-[#38b6ff]' : 'text-amber-500'}>{isDark ? t.dark : t.light}</span>
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={toggleTheme}
                                    className={`relative inline-flex h-10 w-20 items-center rounded-full transition-all duration-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 ${isDark ? 'bg-blue-600' : 'bg-slate-200 shadow-inner'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-8 w-8 transform rounded-full bg-white shadow-xl transition-transform duration-500 ${isDark ? 'translate-x-11 scale-90' : 'translate-x-1'
                                            }`}
                                    />
                                </button>
                            </div>
                        </div>

                        {patientData?.email ? (
                            <div className="mt-12 pt-10 border-t-2 border-slate-100 dark:border-slate-800">
                                <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 md:p-8">
                                    <ActiveSessionsPanel role="patient" />
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* MODALS */}
            {showPreviewModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[9999] p-6" dir={isRTL ? 'rtl' : 'ltr'}>
                    <div className="bg-white rounded-[4rem] shadow-2xl max-w-lg w-full overflow-hidden p-12 space-y-12">
                        <div className="text-center space-y-4">
                            <h2 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">{t.photoPreview}</h2>
                            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">{t.photoPreviewNote}</p>
                        </div>
                        <div className="flex justify-center">
                            <img src={previewUrl} className="h-64 w-64 rounded-[3.5rem] object-cover ring-[12px] ring-slate-50 shadow-2xl" alt="Profile photo preview before upload" width={256} height={256} loading="lazy" decoding="async" />
                        </div>
                        <div className={`flex gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <button
                                onClick={() => setShowPreviewModal(false)}
                                className="flex-1 py-6 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700"
                            >
                                {t.cancel}
                            </button>
                            <button
                                onClick={async () => {
                                    setUploading(true);
                                    const fd = new FormData();
                                    fd.append('profileImage', selectedFile);
                                    try {
                                        const res = await api('/api/patient/profile/upload-image', { method: 'POST', body: fd });
                                        if (res.success) {
                                            const newImg = res.data.profileImage.startsWith('http') ? res.data.profileImage : `${API_URL.replace(/\/$/, "")}/${res.data.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`;
                                            setPatient(prev => ({ ...prev, profileImage: newImg }));
                                            const stored = JSON.parse(localStorage.getItem('patientData') || '{}');
                                            localStorage.setItem('patientData', JSON.stringify({ ...stored, profileImage: newImg }));
                                            setShowPreviewModal(false);
                                            toast.success(t.photoUpdated);
                                        }
                                    } catch (err) { toast.error(getErrorMessage(err, t.failUpdateProfile)); }
                                    setUploading(false);
                                }}
                                className="flex-[2] py-6 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20"
                            >
                                {uploading ? t.updating : t.updatePhoto}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Verification Modal */}
            {showVerificationModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in" dir={isRTL ? 'rtl' : 'ltr'}>
                    <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-scale-up">
                        <div className="p-8 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                            <div className="flex items-center justify-between">
                                <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-[1.2rem] flex items-center justify-center">
                                        <ShieldCheck className="w-6 h-6" />
                                    </div>
                                    <div className={isRTL ? 'text-right' : 'text-left'}>
                                        <h3 className="text-xl font-black uppercase tracking-tight">{t.securityCheck}</h3>
                                        <p className="text-blue-100 text-[10px] font-bold mt-0.5 tracking-wider">{t.protectingProfile}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        setShowVerificationModal(false);
                                        setOtp('');
                                        setOtpSent(false);
                                    }}
                                    className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                                >
                                    <XCircle className="w-6 h-6" />
                                </button>
                            </div>
                        </div>

                        <div className="p-8 space-y-8">
                            <div className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-3xl border border-blue-100 dark:border-blue-900/30">
                                <p className={`text-sm text-slate-700 dark:text-slate-300 font-bold leading-relaxed ${isRTL ? 'text-right' : 'text-left'}`}>
                                    {t.identityVerifyNote}
                                </p>
                            </div>

                            {!otpSent ? (
                                <div className="space-y-6">
                                    <div className={`flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                                            <Mail className="w-5 h-5 text-blue-500" />
                                        </div>
                                        <div className={`flex-1 overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.verifyViaEmail}</p>
                                            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate" dir="ltr">{patientData?.email}</p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleSendOTP}
                                        disabled={verifying}
                                        className="w-full py-5 bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {verifying ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                                        {verifying ? t.sending : t.sendCode}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                                    <div className="space-y-2">
                                        <label className={`text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mr-2 block ${isRTL ? 'text-right' : ''}`}>{t.enterCode}</label>
                                        <input
                                            type="text"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            placeholder="······"
                                            className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl text-center text-3xl font-black tracking-widest text-slate-800 dark:text-white transition-all outline-none"
                                            dir="ltr"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-3">
                                        <button
                                            onClick={handleVerifyOTP}
                                            disabled={verifying || otp.length !== 6}
                                            className="w-full py-5 bg-[#7ed957] text-white rounded-2xl font-black uppercase tracking-widest hover:bg-[#6bc24a] transition-all shadow-xl shadow-green-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                                        >
                                            {verifying ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                                            {verifying ? t.verifying : t.verifyAndSave}
                                        </button>
                                        <button
                                            onClick={() => setOtpSent(false)}
                                            disabled={verifying}
                                            className="w-full py-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[10px] font-black uppercase tracking-widest transition-all"
                                        >
                                            {t.changeEmailResend}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            <style dangerouslySetInnerHTML={{
                __html: `
                .animate-fade-in { animation: fadeIn 0.3s ease-out; }
                .animate-scale-up { animation: scaleUp 0.3s ease-out; }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes scaleUp { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
            `}} />
        </>
    );
};

export default PatientProfileTab;
