import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { User, Mail, Phone, Lock, Calendar, Eye, EyeOff, ArrowRight, Check, ShieldCheck, MapPin, Droplet, ChevronDown, X } from 'lucide-react';
import logo from '../../assets/logo.jpg';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const PatientSignup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const calculateStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[@$!%*?&]/.test(pass)) score++;
    return score;
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    city: '',
    address: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const returnTo = location.state?.returnTo || '/patient';
  const doctorId = location.state?.doctorId;

  const [emailSuggestions, setEmailSuggestions] = useState([]);
  const [showEmailSuggestions, setShowEmailSuggestions] = useState(false);
  const [dob, setDob] = useState({ day: '', month: '', year: '' });

  // Handle email suggestions based on name
  React.useEffect(() => {
    if (formData.name.length >= 2 && (!formData.email || emailSuggestions.some(s => s === formData.email))) {
      const cleanName = formData.name.toLowerCase().replace(/\s+/g, '').trim();
      const suggestions = [
        `${cleanName}@gmail.com`,
        `${cleanName}${Math.floor(Math.random() * 90) + 10}@gmail.com`,
        `${cleanName}.doclink@gmail.com`
      ];
      setEmailSuggestions(suggestions);
    } else if (formData.name.length < 2) {
      setEmailSuggestions([]);
    }
  }, [formData.name]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'password') {
      setPasswordStrength(calculateStrength(value));
    }
  };

  const handleDobChange = (field, value) => {
    const updatedDob = { ...dob, [field]: value };
    setDob(updatedDob);

    if (updatedDob.day && updatedDob.month && updatedDob.year) {
      const formattedDate = `${updatedDob.year}-${updatedDob.month.padStart(2, '0')}-${updatedDob.day.padStart(2, '0')}`;
      setFormData(prev => ({ ...prev, dateOfBirth: formattedDate }));
    }
  };

  const applyEmailSuggestion = (suggestion) => {
    setFormData(prev => ({ ...prev, email: suggestion }));
    setShowEmailSuggestions(false);
  };

  const validate = () => {
    if (formData.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error('Please enter a valid email address');
      return false;
    }
    if (!/^0\d{10}$/.test(formData.phone.trim())) {
      toast.error('Please enter a valid 11-digit phone number');
      return false;
    }
    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters long');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return false;
    }
    if (!formData.dateOfBirth) {
      toast.error('Date of birth is required');
      return false;
    }

    // Validate age (must be reasonable)
    const birthDate = new Date(formData.dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    if (age < 0 || age > 120) {
      toast.error('Please enter a valid date of birth');
      return false;
    }

    if (!formData.gender) {
      toast.error('Please select your gender');
      return false;
    }
    if (!formData.bloodGroup) {
      toast.error('Please select your blood group');
      return false;
    }
    if (!formData.city.trim()) {
      toast.error('City is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    const loadingToast = toast.loading('Creating your account...');

    try {
      const data = await api('/api/patient/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.toLowerCase().trim(),
          phone: formData.phone.trim(),
          password: formData.password,
          dateOfBirth: formData.dateOfBirth,
          gender: formData.gender,
          bloodGroup: formData.bloodGroup,
          city: formData.city.trim(),
          address: formData.address.trim(),
          role: 'patient'
        }),
      });

      localStorage.setItem('token', data.token);
      localStorage.setItem('patientData', JSON.stringify({
        id: data.data?._id || data.data?.id,
        name: data.data?.name || formData.name,
        email: data.data?.email || formData.email,
        role: 'patient',
        isAuthenticated: true
      }));

      toast.success('Account created successfully!', { id: loadingToast });

      setTimeout(() => {
        navigate(returnTo, { state: doctorId ? { doctorId } : undefined });
      }, 800);

    } catch (error) {
      console.error('Signup error:', error);
      // Handle the unique constraint error from backend
      if (error.message && error.message.includes('E11000')) {
        if (error.message.includes('email')) toast.error('Email address is already in use', { id: loadingToast });
        else if (error.message.includes('phone')) toast.error('Phone number is already in use', { id: loadingToast });
        else toast.error('User already exists with these details', { id: loadingToast });
      } else {
        toast.error(error.message || 'Registration failed', { id: loadingToast });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4 py-12 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 dark:bg-blue-900/20 rounded-full blur-[100px] opacity-50"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-green-100 dark:bg-green-900/20 rounded-full blur-[100px] opacity-50"></div>

      <div className="max-w-[550px] w-full z-10">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 shadow-lg mb-6 overflow-hidden">
              <img src={logo} alt="DocLink" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 mb-2 tracking-tight">
              Join <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
            </h1>
            <p className="text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">Create your healthcare profile</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Full Name</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Email</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onFocus={() => setShowEmailSuggestions(true)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder="email@example.com"
                    autoComplete="off"
                    required
                  />
                  {showEmailSuggestions && emailSuggestions.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in duration-200">
                      <div className="p-2 border-b border-gray-50 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/50 flex items-center justify-between">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-2">Suggestions</span>
                        <button type="button" onClick={() => setShowEmailSuggestions(false)} className="text-gray-400 hover:text-gray-600 px-1">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="max-h-[200px] overflow-y-auto">
                        {emailSuggestions.map((suggestion, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => applyEmailSuggestion(suggestion)}
                            className="w-full text-left px-4 py-3 text-xs font-bold text-gray-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-2 border-b last:border-0 border-gray-50 dark:border-slate-800"
                          >
                            <Mail className="w-3.5 h-3.5 opacity-40" />
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Phone</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400 text-[#0f172a] dark:text-slate-200 font-medium"
                    placeholder="03XXXXXXXXX"
                    pattern="0\d{10}"
                    title="Please enter a valid 11-digit phone number"
                    required
                  />
                </div>
              </div>

              {/* Date of Birth Selection Improvement */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Date of Birth</label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="relative group">
                    <select
                      value={dob.day}
                      onChange={(e) => handleDobChange('day', e.target.value)}
                      className="w-full pl-3 pr-8 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-[#0f172a] dark:text-slate-200 text-xs font-bold appearance-none"
                      required
                    >
                      <option value="" disabled>Day</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-gray-400">
                      <ChevronDown className="h-3 w-3" />
                    </div>
                  </div>

                  <div className="relative group">
                    <select
                      value={dob.month}
                      onChange={(e) => handleDobChange('month', e.target.value)}
                      className="w-full pl-3 pr-8 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-[#0f172a] dark:text-slate-200 text-xs font-bold appearance-none"
                      required
                    >
                      <option value="" disabled>Month</option>
                      {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                        <option key={m} value={i + 1}>{m}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-gray-400">
                      <ChevronDown className="h-3 w-3" />
                    </div>
                  </div>

                  <div className="relative group">
                    <select
                      value={dob.year}
                      onChange={(e) => handleDobChange('year', e.target.value)}
                      className="w-full pl-3 pr-8 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-[#0f172a] dark:text-slate-200 text-xs font-bold appearance-none"
                      required
                    >
                      <option value="" disabled>Year</option>
                      {Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i).map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-gray-400">
                      <ChevronDown className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* City */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">City</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <MapPin className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                    placeholder="e.g. Islamabad"
                    required
                  />
                </div>
              </div>

              {/* Blood Group */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Blood Group</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Droplet className="h-4 w-4 text-red-400 group-focus-within:text-red-500 transition-colors" />
                  </div>
                  <select
                    name="bloodGroup"
                    value={formData.bloodGroup}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-red-500/10 dark:focus:ring-red-900/20 focus:border-red-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium appearance-none"
                    required
                  >
                    <option value="" disabled>Select Blood Group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-gray-400">
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Detailed Address (Optional)</label>
              <div className="relative group">
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows="2"
                  className="w-full px-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 resize-none"
                  placeholder="Street, House No, Area..."
                />
              </div>
            </div>

            {/* Gender Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Gender</label>
              <div className="grid grid-cols-3 gap-3">
                {['Male', 'Female', 'Other'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: item.toLowerCase() })}
                    className={`py-3 rounded-2xl border font-black text-xs uppercase tracking-widest transition-all ${formData.gender === item.toLowerCase()
                      ? 'bg-[#38b6ff] border-[#38b6ff] text-white shadow-xl shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:border-[#38b6ff]/20 hover:bg-gray-50 dark:hover:bg-slate-700'
                      }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className="w-full pl-10 pr-12 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Strength Indicator */}
              {formData.password && (
                <div className="space-y-2 mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Security Strength</span>
                    <span className={`text-[10px] uppercase tracking-wider font-bold ${passwordStrength >= 5 ? 'text-green-500' : passwordStrength >= 3 ? 'text-orange-500' : 'text-red-500'
                      }`}>
                      {passwordStrength >= 5 ? 'Strong' : passwordStrength >= 3 ? 'Moderate' : 'Weak'}
                    </span>
                  </div>
                  <div className="flex gap-1.5 h-1.5">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`flex-1 rounded-full transition-all duration-500 ${level <= passwordStrength
                          ? passwordStrength >= 5
                            ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]'
                            : passwordStrength >= 3
                              ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]'
                              : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                          : 'bg-gray-100 dark:bg-slate-800'
                          }`}
                      ></div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 ml-1 uppercase tracking-wider">Confirm Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <ShieldCheck className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat your password"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-900/20 focus:border-blue-500 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400"
                  required
                />
                {formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center text-green-500">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-black py-5 rounded-2xl shadow-2xl shadow-blue-500/20 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all disabled:opacity-70 disabled:cursor-not-allowed group flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
            >
              {loading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  Create Account <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-gray-500 dark:text-slate-400 font-medium">
              Already have an account?{' '}
              <Link to="/patient/login" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 transition-colors">Sign In</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientSignup;

