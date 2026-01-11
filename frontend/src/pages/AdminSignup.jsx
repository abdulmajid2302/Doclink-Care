import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const AdminSignup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    if (!secretKey) {
      alert("Security key is required for admin signup");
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

      alert("Admin account created successfully! Please login.");
      navigate("/admin/login");
    } catch (err) {
      // Show user-friendly error message
      const errorMessage = err.message || "An error occurred while creating the admin account. Please try again.";
      alert(`Error: ${errorMessage}`);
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