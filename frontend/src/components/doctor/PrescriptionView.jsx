
import React, { useRef } from 'react';
import { X, Printer, FileText, Calendar, User, Phone, Mail, Droplet, Hash } from 'lucide-react';

const PrescriptionView = ({ isOpen, onClose, appointment, doctor }) => {
    const printRef = useRef();

    if (!isOpen || !appointment) return null;

    const { prescription, patientName, patientEmail, patientPhone, appointmentDate, appointmentTime } = appointment;
    const patientData = (appointment.patientId && typeof appointment.patientId === 'object') ? appointment.patientId : (appointment.patientData || {});

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a]/80 backdrop-blur-xl flex items-center justify-center z-[99999] p-2 md:p-4 lg:p-8 print:p-0 print:bg-white print:static print:inset-auto transition-colors duration-300">
            <div className="bg-white dark:bg-slate-900 rounded-3xl md:rounded-[2.5rem] shadow-2xl max-w-4xl w-full max-h-[95vh] md:max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-slate-800 print:shadow-none print:max-h-full print:rounded-none print:overflow-visible transition-colors duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 md:px-10 py-4 md:py-6 flex items-center justify-between text-white print:hidden flex-shrink-0">
                    <div className="flex items-center gap-2 md:gap-3">
                        <div className="p-1.5 md:p-2 bg-white/20 rounded-lg md:rounded-xl">
                            <FileText className="w-5 h-5 md:w-6 md:h-6 text-white" />
                        </div>
                        <h2 className="text-base md:text-xl font-black uppercase tracking-tight truncate">Prescription</h2>
                    </div>
                    <div className="flex items-center gap-2 md:gap-4">
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-3 md:px-5 py-2 bg-white/20 hover:bg-white/30 rounded-lg md:rounded-xl transition-all font-bold text-[10px] md:text-sm"
                        >
                            <Printer className="w-3.5 h-3.5 md:w-4 md:h-4" />
                            <span className="hidden xs:inline">Print / Save</span>
                            <span className="xs:hidden">PDF</span>
                        </button>
                        <button onClick={onClose} className="p-1.5 md:p-2 hover:bg-white/20 rounded-lg md:rounded-xl transition-all">
                            <X className="w-5 h-5 md:w-6 md:h-6" />
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div ref={printRef} className="flex-1 overflow-y-auto p-4 md:p-12 print:overflow-visible print:p-8 custom-scrollbar print-area">
                    {/* Clinic/Doctor Letterhead */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-4 border-[#38b6ff] pb-6 md:pb-8 mb-6 md:mb-10 gap-6">
                        <div>
                            <h1 className="text-2xl md:text-4xl font-black text-[#0f172a] dark:text-slate-100 uppercase tracking-tighter">DR. {doctor?.name || appointment.doctorName}</h1>
                            <p className="text-[#38b6ff] font-black uppercase tracking-widest text-xs md:text-sm mt-1">{doctor?.specialization || appointment.specialization}</p>
                            <div className="mt-4 space-y-1 text-slate-800 dark:text-slate-200 font-bold text-xs md:text-sm">
                                <p className="flex items-center gap-2 transition-colors"><Phone className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#38b6ff]" /> {doctor?.phone || appointment.doctorPhone || 'N/A'}</p>
                                <p className="flex items-center gap-2 transition-colors"><Mail className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#38b6ff]" /> {doctor?.email || appointment.doctorEmail || 'N/A'}</p>
                                <p className="flex items-center gap-2">{doctor?.hospital || doctor?.clinicName || appointment.doctorClinic || appointment.clinicName}</p>
                            </div>
                        </div>
                        <div className="text-left md:text-right w-full md:w-auto">
                            <div className="inline-block p-3 md:p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-3xl border-2 border-[#38b6ff]/10">
                                <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-300 uppercase tracking-widest mb-1">Prescription Date</p>
                                <p className="text-sm md:text-lg font-black text-[#0f172a] dark:text-slate-100">
                                    {(() => {
                                        const dateToUse = prescription?.prescribedAt || appointmentDate || appointment.preferredDate || appointment.createdAt;
                                        return dateToUse ? new Date(dateToUse).toLocaleDateString('en-US', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric'
                                        }) : 'N/A';
                                    })()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Patient Information Grid */}
                    <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12 bg-slate-50 dark:bg-slate-800/50 p-4 md:p-8 rounded-2xl md:rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 transition-colors">
                        <div className="space-y-1">
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">Patient Name</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white truncate">{patientName}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">Contact</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white">{patientPhone || 'N/A'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">Gender / Age</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white">
                                {patientData.gender || 'N/A'} {patientData.dateOfBirth ? `/ ${new Date().getFullYear() - new Date(patientData.dateOfBirth).getFullYear()}y` : ''}
                            </p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">Blood Group</p>
                            <p className="flex items-center gap-2 text-sm md:text-base font-black text-slate-800 dark:text-white">
                                <Droplet className="w-3 md:w-4 h-3 md:h-4 text-red-500" />
                                {patientData.bloodGroup || 'N/A'}
                            </p>
                        </div>
                    </div>

                    {/* Rx Content */}
                    <div className="space-y-8 md:space-y-12">
                        {/* Symptoms & Diagnosis */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                            <div>
                                <h3 className="text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2">
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Symptoms Reported
                                </h3>
                                <p className="text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 md:p-6 rounded-xl md:rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors">
                                    {prescription?.symptoms || 'No symptoms recorded.'}
                                </p>
                            </div>
                            <div>
                                <h3 className="text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2">
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Clinical Diagnosis
                                </h3>
                                <p className="text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 md:p-6 rounded-xl md:rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors">
                                    {prescription?.diagnosis || 'No diagnosis recorded.'}
                                </p>
                            </div>
                        </div>

                        {/* Medications */}
                        <div>
                            <h3 className="text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-4 md:mb-6 flex items-center gap-2">
                                <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                Prescribed Medications (Rx)
                            </h3>
                            <div className="overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                                <div className="min-w-[600px] md:min-w-0 rounded-2xl md:rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm transition-colors overflow-hidden">
                                    <table className="w-full text-left">
                                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b-2 border-slate-100 dark:border-slate-800">
                                            <tr>
                                                <th className="px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Medicine</th>
                                                <th className="px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Dosage</th>
                                                <th className="px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Timing</th>
                                                <th className="px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Duration</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                            {prescription?.medicines && prescription.medicines.length > 0 ? (
                                                prescription.medicines.map((med, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-xs md:text-sm">
                                                        <td className="px-4 md:px-6 py-3 md:py-4 font-black text-slate-900 dark:text-slate-100">{med.name}</td>
                                                        <td className="px-4 md:px-6 py-3 md:py-4 font-black text-slate-800 dark:text-slate-200">{med.dosage}</td>
                                                        <td className="px-4 md:px-6 py-3 md:py-4">
                                                            <span className="px-2 md:px-3 py-0.5 md:py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded md:rounded-lg text-[10px] md:text-xs font-black uppercase transition-colors whitespace-nowrap">
                                                                {med.timing}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 md:px-6 py-3 md:py-4 font-black text-slate-800 dark:text-slate-200">{med.duration}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="4" className="px-6 py-8 text-center text-slate-900 font-black italic">No medications prescribed.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Additional Notes */}
                        {prescription?.additionalNotes && (
                            <div>
                                <h3 className="text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2">
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Advice & Instructions
                                </h3>
                                <p className="text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-blue-50/30 dark:bg-blue-900/10 p-5 md:p-8 rounded-2xl md:rounded-[2rem] border-2 border-blue-100 dark:border-blue-900/30 italic transition-colors">
                                    "{prescription.additionalNotes}"
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer / Signature */}
                    <div className="mt-12 md:mt-20 flex flex-col md:flex-row justify-between items-center md:items-end border-t-2 border-slate-100 dark:border-slate-800 pt-8 md:pt-10 transition-colors gap-8 text-center md:text-left">
                        <div className="text-[9px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 max-w-xs uppercase tracking-tight">
                            This is a digitally generated clinical report from DocLink.
                            Verified and secure.
                        </div>
                        <div className="text-center w-full md:w-auto">
                            <div className="w-32 md:w-40 h-1 bg-[#0f172a] dark:bg-slate-700 mb-3 md:mb-4 mx-auto rounded-full"></div>
                            <p className="text-xs md:text-sm font-black text-[#0f172a] dark:text-slate-200 uppercase">Dr. {doctor?.name || appointment.doctorName}</p>
                            <p className="text-[8px] md:text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">{doctor?.specialization || appointment.specialization}</p>
                        </div>
                    </div>
                </div>
            </div>


            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    body * { visibility: hidden; }
                    .print-area, .print-area * { visibility: visible; }
                    .print-area { position: absolute; left: 0; top: 0; width: 100%; }
                    @page { margin: 20mm; }
                }
            `}} />
        </div>
    );
};

export default PrescriptionView;
