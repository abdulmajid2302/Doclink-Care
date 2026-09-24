import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    UserPlus, Users, Trash2, ToggleLeft, ToggleRight, Copy,
    Building2, Loader2, ExternalLink, Key, Eye, EyeOff,
    CheckCircle, ClipboardCopy, Calendar, Clock, Activity,
    LayoutGrid, ArrowRight, TrendingUp, RefreshCw, Phone,
    Shield, Settings, ChevronRight, AlertCircle
} from 'lucide-react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, getSuccessMessage, TOAST } from '../../utils/toastMessages';

const TABS = [
    { key: 'overview', label: 'Overview', icon: Activity },
    { key: 'queue', label: 'Live Queue', icon: Clock },
    { key: 'assistants', label: 'Assistants', icon: Users },
    { key: 'schedule', label: 'Schedule', icon: Calendar },
];

const MAX_ASSISTANTS_PER_DOCTOR = 2;

const STATUS_CONFIG = {
    pending:   { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-600', dot: 'bg-amber-400', badge: 'bg-amber-100 text-amber-600' },
    confirmed: { bg: 'bg-blue-50 dark:bg-blue-950/20',   text: 'text-blue-600',  dot: 'bg-blue-400',  badge: 'bg-blue-100 text-blue-600'  },
    completed: { bg: 'bg-green-50 dark:bg-green-950/20', text: 'text-green-600', dot: 'bg-green-400', badge: 'bg-green-100 text-green-600' },
    cancelled: { bg: 'bg-red-50 dark:bg-red-950/20',     text: 'text-red-500',   dot: 'bg-red-400',   badge: 'bg-red-100 text-red-500'    },
};

const DoctorClinicDesk = () => {
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState(null);
    const [assistants, setAssistants] = useState([]);
    const [todayQueue, setTodayQueue] = useState([]);
    const [clinics, setClinics] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [newCredentials, setNewCredentials] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const addAssistantFormRef = useRef(null);

    const openAddAssistant = () => {
        setActiveTab('assistants');
        setTimeout(() => {
            addAssistantFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    const handleNavigate = (page) => {
        const routes = {
            dashboard: '/doctor/home', appointments: '/doctor/appointments',
            patients: '/doctor/patients', clinics: '/doctor/clinics',
            clinicDesk: '/doctor/clinic-desk', reviews: '/doctor/reviews',
            chats: '/doctor/chats', emergency: '/doctor/emergency',
            profile: '/doctor/profile', settings: '/doctor/settings'
        };
        navigate(routes[page] || '/doctor/home');
    };

    const loadData = useCallback(async () => {
        try {
            const [profileRes, assistantsRes, statsRes] = await Promise.all([
                api('/api/doctor/profile'),
                api('/api/clinic/assistants'),
                api('/api/doctor/dashboard-stats')
            ]);
            setDoctor(profileRes.data);
            setAssistants(assistantsRes.data || []);
            if (statsRes.success) {
                setStats(statsRes.data?.stats);
                // Today's appointments as the live queue
                const today = new Date().toDateString();
                const todayApts = (statsRes.data?.recentAppointments || []).filter(a => {
                    const d = a.appointmentDate || a.preferredDate;
                    return d && new Date(d).toDateString() === today;
                });
                setTodayQueue(todayApts);
            }
        } catch (error) {
            toast.error(TOAST.loadFailed);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
        toast.success('Data refreshed');
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (assistants.length >= MAX_ASSISTANTS_PER_DOCTOR) {
            toast.error(`Maximum ${MAX_ASSISTANTS_PER_DOCTOR} assistants allowed. Remove one to add another.`);
            return;
        }
        if (form.password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }
        setCreating(true);
        const loadingToast = toast.loading('Creating assistant account...');
        try {
            await api('/api/clinic/assistants', {
                method: 'POST',
                body: JSON.stringify(form)
            });
            toast.success('Assistant created successfully!', { id: loadingToast });
            setNewCredentials({ name: form.name, email: form.email, password: form.password });
            setForm({ name: '', email: '', password: '', phone: '' });
            loadData();
            setActiveTab('assistants');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Could not create assistant account. Please try again.'), { id: loadingToast });
        } finally {
            setCreating(false);
        }
    };

    const handleToggle = async (id) => {
        try {
            const res = await api(`/api/clinic/assistants/${id}/toggle`, { method: 'PUT' });
            toast.success(getSuccessMessage(res.message, 'Assistant updated successfully!'));
            loadData();
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.updateFailed));
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Remove assistant "${name}"? This cannot be undone.`)) return;
        try {
            await api(`/api/clinic/assistants/${id}`, { method: 'DELETE' });
            toast.success('Assistant removed');
            loadData();
        } catch (error) {
            toast.error(getErrorMessage(error, 'Could not remove assistant. Please try again.'));
        }
    };

    const copyAll = () => {
        if (!newCredentials) return;
        const msg = `DocLink Clinic Desk — Assistant Credentials\nName: ${newCredentials.name}\nEmail: ${newCredentials.email}\nPassword: ${newCredentials.password}\nLogin URL: ${window.location.origin}/assistant/login`;
        navigator.clipboard.writeText(msg);
        toast.success('All credentials copied!');
    };

    const atAssistantLimit = assistants.length >= MAX_ASSISTANTS_PER_DOCTOR;

    if (loading) {
        return (
            <DoctorDashboardLayout activePage="clinicDesk" doctor={doctor} onNavigate={handleNavigate}>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="w-8 h-8 animate-spin text-[#38b6ff]" />
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Loading Clinic Desk</p>
                    </div>
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout activePage="clinicDesk" doctor={doctor} onNavigate={handleNavigate}>
            <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <Shield className="w-5 h-5 text-[#38b6ff]" />
                            <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">
                                Clinic Desk
                            </h1>
                        </div>
                        <p className="text-gray-400 text-sm">
                            Manage your clinic operations, staff, and appointments
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={handleRefresh}
                            className={`flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-xs font-black uppercase tracking-widest hover:border-[#38b6ff] transition-all ${refreshing ? 'opacity-70' : ''}`}
                        >
                            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                        <button
                            onClick={openAddAssistant}
                            disabled={atAssistantLimit}
                            title={atAssistantLimit ? `Maximum ${MAX_ASSISTANTS_PER_DOCTOR} assistants allowed` : 'Add clinic assistant'}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg ${
                                atAssistantLimit
                                    ? 'bg-gray-200 dark:bg-slate-800 text-gray-400 cursor-not-allowed shadow-none'
                                    : 'bg-[#7ed957] text-white hover:bg-[#6bc84a] shadow-[#7ed957]/20'
                            }`}
                        >
                            <UserPlus className="w-4 h-4" /> Add Assistant
                        </button>
                        <button
                            onClick={() => navigate('/doctor/clinics')}
                            className="flex items-center gap-2 px-4 py-2.5 bg-[#38b6ff] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#2aa3eb] transition-all shadow-lg shadow-[#38b6ff]/20"
                        >
                            <Settings className="w-4 h-4" /> Manage Clinics
                        </button>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-2xl w-fit flex-wrap">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                                    activeTab === tab.key
                                        ? 'bg-white dark:bg-slate-900 text-[#38b6ff] shadow-sm'
                                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-slate-300'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span className="hidden sm:block">{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* ─── TAB: OVERVIEW ─── */}
                {activeTab === 'overview' && (
                    <div className="space-y-6">

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { label: 'Total Appointments', value: stats?.totalAppointments ?? 0, icon: Calendar, color: '#38b6ff' },
                                { label: 'Completed', value: stats?.completedAppointments ?? 0, icon: CheckCircle, color: '#7ed957' },
                                { label: 'Active Staff', value: assistants.filter(a => a.isActive).length, icon: Users, color: '#8b5cf6' },
                                { label: 'Today\'s Queue', value: todayQueue.length, icon: Clock, color: '#f59e0b' },
                            ].map(({ label, value, icon: Icon, color }) => (
                                <div key={label} className="bg-white dark:bg-slate-900 rounded-[1.75rem] p-6 border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group">
                                    <div
                                        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-105"
                                        style={{ background: `${color}15` }}
                                    >
                                        <Icon className="w-5 h-5" style={{ color }} />
                                    </div>
                                    <p className="text-3xl font-black text-slate-900 dark:text-white">{value}</p>
                                    <p className="text-sm font-bold text-gray-400 mt-1">{label}</p>
                                </div>
                            ))}
                        </div>

                        {/* Assistant Login Portal Banner */}
                        <div className="bg-gradient-to-r from-slate-900 to-[#0f172a] rounded-[2rem] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-[#38b6ff]/10 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#7ed957]/10 rounded-full blur-2xl" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-8 h-8 rounded-xl bg-[#7ed957]/20 flex items-center justify-center">
                                        <Building2 className="w-4 h-4 text-[#7ed957]" />
                                    </div>
                                    <p className="font-black text-white text-sm">Assistant Login Portal</p>
                                </div>
                                <p className="text-white/50 text-xs">Share with clinic reception staff</p>
                                <code className="text-[#38b6ff] text-xs font-bold mt-2 block">
                                    {window.location.origin}/assistant/login
                                </code>
                            </div>
                            <div className="flex flex-wrap gap-2 relative z-10 shrink-0">
                                <button
                                    onClick={openAddAssistant}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc84a] transition-all"
                                >
                                    <UserPlus className="w-4 h-4" /> Add Assistant
                                </button>
                                <button
                                    onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/assistant/login`); toast.success('Link copied!'); }}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-xs font-black uppercase tracking-widest text-white hover:bg-white/20 transition-all"
                                >
                                    <Copy className="w-4 h-4" /> Copy Link
                                </button>
                                <a
                                    href="/assistant/login"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 px-4 py-2.5 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc84a] transition-all"
                                >
                                    <ExternalLink className="w-4 h-4" /> Open Portal
                                </a>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { label: 'Add Assistant', desc: 'Create clinic staff login', icon: UserPlus, color: '#7ed957', action: openAddAssistant },
                                { label: 'View All Appointments', desc: 'Manage your full appointment list', icon: Calendar, color: '#38b6ff', route: '/doctor/appointments' },
                                { label: 'Patient Records', desc: 'Browse your clinic patients', icon: Users, color: '#7ed957', route: '/doctor/patients' },
                                { label: 'Manage Clinics & Slots', desc: 'Set schedule, times, and locations', icon: LayoutGrid, color: '#8b5cf6', route: '/doctor/clinics' },
                            ].map(({ label, desc, icon: Icon, color, route, action }) => (
                                <button
                                    key={label}
                                    onClick={() => action ? action() : navigate(route)}
                                    className="group flex items-center gap-4 p-5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl hover:shadow-md hover:border-current transition-all text-left"
                                    style={{ '--hover-color': color }}
                                >
                                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${color}15` }}>
                                        <Icon className="w-5 h-5" style={{ color }} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-black text-slate-800 dark:text-white">{label}</p>
                                        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* ─── TAB: LIVE QUEUE ─── */}
                {activeTab === 'queue' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Today's Appointment Queue</h2>
                                <p className="text-xs text-gray-400 mt-1">{todayQueue.length} appointments today · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                            </div>
                            <button
                                onClick={() => navigate('/doctor/appointments')}
                                className="flex items-center gap-2 px-4 py-2.5 bg-[#38b6ff] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#2aa3eb] transition-all"
                            >
                                All Appointments <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        {todayQueue.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 py-20 text-center">
                                <AlertCircle className="w-12 h-12 mx-auto text-gray-200 dark:text-slate-700 mb-4" />
                                <p className="font-black text-gray-400">No appointments in today's queue</p>
                                <p className="text-sm text-gray-400 mt-1">Appointments booked for today will appear here</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {todayQueue.map((apt, i) => {
                                    const cfg = STATUS_CONFIG[apt.status] || STATUS_CONFIG.pending;
                                    const time = apt.appointmentTime || apt.preferredTime;
                                    return (
                                        <div
                                            key={apt._id}
                                            className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 flex items-center gap-4 hover:shadow-md transition-all"
                                        >
                                            {/* Queue Number */}
                                            <div className="w-10 h-10 rounded-xl bg-[#38b6ff]/10 flex items-center justify-center shrink-0">
                                                <span className="font-black text-[#38b6ff] text-sm">#{i + 1}</span>
                                            </div>

                                            {/* Time */}
                                            {time && (
                                                <div className="shrink-0 text-center min-w-[56px]">
                                                    <p className="font-black text-slate-800 dark:text-white text-sm">{time}</p>
                                                    <p className="text-[9px] text-gray-400 uppercase tracking-wider">Slot</p>
                                                </div>
                                            )}

                                            {/* Patient */}
                                            <div className="flex-1 min-w-0">
                                                <p className="font-black text-slate-800 dark:text-white truncate">{apt.patientName}</p>
                                                <p className="text-xs text-gray-400">{apt.specialization}</p>
                                                {apt.patientPhone && (
                                                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                                        <Phone className="w-3 h-3" /> {apt.patientPhone}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Status + Fee */}
                                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${cfg.badge}`}>
                                                    {apt.status}
                                                </span>
                                                <p className="text-xs font-black text-gray-500">PKR {apt.consultationFee}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB: ASSISTANTS ─── */}
                {activeTab === 'assistants' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                        {/* Create Assistant Form */}
                        <div ref={addAssistantFormRef} className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 bg-[#7ed957]/10 rounded-2xl flex items-center justify-center">
                                    <UserPlus className="w-6 h-6 text-[#7ed957]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-[#0f172a] dark:text-white">Add Assistant</h2>
                                    <p className="text-xs text-gray-400">
                                        Create login for clinic staff · {assistants.length}/{MAX_ASSISTANTS_PER_DOCTOR} used
                                    </p>
                                </div>
                            </div>

                            {atAssistantLimit ? (
                                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 p-5">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-black text-amber-800 dark:text-amber-300">
                                                Assistant limit reached
                                            </p>
                                            <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-1 leading-relaxed">
                                                Each doctor can have at most {MAX_ASSISTANTS_PER_DOCTOR} assistants. Remove an existing account to add a new one.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                            <form onSubmit={handleCreate} className="space-y-4">
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Full Name *</label>
                                    <input
                                        placeholder="Assistant name"
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Email Address *</label>
                                    <input
                                        type="email"
                                        placeholder="Email address"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Phone (Optional)</label>
                                    <input
                                        placeholder="Phone number"
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1 block mb-1.5">Password *</label>
                                    <div className="relative">
                                        <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Min 6 characters"
                                            value={form.password}
                                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                                            className="w-full pl-11 pr-12 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    disabled={creating}
                                    className="w-full bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs disabled:opacity-70 shadow-lg shadow-[#7ed957]/20 transition-all flex items-center justify-center gap-2"
                                >
                                    {creating
                                        ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</>
                                        : <><UserPlus className="w-4 h-4" /> Create Assistant Account</>
                                    }
                                </button>
                            </form>
                            )}

                            {/* Credentials Card */}
                            {newCredentials && (
                                <div className="mt-5 p-5 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/40 rounded-2xl">
                                    <div className="flex items-center gap-2 mb-3">
                                        <CheckCircle className="w-5 h-5 text-green-500" />
                                        <p className="font-black text-green-700 dark:text-green-400 text-sm">Assistant Created — Share These Credentials</p>
                                    </div>
                                    <div className="space-y-2">
                                        {[
                                            { label: 'Name', value: newCredentials.name, copyable: false },
                                            { label: 'Email (Login)', value: newCredentials.email, copyable: true },
                                            { label: 'Password', value: newCredentials.password, copyable: true, mono: true },
                                            { label: 'Login URL', value: `${window.location.origin}/assistant/login`, copyable: true, blue: true },
                                        ].map(({ label, value, copyable, mono, blue }) => (
                                            <div key={label} className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-xl px-4 py-2.5 border border-green-100 dark:border-slate-700">
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{label}</p>
                                                    <p className={`font-bold text-sm mt-0.5 ${mono ? 'font-mono' : ''} ${blue ? 'text-[#38b6ff]' : 'text-gray-800 dark:text-white'}`}>{value}</p>
                                                </div>
                                                {copyable && (
                                                    <button
                                                        onClick={() => { navigator.clipboard.writeText(value); toast.success(`${label} copied!`); }}
                                                        className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-all"
                                                    >
                                                        <ClipboardCopy className="w-4 h-4 text-gray-400" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        onClick={copyAll}
                                        className="mt-3 w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest transition-all"
                                    >
                                        <ClipboardCopy className="w-4 h-4" /> Copy All to Share
                                    </button>
                                    <p className="text-[10px] text-gray-400 mt-2 text-center">⚠️ Save these now — password won't be shown again</p>
                                </div>
                            )}
                        </div>

                        {/* Assistants List */}
                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 bg-[#38b6ff]/10 rounded-2xl flex items-center justify-center">
                                    <Users className="w-6 h-6 text-[#38b6ff]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-[#0f172a] dark:text-white">Your Assistants</h2>
                                    <p className="text-xs text-gray-400">
                                        {assistants.length}/{MAX_ASSISTANTS_PER_DOCTOR} account(s) ·{' '}
                                        <span className="text-[#7ed957]">{assistants.filter(a => a.isActive).length} active</span>
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {assistants.length === 0 ? (
                                    <div className="text-center py-12 text-gray-400">
                                        <Building2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                        <p className="text-sm font-bold">No assistants yet</p>
                                        <p className="text-xs mt-1">Doctors can add up to {MAX_ASSISTANTS_PER_DOCTOR} clinic staff accounts</p>
                                        {!atAssistantLimit && (
                                        <button
                                            type="button"
                                            onClick={openAddAssistant}
                                            className="mt-4 inline-flex items-center gap-2 px-5 py-3 bg-[#7ed957] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc84a] transition-all"
                                        >
                                            <UserPlus className="w-4 h-4" /> Add Assistant
                                        </button>
                                        )}
                                    </div>
                                ) : assistants.map(a => (
                                    <div key={a._id} className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-center gap-3 hover:bg-gray-100/50 dark:hover:bg-slate-800 transition-all">
                                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#38b6ff]/20 to-[#7ed957]/20 flex items-center justify-center shrink-0">
                                            <span className="font-black text-[#38b6ff] text-lg">{(a.name || '?').charAt(0).toUpperCase()}</span>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-black text-slate-800 dark:text-white truncate">{a.name}</p>
                                            <p className="text-xs text-gray-400 truncate">{a.email}</p>
                                            <span className={`inline-block mt-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${a.isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'}`}>
                                                {a.isActive ? '● Active' : '○ Inactive'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={() => handleToggle(a._id)}
                                                className="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-700 transition-all"
                                                title={a.isActive ? 'Deactivate' : 'Activate'}
                                            >
                                                {a.isActive
                                                    ? <ToggleRight className="w-5 h-5 text-green-500" />
                                                    : <ToggleLeft className="w-5 h-5 text-gray-400" />
                                                }
                                            </button>
                                            <button
                                                onClick={() => handleDelete(a._id, a.name)}
                                                className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-red-400 hover:text-red-500 transition-all"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── TAB: SCHEDULE ─── */}
                {activeTab === 'schedule' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Clinic Schedule</h2>
                                <p className="text-xs text-gray-400 mt-1">Auto-computed fixed slots based on your clinic settings</p>
                            </div>
                            <button
                                onClick={() => navigate('/doctor/clinics')}
                                className="flex items-center gap-2 px-4 py-2.5 bg-[#38b6ff] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#2aa3eb] transition-all"
                            >
                                <Settings className="w-4 h-4" /> Edit Schedule
                            </button>
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-gray-100 dark:border-slate-800">
                            <div className="bg-[#38b6ff]/5 border border-[#38b6ff]/15 rounded-2xl p-5 flex items-start gap-3">
                                <TrendingUp className="w-5 h-5 text-[#38b6ff] shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-black text-slate-800 dark:text-white text-sm">Slot Auto-Computation</p>
                                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                        Your clinic slots are automatically generated from the settings in{' '}
                                        <strong>Manage Clinics</strong>. Set your working days, start time, end time,
                                        and visit duration — the system will compute all available slots automatically.
                                        Staff will never need to manually select times.
                                    </p>
                                    <button
                                        onClick={() => navigate('/doctor/clinics')}
                                        className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-[#38b6ff] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#2aa3eb] transition-all"
                                    >
                                        Configure Schedule <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {[
                                    { icon: LayoutGrid, title: 'Fixed Slots', desc: 'Computed from start time + visit duration', color: '#7ed957' },
                                    { icon: Clock, title: 'Visit Duration', desc: 'Set per clinic in Manage Clinics', color: '#38b6ff' },
                                    { icon: Calendar, title: 'Working Days', desc: 'Per-day availability with custom hours', color: '#8b5cf6' },
                                ].map(({ icon: Icon, title, desc, color }) => (
                                    <div key={title} className="p-5 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-800">
                                        <div className="w-10 h-10 rounded-xl mb-3 flex items-center justify-center" style={{ background: `${color}15` }}>
                                            <Icon className="w-4 h-4" style={{ color }} />
                                        </div>
                                        <p className="font-black text-slate-800 dark:text-white text-sm">{title}</p>
                                        <p className="text-xs text-gray-400 mt-1">{desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorClinicDesk;
