
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import TimingsSection from '../../components/doctor/TimingsSection';
import { User, Briefcase, FileText, Save, Loader2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const ProfileSettings = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [doctor, setDoctor] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        specialization: '',
        experience: '',
        bio: '',
        visitDuration: 30,
        timings: {},
        clinics: []
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
            const response = await fetch(`${API_URL}/api/doctor/profile`, {
                credentials: 'include'
            });
            const result = await response.json();
            if (result.success) {
                setDoctor(result.data);
                setFormData({
                    name: result.data.name || '',
                    phone: result.data.phone || '',
                    specialization: result.data.specialization || '',
                    experience: result.data.experience || '',
                    bio: result.data.bio || '',
                    visitDuration: result.data.visitDuration || 30,
                    timings: result.data.timings || {},
                    clinics: result.data.clinics || []
                });
            }
        } catch (error) {
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleTimingsChange = (newTimings) => {
        setFormData(prev => ({ ...prev, timings: newTimings }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
            const response = await fetch(`${API_URL}/api/doctor/profile`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(formData)
            });
            const result = await response.json();
            if (result.success) {
                toast.success('Profile updated successfully');
                setDoctor(result.data);
                // Update local storage if needed
                localStorage.setItem('doctorData', JSON.stringify(result.data));
            } else {
                toast.error(result.message || 'Failed to update profile');
            }
        } catch (error) {
            toast.error('Network error. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home');
        if (page === 'appointments') navigate('/doctor/appointments');
        if (page === 'patients') navigate('/doctor/patients');
        if (page === 'settings') navigate('/doctor/settings');
    };

    const handleLogout = () => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800">
                    Do you really want to logout, <span className="text-blue-600">Dr. {doctor?.name || 'Doctor'}</span>?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors capitalize"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            performLogout();
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
                    >
                        Logout
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
            style: {
                borderRadius: '1.2rem',
                background: '#fff',
                color: '#333',
                boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                border: '1px solid #f1f5f9',
                padding: '12px'
            }
        });
    };

    const performLogout = async () => {
        try {
            await fetch(`${import.meta.env.VITE_API_URL}/api/doctor/logout`, {
                method: 'POST',
                credentials: 'include'
            });
        } catch (err) { /* ignore */ }
        localStorage.removeItem('doctorData');
        toast.success('Logged out successfully');
        navigate('/role-selection');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    return (
        <DoctorDashboardLayout
            doctor={doctor}
            activePage="settings"
            onNavigate={handleNavigate}
            onLogout={handleLogout}
        >
            <div className="max-w-4xl mx-auto space-y-8 pb-12">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
                        <p className="text-gray-500 mt-1">Manage your professional information and availability.</p>
                    </div>
                    <button
                        onClick={handleSubmit}
                        disabled={saving}
                        className="flex items-center gap-2 px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Left Column: Essential Info */}
                    <div className="md:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
                            <div className="flex items-center gap-3 pb-4 border-b border-gray-50">
                                <User className="w-5 h-5 text-blue-500" />
                                <h2 className="text-lg font-bold text-gray-800">Basic Information</h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Full Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Phone Number</label>
                                    <input
                                        type="text"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Specialization</label>
                                    <input
                                        type="text"
                                        name="specialization"
                                        value={formData.specialization}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Experience (Years)</label>
                                    <input
                                        type="number"
                                        name="experience"
                                        value={formData.experience}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700">Professional Bio</label>
                                <textarea
                                    name="bio"
                                    rows="4"
                                    value={formData.bio}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium resize-none"
                                    placeholder="Tell patients about your background and expertise..."
                                />
                            </div>
                        </div>

                        {/* Availability Section */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Clock className="w-5 h-5 text-blue-500" />
                                <h2 className="text-lg font-bold text-gray-800">Working Hours</h2>
                            </div>
                            <TimingsSection
                                initialTimings={formData.timings}
                                onTimingsChange={handleTimingsChange}
                                compact={true}
                            />
                        </div>
                    </div>

                    {/* Right Column: Settings */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-gray-400" />
                                Session Settings
                            </h3>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Visit Duration</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            name="visitDuration"
                                            value={formData.visitDuration}
                                            onChange={handleInputChange}
                                            className="w-full pl-4 pr-12 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 font-bold"
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400">MINS</span>
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-medium">Time allotted for each patient appointment.</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-100/50">
                            <h3 className="font-bold text-blue-900 text-sm mb-2">Need Help?</h3>
                            <p className="text-blue-700/70 text-xs leading-relaxed">
                                Updating your timings will immediately reflect for all future bookings. Existing appointments will not be affected.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default ProfileSettings;
