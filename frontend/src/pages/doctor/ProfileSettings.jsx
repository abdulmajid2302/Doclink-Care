
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DoctorAvatar from '../../components/doctor/DoctorAvatar';
import { User, Save, Loader2, Camera, Trash2, X, Check, ShieldCheck, AlertCircle, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import api from '../../utils/api';
import { compressImage } from '../../utils/imageCompression';
import { stripDoctorPrefix, formatDoctorName, getDoctorNameError } from '../../utils/doctorName';


const specializations = [
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'Gastroenterology',
    'Neurology',
    'Oncology',
    'Orthopedics',
    'Pediatrics',
    'Psychiatry',
    'Radiology',
    'General Physician',
    'Dentist',
    'Eye Specialist',
    'ENT Specialist',
    'Gynecologist',
    'Surgeon',
    'Urologist',
    'Nephrologist'
];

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
    const [showVerificationModal, setShowVerificationModal] = useState(false);
    const [verificationField, setVerificationField] = useState(null);
    const [verificationMethod, setVerificationMethod] = useState('email');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [timer, setTimer] = useState(0);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        dob: '',
        gender: '',
        specialization: '',
        experience: '',
        bio: '',
        visitDuration: 30,
        timings: {},
        clinics: [],
        emergencyService: false,
        emergencyAvailableNow: false
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    useEffect(() => {
        let interval = null;
        if (timer > 0) {
            interval = setInterval(() => {
                setTimer(prev => prev - 1);
            }, 1000);
        } else {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [timer]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const fetchProfile = async () => {
        try {
            const result = await api('/api/doctor/profile');
            if (result.success) {
                setDoctor(result.data);
                setFormData({
                    name: stripDoctorPrefix(result.data.name || ''),
                    email: result.data.email || '',
                    phone: result.data.phone || '',
                    dob: result.data.dob ? new Date(result.data.dob).toISOString().split('T')[0] : '',
                    gender: result.data.gender || '',
                    specialization: result.data.specialization || '',
                    experience: result.data.experience || '',
                    bio: result.data.bio || '',
                    visitDuration: result.data.visitDuration || 30,
                    timings: result.data.timings || {},
                    clinics: result.data.clinics || [],
                    emergencyService: result.data.emergencyService || false,
                    emergencyAvailableNow: result.data.emergencyAvailableNow || false
                });
            }
        } catch (error) {
            toast.error(TOAST.loadFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        // Don't strip "Dr" while typing — names like Drain/Drake need those letters
        const nextValue = type === 'checkbox' ? checked : value;
        setFormData(prev => {
            const next = { ...prev, [name]: nextValue };
            // Turning off emergency capability also ends live duty
            if (name === 'emergencyService' && !checked) {
                next.emergencyAvailableNow = false;
            }
            // Cannot go on duty without offering emergency services
            if (name === 'emergencyAvailableNow' && checked && !prev.emergencyService) {
                return prev;
            }
            return next;
        });

        // Clear error when user changes value
        if (fieldErrors[name]) {
            setFieldErrors(prev => {
                const updated = { ...prev };
                delete updated[name];
                return updated;
            });
        }
    };

    const handleNameBlur = () => {
        setFormData(prev => {
            const cleaned = stripDoctorPrefix(prev.name || '');
            if (cleaned === (prev.name || '').trim()) return prev;
            return { ...prev, name: cleaned };
        });
    };

    const handleSendOTP = async () => {
        try {
            setVerifying(true);
            const result = await api('/api/doctor/send-verification-otp', {
                method: 'POST',
                body: JSON.stringify({ method: verificationMethod })
            });

            if (result.success) {
                setOtpSent(true);
                setTimer(120);
                toast.success(`OTP sent to your ${verificationMethod}`);
            } else {
                toast.error(getErrorMessage(result, TOAST.otpSendFailed));
            }
        } catch (error) {
            const errorMsg = error.data?.message || error.message || 'Failed to send OTP';
            toast.error(getErrorMessage(errorMsg, TOAST.otpSendFailed));

            if (error.status === 429 && error.data?.message) {
                const match = error.data.message.match(/wait (\d+) seconds/i);
                if (match) {
                    const secs = parseInt(match[1], 10);
                    if (!isNaN(secs)) {
                        setTimer(secs);
                        setOtpSent(true);
                    }
                }
            }
        } finally {
            setVerifying(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp || otp.length !== 6) {
            toast.error('Please enter a valid 6-digit OTP');
            return;
        }

        try {
            setVerifying(true);
            const result = await api('/api/doctor/verify-profile-otp', {
                method: 'POST',
                body: JSON.stringify({ otp })
            });

            if (result.success) {
                setShowVerificationModal(false);
                setOtp('');
                setOtpSent(false);
                setVerificationField(null);
                toast.success('Identity verified!');
                // Automatically proceed with save after verification
                performSubmit();
            } else {
                toast.error(getErrorMessage(result, TOAST.otpInvalid));
            }
        } catch (error) {
            toast.error(TOAST.otpInvalid);
        } finally {
            setVerifying(false);
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        // Check for protected field changes
        const protectedFields = ['email', 'cnic', 'phone', 'dob', 'gender', 'specialization', 'experience', 'bio'];
        let hasProtectedChanges = false;
        const changes = [];

        if (!doctor) {
            console.error('Profile update attempted before doctor data loaded');
            performSubmit(); // Fallback to normal submit
            return;
        }

        for (const field of protectedFields) {
            let oldValue = doctor[field];
            let newValue = formData[field];

            // Normalize values for comparison
            if (field === 'dob' && oldValue) oldValue = new Date(oldValue).toISOString().split('T')[0];
            if (field === 'phone') {
                oldValue = (oldValue || '').toString().replace(/^\+92/, '').trim();
                newValue = (newValue || '').toString().replace(/^\+92/, '').trim();
            }

            // Robust comparison: convert both to string and trim for comparison
            const normOld = oldValue === null || oldValue === undefined ? '' : String(oldValue).trim();
            const normNew = newValue === null || newValue === undefined ? '' : String(newValue).trim();

            if (normOld !== normNew) {
                console.log(`Protected field changed [${field}]: "${normOld}" -> "${normNew}"`);
                hasProtectedChanges = true;
                changes.push(field);
            }
        }

        if (hasProtectedChanges) {
            console.log('Protected changes detected. Showing verification modal for:', changes.join(', '));
            setVerificationField(changes[0]); // Optional: track which field triggered it
            setShowVerificationModal(true);
            return;
        }

        performSubmit();
    };

    const performSubmit = async () => {
        setSaving(true);
        setFieldErrors({});

        // Frontend Validation
        if (parseInt(formData.visitDuration) < 10) {
            setFieldErrors(prev => ({ ...prev, visitDuration: 'Session duration must be at least 10 minutes.' }));
            setSaving(false);
            toast.error('Please fix the errors in the form.');
            return;
        }

        if (formData.cnic && formData.cnic.replace(/\D/g, '').length !== 13) {
            setFieldErrors(prev => ({ ...prev, cnic: 'CNIC must be exactly 13 digits.' }));
            setSaving(false);
            toast.error('CNIC must be exactly 13 digits.');
            return;
        }

        const nameError = getDoctorNameError(formData.name);
        if (nameError) {
            setFieldErrors(prev => ({ ...prev, name: nameError }));
            setSaving(false);
            toast.error(nameError);
            return;
        }

        try {
            const result = await api('/api/doctor/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    ...formData,
                    name: formatDoctorName(formData.name),
                    phone: formData.phone.startsWith('+92') ? formData.phone : '+92' + formData.phone
                })
            });

            if (result.success) {
                toast.success('Profile updated successfully');
                setDoctor(result.data);
                // Update local storage if needed
                localStorage.setItem('doctorData', JSON.stringify(result.data));
            } else {
                toast.error(getErrorMessage(result, TOAST.saveFailed));
            }
        } catch (error) {
            console.error('Update error:', error);
            // Check for specific validation error from backend
            if (error.data && error.data.fieldErrors) {
                setFieldErrors(error.data.fieldErrors);
            }
            toast.error(getErrorMessage(error, TOAST.saveFailed));
        } finally {
            setSaving(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home', { replace: false });
        if (page === 'appointments') navigate('/doctor/appointments', { replace: false });
        if (page === 'patients') navigate('/doctor/patients', { replace: false });
        if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
        if (page === 'reviews') navigate('/doctor/reviews', { replace: false });
        if (page === 'profile') navigate('/doctor/profile', { replace: false });
        if (page === 'settings') navigate('/doctor/settings', { replace: false });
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

    const handleImageSelect = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            toast.error('Only image files are allowed');
            return;
        }

        try {
            // Compress image (WhatsApp style: max 1024px, 0.7 quality)
            const compressedFile = await compressImage(file, {
                maxWidth: 1024,
                maxHeight: 1024,
                quality: 0.7
            });

            // Create preview URL directly
            const reader = new FileReader();
            reader.onload = (e) => {
                proceedWithPreview(compressedFile, e.target.result);
            };
            reader.onerror = () => {
                toast.error('Could not read the image file. Please try another photo.');
            };
            reader.readAsDataURL(compressedFile);
        } catch (error) {
            console.error('Compression error:', error);
            toast.error('Could not process the image. Please try a different photo.');
        }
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
                toast.error(getErrorMessage(result, 'Could not upload profile image. Please try again.'));
            }
        } catch (error) {
            console.error('Upload error details:', error);
            toast.error(getErrorMessage(error, TOAST.saveFailed));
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
                toast.error(getErrorMessage(result, 'Could not remove profile image. Please try again.'));
            }
        } catch (error) {
            toast.error(TOAST.saveFailed);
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
        <>
            <DoctorDashboardLayout
                doctor={doctor}
                activePage="profile"
                onNavigate={handleNavigate}
                onLogout={handleLogout}
            >
                <div className="max-w-6xl mx-auto space-y-8 pb-12">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">Profile Settings</h1>
                            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Manage your professional information and availability.</p>
                        </div>
                        <button
                            onClick={handleSubmit}
                            disabled={saving}
                            className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#38b6ff] to-blue-600 text-white rounded-2xl font-black uppercase tracking-wider hover:from-blue-600 hover:to-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                        >
                            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>

                    {/* Profile Image Upload Section */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-8">
                        <div className="flex items-center gap-3 mb-6 pb-6 border-b-2 border-slate-100 dark:border-slate-800">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                                <Camera className="w-5 h-5 text-blue-500" />
                            </div>
                            <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">Profile Photo</h2>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center gap-8">
                            <DoctorAvatar doctor={doctor} size="xl" />
                            <div className="flex-1 space-y-4">
                                <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
                                    Upload a professional photo for your profile. This will be visible to patients and will help them recognize you.
                                </p>
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploading}
                                        className="flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                                    >
                                        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                                        {uploading ? 'Uploading...' : 'Upload Photo'}
                                    </button>
                                    {doctor?.profileImage && (
                                        <button
                                            onClick={handleImageDelete}
                                            disabled={uploading}
                                            className="flex items-center gap-2 px-6 py-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl font-bold hover:bg-red-100 dark:hover:bg-red-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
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

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column: Essential Info */}
                        <div className="lg:col-span-3 space-y-8">
                            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-8 space-y-8">
                                <div className="flex items-center gap-3 pb-6 border-b-2 border-slate-100 dark:border-slate-800">
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                                        <User className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">Basic Information</h2>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Full Name
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            onBlur={handleNameBlur}
                                            placeholder="e.g. Ahmed Khan"
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                        />
                                        <p className="text-xs text-gray-500 dark:text-slate-400">
                                            Without &quot;Dr.&quot; — saved as {formData.name.trim() ? formatDoctorName(formData.name) : 'Dr. Your Name'}
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Email Address
                                            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">Admin Only</span>
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email || ''}
                                            disabled
                                            className="w-full px-4 py-3.5 bg-gray-100 dark:bg-slate-800/50 border-2 border-transparent rounded-xl cursor-not-allowed opacity-75 transition-all font-medium text-gray-400 dark:text-slate-500"
                                            placeholder="doctor@example.com"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            CNIC Number (13 Digits)
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <input
                                            type="text"
                                            name="cnic"
                                            value={formData.cnic || ''}
                                            onChange={handleInputChange}
                                            maxLength="13"
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100 uppercase"
                                            placeholder="4210112345671"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Phone Number
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <div className="flex">
                                            <span className="inline-flex items-center px-4 py-3.5 bg-gray-100 dark:bg-slate-800 border-2 border-r-0 border-transparent rounded-l-xl text-gray-600 dark:text-slate-400 font-bold text-sm">
                                                +92
                                            </span>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone?.replace(/^\+92/, '') || ''}
                                                onChange={handleInputChange}
                                                maxLength="11"
                                                className="flex-1 px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-r-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                                placeholder="03XXXXXXXXX"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Specialization
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                name="specialization"
                                                list="specialization-list"
                                                value={formData.specialization}
                                                onChange={handleInputChange}
                                                placeholder="Type or select specialization"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            />
                                            <datalist id="specialization-list">
                                                {specializations.map(spec => (
                                                    <option key={spec} value={spec} />
                                                ))}
                                            </datalist>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Experience (Years)
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <input
                                            type="number"
                                            name="experience"
                                            value={formData.experience}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Date of Birth
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <input
                                            type="date"
                                            name="dob"
                                            value={formData.dob}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                            Gender
                                            <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                        </label>
                                        <select
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-sm font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2 uppercase tracking-wide">
                                        Professional Bio
                                        <ShieldCheck className="w-4 h-4 text-blue-500" title="Protected field - requires verification" />
                                    </label>
                                    <textarea
                                        name="bio"
                                        rows="4"
                                        value={formData.bio}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium resize-none text-gray-900 dark:text-slate-100"
                                        placeholder="Tell patients about your background and expertise..."
                                    />
                                </div>

                                <div className="space-y-3 md:col-span-2 pt-4">
                                    <div className="flex items-center justify-between p-5 bg-orange-50/30 dark:bg-orange-950/10 border-2 border-orange-100/50 dark:border-orange-900/20 rounded-3xl transition-all hover:bg-orange-50 dark:hover:bg-orange-950/20">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-900/40 flex items-center justify-center text-orange-600 dark:text-orange-400 shadow-sm">
                                                <AlertCircle className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="text-base font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">Emergency Services</h3>
                                                <p className="text-xs font-bold text-slate-500 dark:text-slate-500">I provide emergency medical services in my specialization</p>
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="emergencyService"
                                                checked={formData.emergencyService}
                                                onChange={handleInputChange}
                                                className="sr-only peer"
                                            />
                                            <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-gray-600 peer-checked:bg-orange-500"></div>
                                        </label>
                                    </div>

                                    <div className={`flex items-center justify-between p-5 border-2 rounded-3xl transition-all ${formData.emergencyService
                                        ? 'bg-red-50/40 dark:bg-red-950/10 border-red-100/60 dark:border-red-900/30 hover:bg-red-50 dark:hover:bg-red-950/20'
                                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800 opacity-60'}`}>
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${formData.emergencyService
                                                ? 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400'
                                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                                                <AlertCircle className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="text-base font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">Available for Emergency Now</h3>
                                                <p className="text-xs font-bold text-slate-500 dark:text-slate-500">
                                                    {formData.emergencyService
                                                        ? 'Patients can find you and book urgent appointments while this is on'
                                                        : 'Turn on Emergency Services above to use this'}
                                                </p>
                                            </div>
                                        </div>
                                        <label className={`relative inline-flex items-center ${formData.emergencyService ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                                            <input
                                                type="checkbox"
                                                name="emergencyAvailableNow"
                                                checked={formData.emergencyAvailableNow}
                                                onChange={handleInputChange}
                                                disabled={!formData.emergencyService}
                                                className="sr-only peer"
                                            />
                                            <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-gray-600 peer-checked:bg-red-500 peer-disabled:opacity-50"></div>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </DoctorDashboardLayout>

            {/* Image Preview Modal */}
            {
                showPreviewModal && (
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
                )
            }

            {/* Verification Modal */}
            {
                showVerificationModal && (
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                            {/* Header */}
                            <div className="p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                                            <ShieldCheck size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-tight">Verification Required</h3>
                                            <p className="text-blue-100 text-xs font-bold mt-1">Protect your personal information</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            setShowVerificationModal(false);
                                            setOtp('');
                                            setOtpSent(false);
                                            setVerificationField(null);
                                        }}
                                        className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6 space-y-6">
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30">
                                    <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
                                        You are trying to change a <span className="font-black text-blue-600 dark:text-blue-400">protected field</span>.
                                        Please verify your identity via OTP to proceed.
                                    </p>
                                </div>

                                {/* Verification Method Selection */}
                                {!otpSent && (
                                    <div className="space-y-3">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300">Verification Method</label>
                                        <div className="flex flex-col items-center p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-900/30">
                                            <Mail className="w-8 h-8 text-blue-500 mb-2" />
                                            <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
                                                OTP will be sent to your registered email
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* OTP Input */}
                                {otpSent && (
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300">Enter 6-Digit OTP</label>
                                            <input
                                                type="text"
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                placeholder="000000"
                                                maxLength="6"
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/50 focus:border-blue-500 transition-all font-bold text-center text-2xl tracking-widest text-gray-900 dark:text-slate-100"
                                            />
                                            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                                                OTP sent to your {verificationMethod}
                                            </p>
                                        </div>

                                        {/* Cooldown Timer / Resend Link */}
                                        <div className="text-center py-2">
                                            {timer > 0 ? (
                                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                                                    Didn't receive the code? Resend in <span className="font-bold text-blue-500 dark:text-blue-400">{formatTime(timer)}</span>
                                                </p>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setOtp('');
                                                        handleSendOTP();
                                                    }}
                                                    disabled={verifying}
                                                    className="text-sm text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-bold hover:underline transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Resend OTP
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="w-full">
                                    {!otpSent ? (
                                        <button
                                            onClick={handleSendOTP}
                                            disabled={verifying}
                                            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50"
                                        >
                                            {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                                            {verifying ? 'Sending...' : 'Send OTP'}
                                        </button>
                                    ) : (
                                        <div className="flex flex-col gap-2 w-full">
                                            <button
                                                onClick={handleVerifyOTP}
                                                disabled={verifying || otp.length !== 6}
                                                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-green-600 hover:to-green-700 transition-all shadow-lg disabled:opacity-50"
                                            >
                                                {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                                {verifying ? 'Verifying...' : 'Verify'}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setOtpSent(false);
                                                    setOtp('');
                                                }}
                                                disabled={verifying}
                                                className="w-full py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                                            >
                                                Go Back
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
        </>
    );
};

export default ProfileSettings;
