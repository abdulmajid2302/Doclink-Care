import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DoctorAvatar from '../../components/doctor/DoctorAvatar';
import {
    User,
    Mail,
    Phone,
    Briefcase,
    Award,
    Clock,
    MapPin,
    Star,
    Calendar,
    Loader2,
    Trash2,
    MessageSquare,
    AlertCircle,
    CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST, beginLogoutOnce, showLogoutConfirmToast, showLogoutSuccessToast } from '../../utils/toastMessages';
import api from '../../utils/api';
import Skeleton from '../../components/common/Skeleton';
import { useTranslation } from '../../contexts/TranslationContext';
import { getEnabledBlocks } from '../../components/doctor/TimingsSection';

const translations = {
    en: {
        title: "My Profile",
        subtitle: "View your professional information",
        editProfile: "Edit Profile",
        new: "New",
        reviews: "reviews",
        experience: "years experience",
        emergencyOnDuty: "Available for Emergency Now",
        email: "Email",
        phone: "Phone",
        cnic: "CNIC NO",
        about: "About",
        workingHours: "Working Hours",
        closed: "Closed",
        clinicLocations: "Clinic Locations",
        patientReviews: "Patient Reviews",
        anonymous: "Anonymous",
        deleteReview: "Delete Review",
        confirmDeleteReview: "Are you sure you want to delete this review?",
        reviewDeleted: "Review deleted successfully",
        logoutPrompt: "Do you really want to logout,",
        cancel: "Cancel",
        logout: "Logout",
        loggedOut: "Logged out successfully",
        noInfo: "Not provided",
        days: {
            monday: "Monday",
            tuesday: "Tuesday",
            wednesday: "Wednesday",
            thursday: "Thursday",
            friday: "Friday",
            saturday: "Saturday",
            sunday: "Sunday"
        }
    },
    ur: {
        title: "میرا پروفائل",
        subtitle: "اپنی پیشہ ورانہ معلومات دیکھیں",
        editProfile: "پروفائل ایڈٹ کریں",
        new: "نیا",
        reviews: "تبصرے",
        experience: "سال کا تجربہ",
        emergencyOnDuty: "ابھی ایمرجنسی کے لیے دستیاب",
        email: "ای میل",
        phone: "فون",
        cnic: "شناختی کارڈ نمبر",
        about: "کے بارے میں",
        workingHours: "کام کے اوقات",
        closed: "بند ہے",
        clinicLocations: "کلینک کے مقامات",
        patientReviews: "مریضوں کے تبصرے",
        anonymous: "گمنام",
        deleteReview: "تبصرہ حذف کریں",
        confirmDeleteReview: "کیا آپ واقعی اس تبصرے کو حذف کرنا چاہتے ہیں؟",
        reviewDeleted: "تبصرہ کامیابی سے حذف کر دیا گیا",
        logoutPrompt: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں،",
        cancel: "منسوخ کریں",
        logout: "لاگ آؤٹ",
        loggedOut: "کامیابی سے لاگ آؤٹ ہو گیا",
        noInfo: "فراہم نہیں کیا گیا",
        days: {
            monday: "پیر",
            tuesday: "منگل",
            wednesday: "بدھ",
            thursday: "جمعرات",
            friday: "جمعہ",
            saturday: "ہفتہ",
            sunday: "اتوار"
        }
    },
    sd: {
        title: "منهنجو پروفائل",
        subtitle: "توهان جي پيشه ورانه معلومات ڏسو",
        editProfile: "پروفائل تبديل ڪريو",
        new: "نئون",
        reviews: "تبصرا",
        experience: "سالن جو تجربو",
        emergencyOnDuty: "هاڻي ايمرجنسي لاءِ دستياب",
        email: "اي ميل",
        phone: "فون",
        cnic: "سڃاڻپ ڪارڊ نمبر",
        about: "بابت",
        workingHours: "ڪم جا ڪلاڪ",
        closed: "بند آهي",
        clinicLocations: "ڪلينڪ جا هنڌ",
        patientReviews: "مريضن جا تبصرا",
        anonymous: "گمنام",
        deleteReview: "تبصرو ختم ڪريو",
        confirmDeleteReview: "ڇا توهان واقعي هي تبصرو ختم ڪرڻ چاهيو ٿا؟",
        reviewDeleted: "تبصرو ڪاميابي سان ختم ڪيو ويو",
        logoutPrompt: "ڇا توهان واقعي لاگ آئوٽ ڪرڻ چاهيو ٿا،",
        cancel: "رد ڪريو",
        logout: "لاگ آئوٽ",
        loggedOut: "ڪاميابي سان لاگ آئوٽ ٿي ويو",
        noInfo: "فراهم نه ڪيو ويو",
        days: {
            monday: "سومر",
            tuesday: "اڱارو",
            wednesday: "اربع",
            thursday: "خميس",
            friday: "جمعو",
            saturday: "ڇنڇر",
            sunday: "آچر"
        }
    }
};

