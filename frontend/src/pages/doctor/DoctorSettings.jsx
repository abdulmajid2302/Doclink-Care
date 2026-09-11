import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from '../../contexts/TranslationContext';
import {
    Moon,
    Sun,
    Bell,
    Lock,
    User,
    Mail,
    Save,
    Loader2,
    Eye,
    EyeOff,
    Building2,
    ChevronRight,
    ArrowRight,
    ArrowLeft
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST, beginLogoutOnce, showLogoutConfirmToast, showLogoutSuccessToast } from '../../utils/toastMessages';
import api from '../../utils/api';
import Skeleton from '../../components/common/Skeleton';
import ActiveSessionsPanel from '../../components/common/ActiveSessionsPanel';

const translations = {
    en: {
        settings: "Settings",
        managePrefs: "Manage your account preferences and settings",
        quickActions: "Quick Actions",
        profileSettingsLabel: "Profile Settings",
        updatePersonal: "Update personal information",
        manageClinicsLabel: "Manage Clinics",
        addConfigure: "Add & configure clinic locations",
        appearance: "Appearance",
        themeMode: "Theme Mode",
        current: "Current",
        dark: "Dark",
        light: "Light",
        mode: "Mode",
        notifications: "Notifications",
        emailNotifications: "Email Notifications",
        receiveViaEmail: "Receive notifications via email",
        appointmentReminders: "Appointment Reminders (Email)",
        receiveReminder: "Receive an email reminder 24 hours before each appointment",
        privacy: "Privacy",
        profileVisibility: "Profile Visibility",
        public: "Public - Visible to all patients",
        private: "Private - Only visible to your patients",
        security: "Security",
        currentPassword: "Current Password",
        newPassword: "New Password",
        confirmPassword: "Confirm New Password",
        enterCurrent: "Enter current password",
        enterNew: "Enter new password",
        confirmNew: "Confirm new password",
        changePassword: "Change Password",
        changing: "Changing...",
        logoutHeading: "Do you really want to logout, Dr.",
        logout: "Logout",
        cancel: "Cancel",
        loggedOut: "Logged out successfully",
        privacyUpdated: "Privacy updated successfully",
        failedUpdate: "Failed to update privacy"
    },
    ur: {
        settings: "سیٹنگز",
        managePrefs: "اپنے اکاؤنٹ کی ترجیحات اور سیٹنگز کا انتظام کریں۔",
        quickActions: "فوری اقدامات",
        profileSettingsLabel: "پروفائل سیٹنگز",
        updatePersonal: "ذاتی معلومات اپ ڈیٹ کریں",
        manageClinicsLabel: "کلینکس کا انتظام",
        addConfigure: "کلینک کے مقامات شامل کریں اور ترتیب دیں",
        appearance: "ظاہری شکل",
        themeMode: "تھیم موڈ",
        current: "موجودہ",
        dark: "ڈارک",
        light: "لائٹ",
        mode: "موڈ",
        notifications: "اطلاع",
        emailNotifications: "ای میل اطلاعات",
        receiveViaEmail: "ای میل کے ذریعے اطلاعات موصول کریں",
        appointmentReminders: "ملاقات کی یاد دہانیاں (ای میل)",
        receiveReminder: "ہر ملاقات سے 24 گھنٹے پہلے ای میل یاد دہانی موصول کریں",
        privacy: "راز داری",
        profileVisibility: "پروفائل کی نمائش",
        public: "عوامی - تمام مریضوں کے لیے ظاہر ہے",
        private: "نجی - صرف آپ کے مریضوں کے لیے ظاہر ہے",
        security: "سیکورٹی",
        currentPassword: "موجودہ پاس ورڈ",
        newPassword: "نیا پاس ورڈ",
        confirmPassword: "نئے پاس ورڈ کی تصدیق کریں",
        enterCurrent: "موجودہ پاس ورڈ درج کریں",
        enterNew: "نیا پاس ورڈ درج کریں",
        confirmNew: "نئے پاس ورڈ کی تصدیق کریں",
        changePassword: "پاس ورڈ تبدیل کریں",
        changing: "تبدیل ہو رہا ہے...",
        logoutHeading: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں، ڈاکٹر",
        logout: "لاگ آؤٹ",
        cancel: "منسوخ کریں",
        loggedOut: "کامیابی سے لاگ آؤٹ ہو گیا",
        privacyUpdated: "رازداری کامیابی سے اپ ڈیٹ ہو گئی",
        failedUpdate: "رازداری اپ ڈیٹ کرنے میں ناکامی"
    },
    sd: {
        settings: "سيٽنگون",
        managePrefs: "پنهنجي اڪائونٽ جي ترجيحن ۽ سيٽنگن جو انتظام ڪريو",
        quickActions: "فوري ڪارروايون",
        profileSettingsLabel: "پروفائل سيٽنگون",
        updatePersonal: "ذاتي معلومات اپڊيٽ ڪريو",
        manageClinicsLabel: "ڪلينڪس جو انتظام",
        addConfigure: "ڪلينڪ جون جڳهيون شامل ڪريو ۽ ترتيب ڏيو",
        appearance: "ظاهري شڪل",
        themeMode: "ٿيم موڊ",
        current: "موجوده",
        dark: "ڊارڪ",
        light: "لائيٽ",
        mode: "موڊ",
        notifications: "اطلاعون",
        emailNotifications: "اي ميل اطلاعون",
        receiveViaEmail: "اي ميل ذريعي اطلاعون حاصل ڪريو",
        appointmentReminders: "ملاقات جون ياد ڏياريندڙ (اي ميل)",
        receiveReminder: "هر ملاقات کان 24 ڪلاڪ اڳ اي ميل ياد ڏياريندڙ حاصل ڪريو",
        privacy: "رازداري",
        profileVisibility: "پروفائل جي نمائش",
        public: "عوامي - سڀني مريضن لاءِ ظاهر آهي",
        private: "نجي - صرف توهان جي مريضن لاءِ ظاهر آهي",
        security: "سيڪيورٽي",
        currentPassword: "موجوده پاس ورڊ",
        newPassword: "نيون پاس ورڊ",
        confirmPassword: "نئين پاس ورڊ جي تصديق ڪريو",
        enterCurrent: "موجوده پاس ورڊ داخل ڪريو",
        enterNew: "نيون پاس ورڊ داخل ڪريو",
        confirmNew: "نئين پاس ورڊ جي تصديق ڪريو",
        changePassword: "پاس ورڊ تبديل ڪريو",
        changing: "تبديل ٿي رهيو آهي...",
        logoutHeading: "ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا، ڊاڪٽر",
        logout: "لاگ آئوٽ",
        cancel: "منسوخ ڪريو",
        loggedOut: "کاميابي سان لاگ آئوٽ ٿي ويو",
        privacyUpdated: "رازداري ڪاميابي سان اپڊيٽ ٿي وئي",
        failedUpdate: "رازداري اپڊيٽ ڪرڻ ۾ ناڪامي"
    }
};

