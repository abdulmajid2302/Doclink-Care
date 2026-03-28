import React, { useState } from 'react';
import { Calendar, Clock, CheckCircle, FileText, XCircle, AlertCircle, Trash2 } from 'lucide-react';
import { AppointmentCardSkeleton } from '../SkeletonLoaders';
import PrescriptionView from '../../doctor/PrescriptionView';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

const MyAppointments = ({ appointments, loading, onSwitchToDoctors, onRefresh, onViewProfile }) => {
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const [cancellingId, setCancellingId] = useState(null);

    const handleCancel = async (appointmentId) => {
        setCancellingId(appointmentId);
        try {
            const result = await api(`/api/patient/appointments/${appointmentId}/cancel`, {
                method: 'PUT',
                body: JSON.stringify({ cancellationReason: 'Cancelled by patient' })
            });

            if (result.success) {
                toast.success('Appointment cancelled successfully', { duration: 2000 });
                if (onRefresh) onRefresh();
            } else {
                toast.error(result.message || 'Failed to cancel appointment');
            }
        } catch (error) {
            toast.error('Network error during cancellation');
        } finally {
            setCancellingId(null);
        }
    };

    const handleDelete = async (appointmentId) => {
        try {
            const result = await api(`/api/patient/appointments/${appointmentId}`, {
                method: 'DELETE'
            });

            if (result.success) {
                toast.success('Record removed from history', { duration: 2000 });
                if (onRefresh) onRefresh();
            } else {
                toast.error(result.message || 'Failed to remove record');
            }
        } catch (error) {
            toast.error('Network error during deletion');
        }
    };

    const confirmDelete = (appId) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <div className="flex items-center gap-2 text-red-500">
                    <Trash2 className="w-5 h-5" />
                    <p className="font-black uppercase tracking-widest text-xs">Remove from History?</p>
                </div>
                <p className="text-xs text-slate-500 font-medium font-semibold tracking-tight">This will permanently delete this record from your history.</p>
                <div className="flex gap-2 justify-end">
                    <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-100 rounded-lg transition-all">Keep Record</button>
                    <button onClick={() => { toast.dismiss(t.id); handleDelete(appId); }} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest bg-red-600 text-white hover:bg-red-700 rounded-lg shadow-lg shadow-red-500/30 transition-all">Delete</button>
                </div>
            </div>
        ), { duration: 4000 });
    };

    const confirmCancel = (appId) => {
        toast((t) => (
            <div className="flex flex-col gap-3 p-1">
                <div className="flex items-center gap-2 text-red-500">
                    <AlertCircle className="w-5 h-5 font-black uppercase" />
                    <p className="font-black uppercase tracking-widest text-xs">Confirm Cancellation?</p>
                </div>
                <p className="text-xs text-slate-500 font-medium">This action notifies the doctor and releases your slot.</p>
                <div className="flex gap-2 justify-end">
                    <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-100 rounded-lg transition-all">Keep Slot</button>
                    <button onClick={() => { toast.dismiss(t.id); handleCancel(appId); }} className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest bg-red-500 text-white hover:bg-red-600 rounded-lg shadow-lg shadow-red-500/30 transition-all">Cancel Now</button>
                </div>
            </div>
        ), { duration: 2500, position: 'top-center' });
    };

    return (
        <>
            <div className="space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="text-center space-y-4 mb-8">
                    <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">My <span className="text-[#38b6ff] dark:text-[#5cc4ff]">Appointments</span></h2>
                    <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">View your history and medical reports.</p>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                        {Array(6).fill(0).map((_, i) => <AppointmentCardSkeleton key={i} />)}
                    </div>
                ) : appointments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                        {appointments.map(app => (
                            <div key={app._id} className="group bg-white dark:bg-slate-950 rounded-[1.5rem] md:rounded-[2rem] border border-slate-100 dark:border-slate-800/50 shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col">
                                {/* Card Header with Status */}
                                <div className="p-6 pb-0 flex justify-between items-start">
                                    <div className="space-y-1">
                                        <h3
                                            onClick={() => onViewProfile && onViewProfile(app.doctorId)}
                                            className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight group-hover:text-blue-600 transition-colors uppercase cursor-pointer hover:underline decoration-[#38b6ff] decoration-4 items-center gap-2"
                                        >
                                            Dr. {app.doctorName}
                                        </h3>
                                        <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-lg">
                                            <span className="text-blue-500 font-black text-[10px] tracking-widest uppercase">
                                                {app.specialization}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {(app.status === 'completed' || app.status === 'cancelled') && (
                                            <button
                                                onClick={() => confirmDelete(app._id)}
                                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                                                title="Delete from history"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                        <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ring-1 ring-inset ${app.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 ring-emerald-200' :
                                            app.status === 'completed' ? 'bg-blue-50 text-blue-600 ring-blue-200' :
                                                app.status === 'cancelled' ? 'bg-red-50 text-red-600 ring-red-200' : 'bg-yellow-50 text-yellow-600 ring-yellow-200'
                                            }`}>
                                            {app.status}
                                        </div>
                                    </div>
                                </div>

                                {/* Card Content */}
                                <div className="p-6 space-y-4 flex-1">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center text-blue-500 shadow-sm">
                                                <Calendar className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Date</p>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                                    {app.appointmentDate ? new Date(app.appointmentDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) :
                                                        app.preferredDate ? new Date(app.preferredDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Pending'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center text-indigo-500 shadow-sm">
                                                <Clock className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Time</p>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{app.appointmentTime || app.preferredTime || 'Pending'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {app.status === 'completed' && app.prescription ? (
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                                <CheckCircle className="w-4 h-4" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">Medical Report Ready</span>
                                            </div>
                                            <button
                                                onClick={() => setViewingPrescription(app)}
                                                className="w-full py-4.5 bg-[#38b6ff] hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl md:shadow-2xl transform hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-3"
                                            >
                                                <FileText className="w-4 h-4" />
                                                View Full Report
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl">
                                                <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse" />
                                                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                                    {app.status === 'cancelled' ? 'Session Terminated' : 'Awaiting Physician Input'}
                                                </span>
                                            </div>
                                            {(app.status === 'pending' || app.status === 'confirmed') && (
                                                <button
                                                    onClick={() => confirmCancel(app._id)}
                                                    disabled={cancellingId === app._id}
                                                    className="w-full py-3.5 border border-red-500/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                                >
                                                    <XCircle className="w-3.5 h-3.5" />
                                                    Cancel Appointment
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Card Decoration */}
                                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-colors" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <p className="text-xl font-bold text-slate-400 dark:text-slate-500 mb-6">You haven't booked any appointments yet.</p>
                        <button
                            onClick={onSwitchToDoctors}
                            className="px-8 py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest shadow-lg hover:bg-blue-600 transition-all"
                        >
                            Find a Doctor Now
                        </button>
                    </div>
                )}
            </div>

            {
                viewingPrescription && (
                    <PrescriptionView
                        isOpen={!!viewingPrescription}
                        onClose={() => setViewingPrescription(null)}
                        appointment={viewingPrescription}
                        doctor={viewingPrescription.doctorId}
                    />
                )
            }
        </>
    );
};

export default MyAppointments;
