
import { Clock, CheckCircle, XCircle, Check, X, Trash2, FileText, User } from 'lucide-react';
import { useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import PatientDetailsModal from './PatientDetailsModal';

const RecentAppointments = ({ appointments, onRefresh, onViewPrescription }) => {
    const [loading, setLoading] = useState({});
    const [selectedPatient, setSelectedPatient] = useState(null);

    if (!appointments || appointments.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-8 text-center text-gray-500 transition-colors duration-300">
                No recent appointments
            </div>
        );
    }

    const handleAction = async (appointmentId, action, reason = '') => {
        setLoading(prev => ({ ...prev, [appointmentId]: true }));

        try {
            const result = await api(`/api/doctor/appointments/${appointmentId}/status`, {
                method: 'PUT',
                body: JSON.stringify({
                    status: action,
                    cancellationReason: reason
                })
            });

            if (result.success) {
                toast.success(
                    action === 'confirmed' ? 'Appointment confirmed!' :
                        action === 'completed' ? 'Appointment marked as completed!' :
                            action === 'rejected' ? 'Appointment rejected' :
                                'Appointment cancelled'
                );

                // Refresh the appointments list
                if (onRefresh) onRefresh();
            }
        } catch (error) {
            toast.error('Failed to update appointment');
            console.error('Action error:', error);
        } finally {
            setLoading(prev => ({ ...prev, [appointmentId]: false }));
        }
    };

    const handleCancel = (appointmentId) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <p className="font-semibold text-gray-800">
                    Cancel this appointment?
                </p>
                <p className="text-sm text-gray-600">
                    Patient didn't show up on the scheduled day?
                </p>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        No, Keep It
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            handleAction(appointmentId, 'cancelled', 'Patient did not show up');
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors"
                    >
                        Yes, Cancel
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
        });
    };

    const isAppointmentDay = (appointmentDate) => {
        const today = new Date();
        const aptDate = new Date(appointmentDate);
        return today.toDateString() === aptDate.toDateString();
    };

    const isAfterAppointmentDay = (appointmentDate) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const aptDate = new Date(appointmentDate);
        aptDate.setHours(0, 0, 0, 0);
        return today > aptDate;
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors duration-300">
            <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">Recent <span className="text-[#38b6ff]">Appointments</span></h2>
                <button className="text-sm text-[#38b6ff] font-medium hover:text-blue-600">
                    View All
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800/50">
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Patient</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Date & Time</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Fee</th>
                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {appointments.map((apt) => {
                            const isToday = isAppointmentDay(apt.appointmentDate);
                            const isPastDay = isAfterAppointmentDay(apt.appointmentDate);
                            const isLoading = loading[apt._id];

                            return (
                                <tr key={apt._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div
                                            className="flex items-center cursor-pointer group"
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
                                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-[#38b6ff] flex items-center justify-center font-bold text-xs mr-3 group-hover:bg-blue-200 dark:group-hover:bg-[#38b6ff]/20 transition-colors overflow-hidden border border-slate-200 dark:border-slate-700">
                                                {apt.patientId?.profileImage ? (
                                                    <img src={apt.patientId.profileImage} alt={apt.patientName} className="w-full h-full object-cover" />
                                                ) : (
                                                    apt.patientName?.charAt(0).toUpperCase() || 'P'
                                                )}
                                            </div>
                                            <span className="text-sm font-semibold text-gray-900 dark:text-slate-200 group-hover:text-[#38b6ff] transition-colors">{apt.patientName}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-black text-gray-900 dark:text-slate-200 tracking-tight">
                                            {apt.appointmentDate && !isNaN(new Date(apt.appointmentDate).getTime())
                                                ? new Date(apt.appointmentDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                                                : apt.preferredDate && !isNaN(new Date(apt.preferredDate).getTime())
                                                    ? new Date(apt.preferredDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                                                    : new Date(apt.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </div>
                                        <div className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                                            {apt.appointmentTime || apt.preferredTime || 'TBD'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${apt.status === 'confirmed' ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400' :
                                            apt.status === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-400' :
                                                apt.status === 'completed' ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400' :
                                                    'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                            }`}>
                                            {apt.status === 'confirmed' && <CheckCircle className="w-3 h-3 mr-1" />}
                                            {apt.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                            <span className="capitalize">{apt.status}</span>
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-700 dark:text-slate-300">
                                        PKR {apt.consultationFee?.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <div className="flex justify-end gap-2">
                                            {/* Pending: Show Accept/Reject */}
                                            {apt.status === 'pending' && (
                                                <>
                                                    <button
                                                        onClick={() => handleAction(apt._id, 'confirmed')}
                                                        disabled={isLoading}
                                                        className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Accept"
                                                    >
                                                        <Check className="w-4 h-4" strokeWidth={2.5} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleAction(apt._id, 'rejected', 'Rejected by doctor')}
                                                        disabled={isLoading}
                                                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Reject"
                                                    >
                                                        <X className="w-4 h-4" strokeWidth={2.5} />
                                                    </button>
                                                </>
                                            )}

                                            {/* Confirmed: Show Mark Complete OR Cancel (now always available for emergencies) */}
                                            {apt.status === 'confirmed' && (
                                                <>
                                                    {isToday && (
                                                        <button
                                                            onClick={() => handleAction(apt._id, 'completed')}
                                                            disabled={isLoading}
                                                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                                                            title="Mark as completed"
                                                        >
                                                            Complete
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleCancel(apt._id)}
                                                        disabled={isLoading}
                                                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                                                        title={isPastDay ? "Cancel (patient didn't show)" : "Cancel Appointment"}
                                                    >
                                                        <XCircle className="w-4 h-4" strokeWidth={2.5} />
                                                    </button>
                                                </>
                                            )}

                                            {apt.status === 'completed' && (
                                                <button
                                                    onClick={() => onViewPrescription && onViewPrescription(apt)}
                                                    className="p-1.5 text-blue-600 dark:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                                    title="View Medical Report"
                                                >
                                                    <FileText className="w-4 h-4" strokeWidth={2.5} />
                                                </button>
                                            )}
                                            {(apt.status === 'cancelled') && (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </div>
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
        </div>
    );
};

export default RecentAppointments;
