import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Building2 } from 'lucide-react';
import logo from '../../assets/logo.png';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getTokenRole } from '../../utils/authStorage';

const AssistantLogin = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token && getTokenRole(token) === 'assistant') {
            navigate('/assistant/home');
        }
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const loadingToast = toast.loading('Signing in...');

        try {
            const data = await api('/api/clinic/assistant/login', {
                method: 'POST',
                skipAuth: true,
                body: JSON.stringify({
                    email: formData.email.toLowerCase().trim(),
                    password: formData.password
                })
            });

            login(data, 'assistant');

            toast.success(`Welcome, ${data.data?.name}!`, { id: loadingToast });
            navigate('/assistant/home');
        } catch (error) {
            toast.error(error.message || 'Login failed', { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-4">
            <div className="max-w-[450px] w-full">
                <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-xl border border-white/20 dark:border-slate-800/50">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 shadow-lg mb-6">
                            <img src={logo} alt="DocLink" className="w-full h-full object-cover rounded-3xl" />
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#7ed957]/10 text-[#7ed957] rounded-full text-[10px] font-black uppercase tracking-widest mb-4">
                            <Building2 className="w-3 h-3" /> Clinic Desk
                        </div>
                        <h1 className="text-3xl font-black text-[#0f172a] dark:text-slate-100 mb-2">Assistant Login</h1>
                        <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Clinic Management Portal</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full pl-12 pr-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-4 focus:ring-[#7ed957]/20 focus:border-[#7ed957] dark:text-slate-200"
                                    placeholder="assistant@clinic.com"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 dark:text-slate-300 ml-1">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full pl-12 pr-12 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-4 focus:ring-[#7ed957]/20 focus:border-[#7ed957] dark:text-slate-200"
                                    placeholder="••••••••"
                                    required
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black py-4 rounded-2xl shadow-xl uppercase tracking-widest text-xs disabled:opacity-70 flex items-center justify-center gap-2"
                        >
                            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Sign In <ArrowRight className="w-4 h-4" /></>}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AssistantLogin;
