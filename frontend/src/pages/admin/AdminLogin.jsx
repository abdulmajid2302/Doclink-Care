import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, XCircle } from 'lucide-react';
import api from "../../utils/api";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({ email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    setErrors({ email: '', password: '' });

    try {
      const data = await api('/api/admin/login', {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // Store user info in localStorage
      localStorage.setItem("adminData", JSON.stringify({
        id: data.adminId,
        name: data.name,
        email: data.email,
        role: data.role,
        isAuthenticated: true
      }));

      setMessage({ type: 'success', text: 'Login successful! Redirecting...' });
      setTimeout(() => {
        navigate("/admin/dashboard");
      }, 1000);
    } catch (err) {
      const field = err.field;
      if (field === 'password') {
        setErrors(prev => ({ ...prev, password: err.message }));
      } else if (field === 'email') {
        setErrors({
          email: err.message,
          password: err.message
        });
      } else {
        setMessage({ type: 'error', text: err.message || 'Login failed. Please check your credentials.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-96">
        <h2 className="text-2xl font-bold mb-6 text-center">Admin Login</h2>

        {message.text && (
          <div className={`mb-4 p-3 rounded-lg flex items-center space-x-2 ${message.type === 'success'
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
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
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              placeholder="admin@system.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors(prev => ({ ...prev, email: '' }));
              }}
              required
              className={`w-full p-2 border rounded transition-all ${errors.email ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500/20' : 'border-gray-300'}`}
            />
            {errors.email && (
              <p className="text-[11px] text-red-500 font-bold mt-1 ml-1">
                {errors.email}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors(prev => ({ ...prev, password: '' }));
              }}
              required
              className={`w-full p-2 border rounded transition-all ${errors.password ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500/20' : 'border-gray-300'}`}
            />
            {errors.password && (
              <p className="text-[11px] text-red-500 font-bold mt-1 ml-1">
                {errors.password}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white py-2 rounded disabled:opacity-50 transition-colors"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
          <p className="text-sm text-gray-600 mt-4 text-center">
            Default admin: admin@system.com / Admin@123
          </p>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;