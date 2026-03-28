import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import Footer from "../../components/common/Footer";
import { Megaphone, Trash2, Plus, X, Users, Stethoscope, Globe, Info, AlertTriangle, CheckCircle2, AlertCircle, Zap } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";

const TYPE_CONFIG = {
    info: { label: 'Info', icon: Info, color: 'text-[#38b6ff]', bg: 'bg-[#38b6ff]/10', border: 'border-[#38b6ff]/20' },
    warning: { label: 'Warning', icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800' },
    success: { label: 'Success', icon: CheckCircle2, color: 'text-[#7ed957]', bg: 'bg-[#7ed957]/10', border: 'border-[#7ed957]/20' },
    urgent: { label: 'Urgent', icon: Zap, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800' },
};
const TARGET_CONFIG = {
    all: { label: 'Everyone', icon: Globe },
    doctors: { label: 'Doctors Only', icon: Stethoscope },
    patients: { label: 'Patients Only', icon: Users },
};

const AdminBroadcast = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [adminInfo, setAdminInfo] = useState(null);
    const [form, setForm] = useState({ title: '', message: '', target: 'all', type: 'info' });
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const adminData = localStorage.getItem("adminData");
        if (!adminData) { navigate(`${ADMIN_PATH}/login`); return; }
        const parsed = JSON.parse(adminData);
        if (parsed.role !== `admin`) { navigate(`${ADMIN_PATH}/login`); return; }
        setAdminInfo(parsed);
    }, [navigate]);

    useEffect(() => { if (adminInfo) fetchAnnouncements(); }, [adminInfo]);

    const fetchAnnouncements = async () => {
        setLoading(true);
        try {
            const res = await api(`/api${ADMIN_PATH}/announcements`);
            if (res.success) setAnnouncements(res.data);
        } catch (err) {
            toast.error("Failed to load announcements");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!form.title.trim() || !form.message.trim()) {
            toast.error("Title and message are required");
            return;
        }
        setSubmitting(true);
        try {
            const res = await api(`/api${ADMIN_PATH}/announcements`, {
                method: "POST",
                body: JSON.stringify(form)
            });
            if (res.success) {
                toast.success("Announcement broadcast successfully!");
                setShowModal(false);
                setForm({ title: '', message: '', target: 'all', type: 'info' });
                fetchAnnouncements();
            }
        } catch (err) {
            toast.error(err.message || "Failed to publish");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800 text-sm">Delete this announcement?</p>
                <div className="flex gap-2 justify-end">
                    <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg">Cancel</button>
                    <button onClick={() => { toast.dismiss(t.id); confirmDelete(id); }} className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg">Delete</button>
                </div>
            </div>
        ), { duration: 4000, position: 'top-center' });
    };

    const confirmDelete = async (id) => {
        try {
            await api(`/api${ADMIN_PATH}/announcements/${id}`, { method: "DELETE" });
            toast.success("Deleted");
            setAnnouncements(prev => prev.filter(a => a._id !== id));
        } catch {
            toast.error("Failed to delete");
        }
    };

    const handleLogout = () => { localStorage.removeItem("adminData"); navigate(`${ADMIN_PATH}/login`); };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col">
            <div className="flex-1 flex flex-col">
                <AdminNavbar adminName={adminInfo?.name} onLogout={handleLogout} currentPage="broadcast" />

                <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0">
                    <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
                        <div>
                            <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight">
                                Broadcast <span className="text-[#38b6ff]">Announcements</span>
                            </h1>
                            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">
                                Send notices to patients, doctors, or everyone
                            </p>
                        </div>
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 px-6 py-3 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-400/20 hover:brightness-105 active:scale-95 transition-all"
                        >
                            <Plus className="w-4 h-4" />
                            New Announcement
                        </button>
                    </div>

                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map(i => <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl p-6 animate-pulse h-28 border border-slate-100 dark:border-slate-800" />)}
                        </div>
                    ) : announcements.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-32 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <Megaphone className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-4" />
                            <p className="font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest text-sm">No announcements yet</p>
                            <p className="text-slate-400 text-xs mt-1">Click "New Announcement" to broadcast a message</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {announcements.map(a => {
                                const TypeIcon = TYPE_CONFIG[a.type]?.icon || Info;
                                const TargetIcon = TARGET_CONFIG[a.target]?.icon || Globe;
                                const isExpired = new Date(a.expiresAt) < new Date();
                                return (
                                    <div
                                        key={a._id}
                                        className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border ${TYPE_CONFIG[a.type]?.border || 'border-slate-100 dark:border-slate-800'} shadow-sm flex gap-5 transition-all hover:-translate-y-0.5`}
                                    >
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${TYPE_CONFIG[a.type]?.bg}`}>
                                            <TypeIcon className={`w-6 h-6 ${TYPE_CONFIG[a.type]?.color}`} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2 mb-1">
                                                <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-tight">{a.title}</h3>
                                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${TYPE_CONFIG[a.type]?.bg} ${TYPE_CONFIG[a.type]?.color}`}>
                                                    {TYPE_CONFIG[a.type]?.label}
                                                </span>
                                                <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                                                    <TargetIcon className="w-3 h-3" />
                                                    {TARGET_CONFIG[a.target]?.label}
                                                </span>
                                                {isExpired && (
                                                    <span className="text-[9px] font-black px-2 py-0.5 rounded-full uppercase bg-slate-100 dark:bg-slate-800 text-slate-400">Expired</span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{a.message}</p>
                                            <p className="text-[9px] text-slate-400 font-bold mt-2 uppercase tracking-wider">
                                                Published {new Date(a.createdAt).toLocaleDateString()} · Expires {new Date(a.expiresAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => handleDelete(a._id)}
                                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all shrink-0"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Create Announcement Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-lg w-full p-8 border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">New Announcement</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Broadcast to platform users</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide block mb-2">Title</label>
                                <input
                                    type="text"
                                    value={form.title}
                                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                    maxLength={200}
                                    placeholder="System Maintenance Notice..."
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide block mb-2">Message</label>
                                <textarea
                                    value={form.message}
                                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                                    maxLength={1000}
                                    rows={4}
                                    placeholder="Write your announcement here..."
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-medium text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 resize-none"
                                />
                                <span className="text-[9px] text-slate-400 font-bold">{form.message.length}/1000</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide block mb-2">Target Audience</label>
                                    <select
                                        value={form.target}
                                        onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                    >
                                        <option value="all">Everyone</option>
                                        <option value="doctors">Doctors Only</option>
                                        <option value="patients">Patients Only</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide block mb-2">Message Type</label>
                                    <select
                                        value={form.type}
                                        onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                    >
                                        <option value="info">Info</option>
                                        <option value="warning">Warning</option>
                                        <option value="success">Success</option>
                                        <option value="urgent">Urgent</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="flex-[2] py-3 bg-[#38b6ff] text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-105 active:scale-95 transition-all shadow-lg shadow-blue-400/20 disabled:opacity-60 flex items-center justify-center gap-2"
                            >
                                <Megaphone className="w-4 h-4" />
                                {submitting ? 'Publishing...' : 'Publish Announcement'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer role="admin" />
        </div>
    );
};

export default AdminBroadcast;
