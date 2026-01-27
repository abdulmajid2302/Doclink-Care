
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import { Search, Filter, Calendar, Clock, CheckCircle, XCircle, FileText } from 'lucide-react';
import PrescriptionModal from '../../components/doctor/PrescriptionModal';
import PrescriptionView from '../../components/doctor/PrescriptionView';
import { downloadPrescription } from '../../utils/prescriptionPDF';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DoctorAppointments = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [viewingPrescription, setViewingPrescription] = useState(null);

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
                const updatedList = appointments.map(apt =>
                    apt._id === id ? { ...apt, status: status === 'rejected' ? 'cancelled' : status, prescription: prescription || apt.prescription } : apt
                );
                setAppointments(updatedList);

                if (status === 'completed' && prescription) {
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

    if (loading) return <div>Loading...</div>;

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
                navigate('/role-selection');
            }}
        >
            <div className="mb-6 flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
                    <p className="text-gray-500">Manage your patient appointments</p>
                </div>
                <div className="flex gap-2">
                    {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${filter === status
                                ? 'bg-[#38b6ff] text-white'
                                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Patient</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Date & Time</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Reason/Notes</th>
                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {appointments.map((apt) => (
                            <tr key={apt._id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-3">
                                            {apt.patientName.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-gray-900">{apt.patientName}</div>
                                            <div className="text-xs text-gray-500">{apt.patientPhone}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-900">
                                        {new Date(apt.appointmentDate || apt.createdAt).toLocaleDateString()}
                                    </div>
                                    <div className="text-xs text-gray-500">{apt.appointmentTime || 'Time unset'}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest
                                        ${apt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                            apt.status === 'pending' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                                apt.status === 'completed' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                                                    'bg-slate-50 text-slate-500 border border-slate-100'}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full mr-2 ${apt.status === 'confirmed' ? 'bg-emerald-500' :
                                            apt.status === 'pending' ? 'bg-amber-500' :
                                                apt.status === 'completed' ? 'bg-blue-500' :
                                                    'bg-slate-400'}`}></div>
                                        {apt.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500 truncate max-w-xs">
                                    {apt.notes || '-'}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    {apt.status === 'pending' && (
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'confirmed')}
                                                className="p-1 text-green-600 hover:bg-green-50 rounded"
                                                title="Accept"
                                            >
                                                <CheckCircle className="w-5 h-5" />
                                            </button>
                                            <button
                                                onClick={() => handleStatusUpdate(apt._id, 'rejected')}
                                                className="p-1 text-red-600 hover:bg-red-50 rounded"
                                                title="Reject"
                                            >
                                                <XCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                    {apt.status === 'confirmed' && (
                                        <button
                                            onClick={() => handleStatusUpdate(apt._id, 'completed')}
                                            className="ml-auto px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition shadow-sm"
                                        >
                                            Mark Complete
                                        </button>
                                    )}
                                    {apt.status === 'completed' && apt.prescription && (
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => setViewingPrescription(apt)}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                                                title="View Medical Report"
                                            >
                                                <FileText className="w-5 h-5" />
                                            </button>
                                            <button
                                                onClick={() => downloadPrescription(doctor, apt, apt.prescription)}
                                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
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
        </DoctorDashboardLayout>
    );
};

export default DoctorAppointments;
