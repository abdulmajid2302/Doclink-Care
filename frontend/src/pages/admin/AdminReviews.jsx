import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import Footer from "../../components/common/Footer";
import { Star, Trash2, Search, Users, Stethoscope, MessageSquare, Filter } from "lucide-react";
import toast from "react-hot-toast";
import { TOAST } from "../../utils/toastMessages";
import api from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";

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

const AdminReviews = () => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [adminInfo, setAdminInfo] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterRating, setFilterRating] = useState("all");
    const navigate = useNavigate();

    useEffect(() => {
        const adminData = localStorage.getItem("adminData");
        if (!adminData) { navigate(`${ADMIN_PATH}/login`); return; }
        const parsed = JSON.parse(adminData);
        if (parsed.role !== `admin`) { navigate(`${ADMIN_PATH}/login`); return; }
        setAdminInfo(parsed);
    }, [navigate]);

    useEffect(() => { if (adminInfo) fetchReviews(); }, [adminInfo]);

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const res = await api(`/api${ADMIN_PATH}/reviews`);
            if (res.success) setReviews(res.data);
        } catch (err) {
            toast.error(TOAST.loadFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800 text-sm">Delete this review? This action is permanent.</p>
                <div className="flex gap-2 justify-end">
                    <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg">Cancel</button>
                    <button onClick={() => { toast.dismiss(t.id); confirmDelete(id); }} className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg">Delete Review</button>
                </div>
            </div>
        ), { duration: 5000, position: 'top-center' });
    };

    const confirmDelete = async (id) => {
        try {
            await api(`/api${ADMIN_PATH}/reviews/${id}`, { method: "DELETE" });
            toast.success("Review removed");
            setReviews(prev => prev.filter(r => r._id !== id));
        } catch {
            toast.error(TOAST.deleteFailed);
        }
    };

    const handleLogout = () => { localStorage.removeItem("adminData"); navigate(`${ADMIN_PATH}/login`); };

    const filteredReviews = reviews.filter(r => {
        const matchSearch =
            r.doctorId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.patientId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.comment?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchRating = filterRating === 'all' || r.rating === parseInt(filterRating);
        return matchSearch && matchRating;
    });

    const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—';

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col page-shell">
            <div className="flex-1 flex flex-col">
                <AdminNavbar adminName={adminInfo?.name} onLogout={handleLogout} currentPage="reviews" />

                <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight">
                            Manage <span className="text-[#38b6ff]">Reviews</span>
                        </h1>
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">
                            Monitor and remove inappropriate patient reviews
                        </p>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-3 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                            <p className="text-2xl font-black text-slate-900 dark:text-white">{reviews.length}</p>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Reviews</p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                            <p className="text-2xl font-black text-yellow-500">{avgRating}</p>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Avg. Rating</p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                            <p className="text-2xl font-black text-red-500">{reviews.filter(r => r.rating <= 2).length}</p>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Low Ratings</p>
                        </div>
                    </div>

                    {/* Search & Filter */}
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm mb-6 flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by doctor, patient, or comment..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl font-medium text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                            <select
                                value={filterRating}
                                onChange={e => setFilterRating(e.target.value)}
                                className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl font-bold text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                            >
                                <option value="all">All Ratings</option>
                                <option value="1">1 Star ⭐</option>
                                <option value="2">2 Stars ⭐⭐</option>
                                <option value="3">3 Stars ⭐⭐⭐</option>
                                <option value="4">4 Stars ⭐⭐⭐⭐</option>
                                <option value="5">5 Stars ⭐⭐⭐⭐⭐</option>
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
                                {searchTerm || filterRating !== 'all' ? 'No reviews match your filter' : 'No reviews yet'}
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
                                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                                                <Stethoscope className="w-3 h-3" />
                                                Dr. {review.doctorId?.name || 'Unknown'} · {review.doctorId?.specialization}
                                            </div>
                                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                <Users className="w-3 h-3" />
                                                {review.patientId?.name || 'Unknown Patient'}
                                            </div>
                                        </div>
                                        {review.comment ? (
                                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">"{review.comment}"</p>
                                        ) : (
                                            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No comment</p>
                                        )}
                                        <p className="text-[9px] text-slate-400 font-bold mt-2 uppercase tracking-wider">
                                            {new Date(review.createdAt).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                        </p>
                                    </div>

                                    {/* Delete */}
                                    <button
                                        onClick={() => handleDelete(review._id)}
                                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all shrink-0 h-fit"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <Footer role="admin" />
        </div>
    );
};

export default AdminReviews;
