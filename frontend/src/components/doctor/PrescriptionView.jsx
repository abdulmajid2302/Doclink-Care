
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[9999] p-4 print:p-0 print:bg-white print:static print:inset-auto">
            <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col print:shadow-none print:max-h-full print:rounded-none print:overflow-visible">
                {/* Header (Hidden in Print if needed, but usually kept) */}
                <div className="bg-[#0f172a] px-10 py-6 flex items-center justify-between text-white print:hidden">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-xl">
                            <FileText className="w-6 h-6 text-[#38b6ff]" />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight">Prescription Details</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-5 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all font-bold text-sm"
                        >
                            <Printer className="w-4 h-4" />
                            Print / Save PDF
                        </button>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-all">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div ref={printRef} className="flex-1 overflow-y-auto p-12 print:overflow-visible print:p-8">
                    {/* Clinic/Doctor Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-blue-500 pb-8 mb-10">
                        <div>
                            <h1 className="text-4xl font-black text-[#0f172a] uppercase tracking-tighter">DR. {doctor?.name}</h1>
                            <p className="text-blue-500 font-bold uppercase tracking-widest text-sm mt-1">{doctor?.specialization}</p>
                            <div className="mt-4 space-y-1 text-slate-500 font-medium text-sm">
                                <p className="flex items-center gap-2"><Phone className="w-3.h-3" /> {doctor?.phone}</p>
                                <p className="flex items-center gap-2"><Mail className="w-3.h-3" /> {doctor?.email}</p>
                                <p className="flex items-center gap-2">{doctor?.hospital || doctor?.clinicName}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="inline-block p-4 bg-slate-50 rounded-3xl border border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Prescription Date</p>
                                <p className="text-lg font-black text-[#0f172a]">
                                    {new Date(appointmentDate).toLocaleDateString('en-US', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric'
                                    })}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Patient Information Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12 bg-slate-50/50 p-8 rounded-[2rem] border border-slate-100">
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Patient Name</p>
                            <p className="text-base font-bold text-slate-800">{patientName}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Contact</p>
                            <p className="text-base font-bold text-slate-800">{patientPhone || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Gender / Age</p>
                            <p className="text-base font-bold text-slate-800">
                                {patientData.gender || 'N/A'} {patientData.dateOfBirth ? `/ ${new Date().getFullYear() - new Date(patientData.dateOfBirth).getFullYear()}y` : ''}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Blood Group</p>
                            <p className="flex items-center gap-2 text-base font-bold text-slate-800">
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
                                <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[2px] bg-blue-500"></span>
                                    Symptoms Reported
                                </h3>
                                <p className="text-slate-700 font-medium leading-relaxed bg-slate-50 p-5 rounded-2xl border-l-4 border-blue-200">
                                    {prescription?.symptoms || 'No symptoms recorded.'}
                                </p>
                            </div>
                            <div>
                                <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[2px] bg-blue-500"></span>
                                    Clinical Diagnosis
                                </h3>
                                <p className="text-slate-700 font-medium leading-relaxed bg-slate-50 p-5 rounded-2xl border-l-4 border-blue-200">
                                    {prescription?.diagnosis || 'No diagnosis recorded.'}
                                </p>
                            </div>
                        </div>

                        {/* Medications */}
                        <div>
                            <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                                <span className="w-6 h-[2px] bg-blue-500"></span>
                                Prescribed Medications (Rx)
                            </h3>
                            <div className="overflow-hidden rounded-[2rem] border border-slate-100 shadow-sm">
                                <table className="w-full text-left">
                                    <thead className="bg-[#0f172a] text-white">
                                        <tr>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Medicine</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Dosage</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Timing</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Duration</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {prescription?.medicines && prescription.medicines.length > 0 ? (
                                            prescription.medicines.map((med, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-4 font-bold text-slate-800">{med.name}</td>
                                                    <td className="px-6 py-4 font-bold text-slate-600">{med.dosage}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-black uppercase">
                                                            {med.timing}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 font-bold text-slate-600">{med.duration}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="px-6 py-8 text-center text-slate-400 font-bold italic">No medications prescribed.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Additional Notes */}
                        {prescription?.additionalNotes && (
                            <div>
                                <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                    <span className="w-6 h-[2px] bg-blue-500"></span>
                                    Advice & Instructions
                                </h3>
                                <p className="text-slate-700 font-medium leading-relaxed bg-amber-50/50 p-6 rounded-[2rem] border border-amber-100 italic">
                                    "{prescription.additionalNotes}"
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer / Signature */}
                    <div className="mt-20 flex justify-between items-end border-t border-slate-100 pt-10">
                        <div className="text-[10px] font-bold text-slate-400 max-w-xs uppercase tracking-tighter">
                            This is a digitally generated clinical report from DocLink.
                            Scan the QR code to verify authenticity.
                        </div>
                        <div className="text-center">
                            <div className="w-40 h-1 bg-slate-900 mb-4 mx-auto"></div>
                            <p className="text-sm font-black text-slate-900 uppercase">Dr. {doctor?.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{doctor?.specialization}</p>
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
