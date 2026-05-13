import React, { useState } from 'react';
import { X, Plus, Trash2, FileText, Send, Loader2 } from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        clinicalReport: "Clinical Report",
        patientSession: "Patient Session",
        symptoms: "Symptoms Observed",
        symptomsPlaceholder: "Describe current condition...",
        diagnosis: "Medical Diagnosis",
        diagnosisPlaceholder: "Formal clinical finding...",
        medicationPlan: "Medication Plan",
        add: "Add",
        medicineName: "Medicine Name",
        medPlaceholder: "e.g. Panadol 500mg",
        dosage: "Dosage",
        dosagePlaceholder: "1+0+1",
        timing: "Timing",
        duration: "Duration",
        durationPlaceholder: "5 Days",
        additionalInstructions: "Additional Instructions",
        advicePlaceholder: "Advice on diet, rest, or follow-up...",
        skip: "Skip Report",
        generate: "Generate & Send",
        afterFood: "After Food",
        beforeFood: "Before Food",
        emptyStomach: "Empty Stomach",
        atBedtime: "At Bedtime",
        days: "Days"
    },
    ur: {
        clinicalReport: "کلینیکل رپورٹ",
        patientSession: "مریض کا سیشن",
        symptoms: "بیماری کی علامات",
        symptomsPlaceholder: "موجودہ حالت بیان کریں...",
        diagnosis: "طبی تشخیص",
        diagnosisPlaceholder: "بیماری کی تشخیص...",
        medicationPlan: "ادویات کا منصوبہ",
        add: "شامل کریں",
        medicineName: "دوا کا نام",
        medPlaceholder: "مثلاً پیناڈول 500 ملی گرام",
        dosage: "مقدار",
        dosagePlaceholder: "1+0+1",
        timing: "وقت",
        duration: "دورانیہ",
        durationPlaceholder: "5 دن",
        additionalInstructions: "اضافی ہدایات",
        advicePlaceholder: "خوراک، آرام یا فالو اپ مشورہ...",
        skip: "رپورٹ چھوڑ دیں",
        generate: "تیار کریں اور بھیجیں",
        afterFood: "کھانے کے بعد",
        beforeFood: "کھانے سے پہلے",
        emptyStomach: "نہار منہ",
        atBedtime: "سوتے وقت",
        days: "دن"
    },
    sd: {
        clinicalReport: "ڪلينڪل رپورٽ",
        patientSession: "مريض جو سيشن",
        symptoms: "بيماري جون علامتون",
        symptomsPlaceholder: "موجوده حالت بيان ڪريو...",
        diagnosis: "طبي تشخيص",
        diagnosisPlaceholder: "بيماري جي تشخيص...",
        medicationPlan: "دوائن جو منصوبو",
        add: "شامل ڪريو",
        medicineName: "دوا جو نالو",
        medPlaceholder: "مثلاً پيناڊول 500 ملي گرام",
        dosage: "مقدار",
        dosagePlaceholder: "1+0+1",
        timing: "وقت",
        duration: "عرصو",
        durationPlaceholder: "5 ڏينهن",
        additionalInstructions: "اضافي هدايتون",
        advicePlaceholder: "کاڌي، آرام يا فالو اپ بابت مشورو...",
        skip: "رپورٽ ڇڏي ڏيو",
        generate: "تيار ڪريو ۽ موڪليو",
        afterFood: "ماني کان پوءِ",
        beforeFood: "ماني کان اڳ",
        emptyStomach: "خالي پيٽ",
        atBedtime: "سمهڻ وقت",
        days: "ڏينهن"
    }
};

