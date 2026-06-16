import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Loader2, Filter } from 'lucide-react';
import AssistantDashboardLayout from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

const AssistantAppointments = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);

    useEffect(() => {
        loadData();
    }, [filter]);

    const loadData = async () => {
        try {
            const [profileRes, apptRes] = await Promise.all([
                api('/api/clinic/assistant/profile'),
                api(`/api/clinic/assistant/appointments${filter !== 'all' ? `?status=${filter}` : ''}`)
            ]);
            setProfile(profileRes.data);
            setAppointments(apptRes.data || []);
        } catch {
            navigate('/assistant/login');
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id, status) => {
        setUpdating(id);
        try {
            await api(`/api/clinic/assistant/appointments/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });
            toast.success(`Appointment ${status}`);
            loadData();
        } catch (error) {
            toast.error(error.message || 'Update failed');
        } finally {
            setUpdating(null);
        }
    };

    const formatDate = (apt) => {
        const d = apt.appointmentDate || apt.preferredDate;
        const t = apt.appointmentTime || apt.preferredTime;
        if (!d) return 'Not scheduled';
        return `${new Date(d).toLocaleDateString()}${t ? ` · ${t}` : ''}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#7ed957]" />
            </div>
        );
    }

    return (
        <AssistantDashboardLayout activePage="appointments" assistant={profile} clinicName={profile?.clinicName} doctorName={profile?.doctorName}>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-black text-[#0f172a] dark:text-white uppercase">Appointments</h1>
                    <p className="text-gray-400 text-sm">
                        Manage confirmed visits · New walk-ins: use{' '}
                        <button onClick={() => navigate('/assistant/slots')} className="text-[#38b6ff] font-bold hover:underline">Fixed Slots</button>
                    </p>
                </div>

                <div className="flex flex-wrap gap-2 items-center">
                    <Filter className="w-4 h-4 text-gray-400" />
                    {STATUS_FILTERS.map(s => (
                        <button
                            key={s}
                            onClick={() => { setLoading(true); setFilter(s); }}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === s ? 'bg-[#38b6ff] text-white' : 'bg-white dark:bg-slate-900 text-gray-500 border border-gray-100 dark:border-slate-800'
                                }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-gray-100 dark:border-slate-800">
                                    {['Patient', 'Contact', 'Date & Time', 'Status', 'Fee', 'Actions'].map(h => (
                                        <th key={h} className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {appointments.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-16 text-gray-400 font-bold">No appointments found</td></tr>
                                ) : appointments.map(apt => (
                                    <tr key={apt._id} className="border-b border-gray-50 dark:border-slate-800/50 hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                                        <td className="px-6 py-4">
                                            <p className="font-black text-slate-800 dark:text-white">{apt.patientName}</p>
                                            <p className="text-xs text-gray-400">{apt.specialization}</p>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            <p>{apt.patientPhone || '—'}</p>
                                            <p className="text-xs truncate max-w-[160px]">{apt.patientEmail}</p>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-slate-600 dark:text-slate-300">{formatDate(apt)}</td>
                                        <td className="px-6 py-4">
                                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${apt.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                                                apt.status === 'confirmed' ? 'bg-blue-100 text-blue-600' :
                                                    apt.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'
                                                }`}>{apt.status}</span>
                                        </td>
                                        <td className="px-6 py-4 font-black text-sm">PKR {apt.consultationFee}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex gap-2">
                                                {apt.status === 'pending' && (
                                                    <>
                                                        <button disabled={updating === apt._id} onClick={() => updateStatus(apt._id, 'confirmed')} className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-500 hover:text-white transition-all" title="Confirm">
                                                            <CheckCircle className="w-4 h-4" />
                                                        </button>
                                                        <button disabled={updating === apt._id} onClick={() => updateStatus(apt._id, 'cancelled')} className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all" title="Reject">
                                                            <XCircle className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                                {apt.status === 'confirmed' && (
                                                    <button disabled={updating === apt._id} onClick={() => updateStatus(apt._id, 'completed')} className="px-3 py-1.5 bg-[#7ed957] text-white rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                        Complete
                                                    </button>
                                                )}
                                                {(apt.status === 'pending' || apt.status === 'confirmed') && (
                                                    <Clock className="w-4 h-4 text-gray-300 self-center" />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AssistantDashboardLayout>
    );
};

export default AssistantAppointments;
