import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import TimingsSection from '../../components/doctor/TimingsSection';
import { MapPin, Plus, Edit2, Trash2, Save, X, Building2, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import CurrencyIcon from '../../components/common/CurrencyIcon';

const ManageClinics = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [clinics, setClinics] = useState([]);
    const [doctor, setDoctor] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingClinic, setEditingClinic] = useState(null);
    const [formData, setFormData] = useState({
        clinicName: '',
        consultationFee: '',
        city: '',
        address: '',
        coordinates: { lat: null, lng: null },
        timings: {},
        visitDuration: 20 // Default duration
    });

    // Deletion states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingClinic, setDeletingClinic] = useState(null);
    const [deletePmdc, setDeletePmdc] = useState('');
    const [deleteOtp, setDeleteOtp] = useState('');
    const [deleteOtpSent, setDeleteOtpSent] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        fetchClinics();
    }, []);

    const fetchClinics = async () => {
        try {
            const result = await api('/api/doctor/profile');
            if (result.success) {
                setDoctor(result.data);
                setClinics(result.data.clinics || []);
            } else {
                toast.error(result.message || 'Failed to load clinics');
            }
        } catch (error) {
            console.error('Fetch clinics error:', error);
            const isAuthError = error.status === 401 || error.status === 403 ||
                error.message?.toLowerCase().includes('authorized') ||
                error.message?.toLowerCase().includes('token');

            if (isAuthError) {
                console.warn('Authentication failure during clinic load.');
            } else {
                toast.error(error.message || 'Failed to load clinics');
            }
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

    const handleAddClinic = () => {
        setFormData({
            clinicName: '',
            consultationFee: '',
            city: '',
            address: '',
            coordinates: { lat: null, lng: null },
            timings: {},
            visitDuration: 20
        });
        setEditingClinic(null);
        setShowAddModal(true);
    };

    const handleEditClinic = (clinic, index) => {
        setFormData({
            _id: clinic._id, // Preserve ID for backend matching
            clinicName: clinic.clinicName || '',
            consultationFee: clinic.consultationFee || '',
            city: clinic.city || '',
            address: clinic.address || '',
            coordinates: clinic.coordinates || { lat: null, lng: null },
            timings: clinic.timings || {},
            visitDuration: clinic.visitDuration || 20
        });
        setEditingClinic(index);
        setShowAddModal(true);
    };

    const handleDeleteClinic = (index) => {
        const clinic = clinics[index];
        setDeletingClinic({ ...clinic, index });
        setShowDeleteModal(true);
        setDeletePmdc('');
        setDeleteOtp('');
        setDeleteOtpSent(false);
    };

    const handleRequestDeletionOTP = async () => {
        if (!deletePmdc) {
            toast.error('Please enter your PMDC number');
            return;
        }

        setIsDeleting(true);
        try {
            const result = await api('/api/doctor/clinics/request-deletion', {
                method: 'POST',
                body: JSON.stringify({
                    clinicId: deletingClinic._id,
                    pmdcNumber: deletePmdc
                })
            });

            if (result.success) {
                setDeleteOtpSent(true);
                toast.success(result.message);
            } else {
                toast.error(result.message || 'Verification failed');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to send OTP');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleVerifyDeletionOTP = async () => {
        if (!deleteOtp || deleteOtp.length !== 6) {
            toast.error('Please enter valid 6-digit OTP');
            return;
        }

        setIsDeleting(true);
        try {
            const result = await api('/api/doctor/clinics/verify-deletion', {
                method: 'POST',
                body: JSON.stringify({
                    clinicId: deletingClinic._id,
                    otp: deleteOtp
                })
            });

            if (result.success) {
                toast.success('Clinic deleted successfully');
                setClinics(result.clinics || []);
                setShowDeleteModal(false);
            } else {
                toast.error(result.message || 'Invalid OTP');
            }
        } catch (error) {
            toast.error(error.message || 'Deletion failed');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleSaveClinic = async () => {
        // Validation
        if (!formData.clinicName || !formData.city || !formData.address || !formData.consultationFee) {
            toast.error('Please fill in all required fields');
            return;
        }

        setSaving(true);
        try {
            let updatedClinics;
            if (editingClinic !== null) {
                // Update existing clinic
                updatedClinics = [...clinics];
                updatedClinics[editingClinic] = formData;
            } else {
                // Add new clinic
                updatedClinics = [...clinics, formData];
            }

            const result = await api('/api/doctor/profile', {
                method: 'PUT',
                body: JSON.stringify({ clinics: updatedClinics })
            });

            if (result.success) {
                setClinics(updatedClinics);
                setShowAddModal(false);
                toast.success(editingClinic !== null ? 'Clinic updated successfully' : 'Clinic added successfully');
            } else {
                toast.error(result.message || 'Failed to save clinic');
            }
        } catch (error) {
            console.error('Save clinic error:', error);
            const isAuthError = error.status === 401 || error.status === 403 ||
                error.message.toLowerCase().includes('authorized') ||
                error.message.toLowerCase().includes('token');

            if (isAuthError) {
                console.warn('Authentication failure during clinic save.');
            } else {
                toast.error(error.message || 'Failed to save clinic');
            }
        } finally {
            setSaving(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home', { replace: false });
        if (page === 'appointments') navigate('/doctor/appointments', { replace: false });
        if (page === 'patients') navigate('/doctor/patients', { replace: false });
        if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
        if (page === 'settings') navigate('/doctor/settings', { replace: false });
        if (page === 'profile') navigate('/doctor/profile', { replace: false });
    };

    const handleLogout = async () => {
        try {
            await api('/api/doctor/logout', { method: 'POST' });
            localStorage.removeItem('token');
            navigate('/doctor/login');
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    if (loading) {
        return (
            <DoctorDashboardLayout activePage="clinics" doctor={doctor || { name: '...' }} onNavigate={handleNavigate} onLogout={handleLogout}>
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout activePage="clinics" doctor={doctor} onNavigate={handleNavigate} onLogout={handleLogout}>
            <div className="max-w-7xl mx-auto space-y-8 pb-12">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight transition-all transition-colors">Manage Clinics</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Add and manage your clinic locations and timings.</p>
                    </div>
                    <button
                        onClick={handleAddClinic}
                        className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#38b6ff] to-blue-600 text-white rounded-2xl font-black uppercase tracking-wider hover:from-blue-600 hover:to-blue-700 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
                    >
                        <Plus className="w-5 h-5" />
                        Add Clinic
                    </button>
                </div>

                {/* Clinics Grid */}
                {clinics.filter(c => !c.isDeleted).length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-16 text-center">
                        <Building2 className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                        <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">No Clinics Added</h3>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">Start by adding your first clinic location.</p>
                        <button
                            onClick={handleAddClinic}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all"
                        >
                            <Plus className="w-5 h-5" />
                            Add Your First Clinic
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {clinics.map((clinic, index) => {
                            if (clinic.isDeleted) return null;
                            return (
                                <div key={index} className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-6 hover:shadow-2xl transition-all">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                                                <Building2 className="w-6 h-6 text-blue-500" />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-gray-900 dark:text-slate-100 text-lg">{clinic.clinicName}</h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">{clinic.city}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3 mb-6">
                                        <div className="flex items-start gap-2 text-sm">
                                            <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                                            <p className="text-slate-600 dark:text-slate-400">{clinic.address}</p>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm">
                                            <CurrencyIcon className="w-4 h-4 text-green-500" />
                                            <p className="text-slate-600 dark:text-slate-400 font-bold">Rs. {clinic.consultationFee}</p>
                                        </div>
                                        {clinic.timings && Object.keys(clinic.timings).length > 0 && (
                                            <div className="flex items-center gap-2 text-sm">
                                                <Clock className="w-4 h-4 text-blue-500" />
                                                <p className="text-slate-600 dark:text-slate-400">Timings configured</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex gap-2 pt-4 border-t-2 border-slate-100 dark:border-slate-800">
                                        <button
                                            onClick={() => handleEditClinic(clinic, index)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClinic(index)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl font-bold hover:bg-red-100 dark:hover:bg-red-900/30 transition-all"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Add/Edit Modal */}
                {showAddModal && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] overflow-y-auto">
                            {/* Header */}
                            <div className="sticky top-0 p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white z-10">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                                            <Building2 size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black uppercase tracking-tight">
                                                {editingClinic !== null ? 'Edit Clinic' : 'Add New Clinic'}
                                            </h3>
                                            <p className="text-blue-100 text-sm font-bold mt-1">Configure clinic details and timings</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowAddModal(false)}
                                        className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-8 space-y-8">
                                {/* Basic Information */}
                                <div className="space-y-6">
                                    <h4 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
                                        <Building2 className="w-5 h-5 text-blue-500" />
                                        Clinic Information
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Clinic Name *</label>
                                            <input
                                                type="text"
                                                name="clinicName"
                                                value={formData.clinicName}
                                                onChange={handleInputChange}
                                                placeholder="e.g., City Medical Center"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">City *</label>
                                            <input
                                                type="text"
                                                name="city"
                                                value={formData.city}
                                                onChange={handleInputChange}
                                                placeholder="e.g., Karachi"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Address *</label>
                                            <textarea
                                                name="address"
                                                value={formData.address}
                                                onChange={handleInputChange}
                                                rows="3"
                                                placeholder="Enter complete clinic address"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium resize-none text-gray-900 dark:text-slate-100"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Consultation Fee (Rs.) *</label>
                                            <input
                                                type="number"
                                                name="consultationFee"
                                                value={formData.consultationFee}
                                                onChange={handleInputChange}
                                                placeholder="e.g., 1500"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Session Duration (Mins) *</label>
                                            <input
                                                type="number"
                                                name="visitDuration"
                                                value={formData.visitDuration}
                                                onChange={handleInputChange}
                                                placeholder="e.g., 20"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Timings Section */}
                                <div className="space-y-6">
                                    <h4 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-blue-500" />
                                        Working Hours
                                    </h4>
                                    <TimingsSection
                                        initialTimings={formData.timings}
                                        onTimingsChange={handleTimingsChange}
                                        compact={false}
                                    />
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-4 pt-6 border-t-2 border-slate-100 dark:border-slate-800">
                                    <button
                                        onClick={() => setShowAddModal(false)}
                                        className="flex-1 px-6 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSaveClinic}
                                        disabled={saving}
                                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-green-600 hover:to-green-700 transition-all shadow-xl disabled:opacity-50"
                                    >
                                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                        {saving ? 'Saving...' : (editingClinic !== null ? 'Update Clinic' : 'Add Clinic')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Deletion Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                    <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                        {/* Header */}
                        <div className="p-6 bg-gradient-to-r from-red-500 to-red-600 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                                        <Trash2 size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black uppercase tracking-tight">Delete Clinic</h3>
                                        <p className="text-red-100 text-xs font-bold mt-1">Security verification required</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-8 space-y-6">
                            <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/20">
                                <p className="text-sm text-red-700 dark:text-red-400 font-medium">
                                    You are about to delete <span className="font-black underline">{deletingClinic?.clinicName}</span>. This action will hide the clinic from patients.
                                </p>
                            </div>

                            {!deleteOtpSent ? (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Enter PMDC Number</label>
                                        <input
                                            type="text"
                                            value={deletePmdc}
                                            onChange={(e) => setDeletePmdc(e.target.value.toUpperCase())}
                                            placeholder="Enter your registered PMDC #"
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder:font-medium uppercase"
                                        />
                                        <p className="text-[10px] text-slate-500 font-bold uppercase text-center">We need this to verify your professional identity</p>
                                    </div>

                                    <button
                                        onClick={handleRequestDeletionOTP}
                                        disabled={isDeleting || !deletePmdc}
                                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-red-600 hover:to-red-700 transition-all shadow-xl shadow-red-500/20 disabled:opacity-50"
                                    >
                                        {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                        {isDeleting ? 'Verifying...' : 'Verify & Send OTP'}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide text-center block">Enter 6-Digit OTP</label>
                                        <input
                                            type="text"
                                            value={deleteOtp}
                                            onChange={(e) => setDeleteOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            placeholder="000000"
                                            maxLength="6"
                                            className="w-full px-4 py-4 bg-gray-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-100 focus:border-red-500 transition-all font-black text-center text-3xl tracking-[1rem] text-gray-900 dark:text-slate-100"
                                        />
                                        <p className="text-[10px] text-slate-500 font-bold uppercase text-center">OTP sent to your registered email address</p>
                                        <div className="flex justify-center mt-2">
                                            <button
                                                onClick={handleRequestDeletionOTP}
                                                disabled={isDeleting}
                                                className="text-[11px] font-black text-blue-500 hover:text-blue-600 uppercase tracking-wider underline underline-offset-4 disabled:opacity-50"
                                            >
                                                {isDeleting ? 'Sending...' : 'Resend Code'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setDeleteOtpSent(false)}
                                            className="flex-1 px-4 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                                        >
                                            Back
                                        </button>
                                        <button
                                            onClick={handleVerifyDeletionOTP}
                                            disabled={isDeleting || deleteOtp.length !== 6}
                                            className="flex-2 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-green-600 hover:to-green-700 transition-all shadow-xl shadow-green-500/20 disabled:opacity-50"
                                        >
                                            {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                                            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </DoctorDashboardLayout>
    );
};

export default ManageClinics;
