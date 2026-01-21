
import { Clock, CheckCircle, XCircle, MoreVertical } from 'lucide-react';

const RecentAppointments = ({ appointments }) => {
    if (!appointments || appointments.length === 0) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
                No recent appointments
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-black text-[#0f172a] tracking-tight">Recent <span className="text-[#38b6ff]">Appointments</span></h2>
                <button className="text-sm text-[#38b6ff] font-medium hover:text-blue-600">
                    View All
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="bg-[#0f172a]">
                            <th className="px-6 py-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Patient</th>
                            <th className="px-6 py-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Date & Time</th>
                            <th className="px-6 py-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Fee</th>
                            <th className="px-6 py-4 text-right text-[10px] font-black text-white uppercase tracking-widest">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {appointments.map((apt, index) => (
                            <tr key={index} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <div className="w-8 h-8 rounded-full bg-[#38b6ff]/10 text-[#38b6ff] flex items-center justify-center font-black text-xs mr-3">
                                            {apt.patientName?.charAt(0) || 'P'}
                                        </div>
                                        <span className="text-sm font-bold text-gray-900">{apt.patientName}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-bold text-gray-900">
                                        {new Date(apt.appointmentDate).toLocaleDateString()}
                                    </div>
                                    <div className="text-xs text-gray-400 font-medium">{apt.appointmentTime}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${apt.status === 'confirmed' ? 'bg-[#7ed957]/10 text-[#7ed957] border border-[#7ed957]/20' :
                                        apt.status === 'pending' ? 'bg-[#38b6ff]/10 text-[#38b6ff] border border-[#38b6ff]/20' :
                                            apt.status === 'completed' ? 'bg-[#38b6ff]/10 text-[#38b6ff] border border-[#38b6ff]/20' :
                                                'bg-red-50 text-red-600 border border-red-100'
                                        }`}>
                                        {apt.status === 'confirmed' && <CheckCircle className="w-3 h-3 mr-1" />}
                                        {apt.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                        <span className="capitalize">{apt.status}</span>
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    PKR {apt.consultationFee}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button className="text-gray-400 hover:text-gray-600">
                                        <MoreVertical className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default RecentAppointments;
