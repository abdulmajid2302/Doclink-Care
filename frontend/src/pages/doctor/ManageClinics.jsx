import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import TimingsSection from '../../components/doctor/TimingsSection';
import { MapPin, Plus, Edit2, Trash2, Save, X, Building2, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage, getSuccessMessage, TOAST } from '../../utils/toastMessages';
import api from '../../utils/api';
import CurrencyIcon from '../../components/common/CurrencyIcon';
import AddressPicker from '../../components/patient/AddressPicker';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        manageClinics: "Manage Clinics",
        manageClinicsDesc: "Add and manage your clinic locations and timings.",
        addClinic: "Add Clinic",
        noClinics: "No Clinics Added",
        startAdding: "Start by adding your first clinic location.",
        addFirstClinic: "Add Your First Clinic",
        timingsConfigured: "Timings configured",
        edit: "Edit",
        delete: "Delete",
        editClinicModal: "Edit Clinic",
        addNewClinicModal: "Add New Clinic",
        configureDetails: "Configure clinic details and timings",
        clinicInfo: "Clinic Information",
        clinicNameLabel: "Clinic Name *",
        cityLabel: "City *",
        addressLabel: "Address *",
        consultationFeeLabel: "Consultation Fee (Rs.) *",
        sessionDurationLabel: "Session Duration (Mins) *",
        workingHours: "Working Hours",
        cancel: "Cancel",
        saving: "Saving...",
        updateClinic: "Update Clinic",
        saveClinic: "Save Clinic",
        deleteClinic: "Delete Clinic",
        securityReq: "Security verification required",
        deleteWarning: "You are about to delete",
        deleteActionDesc: "This action will hide the clinic from patients.",
        enterPmdc: "Enter PMDC Number",
        pmdcPlaceholder: "Enter your registered PMDC #",
        pmdcVerifyDesc: "We need this to verify your professional identity",
        verifying: "Verifying...",
        verifySendOtp: "Verify & Send OTP",
        enterOtp: "Enter 6-Digit OTP",
        otpVerificationDesc: "OTP sent to your registered email address",
        resendCode: "Resend Code",
        sending: "Sending...",
        back: "Back",
        confirmDelete: "Confirm Delete",
        deleting: "Deleting...",
        fillRequired: "Please fill in all required fields",
        clinicUpdated: "Clinic updated successfully",
        clinicAdded: "Clinic added successfully",
        failedSave: "Failed to save clinic",
        failedLoad: "Failed to load clinics",
        failedVerification: "Verification failed",
        failedOtp: "Failed to send OTP",
        clinicDeleted: "Clinic deleted successfully"
    },
    ur: {
        manageClinics: "کلینکس کا انتظام",
        manageClinicsDesc: "اپنے کلینک کے مقامات اور اوقات کا نظم کریں۔",
        addClinic: "کلینک شامل کریں",
        noClinics: "کوئی کلینک شامل نہیں ہے",
        startAdding: "اپنا پہلا کلینک شامل کرنا شروع کریں۔",
        addFirstClinic: "اپنا پہلا کلینک شامل کریں۔",
        timingsConfigured: "اوقات ترتیب دیے گئے ہیں",
        edit: "تبدیل کریں",
        delete: "حذف کریں",
        editClinicModal: "کلینک کی معلومات درست کریں",
        addNewClinicModal: "نیا کلینک شامل کریں",
        configureDetails: "کلینک کی تفصیلات اور اوقات لنک کریں",
        clinicInfo: "کلینک کی معلومات",
        clinicNameLabel: "کلینک کا نام *",
        cityLabel: "شہر *",
        addressLabel: "پتہ *",
        consultationFeeLabel: "فیس (روپیہ) *",
        sessionDurationLabel: "سیشن کا دورانیہ (منٹ) *",
        workingHours: "کام کے اوقات",
        cancel: "منسوخ کریں",
        saving: "محفوظ ہو رہا ہے...",
        updateClinic: "کلینک اپ ڈیٹ کریں",
        saveClinic: "کلینک محفوظ کریں",
        deleteClinic: "کلینک حذف کریں",
        securityReq: "سیکیورٹی کی تصدیق درکار ہے",
        deleteWarning: "آپ حذف کرنے والے ہیں",
        deleteActionDesc: "یہ عمل مریضوں سے کلینک کو چھپا دے گا۔",
        enterPmdc: "پی ایم ڈی سی نمبر درج کریں",
        pmdcPlaceholder: "اپنا رجسٹرڈ پی ایم ڈی سی نمبر درج کریں",
        pmdcVerifyDesc: "ہمیں آپ کی پیشہ ورانہ شناخت کی تصدیق کے لیے اس کی ضرورت ہے",
        verifying: "تصدیق ہو رہی ہے...",
        verifySendOtp: "تصدیق کریں اور او ٹی پی بھیجیں",
        enterOtp: "6 ہندسوں کا او ٹی پی درج کریں",
        otpVerificationDesc: "او ٹی پی آپ کے رجسٹرڈ ای میل ایڈریس پر بھیج دیا گیا ہے",
        resendCode: "کوڈ دوبارہ بھیجیں",
        sending: "بھیجا جا رہا ہے...",
        back: "پیچھے",
        confirmDelete: "حذف کرنے کی تصدیق کریں",
        deleting: "حذف ہو رہا ہے...",
        fillRequired: "براہ کرم تمام مطلوبہ خانے پُر کریں",
        clinicUpdated: "کلینک کامیابی سے اپ ڈیٹ ہو گیا",
        clinicAdded: "کلینک کامیابی سے شامل ہو گیا",
        failedSave: "کلینک محفوظ کرنے میں ناکامی",
        failedLoad: "کلینکس لوڈ کرنے میں ناکامی",
        failedVerification: "تصدیق ناکام ہو گئی",
        failedOtp: "او ٹی پی بھیجنے میں ناکامی",
        clinicDeleted: "کلینک کامیابی سے حذف کر دیا گیا"
    },
    sd: {
        manageClinics: "ڪلينڪس جو انتظام",
        manageClinicsDesc: "پنهنجي ڪلينڪ جي جڳهن ۽ وقتن جو انتظام ڪريو.",
        addClinic: "ڪلينڪ شامل ڪريو",
        noClinics: "ڪابه ڪلينڪ شامل ناهي",
        startAdding: "پنهنجي پهرين ڪلينڪ شامل ڪرڻ شروع ڪريو.",
        addFirstClinic: "پنهنجي پهرين ڪلينڪ شامل ڪريو",
        timingsConfigured: "وقت ترتيب ڏنل آهن",
        edit: "تبديل ڪريو",
        delete: "حذف ڪريو",
        editClinicModal: "ڪلينڪ جي معلومات درست ڪريو",
        addNewClinicModal: "نئين ڪلينڪ شامل ڪريو",
        configureDetails: "ڪلينڪ جي تفصيلن ۽ وقتن کي لنڪ ڪريو",
        clinicInfo: "ڪلينڪ جي معلومات",
        clinicNameLabel: "ڪلينڪ جو نالو *",
        cityLabel: "شهر *",
        addressLabel: "پتو *",
        consultationFeeLabel: "فيس (روپيا) *",
        sessionDurationLabel: "سيشن جو عرصو (منٽ) *",
        workingHours: "ڪم جا ڪلاڪ",
        cancel: "منسوخ ڪريو",
        saving: "محفوظ ٿي رهيو آهي...",
        updateClinic: "ڪلينڪ اپڊيٽ ڪريو",
        saveClinic: "ڪلينڪ محفوظ ڪريو",
        deleteClinic: "ڪلينڪ حذف ڪريو",
        securityReq: "سيڪيورٽي جي تصديق گهرجي",
        deleteWarning: "توهان حذف ڪرڻ وارا آهيو",
        deleteActionDesc: "هي عمل مريضن کان ڪلينڪ کي لڪائي ڇڏيندو.",
        enterPmdc: "پي ايم ڊي سي نمبر داخل ڪريو",
        pmdcPlaceholder: "پنهنجو رجسٽرڊ پي ايم ڊي سي نمبر داخل ڪريو",
        pmdcVerifyDesc: "اسان کي توهان جي پيشيورانه سڃاڻپ جي تصديق لاءِ هن جي ضرورت آهي",
        verifying: "تصديق ٿي رهي آهي...",
        verifySendOtp: "تصدیق ڪريو ۽ او ٽي پي موڪليو",
        enterOtp: "6 انگن جو او ٽي پي داخل ڪريو",
        otpVerificationDesc: "او ٽي پي توهان جي رجسٽرڊ اي ميل ايڊريس تي موڪليو ويو آهي",
        resendCode: "ڪوڊ ٻيهر موڪليو",
        sending: "موڪليو پيو وڃي...",
        back: "واپس",
        confirmDelete: "حذف جي تصديق ڪريو",
        deleting: "حذف ٿي رهيو آهي...",
        fillRequired: "برائي مهرباني سڀ گهربل خانا ڀريو",
        clinicUpdated: "ڪلينڪ ڪاميابي سان اپڊيٽ ٿي وئي",
        clinicAdded: "ڪلينڪ ڪاميابي سان شامل ڪئي وئي",
        failedSave: "ڪلينڪ محفوظ ڪرڻ ۾ ناڪامي",
        failedLoad: "ڪلينڪس لوڊ ڪرڻ ۾ ناڪامي",
        failedVerification: "تصديق ناڪام وئي",
        failedOtp: "او ٽي پي موڪلڻ ۾ ناڪامي",
        clinicDeleted: "ڪلينڪ ڪاميابي سان حذف ڪئي وئي"
    }
};

