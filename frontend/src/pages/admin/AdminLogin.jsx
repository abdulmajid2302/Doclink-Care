import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { CheckCircle, XCircle, User as UserIcon, Lock, ChevronLeft, LayoutDashboard, Database, Sun, Moon } from 'lucide-react';
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";
import logo from "../../assets/logo.png";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [portalKey, setPortalKey] = useState(() => sessionStorage.getItem('adminPortalKey') || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({ email: '', password: '' });
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    setErrors({ email: '', password: '' });

    if (!portalKey.trim()) {
      setMessage({ type: 'error', text: 'Portal access key is required.' });
      setLoading(false);
      return;
    }

    try {
      const data = await api(`/api${ADMIN_PATH}/login`, {
        method: "POST",
        body: { email, password, portalKey: portalKey.trim() },
        skipAuth: true,
      });

      sessionStorage.setItem('adminPortalKey', portalKey.trim());

      // Store user info using global helper
      login(data, 'admin');

      setMessage({ type: 'success', text: 'Login successful! Redirecting...' });
      setTimeout(() => {
        navigate(`${ADMIN_PATH}/dashboard`);
      }, 500);
    } catch (err) {
      const field = err.field;
      const code = err.data?.code || err.code;
      if (field === 'password') {
        setErrors(prev => ({ ...prev, password: err.message }));
      } else if (field === 'email') {
        setErrors({
          email: err.message,
          password: err.message
        });
      } else if (code === 'ADMIN_PORTAL_KEY_INVALID' || err.message === 'Not found') {
        setMessage({
          type: 'error',
          text: 'Portal key rejected. On Render, ADMIN_PORTAL_KEY (or ADMIN_SECRET_KEY) must exactly match the key you type, then redeploy.'
        });
      } else {
        setMessage({ type: 'error', text: err.message || 'Login failed. Please check your credentials.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Elements */}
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
        onClick={() => navigate('/role-selection')}
        className="absolute top-8 left-8 flex items-center space-x-2 text-gray-400 hover:text-[#0f172a] dark:hover:text-white transition-colors group"
      >
        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span className="font-bold text-sm tracking-tight">Back to Home</span>
      </button>

      <div className="w-full max-w-md">
        {/* Logo/Branding Section */}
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
          {/* Subtle Accent Arc */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 dark:bg-slate-800/50 rounded-bl-full -z-10 opacity-50 transition-colors"></div>

          <div className="relative">
            <h2 className="text-xl font-black text-[#0f172a] dark:text-white mb-2 transition-colors">Secure Access</h2>
            <p className="text-gray-400 text-sm font-medium mb-8">Enter your authorized administrative credentials</p>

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

            <form onSubmit={handleSubmit} className="space-y-6">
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

              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">
                  Portal Access Key
                </label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#38b6ff] transition-colors">
                    <Database className="w-5 h-5" />
                  </div>
                  <input
                    type="password"
                    placeholder="Private admin portal key"
                    value={portalKey}
                    onChange={(e) => setPortalKey(e.target.value)}
                    required
                    autoComplete="off"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl outline-none transition-all font-bold text-[#0f172a] dark:text-white placeholder:text-gray-300 dark:placeholder:text-gray-600 focus:ring-4 focus:ring-[#38b6ff]/5 focus:border-[#38b6ff]"
                  />
                </div>
             
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full relative group overflow-hidden bg-[#0f172a] dark:bg-white hover:shadow-2xl hover:shadow-blue-500/10 text-white dark:text-[#0f172a] py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed border border-white/10 dark:border-transparent"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#38b6ff] via-[#7ed957] to-[#38b6ff] opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[length:200%_100%] group-hover:animate-gradient-x"></div>
                <span className="relative flex items-center justify-center space-x-2 group-hover:text-white transition-colors">
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      <span>Authorize Access</span>
                    </>
                  )}
                </span>
              </button>
            </form>
          </div>
        </div>

        <p className="text-center mt-8 text-gray-400 text-[10px] font-bold uppercase tracking-widest">
          Secure Multi-Factor Authentication Active
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;