const PrescriptionModal = ({ isOpen, onClose, onConfirm, appointment, doctor }) => {
    const { language } = useTranslation();
    const activeLang = translations[language] ? language : 'en';
    const t = translations[activeLang];
    const isLocal = language === 'ur' || language === 'sd';

    const [loading, setLoading] = useState(false);
    const [prescription, setPrescription] = useState({
        symptoms: '',
        diagnosis: '',
        medicines: [{ name: '', dosage: '', duration: '', timing: t.afterFood }],
        additionalNotes: ''
    });

    if (!isOpen) return null;

    const handleAddMedicine = () => {
        setPrescription({
            ...prescription,
            medicines: [...prescription.medicines, { name: '', dosage: '', duration: '', timing: t.afterFood }]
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
        } catch (error) {
            console.error('Failed to save prescription:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`fixed inset-0 bg-[#0f172a]/80 backdrop-blur-xl flex items-center justify-center z-[8000] p-2 md:p-4 lg:p-8 ${isLocal ? 'local-font' : ''}`}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.3)] max-w-2xl w-full max-h-[95vh] md:max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-500 border border-white/20 dark:border-slate-800 flex flex-col transition-colors duration-300">
                {/* Header */}
                <div className="bg-[#0f172a] px-6 md:px-10 py-6 md:py-8 flex items-center justify-between text-white relative flex-shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-full bg-gradient-to-l from-[#38b6ff]/10 to-transparent"></div>
                    <div className={`relative z-10 flex-1 min-w-0 pr-4 ${isLocal ? 'text-right pr-0 pl-4' : ''}`}>
                        <div className={`flex items-center gap-2 md:gap-3 ${isLocal ? 'flex-row-reverse' : ''}`}>
                            <div className="p-1.5 md:p-2 bg-[#38b6ff]/20 rounded-lg md:rounded-xl">
                                <FileText className="w-5 h-5 md:w-6 md:h-6 text-[#38b6ff]" />
                            </div>
                            <h2 className="text-lg md:text-2xl font-black uppercase tracking-tight truncate">{t.clinicalReport}</h2>
                        </div>
                        <p className={`text-[#38b6ff] text-[9px] md:text-[11px] font-black uppercase tracking-[0.15em] md:tracking-[0.2em] mt-2 md:mt-3 flex items-center gap-2 truncate ${isLocal ? 'flex-row-reverse' : ''}`}>
                            {t.patientSession}: <span className="text-white bg-[#38b6ff]/20 px-2 py-0.5 rounded truncate inline-block max-w-[120px] md:max-w-none">{appointment.patientName}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="relative z-10 p-2 md:p-3 hover:bg-white/10 rounded-xl md:rounded-2xl transition-all duration-300">
                        <X className="w-5 h-5 md:w-6 md:h-6" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-6 md:p-10 overflow-y-auto flex-grow space-y-8 md:space-y-10 custom-scrollbar">
                    {/* Symptoms & Diagnosis */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                        <div className="group space-y-3">
                            <label className={`text-[10px] md:text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2 ${isLocal ? 'flex-row-reverse text-right mr-1 ml-0' : ''}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                                {t.symptoms}
                            </label>
                            <textarea
                                value={prescription.symptoms}
                                onChange={(e) => setPrescription({ ...prescription, symptoms: e.target.value })}
                                placeholder={t.symptomsPlaceholder}
                                className={`w-full px-5 py-3 md:px-6 md:py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl md:rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-xs md:text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-24 md:h-28 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                            />
                        </div>
                        <div className="group space-y-3">
                            <label className={`text-[10px] md:text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2 ${isLocal ? 'flex-row-reverse text-right mr-1 ml-0' : ''}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                                {t.diagnosis}
                            </label>
                            <textarea
                                value={prescription.diagnosis}
                                onChange={(e) => setPrescription({ ...prescription, diagnosis: e.target.value })}
                                placeholder={t.diagnosisPlaceholder}
                                className={`w-full px-5 py-3 md:px-6 md:py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl md:rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-xs md:text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-24 md:h-28 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                            />
                        </div>
                    </div>

                    {/* Medicines List */}
                    <div className="space-y-6">
                        <div className={`flex items-center justify-between border-b-2 border-slate-100 dark:border-slate-800 pb-4 ${isLocal ? 'flex-row-reverse' : ''}`}>
                            <h3 className={`text-[11px] md:text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-[0.1em] flex items-center gap-2 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                <Plus className={`w-4 h-4 text-[#38b6ff] ${isLocal ? 'rotate-45' : ''}`} />
                                {t.medicationPlan}
                            </h3>
                            <button
                                type="button"
                                onClick={handleAddMedicine}
                                className="flex items-center gap-2 px-3 md:px-5 py-2 md:py-2.5 bg-[#38b6ff] text-white rounded-lg md:rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg shadow-[#38b6ff]/20 active:scale-95"
                            >
                                <Plus className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                {t.add}
                            </button>
                        </div>

                        <div className="space-y-4">
                            {prescription.medicines.map((med, index) => (
                                <div key={index} className="group relative grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 lg:flex lg:flex-wrap gap-3 md:gap-4 p-5 md:p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-[2rem] border-2 border-transparent hover:border-[#38b6ff]/30 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-500">
                                    <div className="xs:col-span-2 lg:flex-1 lg:min-w-[220px]">
                                        <label className={`text-[8px] md:text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block ${isLocal ? 'text-right mr-1 ml-0' : ''}`}>{t.medicineName}</label>
                                        <input
                                            placeholder={t.medPlaceholder}
                                            value={med.name}
                                            onChange={(e) => handleMedicineChange(index, 'name', e.target.value)}
                                            className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-2.5 text-xs md:text-sm font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                                            required
                                        />
                                    </div>
                                    <div className="w-full">
                                        <label className={`text-[8px] md:text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block ${isLocal ? 'text-right mr-1 ml-0' : ''}`}>{t.dosage}</label>
                                        <input
                                            placeholder={t.dosagePlaceholder}
                                            value={med.dosage}
                                            onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                                            className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-2.5 text-xs md:text-sm font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                                        />
                                    </div>
                                    <div className="w-full">
                                        <label className={`text-[8px] md:text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block ${isLocal ? 'text-right mr-1 ml-0' : ''}`}>{t.timing}</label>
                                        <select
                                            value={med.timing}
                                            onChange={(e) => handleMedicineChange(index, 'timing', e.target.value)}
                                            className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-2.5 text-xs md:text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer focus:ring-2 focus:ring-[#38b6ff]/20 transition-colors ${isLocal ? 'text-right pr-8' : ''}`}
                                        >
                                            <option value={t.afterFood}>{t.afterFood}</option>
                                            <option value={t.beforeFood}>{t.beforeFood}</option>
                                            <option value={t.emptyStomach}>{t.emptyStomach}</option>
                                            <option value={t.atBedtime}>{t.atBedtime}</option>
                                        </select>
                                    </div>
                                    <div className="w-full">
                                        <label className={`text-[8px] md:text-[9px] font-black text-slate-900 dark:text-slate-200 uppercase tracking-widest mb-1 ml-1 block ${isLocal ? 'text-right mr-1 ml-0' : ''}`}>{t.duration}</label>
                                        <input
                                            placeholder={t.durationPlaceholder}
                                            value={med.duration}
                                            onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                                            className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-2.5 text-xs md:text-sm font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveMedicine(index)}
                                        className="absolute -top-2 -right-2 p-1.5 md:p-2 bg-white dark:bg-slate-900 text-slate-400 hover:text-red-600 shadow-md hover:shadow-lg rounded-full transition-all border border-slate-200 dark:border-slate-700"
                                    >
                                        <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Additional Notes */}
                    <div className="group space-y-3">
                        <label className={`text-[10px] md:text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest ml-1 group-focus-within:text-[#38b6ff] transition-colors flex items-center gap-2 ${isLocal ? 'flex-row-reverse text-right mr-1 ml-0' : ''}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#38b6ff]"></span>
                            {t.additionalInstructions}
                        </label>
                        <textarea
                            value={prescription.additionalNotes}
                            onChange={(e) => setPrescription({ ...prescription, additionalNotes: e.target.value })}
                            placeholder={t.advicePlaceholder}
                            className={`w-full px-5 py-3 md:px-6 md:py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl md:rounded-[1.5rem] focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] focus:bg-white dark:focus:bg-slate-700 font-bold text-xs md:text-sm text-slate-900 dark:text-slate-100 transition-all resize-none h-20 md:h-24 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-600 ${isLocal ? 'text-right' : ''}`}
                        />
                    </div>

                    {/* Footer Actions */}
                    <div className={`flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 md:pt-6 flex-shrink-0 ${isLocal ? 'sm:flex-row-reverse' : ''}`}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full sm:flex-1 px-6 py-4 md:px-10 md:py-5 border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-200 rounded-xl md:rounded-[1.5rem] text-[9px] md:text-[11px] font-black uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition-all active:scale-[0.98]"
                        >
                            {t.skip}
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full sm:flex-[2] flex items-center justify-center gap-2 md:gap-3 px-6 py-4 md:px-10 md:py-5 bg-[#0f172a] text-white rounded-xl md:rounded-[1.5rem] text-[9px] md:text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-2xl shadow-slate-900/20 disabled:opacity-50 active:scale-[0.98]"
                        >
                            {loading ? <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <Send className={`w-4 h-4 md:w-5 md:h-5 text-[#38b6ff] ${isLocal ? 'rotate-180' : ''}`} />}
                            {t.generate}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PrescriptionModal;
