import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  CheckCircle, XCircle, User as UserIcon, Lock, ChevronLeft, Sun, Moon,
  Shield, KeyRound
} from 'lucide-react';
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";
import { clearAuthStorage } from "../../utils/authStorage";
import logo from "../../assets/logo.png";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaSecret, setMfaSecret] = useState("");
  const [showManualSecret, setShowManualSecret] = useState(false);
  const [backupCode, setBackupCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [mfaToken, setMfaToken] = useState("");
  const [step, setStep] = useState("credentials");
  const [sessionReady, setSessionReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({ email: '', password: '', mfa: '' });
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { login } = useAuth();

  // Clear stale cookies first, then restore MFA step if user refreshed mid-login
  useEffect(() => {
    let active = true;
    (async () => {
      clearAuthStorage();
      sessionStorage.removeItem('adminMfaToken');
      try {
        await api(`/api${ADMIN_PATH}/clear-session`, { method: 'POST', skipAuth: true });
      } catch {
        // ignore
      }
      if (!active) return;
      setSessionReady(true);
    })();
    return () => { active = false; };
  }, []);

  // Show auth errors from redirect (e.g. session expired on dashboard)
  useEffect(() => {
    const authError = sessionStorage.getItem('authError');
    if (authError) {
      setMessage({ type: 'error', text: authError });
      sessionStorage.removeItem('authError');
    }
  }, []);

  const finishLogin = (data) => {
    const ok = login(data, 'admin');
    if (!ok || !data?.token) {
      setMessage({ type: 'error', text: 'Login succeeded but session token was missing. Please try again.' });
      return;
    }
    setMessage({ type: 'success', text: 'Login successful! Redirecting...' });
    setTimeout(() => {
      navigate(`${ADMIN_PATH}/dashboard`);
    }, 500);
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    if (!sessionReady) return;
    setLoading(true);
    setMessage({ type: '', text: '' });
    setErrors({ email: '', password: '', mfa: '' });

    try {
      const data = await api(`/api${ADMIN_PATH}/login`, {
        method: "POST",
        body: { email, password },
        skipAuth: true,
      });

      if (data.requiresMfa && data.mfaToken) {
        sessionStorage.setItem('adminMfaToken', data.mfaToken);
        setMfaToken(data.mfaToken);
        setStep("mfa");
        setMessage({ type: 'success', text: data.message || 'Enter your authenticator code to continue.' });
        return;
      }

      finishLogin(data);
    } catch (err) {
      const field = err.field;
      if (field === 'password') {
        setErrors(prev => ({ ...prev, password: err.message }));
      } else if (field === 'email') {
        setErrors({ email: err.message, password: err.message });
      } else {
        setMessage({ type: 'error', text: err.message || 'Login failed. Please check your credentials.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    setErrors(prev => ({ ...prev, mfa: '' }));

    try {
      const token = mfaToken || sessionStorage.getItem('adminMfaToken');
      if (!token) {
        setErrors(prev => ({
          ...prev,
          mfa: 'Login session lost. Click “Back to sign in”, enter your password again, then enter your code.'
        }));
        return;
      }

      const body = { mfaToken: token };
      if (useBackup) {
        body.backupCode = backupCode.trim();
      } else {
        body.code = mfaCode.replace(/\s/g, '');
        if (mfaSecret.trim()) body.mfaSecret = mfaSecret.trim().replace(/\s/g, '');
      }

      const data = await api(`/api${ADMIN_PATH}/mfa/verify-login`, {
        method: "POST",
        body,
        skipAuth: true,
      });

      sessionStorage.removeItem('adminMfaToken');
      finishLogin(data);
    } catch (err) {
      setErrors(prev => ({ ...prev, mfa: err.message || 'Invalid code. Try again.' }));
    } finally {
      setLoading(false);
    }
  };

  const resetToCredentials = () => {
    setStep("credentials");
    setMfaToken("");
    sessionStorage.removeItem('adminMfaToken');
    setMfaCode("");
    setBackupCode("");
    setUseBackup(false);
    setMessage({ type: '', text: '' });
    setErrors({ email: '', password: '', mfa: '' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#7ed957] via-[#38b6ff] to-[#0f172a]"></div>
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#7ed957]/5 dark:bg-[#7ed957]/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 rounded-full blur-3xl"></div>

      <div className="absolute top-8 right-8 flex gap-4">
        <button
          onClick={toggleTheme}
          className="p-3 bg-white dark:bg-slate-800 text-gray-400 hover:text-[#38b6ff] rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-700 transition-all active:scale-95"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <button
        onClick={() => navigate('/patient')}
        className="absolute top-8 left-8 flex items-center space-x-2 text-gray-400 hover:text-[#0f172a] dark:hover:text-white transition-colors group"
      >
        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span className="font-bold text-sm tracking-tight">Back to Home</span>
      </button>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-white dark:bg-slate-800 rounded-3xl shadow-xl shadow-slate-200/60 dark:shadow-none border border-gray-100 dark:border-slate-700 mb-6 group hover:scale-105 transition-transform duration-500">
            <img src={logo} alt="DocLink" className="w-14 h-14 rounded-2xl object-cover" />
          </div>
          <h1 className="text-3xl font-black tracking-tighter text-[#0f172a] dark:text-white transition-colors">
            Admin<span className="text-[#38b6ff]">Portal</span>
          </h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-[0.2em] mt-2">
            System Infrastructure & Control
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-200/80 dark:shadow-black/20 border border-gray-100 dark:border-slate-800 p-8 md:p-10 relative overflow-hidden transition-colors duration-500">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 dark:bg-slate-800/50 rounded-bl-full -z-10 opacity-50 transition-colors"></div>

          <div className="relative">
            {step === "credentials" ? (
              <>
                <h2 className="text-xl font-black text-[#0f172a] dark:text-white mb-2 transition-colors">Secure Access</h2>
                <p className="text-gray-400 text-sm font-medium mb-8">Enter your administrative credentials</p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-xl bg-[#38b6ff]/10 text-[#38b6ff]">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-black text-[#0f172a] dark:text-white transition-colors">Two-Factor Auth</h2>
                </div>
                <p className="text-gray-400 text-sm font-medium mb-8">
                  {useBackup
                    ? 'Enter one of your saved backup codes'
                    : 'Open your authenticator app and enter the 6-digit code'}
                </p>
              </>
            )}

            {message.text && (
              <div className={`mb-6 p-4 rounded-2xl flex items-center space-x-3 animate-in fade-in slide-in-from-top-2 duration-300 ${message.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-100 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/30'
                : 'bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30'
                }`}>
                {message.type === 'success' ? (
                  <CheckCircle className="h-5 w-5 flex-shrink-0" />
                ) : (
                  <XCircle className="h-5 w-5 flex-shrink-0" />
                )}
                <span className="text-sm font-bold">{message.text}</span>
              </div>
            )}

            {step === "credentials" ? (
              <form onSubmit={handleCredentialsSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    Access Email
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      placeholder="admin@system.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrors(prev => ({ ...prev, email: '' }));
                      }}
                      required
                      className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl outline-none transition-all font-bold text-[#0f172a] dark:text-white placeholder:text-gray-300 dark:placeholder:text-gray-600 placeholder:font-medium ${errors.email
                        ? 'border-red-200 dark:border-red-900/50 focus:ring-4 focus:ring-red-500/5 focus:border-red-400 bg-red-50/30 dark:bg-red-900/10'
                        : 'border-gray-100 dark:border-slate-700 focus:ring-4 focus:ring-[#38b6ff]/5 focus:border-[#38b6ff]'
                        }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[10px] text-red-500 font-bold mt-1 ml-4 flex items-center gap-1 animate-in fade-in">
                      <XCircle className="w-3 h-3" /> {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors">
                      <Lock className="w-5 h-5" />
                    </div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrors(prev => ({ ...prev, password: '' }));
                      }}
                      required
                      className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl outline-none transition-all font-bold text-[#0f172a] dark:text-white placeholder:text-gray-300 dark:placeholder:text-gray-600 placeholder:font-medium ${errors.password
                        ? 'border-red-200 dark:border-red-900/50 focus:ring-4 focus:ring-red-500/5 focus:border-red-400 bg-red-50/30 dark:bg-red-900/10'
                        : 'border-gray-100 dark:border-slate-700 focus:ring-4 focus:ring-[#38b6ff]/5 focus:border-[#38b6ff]'
                        }`}
                    />
                  </div>
                  {errors.password && (
                    <p className="text-[10px] text-red-500 font-bold mt-1 ml-4 flex items-center gap-1 animate-in fade-in">
                      <XCircle className="w-3 h-3" /> {errors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !sessionReady}
                  className="w-full py-4 bg-[#0f172a] dark:bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:opacity-90 transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {!sessionReady ? 'Preparing…' : loading ? 'Signing in…' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleMfaSubmit} className="space-y-6">
                {!useBackup ? (
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">
                      Authenticator Code
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors">
                        <Shield className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="000000"
                        value={mfaCode}
                        onChange={(e) => {
                          setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                          setErrors(prev => ({ ...prev, mfa: '' }));
                        }}
                        required={!useBackup}
                        maxLength={6}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl outline-none transition-all font-black text-2xl tracking-[0.4em] text-center text-[#0f172a] dark:text-white ${errors.mfa
                          ? 'border-red-200 dark:border-red-900/50'
                          : 'border-gray-100 dark:border-slate-700 focus:ring-4 focus:ring-[#38b6ff]/5 focus:border-[#38b6ff]'
                          }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowManualSecret(!showManualSecret)}
                      className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] hover:underline ml-1"
                    >
                      {showManualSecret ? 'Hide MFA secret field' : 'Enter MFA secret manually'}
                    </button>
                    {showManualSecret && (
                      <input
                        type="text"
                        placeholder="Paste mfaSecret from Atlas or authenticator"
                        value={mfaSecret}
                        onChange={(e) => setMfaSecret(e.target.value.toUpperCase().replace(/\s/g, ''))}
                        className="w-full py-3 px-4 rounded-2xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 font-mono text-xs"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">
                      Backup Code
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        placeholder="XXXXXXXX"
                        value={backupCode}
                        onChange={(e) => {
                          setBackupCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 8));
                          setErrors(prev => ({ ...prev, mfa: '' }));
                        }}
                        required={useBackup}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl outline-none transition-all font-bold uppercase tracking-widest text-[#0f172a] dark:text-white ${errors.mfa
                          ? 'border-red-200 dark:border-red-900/50'
                          : 'border-gray-100 dark:border-slate-700 focus:ring-4 focus:ring-[#38b6ff]/5 focus:border-[#38b6ff]'
                          }`}
                      />
                    </div>
                  </div>
                )}

                {errors.mfa && (
                  <p className="text-[10px] text-red-500 font-bold ml-4 flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> {errors.mfa}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-[#0f172a] dark:bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:opacity-90 transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {loading ? 'Verifying…' : 'Verify & Sign In'}
                </button>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUseBackup(!useBackup);
                      setMfaCode('');
                      setBackupCode('');
                      setErrors(prev => ({ ...prev, mfa: '' }));
                    }}
                    className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff] hover:underline"
                  >
                    {useBackup ? 'Use authenticator app instead' : 'Use a backup code instead'}
                  </button>
                  <button
                    type="button"
                    onClick={resetToCredentials}
                    className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-[#0f172a] dark:hover:text-white"
                  >
                    ← Back to sign in
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
