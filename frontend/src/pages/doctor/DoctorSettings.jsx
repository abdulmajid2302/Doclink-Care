import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import { useTheme } from '../../contexts/ThemeContext';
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
    ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import Skeleton from '../../components/common/Skeleton';

const DoctorSettings = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme, isDark } = useTheme();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [doctor, setDoctor] = useState(null);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const [settings, setSettings] = useState({
        emailNotifications: true,
        smsNotifications: false,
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
                // Load saved settings from localStorage
                const savedSettings = localStorage.getItem('doctorSettings');
                if (savedSettings) {
                    setSettings(JSON.parse(savedSettings));
                }
            } else {
                toast.error(result.message || 'Failed to load profile');
            }
        } catch (error) {
            console.error('Settings fetch error:', error);
            // api handles 401
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home', { replace: false });
        if (page === 'appointments') navigate('/doctor/appointments', { replace: false });
        if (page === 'patients') navigate('/doctor/patients', { replace: false });
        if (page === 'settings') navigate('/doctor/settings', { replace: false });
        if (page === 'profile') navigate('/doctor/profile', { replace: false });
        if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
        if (page === 'profile-settings') navigate('/doctor/profile-settings', { replace: false });
    };

    const handleLogout = () => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800 dark:text-gray-200">
                    Do you really want to logout, <span className="text-blue-600">Dr. {doctor?.name || 'Doctor'}</span>?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors capitalize"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            performLogout();
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
                    >
                        Logout
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center'
        });
    };

    const performLogout = async () => {
        try {
            await api('/api/doctor/logout', { method: 'POST' });
        } catch (err) { /* ignore */ }
        localStorage.removeItem('doctorData');
        localStorage.removeItem('token');
        toast.success('Logged out successfully');
        navigate('/role-selection');
    };

    const handleSettingChange = (key, value) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        localStorage.setItem('doctorSettings', JSON.stringify(newSettings));
        toast.success('Setting updated');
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
                toast.error(result.message || 'Failed to change password');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to change password');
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

    return (
        <DoctorDashboardLayout
            doctor={doctor}
            activePage="settings"
            onNavigate={handleNavigate}
            onLogout={handleLogout}
        >
            <div className="max-w-4xl mx-auto space-y-8 pb-12">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account preferences and settings</p>
                </div>

                {/* Quick Actions */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h2>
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
                                    <p className="font-bold text-gray-900 dark:text-gray-100">Profile Settings</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Update personal information</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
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
                                    <p className="font-bold text-gray-900 dark:text-gray-100">Manage Clinics</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Add & configure clinic locations</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-green-500 group-hover:translate-x-1 transition-all" />
                        </button>
                    </div>
                </div>

                {/* Appearance Settings */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6">Appearance</h2>

                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                        <div className="flex items-center gap-3">
                            {isDark ? <Moon className="w-5 h-5 text-blue-500" /> : <Sun className="w-5 h-5 text-yellow-500" />}
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">Theme Mode</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Current: {isDark ? 'Dark' : 'Light'} Mode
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
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <Bell className="w-5 h-5 text-blue-500" />
                        Notifications
                    </h2>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">Email Notifications</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Receive notifications via email</p>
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

                        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">SMS Notifications</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Receive notifications via SMS</p>
                            </div>
                            <button
                                onClick={() => handleSettingChange('smsNotifications', !settings.smsNotifications)}
                                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${settings.smsNotifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                            >
                                <span
                                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${settings.smsNotifications ? 'translate-x-7' : 'translate-x-1'
                                        }`}
                                />
                            </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                            <div>
                                <p className="font-bold text-gray-900 dark:text-gray-100">Appointment Reminders</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Get reminders for upcoming appointments</p>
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
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <User className="w-5 h-5 text-blue-500" />
                        Privacy
                    </h2>

                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                Profile Visibility
                            </label>
                            <select
                                value={settings.profileVisibility}
                                onChange={(e) => handleSettingChange('profileVisibility', e.target.value)}
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                            >
                                <option value="public">Public - Visible to all patients</option>
                                <option value="private">Private - Only visible to your patients</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Security Settings */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-blue-500" />
                        Security
                    </h2>

                    <form onSubmit={handlePasswordChange} className="space-y-4">
                        <div>
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
                                Current Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showCurrentPassword ? "text" : "password"}
                                    value={passwordData.currentPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                    placeholder="Enter current password"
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
                                New Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    value={passwordData.newPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                    placeholder="Enter new password"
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
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                value={passwordData.confirmPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                                placeholder="Confirm new password"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                            className="flex items-center gap-2 px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {saving ? 'Changing...' : 'Change Password'}
                        </button>
                    </form>
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorSettings;
