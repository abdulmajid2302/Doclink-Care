import { Clock, CheckCircle, XCircle, Check, X, FileText, Activity, Eye, Trash2, CalendarClock, MoreVertical, RotateCcw, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import PatientDetailsModal from './PatientDetailsModal';
import PrescriptionModal from './PrescriptionModal';

const RecentAppointments = ({ appointments, onRefresh, onViewPrescription, doctor }) => {
    const [loading, setLoading] = useState({});
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [activeAppointment, setActiveAppointment] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);

    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);


    if (!appointments || appointments.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 px-4 bg-gray-50/50 dark:bg-slate-800/20 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800 transition-colors duration-300">
                <Activity className="w-12 h-12 text-slate-200 dark:text-slate-700 mb-4" />
                <p className="font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest text-sm text-center">No recent activity</p>
                <p className="text-slate-400 text-xs mt-1 text-center font-medium">New appointments will appear here as they come in.</p>
            </div>
        );
    }

    const handleAction = async (appointmentId, action, prescription = null) => {
        setLoading(prev => ({ ...prev, [appointmentId]: true }));

        try {
            const body = { status: action };
            if (prescription) body.prescription = prescription;
            if (action === 'rejected') body.cancellationReason = 'Rejected by doctor';

            const result = await api(`/api/doctor/appointments/${appointmentId}/status`, {
                method: 'PUT',
                body: JSON.stringify(body)
            });

            if (result.success) {
                toast.success(
                    action === 'confirmed' ? 'Appointment confirmed!' :
                        action === 'completed' ? 'Appointment completed successfully!' :
                            action === 'rejected' ? 'Appointment rejected' :
                                'Appointment cancelled'
                );

                if (onRefresh) onRefresh();
            }
        } catch (error) {
            toast.error(error.message || 'Failed to update appointment');
            console.error('Action error:', error);
        } finally {
            setLoading(prev => ({ ...prev, [appointmentId]: false }));
            setShowPrescriptionModal(false);
            setActiveAppointment(null);
        }
    };

    const handleCompleteClick = (apt) => {
        setActiveAppointment(apt);
        setShowPrescriptionModal(true);
    };

    const handlePrescriptionSubmit = async (prescriptionData) => {
        if (!activeAppointment) return;
        await handleAction(activeAppointment._id, 'completed', prescriptionData);
    };

    const handleCancel = (appointmentId) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800 text-sm">Cancel this appointment?</p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
                    >
                        No, Keep it
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            handleAction(appointmentId, 'cancelled');
                        }}
                        className="px-4 py-2 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-200 uppercase tracking-widest"
                    >
                        Yes, Cancel
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
            style: {
                borderRadius: '1.25rem',
                border: '1px solid #f1f5f9'
            }
        });
    };

    const handleDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-4 p-1">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                        <Trash2 className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-gray-900 uppercase tracking-tight">Remove Activity?</p>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">This clears it from your dashboard</p>
                    </div>
                </div>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-4 py-2 text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest"
                    >
                        Keep it
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                const result = await api(`/api/doctor/appointments/${id}`, { method: 'DELETE' });
                                if (result.success) {
                                    toast.success('Activity removed', {
                                        icon: '🗑️',
                                        style: { borderRadius: '1rem', fontWeight: 'bold' }
                                    });
                                    if (onRefresh) onRefresh();
                                }
                            } catch (error) {
                                toast.error('Failed to remove activity');
                            }
                        }}
                        className="px-5 py-2.5 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-xl shadow-red-200 uppercase tracking-widest"
                    >
                        Confirm Remove
                    </button>
                </div>
            </div>
        ), {
            duration: 6000,
            position: 'top-center',
            style: {
                minWidth: '320px',
                borderRadius: '1.5rem',
                padding: '1rem',
                border: '1px solid #f1f5f9'
            }
        });
    };

    return (
        <div className="w-full">
            <div className="overflow-x-auto no-scrollbar">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-100 dark:border-slate-800">
                            <th className="px-6 py-4 text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Patient</th>
                            <th className="px-6 py-4 text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Date & Time</th>
                            <th className="px-6 py-4 text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Status</th>
                            <th className="px-6 py-4 text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Consultation FEE</th>
                            <th className="px-6 py-4 text-right text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em]">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-slate-800/50">
                        {appointments.map((apt) => {
                            const isLoading = loading[apt._id];

                            return (
                                <tr key={apt._id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all group">
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div
                                            className="flex items-center cursor-pointer"
                                            onClick={() => {
                                                const patientData = (typeof apt.patientId === 'object' && apt.patientId !== null) ? apt.patientId : {};
                                                setSelectedPatient({
                                                    ...patientData,
                                                    name: apt.patientName,
                                                    email: patientData.email || apt.patientEmail,
                                                    phone: patientData.phone || apt.patientPhone
                                                });
                                            }}
                                        >
                                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center font-black text-sm mr-4 transition-transform group-hover:scale-105 border border-indigo-100/50 dark:border-indigo-900/20 overflow-hidden">
                                                {apt.patientId?.profileImage ? (
                                                    <img src={apt.patientId.profileImage} alt={apt.patientName} className="w-full h-full object-cover" />
                                                ) : (
                                                    apt.patientName?.charAt(0).toUpperCase() || 'P'
                                                )}
                                            </div>
                                            <span className="text-sm font-black text-slate-800 dark:text-slate-100 group-hover:text-[#38b6ff] transition-colors">{apt.patientName}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div className="text-sm font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                            {apt.appointmentDate && !isNaN(new Date(apt.appointmentDate).getTime())
                                                ? new Date(apt.appointmentDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                                                : apt.preferredDate && !isNaN(new Date(apt.preferredDate).getTime())
                                                    ? new Date(apt.preferredDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                                                    : new Date(apt.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </div>
                                        <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1 opacity-80 decoration-[#38b6ff]/30">
                                            {apt.appointmentTime || apt.preferredTime || 'Time TBD'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${apt.status === 'confirmed' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/20' :
                                            apt.status === 'pending' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/20' :
                                                apt.status === 'completed' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/20' :
                                                    'bg-slate-50 dark:bg-slate-800 text-slate-400 border border-slate-100 dark:border-slate-700'
                                            }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full mr-2 ${apt.status === 'confirmed' ? 'bg-emerald-500' : apt.status === 'pending' ? 'bg-amber-500' : apt.status === 'completed' ? 'bg-blue-500' : 'bg-slate-400'}`}></div>
                                            {apt.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-black text-slate-700 dark:text-slate-300">PKR {apt.consultationFee?.toLocaleString()}</span>
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Professional Fee</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 whitespace-nowrap text-right relative">
                                        <div className="flex justify-end items-center gap-2">
                                            {/* PRIMARY INLINE ACTIONS */}
                                            {apt.status === 'pending' && (
                                                <button
                                                    onClick={() => handleAction(apt._id, 'confirmed')}
                                                    disabled={isLoading}
                                                    className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                                >
                                                    Accept
                                                </button>
                                            )}
                                            {apt.status === 'confirmed' && (
                                                <button
                                                    onClick={() => handleCompleteClick(apt)}
                                                    disabled={isLoading}
                                                    className="px-3 py-1.5 bg-[#38b6ff] text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:brightness-105 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                                >
                                                    Mark Done
                                                </button>
                                            )}

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setOpenMenuId(openMenuId === apt._id ? null : apt._id);
                                                }}
                                                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-400"
                                            >
                                                <MoreVertical className="w-5 h-5" />
                                            </button>
                                        </div>

                                        {openMenuId === apt._id && (
                                            <div className="absolute right-6 top-14 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[60] animate-in fade-in zoom-in duration-200">
                                                <p className="px-4 py-2 text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-50 dark:border-slate-800 mb-1">Row Actions</p>

                                                {/* 1. VIEW ACTION */}
                                                <button
                                                    onClick={() => {
                                                        const patientData = (typeof apt.patientId === 'object' && apt.patientId !== null) ? apt.patientId : {};
                                                        setSelectedPatient({
                                                            ...patientData,
                                                            name: apt.patientName,
                                                            email: patientData.email || apt.patientEmail,
                                                            phone: patientData.phone || apt.patientPhone
                                                        });
                                                    }}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-slate-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all uppercase tracking-widest"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    <span>View Profile</span>
                                                </button>

                                                {/* 2. CORE STATUS ACTIONS */}
                                                {apt.status === 'pending' && (
                                                    <button
                                                        onClick={() => handleAction(apt._id, 'rejected')}
                                                        disabled={isLoading}
                                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-red-500 hover:bg-red-50 transition-all uppercase tracking-widest disabled:opacity-50"
                                                    >
                                                        <X className="w-4 h-4" />
                                                        <span>Reject Request</span>
                                                    </button>
                                                )}

                                                {apt.status === 'confirmed' && (
                                                    <button
                                                        onClick={() => handleCancel(apt._id)}
                                                        disabled={isLoading}
                                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-red-400 hover:bg-red-50 transition-all uppercase tracking-widest disabled:opacity-50"
                                                    >
                                                        <XCircle className="w-4 h-4" />
                                                        <span>Cancel Meeting</span>
                                                    </button>
                                                )}

                                                {apt.status === 'completed' && (
                                                    <button
                                                        onClick={() => onViewPrescription && onViewPrescription(apt)}
                                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-blue-500 hover:bg-blue-50 transition-all uppercase tracking-widest"
                                                    >
                                                        <FileText className="w-4 h-4" />
                                                        <span>View Report</span>
                                                    </button>
                                                )}

                                                {apt.status === 'cancelled' && (
                                                    <div className="px-4 py-2.5 text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-3">
                                                        <CalendarClock className="w-4 h-4" />
                                                        <span>Archived</span>
                                                    </div>
                                                )}

                                                <div className="h-px bg-gray-50 dark:bg-slate-800 my-1 mx-2"></div>

                                                {/* 3. DELETE ACTION */}
                                                <button
                                                    onClick={() => handleDelete(apt._id)}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-black text-red-500 hover:bg-red-50 transition-all uppercase tracking-widest"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    <span>Delete Activity</span>
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <PatientDetailsModal
                isOpen={!!selectedPatient}
                onClose={() => setSelectedPatient(null)}
                patient={selectedPatient}
            />

            {showPrescriptionModal && activeAppointment && (
                <PrescriptionModal
                    isOpen={showPrescriptionModal}
                    onClose={() => {
                        setShowPrescriptionModal(false);
                        handleAction(activeAppointment._id, 'completed', { skipped: true });
                    }}
                    onConfirm={handlePrescriptionSubmit}
                    appointment={activeAppointment}
                    doctor={doctor}
                />
            )}
        </div>
    );
};

export default RecentAppointments;