const DoctorProfile = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [doctor, setDoctor] = useState(null);
    const [reviews, setReviews] = useState([]);
    const { language } = useTranslation();
    const activeLang = language === 'ur' || language === 'sd' ? language : 'en';
    const t = translations[activeLang];

    useEffect(() => {
        fetchProfile();
        fetchReviews();
    }, []);

    const fetchProfile = async () => {
        try {
            const result = await api('/api/doctor/profile');

            if (result.success) {
                setDoctor(result.data);
            } else {
                toast.error(getErrorMessage(result, TOAST.loadFailed));
            }
        } catch (error) {
            console.error('Profile fetch error:', error);
            // 401/403 errors are handled by api utility (auto logout)
            if (!error.message.includes('Unauthorized')) {
                toast.error(getErrorMessage(error, TOAST.loadFailed));
            }
        } finally {
            setLoading(false);
        }
    };

    const fetchReviews = async () => {
        try {
            const result = await api('/api/doctor/reviews');
            if (result.success) {
                setReviews(result.data);
            }
        } catch (error) {
            console.error('Reviews fetch error:', error);
        }
    };

    const handleDeleteReview = async (reviewId) => {
        if (!window.confirm(t.confirmDeleteReview)) return;

        try {
            const result = await api(`/api/doctor/reviews/${reviewId}`, {
                method: 'DELETE'
            });

            if (result.success) {
                toast.success(t.reviewDeleted);
                setReviews(prev => prev.filter(r => r._id !== reviewId));
                // Update doctor rating count locally if needed, but fetchProfile updates master data
            } else {
                toast.error(getErrorMessage(result, TOAST.deleteFailed));
            }
        } catch (error) {
            toast.error(TOAST.deleteFailed);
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

    const handleLogout = () => {
        showLogoutConfirmToast((toastItem) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800 dark:text-gray-200 text-left">
                    {t.logoutPrompt} <span className="text-blue-600">Dr. {doctor?.name || 'Doctor'}</span>?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(toastItem.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors capitalize"
                    >
                        {t.cancel}
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(toastItem.id);
                            performLogout();
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
                    >
                        {t.logout}
                    </button>
                </div>
            </div>
        ));
    };

    const performLogout = async () => {
        if (!beginLogoutOnce()) return;
        try {
            await api('/api/doctor/logout', { method: 'POST' });
        } catch (err) { /* ignore */ }
        localStorage.removeItem('doctorData');
        localStorage.removeItem('token');
        showLogoutSuccessToast(t.loggedOut);
        navigate('/role-selection');
    };

    if (loading) {
        return (
            <DoctorDashboardLayout activePage="profile" doctor={doctor || { name: '...' }} onNavigate={handleNavigate} onLogout={handleLogout}>
                <div className="max-w-5xl mx-auto space-y-8 animate-pulse">
                    <div className="flex justify-between items-center">
                        <div>
                            <Skeleton className="h-8 w-48 mb-2" />
                            <Skeleton className="h-4 w-64" />
                        </div>
                        <Skeleton className="h-12 w-32 rounded-xl" />
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-gray-100 dark:border-slate-800">
                        <Skeleton className="h-32 w-full" variant="rect" />
                        <div className="p-8">
                            <div className="flex gap-6 -mt-16 mb-6 items-end">
                                <Skeleton className="w-32 h-32 rounded-2xl border-4 border-white dark:border-slate-900" variant="rect" />
                                <div className="flex-1 pb-2">
                                    <Skeleton className="h-8 w-1/3 mb-2" />
                                    <Skeleton className="h-4 w-1/4" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <Skeleton className="h-16 rounded-xl" variant="rect" />
                                <Skeleton className="h-16 rounded-xl" variant="rect" />
                            </div>
                            <div className="space-y-4">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-2/3" />
                            </div>
                        </div>
                    </div>
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout
            doctor={doctor}
            activePage="profile"
            onNavigate={handleNavigate}
            onLogout={handleLogout}
        >
            <div className="max-w-5xl mx-auto space-y-8 pb-12">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="text-left">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t.title}</h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">{t.subtitle}</p>
                    </div>
                    <button
                        onClick={() => navigate('/doctor/profile-settings')}
                        className="px-6 py-2.5 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg shadow-blue-100"
                    >
                        {t.editProfile}
                    </button>
                </div>

                {/* Profile Card */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                    {/* Header Section */}
                    <div className="bg-gradient-to-r from-[#38b6ff] to-blue-600 h-32"></div>

                    <div className="px-8 pb-8">
                        {/* Avatar and Basic Info */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 -mt-16 mb-6">
                            <div className="border-4 border-white dark:border-gray-800 rounded-2xl shadow-xl">
                                <DoctorAvatar doctor={doctor} size="xl" />
                            </div>
                            <div className="text-left">
                                <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Dr. {doctor?.name}</h2>
                                <p className="text-lg text-gray-600 dark:text-gray-400 mt-1">{doctor?.specialization}</p>
                                <div className="flex items-center gap-4 mt-3">
                                    <div className="flex items-center gap-1">
                                        <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                                        <span className="font-bold text-gray-900 dark:text-gray-100">{doctor?.rating > 0 ? doctor.rating : t.new}</span>
                                        <span className="text-sm text-gray-500 dark:text-gray-400">
                                            {doctor?.rating > 0 && doctor?.reviewCount ? `(${doctor.reviewCount} ${t.reviews})` : ''}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                                        <Award className="w-5 h-5" />
                                        <span className="font-medium">{doctor?.experience || 0} {t.experience}</span>
                                    </div>
                                    {doctor?.emergencyAvailableNow && (
                                        <div className="flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg border border-red-100 dark:border-red-900/30">
                                            <AlertCircle className="w-4 h-4 animate-pulse" />
                                            <span className="text-xs font-black uppercase tracking-wider italic">
                                                {t.emergencyOnDuty}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Contact Information */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                <Mail className="w-5 h-5 text-blue-500" />
                                <div>
                                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">{t.email}</p>
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{doctor?.email}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                <Phone className="w-5 h-5 text-blue-500" />
                                <div>
                                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">{t.phone}</p>
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{doctor?.phone || t.noInfo}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                <CreditCard className="w-5 h-5 text-blue-500" />
                                <div>
                                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">{t.cnic}</p>
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 uppercase">{doctor?.cnic || t.noInfo}</p>
                                </div>
                            </div>
                        </div>

                        {/* Professional Bio */}
                        {doctor?.bio && (
                            <div className="mb-8">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                                    <User className="w-5 h-5 text-blue-500" />
                                    {t.about}
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-left break-words break-all whitespace-pre-wrap w-full overflow-hidden">{doctor.bio}</p>
                            </div>
                        )}

                        {/* Working Hours */}
                        {(function () {
                            const rawTimings = doctor?.timings || {};
                            let timings = (rawTimings && typeof rawTimings === 'object' && !Array.isArray(rawTimings))
                                ? rawTimings
                                : {};

                            if (Object.keys(timings).length === 0) return null;

                            return (
                                <div className="mb-8">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-blue-500" />
                                        {t.workingHours}
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                            const timing = timings[day] || timings[day.charAt(0).toUpperCase() + day.slice(1)];
                                            if (!timing) return null;

                                            return (
                                                <div key={day} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                                    <span className="font-bold text-gray-900 dark:text-gray-100 capitalize">{t.days[day]}</span>
                                                    {(() => {
                                                        const blocks = getEnabledBlocks(timing);
                                                        if (!blocks.length) {
                                                            return <span className="text-sm text-red-500">{t.closed}</span>;
                                                        }
                                                        return (
                                                            <span className="text-sm text-gray-600 dark:text-gray-400 text-right">
                                                                {blocks.map((b) => `${b.start}–${b.end}`).join(' · ')}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Clinics */}
                        {doctor?.clinics && doctor.clinics.length > 0 && (
                            <div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                                    <MapPin className="w-5 h-5 text-blue-500" />
                                    {t.clinicLocations}
                                </h3>
                                <div className="space-y-4">
                                    {doctor.clinics.map((clinic, index) => (
                                        <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl text-left">
                                            <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-2">{clinic.name}</h4>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">{clinic.address}</p>
                                            {clinic.city && (
                                                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                                                    {clinic.city}, {clinic.state} {clinic.pincode}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Reviews Section */}
                        {reviews.length > 0 && (
                            <div className="border-t border-gray-100 dark:border-gray-700 pt-8 mt-8">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
                                    <MessageSquare className="w-5 h-5 text-blue-500" />
                                    {t.patientReviews} ({reviews.length})
                                </h3>
                                <div className="space-y-4">
                                    {reviews.map((review) => (
                                        <div key={review._id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl relative group text-left">
                                            <div className="flex justify-between items-start">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold uppercase">
                                                        {review.patientId?.name?.charAt(0) || 'P'}
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="font-bold text-gray-900 dark:text-gray-100">{review.patientId?.name || t.anonymous}</p>
                                                        <div className="flex items-center text-xs text-gray-500">
                                                            <span>{new Date(review.createdAt).toLocaleDateString(activeLang === 'en' ? 'en-US' : (activeLang === 'ur' ? 'ur-PK' : 'sd-PK'))}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 bg-white dark:bg-gray-800 px-2 py-1 rounded-lg">
                                                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                                    <span className="font-bold text-gray-800 dark:text-gray-200">{review.rating}</span>
                                                </div>
                                            </div>

                                            <p className="text-gray-600 dark:text-gray-300 mt-2 text-sm leading-relaxed">
                                                {review.comment}
                                            </p>

                                            <button
                                                onClick={() => handleDeleteReview(review._id)}
                                                className="absolute top-4 right-14 opacity-0 group-hover:opacity-100 transition-opacity p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                                title="Delete Review"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorProfile;
