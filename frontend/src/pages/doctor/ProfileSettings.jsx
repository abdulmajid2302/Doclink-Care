
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import TimingsSection from '../../components/doctor/TimingsSection';
import DoctorAvatar from '../../components/doctor/DoctorAvatar';
import { User, Briefcase, FileText, Save, Loader2, Clock, Camera, Trash2, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';


const ProfileSettings = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [doctor, setDoctor] = useState(null);
    const fileInputRef = useRef(null);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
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
            const result = await api('/api/doctor/profile');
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
        // Clear error when user changes value
        if (fieldErrors[name]) {
            setFieldErrors(prev => {
                const updated = { ...prev };
                delete updated[name];
                return updated;
            });
        }
    };

    const handleTimingsChange = (newTimings) => {
        setFormData(prev => ({ ...prev, timings: newTimings }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFieldErrors({});

        // Frontend Validation
        if (parseInt(formData.visitDuration) < 10) {
            setFieldErrors(prev => ({ ...prev, visitDuration: 'Session duration must be at least 10 minutes.' }));
            setSaving(false);
            toast.error('Please fix the errors in the form.');
            return;
        }

        try {
            const result = await api('/api/doctor/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    ...formData,
                    phone: formData.phone.startsWith('+92') ? formData.phone : '+92' + formData.phone
                })
            });

            if (result.success) {
                toast.success('Profile updated successfully');
                setDoctor(result.data);
                // Update local storage if needed
                localStorage.setItem('doctorData', JSON.stringify(result.data));
            } else {
                toast.error(result.message || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Update error:', error);
            // Check for specific validation error from backend
            if (error.data && error.data.fieldErrors) {
                setFieldErrors(error.data.fieldErrors);
            }
            toast.error(error.message || 'Network error. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home');
        if (page === 'appointments') navigate('/doctor/appointments');
        if (page === 'patients') navigate('/doctor/patients');
        if (page === 'profile') navigate('/doctor/profile');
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
            await api('/api/doctor/logout', { method: 'POST' });
        } catch (err) { /* ignore */ }
        localStorage.removeItem('doctorData');
        localStorage.removeItem('token');
        toast.success('Logged out successfully');
        navigate('/role-selection');
    };

    const handleImageSelect = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            toast.error('Only image files are allowed');
            return;
        }

        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('File size must be less than 5MB');
            return;
        }

        // Create preview URL directly
        const reader = new FileReader();
        reader.onload = (e) => {
            proceedWithPreview(file, e.target.result);
        };
        reader.onerror = () => {
            toast.error('Failed to read file');
        };
        reader.readAsDataURL(file);
    };

    const proceedWithPreview = (file, dataUrl) => {
        setSelectedFile(file);
        setPreviewUrl(dataUrl);
        setShowPreviewModal(true);
    };

    const handleConfirmUpload = async () => {
        if (!selectedFile) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('profileImage', selectedFile);

        try {
            const result = await api('/api/doctor/profile/upload-image', {
                method: 'POST',
                body: formData
            });

            if (result.success) {
                toast.success('Profile image uploaded successfully');

                // Update localStorage immediately for other pages that rely on it
                if (doctor) {
                    const updatedDoc = { ...doctor, profileImage: result.data.profileImage };
                    localStorage.setItem('doctorData', JSON.stringify(updatedDoc));
                }

                // Close modal and cleanup
                setShowPreviewModal(false);
                setSelectedFile(null);
                setPreviewUrl(null);

                // Refetch complete profile to ensure all data is fresh
                await fetchProfile();
            } else {
                toast.error(result.message || 'Failed to upload image');
            }
        } catch (error) {
            console.error('Upload error details:', error);
            toast.error(error.message || 'Network error. Please try again.');
        } finally {
            setUploading(false);
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleCancelPreview = () => {
        setShowPreviewModal(false);
        setSelectedFile(null);
        setPreviewUrl(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleImageDelete = async () => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800">
                    Remove profile photo?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            performImageDelete();
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors"
                    >
                        Remove
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center'
        });
    };

    const performImageDelete = async () => {
        setUploading(true);
        try {
            const result = await api('/api/doctor/profile/delete-image', {
                method: 'DELETE'
            });

            if (result.success) {
                toast.success('Profile image removed successfully');
                // Update doctor state
                setDoctor(prev => ({ ...prev, profileImage: null }));
                // Update localStorage
                const updatedDoc = { ...doctor, profileImage: null };
                localStorage.setItem('doctorData', JSON.stringify(updatedDoc));
            } else {
                toast.error(result.message || 'Failed to delete image');
            }
        } catch (error) {
            toast.error('Network error. Please try again.');
        } finally {
            setUploading(false);
        }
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

                {/* Profile Image Upload Section */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-6">Profile Photo</h2>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                        <DoctorAvatar doctor={doctor} size="xl" />
                        <div className="flex-1 space-y-4">
                            <p className="text-sm text-gray-600">
                                Upload a professional photo for your profile. This will be visible to patients and will help them recognize you.
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg font-medium hover:bg-blue-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                                    {uploading ? 'Uploading...' : 'Upload Photo'}
                                </button>
                                {doctor?.profileImage && (
                                    <button
                                        onClick={handleImageDelete}
                                        disabled={uploading}
                                        className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg font-medium hover:bg-red-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                        Remove Photo
                                    </button>
                                )}
                            </div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageSelect}
                                onClick={(e) => e.target.value = null}
                                className="hidden"
                            />
                        </div>
                    </div>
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
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium text-gray-900"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Phone Number</label>
                                    <div className="flex">
                                        <span className="inline-flex items-center px-4 py-2 bg-gray-100 border border-r-0 border-transparent rounded-l-xl text-gray-500 font-bold text-sm">
                                            +92
                                        </span>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone?.replace(/^\+92/, '') || ''}
                                            onChange={handleInputChange}
                                            maxLength="11"
                                            className="flex-1 px-4 py-2.5 bg-gray-50 border-none rounded-r-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium text-gray-900"
                                            placeholder="03XXXXXXXXX"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Specialization</label>
                                    <input
                                        type="text"
                                        name="specialization"
                                        value={formData.specialization}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium text-gray-900"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700">Experience (Years)</label>
                                    <input
                                        type="number"
                                        name="experience"
                                        value={formData.experience}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium text-gray-900"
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
                                    className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-100 transition-all font-medium resize-none text-gray-900"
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
                                            className={`w-full pl-4 pr-12 py-2.5 bg-gray-50 border-2 rounded-xl focus:ring-2 transition-all font-bold text-gray-900 ${fieldErrors.visitDuration ? 'border-red-500 focus:ring-red-100' : 'border-transparent focus:ring-blue-100'
                                                }`}
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400">MINS</span>
                                    </div>
                                    {fieldErrors.visitDuration && (
                                        <p className="text-[10px] text-red-500 font-bold mt-1 animate-pulse">
                                            {typeof fieldErrors.visitDuration === 'string' ? fieldErrors.visitDuration : 'Invalid duration.'}
                                        </p>
                                    )}
                                    <p className="text-[10px] text-gray-400 font-medium">Time allotted for each patient appointment. (Minimum 10 mins)</p>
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

            {/* Image Preview Modal */}
            {showPreviewModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-white">Preview Profile Photo</h3>
                            <button
                                onClick={handleCancelPreview}
                                disabled={uploading}
                                className="text-white/80 hover:text-white transition-colors disabled:opacity-50"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-6">
                            {/* Image Preview */}
                            <div className="flex flex-col items-center gap-4">
                                <div className="relative">
                                    <img
                                        src={previewUrl}
                                        alt="Preview"
                                        className="w-48 h-48 rounded-full object-cover shadow-xl border-4 border-blue-100"
                                    />
                                    <div className="absolute -bottom-2 -right-2 bg-green-500 text-white rounded-full p-2 shadow-lg">
                                        <Check className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="text-center">
                                    <p className="text-sm font-bold text-gray-900">
                                        {selectedFile?.name}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {(selectedFile?.size / 1024).toFixed(2)} KB
                                    </p>
                                </div>
                            </div>

                            {/* Validation Info */}
                            <div className="bg-blue-50 rounded-xl p-4 space-y-2">
                                <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">Image Validation</p>
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2 text-sm">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                        <span className="text-gray-700">Format: {selectedFile?.type.split('/')[1]?.toUpperCase()}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                        <span className="text-gray-700">Size: Under 5MB</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                        <span className="text-gray-700">Quality: Professional</span>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <button
                                    onClick={handleCancelPreview}
                                    disabled={uploading}
                                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmUpload}
                                    disabled={uploading}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {uploading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <Check className="w-4 h-4" />
                                            Confirm & Upload
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </DoctorDashboardLayout>
    );
};

export default ProfileSettings;
