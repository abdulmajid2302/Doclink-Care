
import React, { useState } from 'react';
import { X, Plus, Trash2, FileText, Send, Loader2 } from 'lucide-react';

const PrescriptionModal = ({ isOpen, onClose, onConfirm, appointment, doctor }) => {
    const [loading, setLoading] = useState(false);
    const [prescription, setPrescription] = useState({
        symptoms: '',
        diagnosis: '',
        medicines: [{ name: '', dosage: '', duration: '', timing: 'After Food' }],
        additionalNotes: ''
    });

    if (!isOpen) return null;

    const handleAddMedicine = () => {
        setPrescription({
            ...prescription,
            medicines: [...prescription.medicines, { name: '', dosage: '', duration: '', timing: 'After Food' }]
        });
    };

    const handleRemoveMedicine = (index) => {
        const updated = prescription.medicines.filter((_, i) => i !== index);
        setPrescription({ ...prescription, medicines: updated });
    };

    const handleMedicineChange = (index, field, value) => {
        const updated = [...prescription.medicines];
        updated[index][field] = value;
        setPrescription({ ...prescription, medicines: updated });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onConfirm(prescription);
            onClose();
        } catch (error) {
            console.error('Failed to save prescription:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a]/80 backdrop-blur-xl flex items-center justify-center z-[99999] p-4 lg:p-8">
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.3)] max-w-2xl w-full max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-500 border border-white/20 dark:border-slate-800 flex flex-col transition-colors duration-300">
                {/* Header */}
                <div className="bg-[#0f172a] px-10 py-8 flex items-center justify-between text-white relative flex-shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-full bg-gradient-to-l from-[#38b6ff]/10 to-transparent"></div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#38b6ff]/20 rounded-xl">
                                <FileText className="w-6 h-6 text-[#38b6ff]" />
                            </div>
                            <h2 className="text-2xl font-black uppercase tracking-tight">Clinical Report</h2>
                        </div>
                        <p className="text-[#38b6ff] text-[11px] font-black uppercase tracking-[0.2em] mt-3 flex items-center gap-2">
                            Patient Session: <span className="text-white bg-[#38b6ff]/20 px-2 py-0.5 rounded">{appointment.patientName}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="relative z-10 p-3 hover:bg-white/10 rounded-2xl transition-all duration-300">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-10 overflow-y-auto flex-grow space-y-10 custom-scrollbar">
                    {/* Symptoms & Diagnosis */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="group space-y-3">
                            <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                                Symptoms Observed
                            </label>
                            <textarea
                                value={prescription.symptoms}
                                onChange={(e) => setPrescription({ ...prescription, symptoms: e.target.value })}
                                placeholder="Describe current condition..."
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-28 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600"
                            />
                        </div>
                        <div className="group space-y-3">
                            <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                                Medical Diagnosis
                            </label>
                            <textarea
                                value={prescription.diagnosis}
                                onChange={(e) => setPrescription({ ...prescription, diagnosis: e.target.value })}
                                placeholder="Formal clinical finding..."
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-28 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600"
                            />
                        </div>
                    </div>

                    {/* Medicines List */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between border-b-2 border-slate-100 dark:border-slate-800 pb-4">
                            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-[0.1em] flex items-center gap-2">
                                <Plus className="w-4 h-4 text-[#38b6ff]" />
                                Medication Plan
                            </h3>
                            <button
                                type="button"
                                onClick={handleAddMedicine}
                                className="flex items-center gap-2 px-5 py-2.5 bg-[#38b6ff] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg shadow-[#38b6ff]/20 active:scale-95"
                            >
                                <Plus className="w-4 h-4" />
                                New Entry
                            </button>
                        </div>

                        <div className="space-y-4">
                            {prescription.medicines.map((med, index) => (
                                <div key={index} className="group relative flex flex-wrap gap-4 p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border-2 border-transparent hover:border-[#38b6ff]/30 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-500">
                                    <div className="flex-1 min-w-[220px]">
                                        <label className="text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block">Medicine Name</label>
                                        <input
                                            placeholder="e.g. Panadol 500mg"
                                            value={med.name}
                                            onChange={(e) => handleMedicineChange(index, 'name', e.target.value)}
                                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
                                            required
                                        />
                                    </div>
                                    <div className="w-28">
                                        <label className="text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block">Dosage</label>
                                        <input
                                            placeholder="1+0+1"
                                            value={med.dosage}
                                            onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600"
                                        />
                                    </div>
                                    <div className="w-40">
                                        <label className="text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block">Timing</label>
                                        <select
                                            value={med.timing}
                                            onChange={(e) => handleMedicineChange(index, 'timing', e.target.value)}
                                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer focus:ring-2 focus:ring-[#38b6ff]/20 transition-colors"
                                        >
                                            <option>After Food</option>
                                            <option>Before Food</option>
                                            <option>Empty Stomach</option>
                                            <option>At Bedtime</option>
                                        </select>
                                    </div>
                                    <div className="w-32">
                                        <label className="text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block">Duration</label>
                                        <input
                                            placeholder="5 Days"
                                            value={med.duration}
                                            onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveMedicine(index)}
                                        className="absolute -top-2 -right-2 p-2 bg-white dark:bg-slate-900 text-slate-400 hover:text-red-600 shadow-md hover:shadow-lg rounded-full transition-all border border-slate-200 dark:border-slate-700"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Additional Notes */}
                    <div className="group space-y-3">
                        <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                            Additional Instructions
                        </label>
                        <textarea
                            value={prescription.additionalNotes}
                            onChange={(e) => setPrescription({ ...prescription, additionalNotes: e.target.value })}
                            placeholder="Advice on diet, rest, or follow-up..."
                            className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-24 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600"
                        />
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-col sm:flex-row gap-4 pt-6 flex-shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-10 py-5 border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-200 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition-all active:scale-[0.98]"
                        >
                            Mark Complete without Report
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] flex items-center justify-center gap-3 px-10 py-5 bg-[#0f172a] text-white rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-2xl shadow-slate-900/20 disabled:opacity-50 active:scale-[0.98]"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 text-[#38b6ff]" />}
                            Generate & Send Digital Prescription
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PrescriptionModal;
