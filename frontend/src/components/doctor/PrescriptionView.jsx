
import React, { useRef } from 'react';
import { X, Printer, FileText, Calendar, User, Phone, Mail, Droplet, Hash } from 'lucide-react';

const PrescriptionView = ({ isOpen, onClose, appointment, doctor }) => {
    const printRef = useRef();

    if (!isOpen || !appointment) return null;

    const { prescription, patientName, patientEmail, patientPhone, appointmentDate, appointmentTime } = appointment;
    const patientData = appointment.patientData || {}; // Additional patient data if available

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a]/80 backdrop-blur-xl flex items-center justify-center z-[99999] p-4 lg:p-8 print:p-0 print:bg-white print:static print:inset-auto transition-colors duration-300">
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-slate-800 print:shadow-none print:max-h-full print:rounded-none print:overflow-visible transition-colors duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-10 py-6 flex items-center justify-between text-white print:hidden">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-xl">
                            <FileText className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight">Prescription Details</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-5 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-all font-bold text-sm"
                        >
                            <Printer className="w-4 h-4" />
                            Print / Save PDF
                        </button>
                        <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-all">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div ref={printRef} className="flex-1 overflow-y-auto p-12 print:overflow-visible print:p-8 custom-scrollbar">
                    {/* Clinic/Doctor Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-[#38b6ff] pb-8 mb-10">
                        <div>
                            <h1 className="text-4xl font-black text-[#0f172a] dark:text-slate-100 uppercase tracking-tighter">DR. {doctor?.name || appointment.doctorName}</h1>
                            <p className="text-[#38b6ff] font-black uppercase tracking-widest text-sm mt-1">{doctor?.specialization || appointment.specialization}</p>
                            <div className="mt-4 space-y-1 text-slate-800 dark:text-slate-200 font-bold text-sm">
                                <p className="flex items-center gap-2 transition-colors"><Phone className="w-4 h-4 text-[#38b6ff]" /> {doctor?.phone}</p>
                                <p className="flex items-center gap-2 transition-colors"><Mail className="w-4 h-4 text-[#38b6ff]" /> {doctor?.email}</p>
                                <p className="flex items-center gap-2">{doctor?.hospital || doctor?.clinicName}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="inline-block p-4 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border-2 border-[#38b6ff]/10">
                                <p className="text-[10px] font-black text-slate-900 dark:text-slate-300 uppercase tracking-widest mb-1">Prescription Date</p>
                                <p className="text-lg font-black text-[#0f172a] dark:text-slate-100">
                                    {(() => {
                                        const dateToUse = appointmentDate || appointment.preferredDate || appointment.createdAt;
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12 bg-slate-50 dark:bg-slate-800/50 p-8 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 transition-colors">
                        <div>
                            <p className="text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest mb-1">Patient Name</p>
                            <p className="text-base font-black text-slate-800 dark:text-white">{patientName}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest mb-1">Contact</p>
                            <p className="text-base font-black text-slate-800 dark:text-white">{patientPhone || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest mb-1">Gender / Age</p>
                            <p className="text-base font-black text-slate-800 dark:text-white">
                                {patientData.gender || 'N/A'} {patientData.dateOfBirth ? `/ ${new Date().getFullYear() - new Date(patientData.dateOfBirth).getFullYear()}y` : ''}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest mb-1">Blood Group</p>
                            <p className="flex items-center gap-2 text-base font-black text-slate-800 dark:text-white">
                                <Droplet className="w-4 h-4 text-red-500" />
                                {patientData.bloodGroup || 'N/A'}
                            </p>
                        </div>
                    </div>

                    {/* Rx Content */}
                    <div className="space-y-12">
                        {/* Symptoms & Diagnosis */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div>
                                <h3 className="text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Symptoms Reported
                                </h3>
                                <p className="text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-6 rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors">
                                    {prescription?.symptoms || 'No symptoms recorded.'}
                                </p>
                            </div>
                            <div>
                                <h3 className="text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Clinical Diagnosis
                                </h3>
                                <p className="text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-6 rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors">
                                    {prescription?.diagnosis || 'No diagnosis recorded.'}
                                </p>
                            </div>
                        </div>

                        {/* Medications */}
                        <div>
                            <h3 className="text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                                <span className="w-6 h-[3px] bg-[#38b6ff] rounded-full"></span>
                                Prescribed Medications (Rx)
                            </h3>
                            <div className="overflow-hidden rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b-2 border-slate-100 dark:border-slate-800">
                                        <tr>
                                            <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500">Medicine</th>
                                            <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500">Dosage</th>
                                            <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500">Timing</th>
                                            <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500">Duration</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {prescription?.medicines && prescription.medicines.length > 0 ? (
                                            prescription.medicines.map((med, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                                                    <td className="px-6 py-4 font-black text-slate-900 dark:text-slate-100">{med.name}</td>
                                                    <td className="px-6 py-4 font-black text-slate-800 dark:text-slate-200">{med.dosage}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-black uppercase transition-colors">
                                                            {med.timing}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 font-black text-slate-800 dark:text-slate-200">{med.duration}</td>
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

                        {/* Additional Notes */}
                        {prescription?.additionalNotes && (
                            <div>
                                <h3 className="text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    Advice & Instructions
                                </h3>
                                <p className="text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-blue-50/30 dark:bg-blue-900/10 p-8 rounded-[2rem] border-2 border-blue-100 dark:border-blue-900/30 italic transition-colors">
                                    "{prescription.additionalNotes}"
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer / Signature */}
                    <div className="mt-20 flex justify-between items-end border-t-2 border-slate-100 dark:border-slate-800 pt-10 transition-colors">
                        <div className="text-[10px] font-black text-slate-900 dark:text-slate-400 max-w-xs uppercase tracking-tight">
                            This is a digitally generated clinical report from DocLink.
                            Verified and secure.
                        </div>
                        <div className="text-center">
                            <div className="w-40 h-1.5 bg-[#0f172a] dark:bg-slate-700 mb-4 mx-auto rounded-full"></div>
                            <p className="text-sm font-black text-[#0f172a] dark:text-slate-200 uppercase">Dr. {doctor?.name || appointment.doctorName}</p>
                            <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">{doctor?.specialization || appointment.specialization}</p>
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
