import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    User, Phone, Mail, LogOut, Plus, MessageCircle, Users,
    Building2, CheckCircle, Loader2, Search, Calendar
} from 'lucide-react';
import logo from '../../assets/logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

const AssistantDashboard = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [profile, setProfile] = useState(null);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [search, setSearch] = useState('');
    const [lastRegistered, setLastRegistered] = useState(null);
    const [form, setForm] = useState({
        name: '',
        phone: '',
        email: '',
        gender: '',
        dateOfBirth: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [profileRes, patientsRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api('/api/clinic/assistant/patients')
            ]);
            setProfile(profileRes.data);
            setPatients(patientsRes.data || []);
        } catch (error) {
            toast.error('Failed to load clinic data');
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout('assistant');
        toast.success('Logged out');
        navigate('/assistant/login');
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const numeric = value.replace(/\D/g, '');
            if (numeric.length > 0 && numeric[0] !== '0') {
                toast.error('Phone must start with 0');
                return;
            }
            setForm(prev => ({ ...prev, phone: numeric.slice(0, 11) }));
            return;
        }
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const clearForm = () => {
        setForm({ name: '', phone: '', email: '', gender: '', dateOfBirth: '' });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (form.name.trim().length < 2) {
            toast.error('Enter patient full name');
            return;
        }
        if (form.phone.length !== 11) {
            toast.error('Enter valid 11-digit phone number');
            return;
        }

        setSubmitting(true);
        const loadingToast = toast.loading('Registering patient...');

        try {
            const data = await api('/api/clinic/assistant/patients/register', {
                method: 'POST',
                body: JSON.stringify(form)
            });

            setLastRegistered(data);
            toast.success(data.message, { id: loadingToast });
            clearForm();
            loadData();
        } catch (error) {
            toast.error(error.message || 'Registration failed', { id: loadingToast });
        } finally {
            setSubmitting(false);
        }
    };

    const openWhatsApp = (link) => {
        if (!link) {
            toast.error('WhatsApp link not available');
            return;
        }
        window.open(link, '_blank', 'noopener,noreferrer');
    };

    const filteredPatients = patients.filter(p =>
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.phone?.includes(search) ||
        p.email?.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
                <Loader2 className="w-8 h-8 animate-spin text-[#38b6ff]" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950">
            <header className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 sticky top-0 z-40">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img src={logo} alt="DocLink" className="w-10 h-10 rounded-xl" />
                        <div>
                            <h1 className="font-black text-[#0f172a] dark:text-white text-sm">Clinic Desk</h1>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{profile?.clinicName}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <p className="text-sm font-bold text-slate-800 dark:text-white">{profile?.name}</p>
                            <p className="text-[10px] text-gray-400">Dr. {profile?.doctorName}</p>
                        </div>
                        <button onClick={handleLogout} className="p-2.5 bg-red-50 dark:bg-red-950/30 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all">
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-[#38b6ff]/10 rounded-2xl flex items-center justify-center">
                            <Plus className="w-6 h-6 text-[#38b6ff]" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-[#0f172a] dark:text-white">Register Walk-in Patient</h2>
                            <p className="text-xs text-gray-400">Creates DocLink account — patient uses same /patient UI</p>
                        </div>
                    </div>

                    <form onSubmit={handleRegister} className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Full Name *</label>
                            <div className="relative mt-1.5">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="name" value={form.name} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#38b6ff] dark:text-white" placeholder="Patient name" required />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Phone (11 digits) *</label>
                            <div className="relative mt-1.5">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#38b6ff] dark:text-white" placeholder="03XXXXXXXXX" required />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Email (optional)</label>
                            <div className="relative mt-1.5">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="email" type="email" value={form.email} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#38b6ff] dark:text-white" placeholder="Auto-generated if empty" />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Gender</label>
                                <select name="gender" value={form.gender} onChange={handleChange} className="w-full mt-1.5 py-3.5 px-4 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white">
                                    <option value="">Select</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Date of Birth</label>
                                <div className="relative mt-1.5">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white" />
                                </div>
                            </div>
                        </div>

                        <button type="submit" disabled={submitting} className="w-full bg-[#38b6ff] hover:bg-[#2a9bdb] text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs disabled:opacity-70 flex items-center justify-center gap-2">
                            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Create Patient Account</>}
                        </button>
                    </form>

                    {lastRegistered && (
                        <div className="mt-6 p-5 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 rounded-2xl">
                            <div className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-black text-green-700 dark:text-green-400 text-sm">{lastRegistered.message}</p>
                                    {lastRegistered.data && (
                                        <div className="mt-2 text-xs text-green-600 dark:text-green-300 space-y-1">
                                            <p><strong>Name:</strong> {lastRegistered.data.name}</p>
                                            <p><strong>Email:</strong> {lastRegistered.data.email}</p>
                                            <p><strong>Phone:</strong> {lastRegistered.data.phone}</p>
                                            {lastRegistered.data.tempPassword && (
                                                <p><strong>Temp Password:</strong> {lastRegistered.data.tempPassword}</p>
                                            )}
                                        </div>
                                    )}
                                    {lastRegistered.whatsappLink && (
                                        <button
                                            onClick={() => openWhatsApp(lastRegistered.whatsappLink)}
                                            className="mt-4 w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1da851] text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest"
                                        >
                                            <MessageCircle className="w-4 h-4" /> Send via WhatsApp
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                <section className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-[#7ed957]/10 rounded-2xl flex items-center justify-center">
                                <Users className="w-6 h-6 text-[#7ed957]" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-[#0f172a] dark:text-white">Clinic Patients</h2>
                                <p className="text-xs text-gray-400">{patients.length} registered</p>
                            </div>
                        </div>
                    </div>

                    <div className="relative mb-4">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, phone, email..."
                            className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white text-sm"
                        />
                    </div>

                    <div className="space-y-3 max-h-[520px] overflow-y-auto">
                        {filteredPatients.length === 0 ? (
                            <div className="text-center py-12 text-gray-400">
                                <Building2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                <p className="text-sm font-bold">No patients registered yet</p>
                            </div>
                        ) : filteredPatients.map(patient => (
                            <div key={patient._id} className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-700">
                                <p className="font-black text-slate-800 dark:text-white">{patient.name}</p>
                                <p className="text-xs text-gray-400 mt-1">{patient.phone} · {patient.email}</p>
                                <p className="text-[10px] text-gray-400 mt-2 uppercase tracking-widest">
                                    Registered {new Date(patient.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default AssistantDashboard;