const DoctorSettings = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme, isDark } = useTheme();
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [doctor, setDoctor] = useState(null);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const [settings, setSettings] = useState({
        emailNotifications: true,
        appointmentReminders: true,
        profileVisibility: 'public'
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const result = await api('/api/doctor/profile');

            if (result.success) {
                setDoctor(result.data);
                if (result.data.settings) {
                    setSettings(result.data.settings);
                    localStorage.setItem('doctorSettings', JSON.stringify(result.data.settings));
                } else {
                    const savedSettings = localStorage.getItem('doctorSettings');
                    if (savedSettings) {
                        setSettings(JSON.parse(savedSettings));
                    }
                }
            } else {
                toast.error(getErrorMessage(result, TOAST.loadFailed));
            }
        } catch (error) {
            console.error('Settings fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home', { replace: false });
        if (page === 'appointments') navigate('/doctor/appointments', { replace: false });
        if (page === 'patients') navigate('/doctor/patients', { replace: false });
        if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
        if (page === 'reviews') navigate('/doctor/reviews', { replace: false });
        if (page === 'chats') navigate('/doctor/chats', { replace: false });
        if (page === 'emergency') navigate('/doctor/emergency', { replace: false });
        if (page === 'questions') navigate('/doctor/questions', { replace: false });
        if (page === 'settings') navigate('/doctor/settings', { replace: false });
        if (page === 'profile') navigate('/doctor/profile', { replace: false });
        if (page === 'profile-settings') navigate('/doctor/profile-settings', { replace: false });
    };

    const handleLogout = () => {
        showLogoutConfirmToast((toastItem) => (
            <div className="flex flex-col gap-3 p-1 text-left" dir="ltr">
                <p className="font-semibold text-gray-800 dark:text-gray-200">
                    {t.logoutHeading} <span className="text-blue-600">{doctor?.name || 'Doctor'}</span>?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(toastItem.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors capitalize"
                    >
                        {t.cancel}
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(toastItem.id);
                            performLogout();
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
                    >
                        {t.logout}
                    </button>
                </div>
            </div>
        ));
    };

    const performLogout = async () => {
        if (!beginLogoutOnce()) return;
        try {
            await api('/api/doctor/logout', { method: 'POST' });
        } catch (err) { /* ignore */ }
        localStorage.removeItem('doctorData');
        localStorage.removeItem('token');
        showLogoutSuccessToast(t.loggedOut);
        navigate('/role-selection');
    };

    const handleSettingChange = async (key, value) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);

        try {
            const result = await api('/api/doctor/settings', {
                method: 'PUT',
                body: JSON.stringify(newSettings)
            });

            if (result.success) {
                localStorage.setItem('doctorSettings', JSON.stringify(result.settings));
                toast.success(t.privacyUpdated);
            } else {
                setSettings(settings);
                toast.error(getErrorMessage(result, t.failedUpdate));
            }
        } catch (error) {
            setSettings(settings);
            toast.error(TOAST.saveFailed);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('New passwords do not match');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setSaving(true);
        try {
            const result = await api('/api/doctor/change-password', {
                method: 'PUT',
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword
                })
            });

            if (result.success) {
                toast.success('Password changed successfully');
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            } else {
                toast.error(getErrorMessage(result, 'Could not change password. Please try again.'));
            }
        } catch (error) {
            toast.error(getErrorMessage(error, 'Could not change password. Please try again.'));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <DoctorDashboardLayout doctor={doctor || { name: '...' }} activePage="settings" onNavigate={handleNavigate} onLogout={handleLogout}>
                <div className="max-w-4xl mx-auto space-y-8 animate-pulse">
                    <div>
                        <Skeleton className="h-8 w-48 mb-2" />
                        <Skeleton className="h-4 w-64" />
                    </div>
                    {[1, 2, 3].map(i => (
                        <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-100 dark:border-slate-800">
                            <Skeleton className="h-6 w-32 mb-6" />
                            <div className="space-y-4">
                                <Skeleton className="h-16 w-full rounded-xl" variant="rect" />
                                <Skeleton className="h-16 w-full rounded-xl" variant="rect" />
                            </div>
                        </div>
                    ))}
                </div>
            </DoctorDashboardLayout>
        );
    }

    const Arrow = ArrowRight;

    return (
        <DoctorDashboardLayout
            doctor={doctor}
            activePage="settings"
            onNavigate={handleNavigate}
            onLogout={handleLogout}
        >
            <div className="max-w-4xl mx-auto space-y-8 pb-12">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t.settings}</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">{t.managePrefs}</p>
                </div>

                {/* Quick Actions */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">{t.quickActions}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                            onClick={() => handleNavigate('profile-settings')}
                            className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl hover:shadow-lg transition-all group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center text-white">
                                    <User className="w-6 h-6" />
                                </div>
                                <div className="text-left">
                                    <p className="font-bold text-gray-900 dark:text-gray-100">{t.profileSettingsLabel}</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{t.updatePersonal}</p>
                                </div>
                            </div>
                            <Arrow className="w-5 h-5 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                        </button>

                        <button
                            onClick={() => handleNavigate('clinics')}
                            className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl hover:shadow-lg transition-all group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center text-white">
                                    <Building2 className="w-6 h-6" />
                                </div>
                                <div className="text-left">
                                    <p className="font-bold text-gray-900 dark:text-gray-100">{t.manageClinicsLabel}</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{t.addConfigure}</p>
                                </div>
                            </div>
                            <Arrow className="w-5 h-5 text-gray-400 group-hover:text-green-500 group-hover:translate-x-1 transition-all" />
                        </button>
                    </div>
                </div>

                {/* Appearance Settings */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6">{t.appearance}</h2>

                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
                        <div className="flex items-center gap-3">
                            {isDark ? <Moon className="w-5 h-5 text-blue-500" /> : <Sun className="w-5 h-5 text-yellow-500" />}
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">{t.themeMode}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {t.current}: {isDark ? t.dark : t.light} {t.mode}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={toggleTheme}
                            className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${isDark ? 'bg-blue-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${isDark ? 'translate-x-7' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>
                </div>

                {/* Notification Settings */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <Bell className="w-5 h-5 text-blue-500" />
                        {t.notifications}
                    </h2>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">{t.emailNotifications}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{t.receiveViaEmail}</p>
                            </div>
                            <button
                                onClick={() => handleSettingChange('emailNotifications', !settings.emailNotifications)}
                                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${settings.emailNotifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                            >
                                <span
                                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${settings.emailNotifications ? 'translate-x-7' : 'translate-x-1'
                                        }`}
                                />
                            </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">{t.appointmentReminders}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{t.receiveReminder}</p>
                            </div>
                            <button
                                onClick={() => handleSettingChange('appointmentReminders', !settings.appointmentReminders)}
                                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${settings.appointmentReminders ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                            >
                                <span
                                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${settings.appointmentReminders ? 'translate-x-7' : 'translate-x-1'
                                        }`}
                                />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Privacy Settings */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <User className="w-5 h-5 text-blue-500" />
                        {t.privacy}
                    </h2>

                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                {t.profileVisibility}
                            </label>
                            <select
                                value={settings.profileVisibility}
                                onChange={(e) => handleSettingChange('profileVisibility', e.target.value)}
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                            >
                                <option value="public">{t.public}</option>
                                <option value="private">{t.private}</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Security Settings */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-blue-500" />
                        {t.security}
                    </h2>

                    <form onSubmit={handlePasswordChange} className="space-y-4">
                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                {t.currentPassword}
                            </label>
                            <div className="relative">
                                <input
                                    type={showCurrentPassword ? "text" : "password"}
                                    value={passwordData.currentPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                    placeholder={t.enterCurrent}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                >
                                    {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                {t.newPassword}
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    value={passwordData.newPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                    placeholder={t.enterNew}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                >
                                    {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                {t.confirmPassword}
                            </label>
                            <input
                                type="password"
                                value={passwordData.confirmPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                placeholder={t.confirmNew}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                            className="flex items-center gap-2 px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 disabled:cursor-not-allowed ml-auto mr-0"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {saving ? t.changing : t.changePassword}
                        </button>
                    </form>

                    <ActiveSessionsPanel role="doctor" />
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorSettings;

