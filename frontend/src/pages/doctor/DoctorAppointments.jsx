import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    Search, Filter, Calendar, Clock, CheckCircle, XCircle,
    FileText, Eye, Trash2, MoreVertical, RotateCcw,
    Download, CalendarClock
} from 'lucide-react';
import PrescriptionModal from '../../components/doctor/PrescriptionModal';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import { downloadPrescription } from '../../utils/prescriptionPDF';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { TableSkeleton } from '../../components/patient/SkeletonLoaders';
import PatientDetailsModal from '../../components/doctor/PatientDetailsModal';

const DoctorAppointments = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);


    // Get filter from URL query parameter or default to 'all'
    const queryParams = new URLSearchParams(location.search);
    const initialFilter = queryParams.get('filter') || 'all';
    const [filter, setFilter] = useState(initialFilter);
    const [doctor, setDoctor] = useState(null);

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const doctorData = localStorage.getItem('doctorData');
                if (!doctorData) {
                    navigate('/doctor/login');
                    return;
                }
                setDoctor(JSON.parse(doctorData));

                const result = await api(`/api/doctor/appointments?status=${filter}`);

                if (result.success) {
                    setAppointments(result.data);
                }
            } catch (error) {
                console.error('Failed to fetch appointments:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAppointments();

        const handleClickOutside = () => setOpenMenuId(null);
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [filter, navigate]);

    const handleStatusUpdate = async (id, status, prescription = null) => {
        if (status === 'completed' && !prescription) {
            const apt = appointments.find(a => a._id === id);
            setSelectedAppointment(apt);
            setShowPrescriptionModal(true);
            return;
        }

        try {
            const result = await api(`/api/doctor/appointments/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status, prescription })
            });

            if (result.success) {
                // Refresh list
                const updatedList = appointments.map(apt => {
                    if (apt._id === id) {
                        const newPrescription = (prescription && !prescription.skipped) ? prescription : apt.prescription;
                        return { ...apt, status: status === 'rejected' ? 'cancelled' : status, prescription: newPrescription };
                    }
                    return apt;
                });
                setAppointments(updatedList);

                if (status === 'completed' && prescription && !prescription.skipped) {
                    toast.success('Prescription sent and appointment completed!');
                    downloadPrescription(doctor, selectedAppointment, prescription);
                } else {
                    toast.success(`Appointment ${status}`);
                }
            }
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Failed to update appointment');
        }
    };

    const handlePrescriptionSubmit = async (prescriptionData) => {
        await handleStatusUpdate(selectedAppointment._id, 'completed', prescriptionData);
        setShowPrescriptionModal(false);
    };

    const handleDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-4 p-1">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                        <Trash2 className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">Delete Record?</p>
                        <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">This action is permanent</p>
                    </div>
                </div>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-4 py-2 text-[10px] font-black text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 uppercase tracking-widest transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                const result = await api(`/api/doctor/appointments/${id}`, {
                                    method: 'DELETE'
                                });

                                if (result.success) {
                                    toast.success('Record removed successfully', {
                                        icon: '🗑️',
                                        style: { borderRadius: '1rem', fontWeight: 'bold' }
                                    });
                                    setAppointments(prev => prev.filter(apt => apt._id !== id));
                                }
                            } catch (error) {
                                console.error('Failed to delete appointment:', error);
                                toast.error('Failed to remove record');
                            }
                        }}
                        className="px-5 py-2.5 text-[10px] font-black bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all shadow-xl shadow-red-200 dark:shadow-red-900/20 uppercase tracking-widest"
                    >
                        Confirm Delete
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
                background: '#fff',
                border: '1px solid #f1f5f9'
            }
        });
    };

    if (loading) return (
        <DoctorDashboardLayout
            activePage="appointments"
            onNavigate={() => { }}
            doctor={doctor || { name: '...' }}
            onLogout={() => { }}
        >
            <div className="mb-6">
                <div className="h-8 w-48 bg-gray-200 dark:bg-slate-800 rounded animate-pulse mb-2"></div>
                <div className="h-4 w-64 bg-gray-100 dark:bg-slate-800/50 rounded animate-pulse"></div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-slate-800 transition-colors duration-300">
                <TableSkeleton rows={8} cols={5} />
            </div>
        </DoctorDashboardLayout>
    );

    return (
        <DoctorDashboardLayout
            activePage="appointments"
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'patients') navigate('/doctor/patients');
                else if (page === 'profile') navigate('/doctor/profile');
                else if (page === 'settings') navigate('/doctor/settings');
            }}
            doctor={doctor}
            onLogout={() => {
                localStorage.removeItem('doctorData');
                localStorage.removeItem('token');
                navigate('/role-selection');
            }}
        >
            <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight transition-colors duration-300 transition-all">Appointments</h1>
                    <p className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-1">Management Portal</p>
                </div>
                <div className="flex bg-gray-100 dark:bg-slate-800/50 p-1 rounded-2xl overflow-x-auto no-scrollbar shadow-inner">
                    {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${filter === status
                                ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-x-auto no-scrollbar transition-colors duration-300">
                <table className="w-full min-w-[800px]">
                    <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Patient</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Date & Time</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Status</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Reason/Notes</th>
                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {appointments.map((apt) => (
                            <tr key={apt._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors duration-200">
                                <td className="px-6 py-4">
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
                                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-[#38b6ff] flex items-center justify-center font-bold mr-3 group-hover:bg-blue-200 dark:group-hover:bg-[#38b6ff]/20 transition-colors overflow-hidden border border-slate-200 dark:border-slate-700">
                                            {apt.patientId?.profileImage ? (
                                                <img src={apt.patientId.profileImage} alt={apt.patientName} className="w-full h-full object-cover" />
                                            ) : (
                                                apt.patientName.charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-gray-900 dark:text-slate-200 group-hover:text-[#38b6ff] transition-colors">{apt.patientName}</div>
                                            <div className="text-xs text-gray-500 dark:text-slate-400 group-hover:text-[#38b6ff]/70 transition-colors">{apt.patientPhone || (apt.patientId?.phone) || ''}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-900 dark:text-slate-200">
                                        {new Date(apt.appointmentDate || apt.preferredDate || apt.createdAt).toLocaleDateString()}
                                    </div>
                                    <div className="text-xs text-gray-500 dark:text-slate-400">{apt.appointmentTime || apt.preferredTime || 'Time unset'}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest
                                        ${apt.status === 'confirmed' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30' :
                                            apt.status === 'pending' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30' :
                                                apt.status === 'completed' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30' :
                                                    'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700'}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full mr-2 ${apt.status === 'confirmed' ? 'bg-emerald-500' :
                                            apt.status === 'pending' ? 'bg-amber-500' :
                                                apt.status === 'completed' ? 'bg-blue-500' :
                                                    'bg-slate-400'}`}></div>
                                        {apt.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-400 truncate max-w-xs">
                                    {apt.notes || '-'}
                                </td>
                                <td className="px-6 py-4 text-right relative">
                                    <div className="flex justify-end items-center gap-2">
                                        {/* PRIMARY INLINE ACTIONS */}
                                        {apt.status === 'pending' && (
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'confirmed')}
                                                className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-md active:scale-95 whitespace-nowrap"
                                            >
                                                Accept Request
                                            </button>
                                        )}
                                        {apt.status === 'confirmed' && (
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                                className="px-4 py-2 bg-[#38b6ff] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-md active:scale-95 whitespace-nowrap"
                                            >
                                                Mark Complete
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
                                        <div className="absolute right-6 top-12 w-48 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-2 z-[60] animate-in fade-in zoom-in duration-200">
                                            <p className="px-4 py-2 text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-50 dark:border-slate-800 mb-1">Actions</p>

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
                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-[#38b6ff]/10 hover:text-[#38b6ff] transition-all"
                                            >
                                                <Eye className="w-4 h-4" />
                                                <span>View Details</span>
                                            </button>

                                            {/* 2. STATUS ACTIONS */}
                                            {apt.status === 'pending' && (
                                                <button
                                                    onClick={() => handleStatusUpdate(apt._id, 'rejected')}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 transition-all font-bold"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                    <span>Reject Request</span>
                                                </button>
                                            )}

                                            {apt.status === 'confirmed' && (
                                                <button
                                                    onClick={() => handleStatusUpdate(apt._id, 'cancelled')}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-400 hover:bg-red-50 transition-all font-bold"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                    <span>Cancel Meeting</span>
                                                </button>
                                            )}

                                            {apt.status === 'completed' && apt.prescription && (
                                                <>
                                                    <button
                                                        onClick={() => setViewingPrescription(apt)}
                                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-blue-500 hover:bg-blue-50 transition-all"
                                                    >
                                                        <FileText className="w-4 h-4" />
                                                        <span>View Report</span>
                                                    </button>
                                                    <button
                                                        onClick={() => downloadPrescription(doctor, apt, apt.prescription)}
                                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-gray-50 transition-all"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                        <span>Download PDF</span>
                                                    </button>
                                                </>
                                            )}

                                            {apt.status === 'cancelled' && (
                                                <div className="px-4 py-2.5 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-3 italic">
                                                    <CalendarClock className="w-4 h-4" />
                                                    <span>Archived</span>
                                                </div>
                                            )}

                                            <div className="h-px bg-gray-50 dark:bg-slate-800 my-1 mx-2"></div>

                                            {/* 3. DELETE ACTION */}
                                            <button
                                                onClick={() => handleDelete(apt._id)}
                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 transition-all"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                                <span>Delete Permanently</span>
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showPrescriptionModal && selectedAppointment && (
                <PrescriptionModal
                    isOpen={showPrescriptionModal}
                    onClose={() => {
                        setShowPrescriptionModal(false);
                        // If they close, we still mark as complete but without prescription
                        handleStatusUpdate(selectedAppointment._id, 'completed', { skipped: true });
                    }}
                    onConfirm={handlePrescriptionSubmit}
                    appointment={selectedAppointment}
                    doctor={doctor}
                />
            )}

            {viewingPrescription && (
                <PrescriptionView
                    isOpen={!!viewingPrescription}
                    onClose={() => setViewingPrescription(null)}
                    appointment={viewingPrescription}
                    doctor={doctor}
                />
            )}

            <PatientDetailsModal
                isOpen={!!selectedPatient}
                onClose={() => setSelectedPatient(null)}
                patient={selectedPatient}
            />
        </DoctorDashboardLayout>
    );
};

export default DoctorAppointments;
