import { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2, Save, Shield, Settings, Mail, KeyRound, Moon, Sun } from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import { useAssistantProfile } from '../../contexts/AssistantProfileContext';
import { useTheme } from '../../contexts/ThemeContext';
import ActiveSessionsPanel from '../../components/common/ActiveSessionsPanel';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

const AssistantSettings = () => {
    const { t } = useT();
  const { profile, profileLoading } = useAssistantProfile();
  const { isDark, toggleTheme } = useTheme();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    otp: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === 'otp' ? value.replace(/\D/g, '').slice(0, 6) : value;
    setForm((prev) => ({
      ...prev,
      [name]: nextValue,
      ...(name === 'currentPassword' || name === 'newPassword' ? { otp: '' } : {})
    }));
    if (name === 'currentPassword' || name === 'newPassword') {
      setOtpSent(false);
    }
  };

  const validatePasswords = () => {
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      toast.error(TOAST.requiredFields);
      return false;
    }
    if (form.newPassword.length < 6) {
      toast.error(TOAST.passwordTooShort);
      return false;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error(TOAST.passwordMismatch);
      return false;
    }
    return true;
  };

  const handleSendOtp = async () => {
    if (!validatePasswords()) return;

    setSendingOtp(true);
    try {
      const res = await api('/api/clinic/assistant/change-password/send-otp', {
        method: 'POST',
        body: { currentPassword: form.currentPassword }
      });
      if (res.success) {
        setOtpSent(true);
        toast.success(res.message || `Code sent to ${profile?.email || 'your email'}`);
      } else {
        toast.error(getErrorMessage(res, t('Could not send verification code')));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, t('Could not send verification code')));
    } finally {
      setSendingOtp(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!validatePasswords()) return;

    if (!otpSent) {
      await handleSendOtp();
      return;
    }

    if (!form.otp || form.otp.length < 4) {
      toast.error(t('Enter the verification code from your email'));
      return;
    }

    setSaving(true);
    try {
      const res = await api('/api/clinic/assistant/change-password', {
        method: 'PUT',
        body: {
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
          otp: form.otp
        }
      });
      if (res.success) {
        toast.success(t('Password updated successfully'));
        setForm({ currentPassword: '', newPassword: '', confirmPassword: '', otp: '' });
        setOtpSent(false);
      } else {
        toast.error(getErrorMessage(res, t('Could not change password')));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, t('Could not change password')));
    } finally {
      setSaving(false);
    }
  };

  if (profileLoading) {
    return <AssistantPageLoader label="Loading Settings" />;
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight flex items-center gap-2">
          <Settings className="w-7 h-7 text-[#38b6ff]" />
          {t('Settings')}
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {profile?.name} · {profile?.email}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">{t('Appearance')}</h2>
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
          <div className="flex items-center gap-3">
            {isDark ? <Moon className="w-5 h-5 text-blue-500" /> : <Sun className="w-5 h-5 text-yellow-500" />}
            <div>
              <p className="font-bold text-gray-900 dark:text-gray-100">{t('Theme Mode')}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Current: {isDark ? 'Dark' : 'Light'} Mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
              isDark ? 'bg-[#38b6ff]' : 'bg-gray-300'
            }`}
            aria-label={t('Toggle theme')}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                isDark ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
          <Lock className="w-5 h-5 text-blue-500" />
          {t('Change Password')}
        </h2>
        <p className="text-xs text-gray-400 mb-5 flex items-center gap-1.5">
          <Mail className="w-3.5 h-3.5" />
          Email OTP required — code is sent to {profile?.email || 'your registered email'}
        </p>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
              {t('Current Password')}
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                name="currentPassword"
                value={form.currentPassword}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
                placeholder={t('Enter current password')}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showCurrent ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
              {t('New Password')}
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                name="newPassword"
                value={form.newPassword}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
                placeholder={t('Min 6 characters')}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
              {t('Confirm New Password')}
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
              placeholder={t('Confirm new password')}
              autoComplete="new-password"
            />
          </div>

          {otpSent && (
            <div className="rounded-2xl border border-[#38b6ff]/30 bg-[#38b6ff]/5 p-4 space-y-3">
              <p className="text-xs font-bold text-[#38b6ff] flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                {t('Enter the 6-digit code sent to your email')}
              </p>
              <input
                type="text"
                name="otp"
                value={form.otp}
                onChange={handleChange}
                inputMode="numeric"
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#38b6ff]/20 rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white font-black tracking-[0.35em] text-center text-lg"
                placeholder="••••••"
                autoComplete="one-time-code"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="text-[11px] font-black uppercase tracking-widest text-[#38b6ff] hover:underline disabled:opacity-50"
              >
                {sendingOtp ? 'Sending…' : 'Resend code'}
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all disabled:opacity-50"
              >
                {sendingOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                {sendingOtp ? 'Sending code…' : 'Send email code'}
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-[#7ed957] text-white rounded-xl font-bold hover:bg-[#6bc84a] transition-all disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Updating…' : 'Verify & update password'}
              </button>
            )}
          </div>
        </form>

        <div className="mt-2">
          <ActiveSessionsPanel role="assistant" />
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex gap-3 text-sm text-slate-500">
        <Shield className="w-5 h-5 text-[#7ed957] shrink-0 mt-0.5" />
        <p>
          {t('Password changes require a one-time code on your email. Sign out other devices if you used a shared computer.')}
        </p>
      </div>
    </div>
  );
};

export default AssistantSettings;
