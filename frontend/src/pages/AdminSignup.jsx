import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, XCircle } from 'lucide-react';

const AdminSignup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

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
      const response = await fetch(`${API_URL}/api/admin/signup`, {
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
        navigate("/admin/login");
      }, 1500);
    } catch (err) {
      const errorMessage = err.message || "An error occurred while creating the admin account. Please try again.";
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-96">
        <h2 className="text-2xl font-bold mb-6 text-center">Admin Signup</h2>
        <p className="text-sm text-gray-600 mb-4 text-center">
          Note: Admin creation requires a security key
        </p>
        
        {message.text && (
          <div className={`mb-4 p-3 rounded-lg flex items-center space-x-2 ${
            message.type === 'success' 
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
          <input 
            type="text" 
            placeholder="Full Name" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            required 
            className="p-2 border rounded"
          />
          <input 
            type="email" 
            placeholder="Email Address" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
            className="p-2 border rounded"
          />
          <input 
            type="password" 
            placeholder="Password (min. 6 characters)" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
            minLength="6"
            className="p-2 border rounded"
          />
          <input 
            type="password" 
            placeholder="Security Key" 
            value={secretKey} 
            onChange={(e) => setSecretKey(e.target.value)} 
            required 
            className="p-2 border rounded"
          />
          <button 
            type="submit" 
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white py-2 rounded disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Admin Account"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminSignup;