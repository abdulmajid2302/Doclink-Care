import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, Sun, Moon } from 'lucide-react';
import { useTheme } from "../../contexts/ThemeContext";
import { ADMIN_PATH } from "../../utils/config";

const AdminSignup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    if (!secretKey) {
      setMessage({ type: 'error', text: 'Security key is required for admin signup' });
      setLoading(false);
      return;
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api${ADMIN_PATH}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, secretKey }),
      });

      let data;
      try {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          throw new Error(text || `Server returned an error (${response.status})`);
        }
      } catch (parseError) {
        if (response.status === 0) {
          throw new Error('Unable to connect to the server. Please ensure the backend is running.');
        }
        throw new Error(`Server error: ${response.status} ${response.statusText || 'Unknown error'}`);
      }

      if (!response.ok) {
        const errorMessage = data?.message || data?.error || "Error creating admin account";
        throw new Error(errorMessage);
      }

      setMessage({ type: 'success', text: 'Admin account created successfully! Redirecting to login...' });
      setTimeout(() => {
        navigate(`${ADMIN_PATH}/login`);
      }, 1500);
    } catch (err) {
      const errorMessage = err.message || "An error occurred while creating the admin account. Please try again.";
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#f8fafc] dark:bg-slate-950 p-4 relative overflow-hidden transition-colors duration-500">
      <div className="absolute top-8 right-8">
        <button
          onClick={toggleTheme}
          className="p-3 bg-white dark:bg-slate-800 text-gray-400 hover:text-[#38b6ff] rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-700 transition-all active:scale-95"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] shadow-2xl shadow-slate-200/80 dark:shadow-black/20 border border-gray-100 dark:border-slate-800 w-full max-w-md transition-colors relative overflow-hidden">
        {/* Subtle Accent Arc */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 dark:bg-slate-800/50 rounded-bl-full -z-10 opacity-50 transition-colors"></div>
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-900 dark:text-white">Admin Signup</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center">
          Note: Admin creation requires a security key
        </p>

        {message.text && (
          <div className={`mb-4 p-3 rounded-lg flex items-center space-x-2 ${message.type === 'success'
            ? 'bg-green-50 text-green-800 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/30'
            : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30'
            }`}>
            {message.type === 'success' ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
            <span className="text-sm">{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="p-2 border rounded bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:placeholder:text-gray-500"
          />
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="p-2 border rounded bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:placeholder:text-gray-500"
          />
          <input
            type="password"
            placeholder="Password (min. 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength="6"
            className="p-2 border rounded bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:placeholder:text-gray-500"
          />
          <input
            type="password"
            placeholder="Security Key"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            required
            className="p-2 border rounded bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:placeholder:text-gray-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white py-2 rounded disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating Account..." : "Create Admin Account"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminSignup;