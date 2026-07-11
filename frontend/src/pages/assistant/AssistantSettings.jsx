import { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2, Save, Shield, Settings } from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import { useAssistantProfile } from '../../contexts/AssistantProfileContext';
import ActiveSessionsPanel from '../../components/common/ActiveSessionsPanel';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';

const AssistantSettings = () => {
  const { profile, profileLoading } = useAssistantProfile();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      toast.error(TOAST.requiredFields);
      return;
    }
    if (form.newPassword.length < 6) {
      toast.error(TOAST.passwordTooShort);
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error(TOAST.passwordMismatch);
      return;
    }

    setSaving(true);
    try {
      const res = await api('/api/clinic/assistant/change-password', {
        method: 'PUT',
        body: {
          currentPassword: form.currentPassword,
          newPassword: form.newPassword
        }
      });
      if (res.success) {
        toast.success('Password updated successfully');
        setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        toast.error(getErrorMessage(res, 'Could not change password'));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not change password'));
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
          Settings
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {profile?.name} · {profile?.email}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-5 flex items-center gap-2">
          <Lock className="w-5 h-5 text-blue-500" />
          Change Password
        </h2>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                name="currentPassword"
                value={form.currentPassword}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
                placeholder="Enter current password"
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
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                name="newPassword"
                value={form.newPassword}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
                placeholder="Min 6 characters"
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
              Confirm New Password
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-100 dark:text-white"
              placeholder="Confirm new password"
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all disabled:opacity-50 ml-auto"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Updating…' : 'Update Password'}
          </button>
        </form>

        <div className="mt-2">
          <ActiveSessionsPanel role="assistant" />
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex gap-3 text-sm text-slate-500">
        <Shield className="w-5 h-5 text-[#7ed957] shrink-0 mt-0.5" />
        <p>
          Sign out other devices if you used a shared computer. You will stay signed in on this device unless you choose
          “Sign out all devices”.
        </p>
      </div>
    </div>
  );
};

export default AssistantSettings;
