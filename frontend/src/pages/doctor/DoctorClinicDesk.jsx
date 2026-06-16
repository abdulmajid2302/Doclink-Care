import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    UserPlus, Users, Trash2, ToggleLeft, ToggleRight, Copy,
    Building2, Loader2, ExternalLink, Key
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DoctorClinicDesk = () => {
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState(null);
    const [assistants, setAssistants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [profileRes, assistantsRes] = await Promise.all([
                api('/api/doctor/profile'),
                api('/api/clinic/assistants')
            ]);
            setDoctor(profileRes.data);
            setAssistants(assistantsRes.data || []);
        } catch (error) {
            toast.error('Failed to load clinic desk');
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = (page) => {
        const routes = {
            dashboard: '/doctor/home',
            appointments: '/doctor/appointments',
            patients: '/doctor/patients',
            clinics: '/doctor/clinics',
            clinicDesk: '/doctor/clinic-desk',
            reviews: '/doctor/reviews',
            profile: '/doctor/profile',
            settings: '/doctor/settings'
        };
        navigate(routes[page] || '/doctor/home');
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (form.password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setCreating(true);
        const loadingToast = toast.loading('Creating assistant...');

        try {
            await api('/api/clinic/assistants', {
                method: 'POST',
                body: JSON.stringify(form)
            });
            toast.success('Assistant created! Share login at /assistant/login', { id: loadingToast });
            setForm({ name: '', email: '', password: '', phone: '' });
            loadData();
        } catch (error) {
            toast.error(error.message || 'Failed to create assistant', { id: loadingToast });
        } finally {
            setCreating(false);
        }
    };

    const handleToggle = async (id) => {
        try {
            const res = await api(`/api/clinic/assistants/${id}/toggle`, { method: 'PUT' });
            toast.success(res.message);
            loadData();
        } catch (error) {
            toast.error(error.message || 'Failed to update assistant');
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Remove assistant "${name}"?`)) return;
        try {
            await api(`/api/clinic/assistants/${id}`, { method: 'DELETE' });
            toast.success('Assistant removed');
            loadData();
        } catch (error) {
            toast.error(error.message || 'Failed to remove assistant');
        }
    };

    const copyAssistantLink = () => {
        const link = `${window.location.origin}/assistant/login`;
        navigator.clipboard.writeText(link);
        toast.success('Assistant login link copied!');
    };

    if (loading) {
        return (
            <DoctorDashboardLayout activePage="clinicDesk" doctor={doctor} onNavigate={handleNavigate}>
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="w-8 h-8 animate-spin text-[#38b6ff]" />
                </div>
            </DoctorDashboardLayout>
        );
    }

    return (
        <DoctorDashboardLayout activePage="clinicDesk" doctor={doctor} onNavigate={handleNavigate}>
            <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase tracking-tight">Clinic Desk</h1>
                    <p className="text-gray-400 text-sm mt-1">Manage assistants who register walk-in patients at your clinic</p>
                </div>

                <div className="bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 border border-[#38b6ff]/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <p className="font-black text-[#0f172a] dark:text-white text-sm">Assistant Login Portal</p>
                        <p className="text-xs text-gray-500 mt-1">Share this link with your clinic reception staff</p>
                        <code className="text-xs text-[#38b6ff] font-bold mt-2 block">{window.location.origin}/assistant/login</code>
                        <p className="text-[10px] text-gray-400 mt-2">After login: /assistant/home · /assistant/appointments · /assistant/patients</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={copyAssistantLink} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl text-xs font-black uppercase tracking-widest hover:border-[#38b6ff] transition-all">
                            <Copy className="w-4 h-4" /> Copy Link
                        </button>
                        <a href="/assistant/login" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2.5 bg-[#38b6ff] text-white rounded-xl text-xs font-black uppercase tracking-widest">
                            <ExternalLink className="w-4 h-4" /> Open
                        </a>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-[#7ed957]/10 rounded-2xl flex items-center justify-center">
                                <UserPlus className="w-6 h-6 text-[#7ed957]" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-[#0f172a] dark:text-white">Add Assistant</h2>
                                <p className="text-xs text-gray-400">Create login for clinic staff</p>
                            </div>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <input
                                placeholder="Assistant name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                required
                            />
                            <input
                                type="email"
                                placeholder="Email address"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                required
                            />
                            <input
                                placeholder="Phone (optional)"
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                            />
                            <div className="relative">
                                <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="password"
                                    placeholder="Password (min 6 chars)"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white"
                                    required
                                />
                            </div>
                            <button type="submit" disabled={creating} className="w-full bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs disabled:opacity-70">
                                {creating ? 'Creating...' : 'Create Assistant Account'}
                            </button>
                        </form>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-[#38b6ff]/10 rounded-2xl flex items-center justify-center">
                                <Users className="w-6 h-6 text-[#38b6ff]" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-[#0f172a] dark:text-white">Your Assistants</h2>
                                <p className="text-xs text-gray-400">{assistants.length} staff account(s)</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {assistants.length === 0 ? (
                                <div className="text-center py-10 text-gray-400">
                                    <Building2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                    <p className="text-sm font-bold">No assistants yet</p>
                                </div>
                            ) : assistants.map(a => (
                                <div key={a._id} className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-black text-slate-800 dark:text-white truncate">{a.name}</p>
                                        <p className="text-xs text-gray-400 truncate">{a.email}</p>
                                        <span className={`inline-block mt-2 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${a.isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'}`}>
                                            {a.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button onClick={() => handleToggle(a._id)} className="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-700 transition-all" title={a.isActive ? 'Deactivate' : 'Activate'}>
                                            {a.isActive ? <ToggleRight className="w-5 h-5 text-green-500" /> : <ToggleLeft className="w-5 h-5 text-gray-400" />}
                                        </button>
                                        <button onClick={() => handleDelete(a._id, a.name)} className="p-2 rounded-xl hover:bg-red-50 text-red-400 hover:text-red-500 transition-all">
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorClinicDesk;
