
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import { Search, Filter, Calendar, Clock, CheckCircle, XCircle, FileText } from 'lucide-react';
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
                                <td className="px-6 py-4 text-right">
                                    {apt.status === 'pending' && (
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'confirmed')}
                                                className="p-1 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
                                                title="Accept"
                                            >
                                                <CheckCircle className="w-5 h-5" />
                                            </button>
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'rejected')}
                                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                                title="Reject"
                                            >
                                                <XCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                    {apt.status === 'confirmed' && (
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                                className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition shadow-sm"
                                            >
                                                Mark Complete
                                            </button>
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'cancelled')}
                                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                                title="Cancel Appointment"
                                            >
                                                <XCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                    {apt.status === 'completed' && apt.prescription && (
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => setViewingPrescription(apt)}
                                                className="p-2 text-blue-600 dark:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
                                                title="View Medical Report"
                                            >
                                                <FileText className="w-5 h-5" />
                                            </button>
                                            <button
                                                onClick={() => downloadPrescription(doctor, apt, apt.prescription)}
                                                className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
                                                title="Download PDF"
                                            >
                                                <div className="w-5 h-5 border-2 border-current rounded-md flex items-center justify-center text-[10px] font-black">P</div>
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
