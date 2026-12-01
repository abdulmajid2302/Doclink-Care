import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    User, Phone, Mail, Plus, MessageCircle, CheckCircle, Loader2, Calendar
} from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, getSuccessMessage, TOAST } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

const AssistantRegister = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [lastRegistered, setLastRegistered] = useState(null);
    const [form, setForm] = useState({ name: '', phone: '', email: '', gender: '', dateOfBirth: '' });

    useEffect(() => {
        api('/api/clinic/assistant/profile')
            .then(res => setProfile(res.data))
            .catch(() => navigate('/assistant/login'));
    }, [navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const numeric = value.replace(/\D/g, '');
            if (numeric.length > 0 && numeric[0] !== '0') {
                toast.error(TOAST.phoneMustStartWithZero);
                return;
            }
            setForm(prev => ({ ...prev, phone: numeric.slice(0, 11) }));
            return;
        }
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (form.name.trim().length < 2) return toast.error(TOAST.enterFullName);
        if (form.phone.length !== 11) return toast.error(TOAST.enterValidPhone);

        setSubmitting(true);
        const loadingToast = toast.loading(t('Registering patient...'));
        try {
            const data = await api('/api/clinic/assistant/patients/register', {
                method: 'POST',
                body: form
            });
            setLastRegistered(data);
            toast.success(getSuccessMessage(data.message, 'Patient registered successfully!'), { id: loadingToast });
            setForm({ name: '', phone: '', email: '', gender: '', dateOfBirth: '' });
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.registrationFailed), { id: loadingToast });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AssistantDashboardLayout activePage="register" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-2xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase">{t('Register Patient')}</h1>
                    <p className="text-gray-400 text-sm mt-1">{t('Quick registration only — for walk-ins use')} <button type="button" onClick={() => navigate('/assistant/walk-in')} className="text-[#38b6ff] font-bold hover:underline">{t('Walk-in Desk')}</button></p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-sm">
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">{t('Full Name *')}</label>
                            <div className="relative mt-1.5">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="name" value={form.name} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white" placeholder={t('Patient name')} required />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">{t('Phone (11 digits) *')}</label>
                            <div className="relative mt-1.5">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white" placeholder={t('03XXXXXXXXX')} required />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">{t('Email (optional)')}</label>
                            <div className="relative mt-1.5">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input name="email" type="email" value={form.email} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none focus:border-[#7ed957] dark:text-white" placeholder={t('Auto-generated if empty')} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">{t('Gender')}</label>
                                <select name="gender" value={form.gender} onChange={handleChange} className="w-full mt-1.5 py-3.5 px-4 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white">
                                    <option value="">{t('Select')}</option>
                                    <option value="male">{t('Male')}</option>
                                    <option value="female">{t('Female')}</option>
                                    <option value="other">{t('Other')}</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">{t('Date of Birth')}</label>
                                <div className="relative mt-1.5">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl outline-none dark:text-white" />
                                </div>
                            </div>
                        </div>
                        <button type="submit" disabled={submitting} className="w-full bg-[#7ed957] hover:bg-[#6bc84a] text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs disabled:opacity-70 flex items-center justify-center gap-2">
                            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Plus className="w-4 h-4" /> {t('Create Patient Account')}</>}
                        </button>
                    </form>

                    {lastRegistered && (
                        <div className="mt-6 p-5 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 rounded-2xl">
                            <div className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                                <div className="flex-1">
                                    <p className="font-black text-green-700 dark:text-green-400 text-sm">{lastRegistered.message}</p>
                                    {lastRegistered.data && (
                                        <div className="mt-2 text-xs text-green-600 dark:text-green-300 space-y-1">
                                            <p><strong>{t('Name:')}</strong> {lastRegistered.data.name}</p>
                                            <p><strong>{t('Email:')}</strong> {lastRegistered.data.email}</p>
                                            <p><strong>{t('Phone:')}</strong> {lastRegistered.data.phone}</p>
                                            {lastRegistered.data.tempPassword && <p><strong>{t('Temp Password:')}</strong> {lastRegistered.data.tempPassword}</p>}
                                        </div>
                                    )}
                                    {lastRegistered.whatsappLink && (
                                        <button onClick={() => window.open(lastRegistered.whatsappLink, '_blank')} className="mt-4 w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1da851] text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest">
                                            <MessageCircle className="w-4 h-4" /> {t('Send via WhatsApp')}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantRegister;
