import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from '../../components/admin/AdminNavbar';
import Footer from '../../components/common/Footer';
import api from '../../utils/api';
import { ADMIN_PATH } from '../../utils/config';
import toast from 'react-hot-toast';
import {
  Shield, ShieldCheck, ShieldOff, Copy, CheckCircle, XCircle, KeyRound, RefreshCw
} from 'lucide-react';

const AdminSecurity = () => {
  const navigate = useNavigate();
  const [adminInfo, setAdminInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [setupCode, setSetupCode] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState(null);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [regenCode, setRegenCode] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    const adminData = localStorage.getItem('adminData');
    if (!adminData) {
      navigate(`${ADMIN_PATH}/login`);
      return;
    }
    const parsed = JSON.parse(adminData);
    if (parsed.role !== 'admin') {
      navigate(`${ADMIN_PATH}/login`);
      return;
    }
    setAdminInfo(parsed);
    fetchMfaStatus();
  }, [navigate]);

  const fetchMfaStatus = async () => {
    setLoading(true);
    try {
      const res = await api(`/api${ADMIN_PATH}/mfa/status`);
      setMfaEnabled(Boolean(res.data?.mfaEnabled));
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        navigate(`${ADMIN_PATH}/login`);
      } else {
        toast.error(err.message || 'Failed to load security settings');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api(`/api${ADMIN_PATH}/logout`, { method: 'POST' });
    } catch {
      // proceed
    }
    localStorage.removeItem('adminData');
    navigate(`${ADMIN_PATH}/login`);
  };

  const startSetup = async () => {
    setActionLoading(true);
    setSetupData(null);
    setBackupCodes(null);
    try {
      const res = await api(`/api${ADMIN_PATH}/mfa/setup`, { method: 'POST' });
      setSetupData(res.data);
      toast.success('Scan the QR code with Google Authenticator or Authy');
    } catch (err) {
      toast.error(err.message || 'Failed to start MFA setup');
    } finally {
      setActionLoading(false);
    }
  };

  const confirmSetup = async (e) => {
    e.preventDefault();
    if (!setupCode.trim()) return;
    setActionLoading(true);
    try {
      const res = await api(`/api${ADMIN_PATH}/mfa/verify-setup`, {
        method: 'POST',
        body: {
          code: setupCode.replace(/\s/g, ''),
          ...(setupSecret.trim() ? { mfaSecret: setupSecret.trim().replace(/\s/g, '') } : {})
        }
      });
      setMfaEnabled(true);
      setSetupData(null);
      setSetupCode('');
      setSetupSecret('');
      setBackupCodes(res.data?.backupCodes || []);
      toast.success('Two-factor authentication enabled');
    } catch (err) {
      toast.error(err.message || 'Invalid code');
    } finally {
      setActionLoading(false);
    }
  };

  const disableMfa = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api(`/api${ADMIN_PATH}/mfa/disable`, {
        method: 'POST',
        body: { password: disablePassword, code: disableCode.replace(/\s/g, '') }
      });
      setMfaEnabled(false);
      setDisablePassword('');
      setDisableCode('');
      setBackupCodes(null);
      toast.success('Two-factor authentication disabled');
    } catch (err) {
      toast.error(err.message || 'Failed to disable MFA');
    } finally {
      setActionLoading(false);
    }
  };

  const regenerateBackupCodes = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await api(`/api${ADMIN_PATH}/mfa/regenerate-backup-codes`, {
        method: 'POST',
        body: { code: regenCode.replace(/\s/g, '') }
      });
      setRegenCode('');
      setBackupCodes(res.data?.backupCodes || []);
      toast.success('New backup codes generated');
    } catch (err) {
      toast.error(err.message || 'Failed to regenerate backup codes');
    } finally {
      setActionLoading(false);
    }
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] flex flex-col">
      <AdminNavbar adminName={adminInfo?.name} onLogout={handleLogout} currentPage="security" />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-2xl bg-[#38b6ff]/10 text-[#38b6ff]">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#0f172a] dark:text-white tracking-tight">Security</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Protect your admin account with two-factor authentication
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 animate-pulse h-48" />
        ) : (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Status</p>
                  <div className="flex items-center gap-2">
                    {mfaEnabled ? (
                      <>
                        <ShieldCheck className="w-5 h-5 text-green-500" />
                        <span className="font-black text-green-600 dark:text-green-400">2FA Enabled</span>
                      </>
                    ) : (
                      <>
                        <ShieldOff className="w-5 h-5 text-amber-500" />
                        <span className="font-black text-amber-600 dark:text-amber-400">2FA Not Enabled</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-lg">
                    {mfaEnabled
                      ? 'Your admin login requires a code from your authenticator app after your password.'
                      : 'Enable TOTP using Google Authenticator, Authy, or Microsoft Authenticator. No API keys required.'}
                  </p>
                </div>
              </div>

              {!mfaEnabled && !setupData && (
                <button
                  onClick={startSetup}
                  disabled={actionLoading}
                  className="px-6 py-3 bg-[#0f172a] dark:bg-[#38b6ff] text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:opacity-90 disabled:opacity-50"
                >
                  {actionLoading ? 'Starting…' : 'Enable Two-Factor Authentication'}
                </button>
              )}

              {!mfaEnabled && setupData && (
                <div className="space-y-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <div className="flex flex-col sm:flex-row gap-6 items-center">
                    <img
                      src={setupData.qrCodeDataUrl}
                      alt="MFA QR Code"
                      className="w-52 h-52 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white p-2"
                    />
                    <div className="flex-1 space-y-3">
                      <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                        1. Scan this QR code with your authenticator app
                      </p>
                      <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                        2. Or enter this key manually:
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-xs font-mono bg-slate-100 dark:bg-slate-800 p-3 rounded-xl break-all">
                          {setupData.manualEntryKey}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(setupData.manualEntryKey)}
                          className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-[#38b6ff]"
                        >
                          {copiedKey ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={confirmSetup} className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Enter 6-digit code to confirm
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full max-w-xs py-3 px-4 text-center text-2xl font-black tracking-[0.4em] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      required
                    />
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block pt-2">
                      Or paste MFA secret (optional — from above key or Atlas)
                    </label>
                    <input
                      type="text"
                      value={setupSecret}
                      onChange={(e) => setSetupSecret(e.target.value.toUpperCase().replace(/\s/g, ''))}
                      placeholder="MFA secret key"
                      className="w-full py-3 px-4 font-mono text-xs rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={actionLoading || setupCode.length !== 6}
                        className="px-6 py-3 bg-green-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest disabled:opacity-50"
                      >
                        {actionLoading ? 'Confirming…' : 'Confirm & Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSetupData(null); setSetupCode(''); }}
                        className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-xs uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {mfaEnabled && (
                <div className="space-y-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <form onSubmit={regenerateBackupCodes} className="space-y-3">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#38b6ff]" />
                      Regenerate backup codes
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={regenCode}
                        onChange={(e) => setRegenCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Authenticator code"
                        className="flex-1 py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                      />
                      <button
                        type="submit"
                        disabled={actionLoading || regenCode.length !== 6}
                        className="px-5 py-3 bg-[#38b6ff] text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <RefreshCw className="w-4 h-4" />
                        New Codes
                      </button>
                    </div>
                  </form>

                  <form onSubmit={disableMfa} className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      Disable two-factor authentication
                    </p>
                    <input
                      type="password"
                      value={disablePassword}
                      onChange={(e) => setDisablePassword(e.target.value)}
                      placeholder="Your password"
                      className="w-full py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                      required
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={disableCode}
                      onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Authenticator code"
                      className="w-full py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                      required
                    />
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-6 py-3 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-500/20 rounded-2xl font-black text-xs uppercase tracking-widest disabled:opacity-50"
                    >
                      {actionLoading ? 'Disabling…' : 'Disable 2FA'}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {backupCodes?.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-3xl p-6 sm:p-8">
                <h2 className="text-lg font-black text-amber-800 dark:text-amber-300 mb-2">
                  Save your backup codes
                </h2>
                <p className="text-sm text-amber-700 dark:text-amber-400 mb-4">
                  Each code works once if you lose your phone. Store them securely — they will not be shown again.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                  {backupCodes.map((code) => (
                    <code
                      key={code}
                      className="text-center py-2 px-3 bg-white dark:bg-slate-900 rounded-xl font-mono text-sm font-bold border border-amber-200 dark:border-amber-500/30"
                    >
                      {code}
                    </code>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => copyText(backupCodes.join('\n'))}
                  className="px-4 py-2 bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy all codes
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default AdminSecurity;
