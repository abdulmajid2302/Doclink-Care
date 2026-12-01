import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Star, MessageSquare, Filter, User, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { TOAST } from "../../utils/toastMessages";
import api from "../../utils/api";
import DoctorDashboardLayout from "../../components/doctor/DoctorDashboardLayout";
import { useT } from '../../i18n/useT';

const StarRating = ({ rating }) => (
    <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map(i => (
            <Star
                key={i}
                className={`w-3.5 h-3.5 ${i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200 dark:text-slate-700'}`}
            />
        ))}
    </div>
);

const DoctorReviews = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const [reviews, setReviews] = useState([]);
    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filterRating, setFilterRating] = useState("all");

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch doctor profile for the layout
            const profileRes = await api('/api/doctor/profile');
            if (profileRes.success) {
                setDoctor(profileRes.data);
            }

            // Fetch reviews
            const reviewsRes = await api(`/api/doctor/reviews`);
            if (reviewsRes.success) {
                setReviews(reviewsRes.data);
            }
        } catch (err) {
            toast.error(TOAST.loadFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = (page) => {
        if (page === 'dashboard') navigate('/doctor/home', { replace: false });
        if (page === 'appointments') navigate('/doctor/appointments', { replace: false });
        if (page === 'patients') navigate('/doctor/patients', { replace: false });
        if (page === 'clinics') navigate('/doctor/clinics', { replace: false });
        if (page === 'chats') navigate('/doctor/chats', { replace: false });
        if (page === 'emergency') navigate('/doctor/emergency', { replace: false });
        if (page === 'questions') navigate('/doctor/questions', { replace: false });
        if (page === 'settings') navigate('/doctor/settings', { replace: false });
        if (page === 'profile') navigate('/doctor/profile', { replace: false });
        if (page === 'reviews') navigate('/doctor/reviews', { replace: false });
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

    const filteredReviews = reviews.filter(r => {
        const matchRating = filterRating === 'all' || r.rating === parseInt(filterRating);
        return matchRating;
    });

    const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—';

    if (loading && !doctor) {
        return (
            <DoctorDashboardLayout activePage="reviews" doctor={{ name: '...' }} onNavigate={handleNavigate} onLogout={handleLogout}>
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout activePage="reviews" doctor={doctor} onNavigate={handleNavigate} onLogout={handleLogout}>
            <div className="animate-fade-in max-w-7xl mx-auto pb-12">
                <div className="mb-8">
                    <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight">
                        {t('Patient')} <span className="text-[#38b6ff]">{t('Reviews')}</span>
                    </h1>
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">
                        {t('View feedback from your patients')}
                    </p>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                        <p className="text-2xl font-black text-slate-900 dark:text-white">{reviews.length}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('Total Reviews')}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                        <p className="text-2xl font-black text-yellow-500">{avgRating}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('Avg. Rating')}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                        <p className="text-2xl font-black text-[#7ed957]">{reviews.filter(r => r.rating >= 4).length}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('Positive')}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                        <p className="text-2xl font-black text-red-500">{reviews.filter(r => r.rating <= 2).length}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('Needs Improvement')}</p>
                    </div>
                </div>

                {/* Filter */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm mb-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                        <select
                            value={filterRating}
                            onChange={e => setFilterRating(e.target.value)}
                            className="flex-1 sm:w-48 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl font-bold text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-4 focus:ring-[#38b6ff]/20"
                        >
                            <option value="all">{t('All Ratings')}</option>
                            <option value="5">{t('5 Stars ⭐⭐⭐⭐⭐')}</option>
                            <option value="4">{t('4 Stars ⭐⭐⭐⭐')}</option>
                            <option value="3">{t('3 Stars ⭐⭐⭐')}</option>
                            <option value="2">{t('2 Stars ⭐⭐')}</option>
                            <option value="1">{t('1 Star ⭐')}</option>
                        </select>
                    </div>
                </div>

                {/* Reviews List */}
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3, 4].map(i => <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl p-6 animate-pulse h-28 border border-slate-100 dark:border-slate-800" />)}
                    </div>
                ) : filteredReviews.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-32 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <MessageSquare className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-4" />
                        <p className="font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest text-sm">
                            {filterRating !== 'all' ? 'No reviews match your filter' : 'No reviews yet'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredReviews.map(review => (
                            <div
                                key={review._id}
                                className={`bg-white dark:bg-slate-900 rounded-2xl p-5 border shadow-sm flex gap-4 transition-all hover:-translate-y-0.5 ${review.rating <= 2 ? 'border-red-100 dark:border-red-900/30' : 'border-slate-100 dark:border-slate-800'}`}
                            >
                                {/* Rating Badge */}
                                <div className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 ${review.rating <= 2 ? 'bg-red-50 dark:bg-red-900/20' : review.rating >= 4 ? 'bg-[#7ed957]/10' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                                    <span className={`text-lg font-black ${review.rating <= 2 ? 'text-red-500' : review.rating >= 4 ? 'text-[#7ed957]' : 'text-amber-500'}`}>{review.rating}</span>
                                    <Star className={`w-3 h-3 ${review.rating <= 2 ? 'fill-red-400 text-red-400' : review.rating >= 4 ? 'fill-[#7ed957] text-[#7ed957]' : 'fill-amber-400 text-amber-400'}`} />
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2">
                                        <StarRating rating={review.rating} />
                                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                            <User className="w-3 h-3" />
                                            {review.patientId?.name || 'Anonymous Patient'}
                                        </div>
                                    </div>
                                    {review.comment ? (
                                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">"{review.comment}"</p>
                                    ) : (
                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('No comment provided')}</p>
                                    )}
                                    <p className="text-[9px] text-slate-400 font-bold mt-2 uppercase tracking-wider">
                                        {new Date(review.createdAt).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorReviews;
