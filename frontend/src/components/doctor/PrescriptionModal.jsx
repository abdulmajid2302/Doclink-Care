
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
            <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-500 border border-white/20">
                {/* Header */}
                <div className="bg-[#0f172a] px-10 py-8 flex items-center justify-between text-white relative">
                    <div className="absolute top-0 right-0 w-32 h-full bg-gradient-to-l from-blue-500/10 to-transparent"></div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/20 rounded-xl">
                                <FileText className="w-6 h-6 text-[#38b6ff]" />
                            </div>
                            <h2 className="text-2xl font-black uppercase tracking-tight">Clinical Report</h2>
                        </div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-3 flex items-center gap-2">
                            Patient Session: <span className="text-white">{appointment.patientName}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="relative z-10 p-3 hover:bg-white/10 rounded-2xl transition-all duration-300">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-10 overflow-y-auto max-h-[calc(90vh-160px)] space-y-10">
                    {/* Symptoms & Diagnosis */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="group space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors">Symptoms Observed</label>
                            <textarea
                                value={prescription.symptoms}
                                onChange={(e) => setPrescription({ ...prescription, symptoms: e.target.value })}
                                placeholder="Describe current condition..."
                                className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] focus:ring-0 focus:border-[#38b6ff]/20 focus:bg-white font-bold text-sm text-slate-700 transition-all resize-none h-28 shadow-sm"
                            />
                        </div>
                        <div className="group space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors">Medical Diagnosis</label>
                            <textarea
                                value={prescription.diagnosis}
                                onChange={(e) => setPrescription({ ...prescription, diagnosis: e.target.value })}
                                placeholder="Formal clinical finding..."
                                className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] focus:ring-0 focus:border-[#38b6ff]/20 focus:bg-white font-bold text-sm text-slate-700 transition-all resize-none h-28 shadow-sm"
                            />
                        </div>
                    </div>

                    {/* Medicines List */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.1em]">Medication Plan</h3>
                            <button
                                type="button"
                                onClick={handleAddMedicine}
                                className="flex items-center gap-2 px-5 py-2.5 bg-[#38b6ff] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg shadow-blue-200"
                            >
                                <Plus className="w-4 h-4" />
                                New Entry
                            </button>
                        </div>

                        <div className="space-y-4">
                            {prescription.medicines.map((med, index) => (
                                <div key={index} className="group flex flex-wrap gap-4 p-6 bg-white rounded-[2rem] border border-slate-100 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-500">
                                    <div className="flex-1 min-w-[220px]">
                                        <input
                                            placeholder="Medicine Name (e.g. Panadol)"
                                            value={med.name}
                                            onChange={(e) => handleMedicineChange(index, 'name', e.target.value)}
                                            className="w-full bg-slate-50 border-none rounded-xl px-5 py-3 text-sm font-bold focus:bg-blue-50 transition-colors"
                                            required
                                        />
                                    </div>
                                    <div className="w-28">
                                        <input
                                            placeholder="Dosage"
                                            value={med.dosage}
                                            onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                                            className="w-full bg-slate-50 border-none rounded-xl px-5 py-3 text-sm font-bold"
                                        />
                                    </div>
                                    <div className="w-40">
                                        <select
                                            value={med.timing}
                                            onChange={(e) => handleMedicineChange(index, 'timing', e.target.value)}
                                            className="w-full bg-slate-50 border-none rounded-xl px-5 py-3 text-sm font-bold cursor-pointer"
                                        >
                                            <option>After Food</option>
                                            <option>Before Food</option>
                                            <option>Empty Stomach</option>
                                            <option>At Bedtime</option>
                                        </select>
                                    </div>
                                    <div className="w-32">
                                        <input
                                            placeholder="Duration"
                                            value={med.duration}
                                            onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                                            className="w-full bg-slate-50 border-none rounded-xl px-5 py-3 text-sm font-bold"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveMedicine(index)}
                                        className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-col sm:flex-row gap-4 pt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-10 py-5 border-2 border-slate-100 text-slate-400 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                        >
                            Complete without Report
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