const ManageClinics = () => {
    const navigate = useNavigate();
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];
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
        visitDuration: 10 // Default 10 min OPD session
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
                toast.error(getErrorMessage(result, t.failedLoad));
            }
        } catch (error) {
            console.error('Fetch clinics error:', error);
            const isAuthError = error.status === 401 || error.status === 403 ||
                error.message?.toLowerCase().includes('authorized') ||
                error.message?.toLowerCase().includes('token');

            if (isAuthError) {
                console.warn('Authentication failure during clinic load.');
            } else {
                toast.error(getErrorMessage(error, t.failedLoad));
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
                toast.success(getSuccessMessage(result.message, 'Verification code sent successfully!'));
            } else {
                toast.error(getErrorMessage(result, t.failedVerification));
            }
        } catch (error) {
            toast.error(getErrorMessage(error, t.failedOtp));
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
                toast.success(t.clinicDeleted);
                setClinics(result.clinics || []);
                setShowDeleteModal(false);
            } else {
                toast.error(getErrorMessage(result, TOAST.otpInvalid));
            }
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.deleteFailed));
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
                toast.success(editingClinic !== null ? t.clinicUpdated : t.clinicAdded);
            } else {
                toast.error(getErrorMessage(result, t.failedSave));
            }
        } catch (error) {
            console.error('Save clinic error:', error);
            const isAuthError = error.status === 401 || error.status === 403 ||
                error.message.toLowerCase().includes('authorized') ||
                error.message.toLowerCase().includes('token');

            if (isAuthError) {
                console.warn('Authentication failure during clinic save.');
            } else {
                toast.error(getErrorMessage(error, t.failedSave));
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
        if (page === 'reviews') navigate('/doctor/reviews', { replace: false });
        if (page === 'chats') navigate('/doctor/chats', { replace: false });
        if (page === 'emergency') navigate('/doctor/emergency', { replace: false });
        if (page === 'questions') navigate('/doctor/questions', { replace: false });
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
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight transition-all">{t.manageClinics}</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">{t.manageClinicsDesc}</p>
                    </div>
                    <button
                        onClick={handleAddClinic}
                        className="flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#38b6ff] to-blue-600 text-white rounded-2xl font-black uppercase tracking-wider hover:from-blue-600 hover:to-blue-700 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
                    >
                        <Plus className="w-5 h-5" />
                        {t.addClinic}
                    </button>
                </div>

                {clinics.filter(c => !c.isDeleted).length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-16 text-center">
                        <Building2 className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                        <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">{t.noClinics}</h3>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">{t.startAdding}</p>
                        <button
                            onClick={handleAddClinic}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all"
                        >
                            <Plus className="w-5 h-5" />
                            {t.addFirstClinic}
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
                                            <div className="text-left">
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
                                                <p className="text-slate-600 dark:text-slate-400">{t.timingsConfigured}</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex gap-2 pt-4 border-t-2 border-slate-100 dark:border-slate-800">
                                        <button
                                            onClick={() => handleEditClinic(clinic, index)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                            {t.edit}
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClinic(index)}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl font-bold hover:bg-red-100 dark:hover:bg-red-900/30 transition-all"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            {t.delete}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {showAddModal && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] overflow-y-auto">
                            <div className="sticky top-0 p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white z-10">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                                            <Building2 size={24} />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-2xl font-black uppercase tracking-tight">
                                                {editingClinic !== null ? t.editClinicModal : t.addNewClinicModal}
                                            </h3>
                                            <p className="text-blue-100 text-sm font-bold mt-1">{t.configureDetails}</p>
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

                            <div className="p-8 space-y-8">
                                <div className="space-y-6">
                                    <h4 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
                                        <Building2 className="w-5 h-5 text-blue-500" />
                                        {t.clinicInfo}
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">{t.clinicNameLabel}</label>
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
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">{t.cityLabel}</label>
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
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">{t.addressLabel}</label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                    <MapPin className="h-5 w-5 text-gray-400" />
                                                </div>
                                                <div className="pl-10">
                                                    <AddressPicker
                                                        initialValue={formData.address || ''}
                                                        onAddressSelect={(data) => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                address: data.address,
                                                                city: data.city || prev.city,
                                                                coordinates: data.coordinates ? { lng: data.coordinates[0], lat: data.coordinates[1] } : { lat: null, lng: null }
                                                            }));
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">{t.consultationFeeLabel}</label>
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
                                            <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">{t.sessionDurationLabel}</label>
                                            <select
                                                name="visitDuration"
                                                value={formData.visitDuration}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:ring-blue-900/50 transition-all font-medium text-gray-900 dark:text-slate-100"
                                            >
                                                <option value={5}>5 minutes per patient</option>
                                                <option value={10}>10 minutes per patient</option>
                                                <option value={15}>15 minutes per patient</option>
                                                <option value={20}>20 minutes per patient</option>
                                                <option value={30}>30 minutes per patient</option>
                                            </select>
                                            <p className="text-[10px] text-gray-400 font-medium">Slots are auto-generated from clinic hours ÷ session duration</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <h4 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-blue-500" />
                                        {t.workingHours}
                                    </h4>
                                    <TimingsSection
                                        initialTimings={formData.timings}
                                        onTimingsChange={handleTimingsChange}
                                        visitDuration={formData.visitDuration || 10}
                                        compact={false}
                                    />
                                </div>

                                <div className="flex gap-4 pt-6 border-t-2 border-slate-100 dark:border-slate-800">
                                    <button
                                        onClick={() => setShowAddModal(false)}
                                        className="flex-1 px-6 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        onClick={handleSaveClinic}
                                        disabled={saving}
                                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-green-600 hover:to-green-700 transition-all shadow-xl disabled:opacity-50"
                                    >
                                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                        {saving ? t.saving : (editingClinic !== null ? t.updateClinic : t.addClinic)}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {showDeleteModal && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md shadow-2xl">
                    <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border-2 border-slate-100 dark:border-slate-800 overflow-hidden">
                        <div className="p-6 bg-gradient-to-r from-red-500 to-red-600 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                                        <Trash2 size={24} />
                                    </div>
                                    <div className="text-left">
                                        <h3 className="text-xl font-black uppercase tracking-tight">{t.deleteClinic}</h3>
                                        <p className="text-red-100 text-xs font-bold mt-1">{t.securityReq}</p>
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

                        <div className="p-8 space-y-6">
                            <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/20">
                                <p className="text-sm text-red-700 dark:text-red-400 font-medium">
                                    {t.deleteWarning} <span className="font-black underline mx-1">{deletingClinic?.clinicName}</span>. {t.deleteActionDesc}
                                </p>
                            </div>

                            {!deleteOtpSent ? (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide block">{t.enterPmdc}</label>
                                        <input
                                            type="text"
                                            value={deletePmdc}
                                            onChange={(e) => setDeletePmdc(e.target.value.toUpperCase())}
                                            placeholder={t.pmdcPlaceholder}
                                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder:font-medium placeholder:uppercase"
                                        />
                                        <p className="text-[10px] text-slate-500 font-bold uppercase text-center">{t.pmdcVerifyDesc}</p>
                                    </div>

                                    <button
                                        onClick={handleRequestDeletionOTP}
                                        disabled={isDeleting || !deletePmdc}
                                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-red-600 hover:to-red-700 transition-all shadow-xl shadow-red-500/20 disabled:opacity-50"
                                    >
                                        {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                        {isDeleting ? t.verifying : t.verifySendOtp}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide text-center block">{t.enterOtp}</label>
                                        <input
                                            type="text"
                                            value={deleteOtp}
                                            onChange={(e) => setDeleteOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            placeholder="000000"
                                            maxLength="6"
                                            className="w-full px-4 py-4 bg-gray-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-100 focus:border-red-500 transition-all font-black text-center text-3xl tracking-[1rem] text-gray-900 dark:text-slate-100"
                                        />
                                        <p className="text-[10px] text-slate-500 font-bold uppercase text-center">{t.otpVerificationDesc}</p>
                                        <div className="flex justify-center mt-2">
                                            <button
                                                onClick={handleRequestDeletionOTP}
                                                disabled={isDeleting}
                                                className="text-[11px] font-black text-blue-500 hover:text-blue-600 uppercase tracking-wider underline underline-offset-4 disabled:opacity-50"
                                            >
                                                {isDeleting ? t.sending : t.resendCode}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setDeleteOtpSent(false)}
                                            className="flex-1 px-4 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                                        >
                                            {t.back}
                                        </button>
                                        <button
                                            onClick={handleVerifyDeletionOTP}
                                            disabled={isDeleting || deleteOtp.length !== 6}
                                            className="flex-2 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-black uppercase tracking-wider hover:from-green-600 hover:to-green-700 transition-all shadow-xl shadow-green-500/20 disabled:opacity-50"
                                        >
                                            {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                                            {isDeleting ? t.deleting : t.confirmDelete}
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
