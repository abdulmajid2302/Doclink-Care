import { useRef } from 'react';
import { FileText, Printer, X, Phone, Mail, Droplet, Download } from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import toast from 'react-hot-toast';

const translations = {
    en: {
        prescription: "Clinical Report",
        printSave: "Print / Save",
        pdf: "PDF",
        dr: "Dr.",
        prescribedAt: "Prescription Date",
        patientName: "Patient Name",
        contact: "Contact",
        genderAge: "Gender / Age",
        bloodGroup: "Blood Group",
        symptoms: "Symptoms Reported",
        noSymptoms: "No symptoms recorded.",
        diagnosis: "Clinical Diagnosis",
        noDiagnosis: "No diagnosis recorded.",
        medications: "Prescribed Medications (Rx)",
        medicine: "Medicine",
        dosage: "Dosage",
        timing: "Timing",
        duration: "Duration",
        noMedications: "No medications prescribed.",
        advice: "Advice & Instructions",
        digitalNote: "This is a digitally generated clinical report from DocLink. Verified and secure."
    },
    ur: {
        prescription: "کلینیکل رپورٹ (Report)",
        printSave: "پرنٹ / محفوظ کریں",
        pdf: "پی ڈی ایف",
        dr: "ڈاکٹر",
        prescribedAt: "نسخہ کی تاریخ",
        patientName: "مریض کا نام",
        contact: "رابطہ نمبر",
        genderAge: "جنس / عمر",
        bloodGroup: "خون کا گروپ",
        symptoms: "مریض کی علامات",
        noSymptoms: "کوئی علامات درج نہیں ہیں۔",
        diagnosis: "طبی تشخیص",
        noDiagnosis: "کوئی تشخیص درج نہیں ہے۔",
        medications: "تجویز کردہ ادویات (Rx)",
        medicine: "دوا کا نام",
        dosage: "خوراک",
        timing: "وقت",
        duration: "مدت",
        noMedications: "کوئی دوا تجویز نہیں کی گئی۔",
        advice: "ہدایات اور مشورہ",
        digitalNote: "یہ ڈاکٹر لنک کی طرف سے ڈیجیٹل طور پر جاری کردہ طبی رپورٹ ہے۔ تصدیق شدہ اور محفوظ۔"
    },
    sd: {
        prescription: "ڪلينڪل رپورٽ (Report)",
        printSave: "پرنٽ / محفوظ ڪريو",
        pdf: "پي ڊي ايف",
        dr: "ڊاڪٽر",
        prescribedAt: "نسخي جي تاريخ",
        patientName: "مريض جو نالو",
        contact: "رابطي جو نمبر",
        genderAge: "جنس / عمر",
        bloodGroup: "رت جو گروپ",
        symptoms: "مريض جون علامتون",
        noSymptoms: "ڪي به علامتون درج نه آهن.",
        diagnosis: "طبي تشخيص",
        noDiagnosis: "ڪا به تشخيص درج نه آهي.",
        medications: "تجويز ڪيل دوائون (Rx)",
        medicine: "دوا جو نالو",
        dosage: "مقدار",
        timing: "وقت",
        duration: "عرصو",
        noMedications: "ڪا به دوا تجويز نه ڪئي وئي.",
        advice: "هدايتون ۽ مشورو",
        digitalNote: "هي ڊاڪٽر لنڪ طرفان ڊيجيٽل طور جاري ڪيل طبي رپورٽ آهي. تصديق ٿيل ۽ محفوظ."
    }
};

const PrescriptionView = ({ isOpen, onClose, appointment, doctor }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isUrdu = activeLang === 'ur';
    const isLocal = activeLang === 'ur' || activeLang === 'sd';
    const printRef = useRef();

    if (!isOpen || !appointment) return null;

    const { prescription, patientName, patientEmail, patientPhone, appointmentDate, appointmentTime } = appointment;
    const patientData = (appointment.patientId && typeof appointment.patientId === 'object') ? appointment.patientId : (appointment.patientData || {});

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPDF = () => {
        try {
            const doc = new jsPDF();
            const pageWidth = doc.internal.pageSize.getWidth();

            // Header Color Block
            doc.setFillColor(56, 182, 255);
            doc.rect(0, 0, pageWidth, 40, 'F');

            // Title
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(24);
            doc.setFont('helvetica', 'bold');
            doc.text('DocLink Clinical Report', 20, 25);

            // Doctor & Clinic Info
            doc.setTextColor(15, 23, 42);
            doc.setFontSize(16);
            doc.text(`${doctor?.name || appointment.doctorName || 'Doctor'}`, 20, 55);

            doc.setFontSize(11);
            doc.setFont('helvetica', 'normal');
            doc.text(`${doctor?.specialization || appointment.specialization || 'General Physician'}`, 20, 62);
            doc.text(`Contact: ${doctor?.phone || appointment.doctorPhone || 'N/A'}`, 20, 69);

            // Date Stamp
            doc.setFontSize(10);
            doc.text(`Report Generated: ${new Date().toLocaleDateString()}`, pageWidth - 70, 55);

            // Horizontal Line
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.5);
            doc.line(20, 80, pageWidth - 20, 80);

            // Patient Section
            doc.setFontSize(13);
            doc.setFont('helvetica', 'bold');
            doc.text('PATIENT INFORMATION', 20, 92);

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(`Full Name: ${patientName || 'N/A'}`, 20, 102);
            doc.text(`Contact: ${patientPhone || 'N/A'}`, 20, 109);
            doc.text(`Gender/Age: ${patientData?.gender || 'N/A'} / ${patientData?.dateOfBirth ? (new Date().getFullYear() - new Date(patientData.dateOfBirth).getFullYear()) + 'y' : 'N/A'}`, 20, 116);

            // Medications Table
            doc.setFontSize(13);
            doc.setFont('helvetica', 'bold');
            doc.text('PRESCRIBED MEDICATIONS', 20, 135);

            const medList = prescription?.medicines || [];
            if (medList.length > 0) {
                const rows = medList.map(m => [m.name || '-', m.dosage || '-', m.timing || '-', m.duration || '-']);
                doc.autoTable({
                    startY: 140,
                    head: [['Medicine', 'Dosage', 'Timing', 'Duration']],
                    body: rows,
                    headStyles: { fillColor: [56, 182, 255], textColor: [255, 255, 255], fontStyle: 'bold' },
                    styles: { fontSize: 9, cellPadding: 4 },
                    margin: { left: 20, right: 20 }
                });
            } else {
                doc.setFont('helvetica', 'italic');
                doc.text('No formal medications listed in this session.', 20, 145);
            }

            // Diagnosis & Notes
            const currentY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 160;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.text('CLINICAL DIAGNOSIS:', 20, currentY);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.text(prescription?.diagnosis || 'No diagnosis recorded.', 20, currentY + 7, { maxWidth: pageWidth - 40 });

            if (prescription?.additionalNotes) {
                doc.setFont('helvetica', 'bold');
                doc.text('ADVICE & INSTRUCTIONS:', 20, currentY + 22);
                doc.setFont('helvetica', 'normal');
                doc.text(prescription.additionalNotes, 20, currentY + 29, { maxWidth: pageWidth - 40 });
            }

            // Branding Footer
            doc.setFontSize(8);
            doc.setTextColor(156, 163, 175);
            doc.text('This is a secure digitally generated report by DocLink Portal.', pageWidth / 2, doc.internal.pageSize.getHeight() - 15, { align: 'center' });

            doc.save(`DocLink_Report_${(patientName || 'Patient').replace(/\s+/g, '_')}.pdf`);
            toast.success('PDF Downloaded Successfully');
        } catch (error) {
            console.error('PDF Error:', error);
            toast.error('Failed to generate PDF. Please use the Print option.');
        }
    };

    return (
        <div className={`fixed inset-0 bg-[#0f172a]/80 backdrop-blur-xl flex items-center justify-center z-[8000] p-2 md:p-4 lg:p-8 print:p-0 print:bg-white print:static print:inset-auto transition-colors duration-300 print-report-modal ${isLocal ? 'local-font' : ''}`} dir="ltr">
            <div className="bg-white dark:bg-slate-900 rounded-3xl md:rounded-[2.5rem] shadow-2xl max-w-4xl w-full max-h-[95vh] md:max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-slate-800 print:shadow-none print:max-h-full print:rounded-none print:overflow-visible transition-colors duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 md:px-10 py-4 md:py-6 flex items-center justify-between text-white print:hidden flex-shrink-0">
                    <div className="flex items-center gap-2 md:gap-3">
                        <div className="p-1.5 md:p-2 bg-white/20 rounded-lg md:rounded-xl">
                            <FileText className="w-5 h-5 md:w-6 md:h-6 text-white" />
                        </div>
                        <h2 className="text-base md:text-xl font-black uppercase tracking-tight truncate">{t.prescription}</h2>
                    </div>
                    <div className="flex items-center gap-2 md:gap-4">
                        <button
                            onClick={handleDownloadPDF}
                            className="flex items-center gap-2 px-3 md:px-5 py-2 bg-white text-blue-600 hover:bg-blue-50 rounded-lg md:rounded-xl transition-all font-bold text-[10px] md:text-sm shadow-lg"
                        >
                            <Download className="w-3.5 h-3.5 md:w-4 md:h-4" />
                            <span>{t.pdf}</span>
                        </button>
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-3 md:px-5 py-2 bg-white/20 hover:bg-white/30 rounded-lg md:rounded-xl transition-all font-bold text-[10px] md:text-sm"
                        >
                            <Printer className="w-3.5 h-3.5 md:w-4 md:h-4" />
                            <span className="hidden xs:inline">{t.printSave}</span>
                        </button>
                        <button onClick={onClose} className="p-1.5 md:p-2 hover:bg-white/20 rounded-lg md:rounded-xl transition-all">
                            <X className="w-5 h-5 md:w-6 md:h-6" />
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div ref={printRef} className="flex-1 overflow-y-auto p-4 md:p-12 print:overflow-visible print:p-8 custom-scrollbar print-area">
                    {/* Clinic/Doctor Letterhead */}
                    <div className={`flex flex-col md:flex-row justify-between items-start md:items-center border-b-4 border-[#38b6ff] pb-6 md:pb-8 mb-6 md:mb-10 gap-6 ${isLocal ? 'md:flex-row-reverse' : ''}`}>
                        <div className={`${isLocal ? 'text-right' : 'text-left'}`}>
                            <h1 className="text-2xl md:text-4xl font-black text-[#0f172a] dark:text-slate-100 uppercase tracking-tighter">{t.dr} {doctor?.name || appointment.doctorName}</h1>
                            <p className="text-[#38b6ff] font-black uppercase tracking-widest text-xs md:text-sm mt-1">{doctor?.specialization || appointment.specialization}</p>
                            <div className={`mt-4 space-y-1 text-slate-800 dark:text-slate-200 font-bold text-xs md:text-sm ${isLocal ? 'text-right' : ''}`}>
                                <p className={`flex items-center gap-2 transition-colors ${isLocal ? 'flex-row-reverse' : ''}`}><Phone className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#38b6ff]" /> {doctor?.phone || appointment.doctorPhone || 'N/A'}</p>
                                <p className={`flex items-center gap-2 transition-colors ${isLocal ? 'flex-row-reverse' : ''}`}><Mail className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#38b6ff]" /> {doctor?.email || appointment.doctorEmail || 'N/A'}</p>
                                <p className={`flex items-center gap-2 ${isLocal ? 'text-right flex-row-reverse' : 'text-left'}`}>{doctor?.hospital || doctor?.clinicName || appointment.doctorClinic || appointment.clinicName}</p>
                            </div>
                        </div>
                        <div className={`w-full md:w-auto ${isLocal ? 'text-right md:text-left' : 'text-left md:text-right'}`}>
                            <div className="inline-block p-3 md:p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-3xl border-2 border-[#38b6ff]/10">
                                <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest mb-1">{t.prescribedAt}</p>
                                <p className="text-sm md:text-lg font-black text-[#0f172a] dark:text-slate-100">
                                    {(() => {
                                        const dateToUse = prescription?.prescribedAt || appointmentDate || appointment.preferredDate || appointment.createdAt;
                                        return dateToUse ? new Date(dateToUse).toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-US', {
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
                    <div className={`grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12 bg-slate-50 dark:bg-slate-800/50 p-4 md:p-8 rounded-2xl md:rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 transition-colors ${isLocal ? 'md:flex-row-reverse' : ''}`}>
                        <div className={`space-y-1 ${isLocal ? 'text-right' : 'text-left'}`}>
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">{t.patientName}</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white truncate">{patientName}</p>
                        </div>
                        <div className={`space-y-1 ${isLocal ? 'text-right' : 'text-left'}`}>
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">{t.contact}</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white">{patientPhone || 'N/A'}</p>
                        </div>
                        <div className={`space-y-1 ${isLocal ? 'text-right' : 'text-left'}`}>
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">{t.genderAge}</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-white">
                                {patientData.gender || 'N/A'} {patientData.dateOfBirth ? `/ ${new Date().getFullYear() - new Date(patientData.dateOfBirth).getFullYear()}y` : ''}
                            </p>
                        </div>
                        <div className={`space-y-1 ${isLocal ? 'text-right' : 'text-left'}`}>
                            <p className="text-[8px] md:text-[10px] font-black text-slate-900 dark:text-slate-400 uppercase tracking-widest leading-none">{t.bloodGroup}</p>
                            <p className={`flex items-center gap-2 text-sm md:text-base font-black text-slate-800 dark:text-white ${isLocal ? 'flex-row-reverse' : ''}`}>
                                <Droplet className="w-3 md:w-4 h-3 md:h-4 text-red-500" />
                                {patientData.bloodGroup || 'N/A'}
                            </p>
                        </div>
                    </div>

                    {/* Rx Content */}
                    <div className="space-y-8 md:space-y-12">
                        {/* Symptoms & Diagnosis */}
                        <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 ${isLocal ? 'md:flex-row-reverse' : ''}`}>
                            <div>
                                <h3 className={`text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    {t.symptoms}
                                </h3>
                                <p className={`text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 md:p-6 rounded-xl md:rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors ${isLocal ? 'text-right border-l-0 border-r-4' : 'text-left'}`}>
                                    {prescription?.symptoms || t.noSymptoms}
                                </p>
                            </div>
                            <div>
                                <h3 className={`text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    {t.diagnosis}
                                </h3>
                                <p className={`text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 md:p-6 rounded-xl md:rounded-2xl border-l-4 border-[#38b6ff]/30 shadow-sm transition-colors ${isLocal ? 'text-right border-l-0 border-r-4' : 'text-left'}`}>
                                    {prescription?.diagnosis || t.noDiagnosis}
                                </p>
                            </div>
                        </div>

                        {/* Medications */}
                        <div>
                            <h3 className="text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-4 md:mb-6 flex items-center gap-2">
                                <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                {t.medications}
                            </h3>
                            <div className="overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                                <div className="min-w-[600px] md:min-w-0 rounded-2xl md:rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm transition-colors overflow-hidden">
                                    <table className={`w-full ${isLocal ? 'text-right' : 'text-left'}`}>
                                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b-2 border-slate-100 dark:border-slate-800">
                                            <tr>
                                                <th className={`px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 ${isLocal ? 'text-right' : 'text-left'}`}>{t.medicine}</th>
                                                <th className={`px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 ${isLocal ? 'text-right' : 'text-left'}`}>{t.dosage}</th>
                                                <th className={`px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 ${isLocal ? 'text-right' : 'text-left'}`}>{t.timing}</th>
                                                <th className={`px-4 md:px-6 py-4 md:py-5 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 ${isLocal ? 'text-right' : 'text-left'}`}>{t.duration}</th>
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
                                                    <td colSpan="4" className="px-6 py-8 text-center text-slate-900 font-black italic">{t.noMedications}</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Additional Advice */}
                        {prescription?.additionalNotes && (
                            <div>
                                <h3 className={`text-[10px] md:text-xs font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-3 md:mb-4 flex items-center gap-2 ${isLocal ? 'flex-row-reverse' : ''}`}>
                                    <span className="w-4 md:w-6 h-[2px] md:h-[3px] bg-[#38b6ff] rounded-full"></span>
                                    {t.advice}
                                </h3>
                                <p className={`text-xs md:text-sm text-slate-900 dark:text-slate-200 font-bold leading-relaxed bg-blue-50/30 dark:bg-blue-900/10 p-5 md:p-8 rounded-2xl md:rounded-[2rem] border-2 border-blue-100 dark:border-blue-900/30 italic transition-colors ${isLocal ? 'text-right' : 'text-left'}`}>
                                    "{prescription.additionalNotes}"
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer / Signature */}
                    <div className={`mt-12 md:mt-20 flex flex-col md:flex-row justify-between items-center md:items-end border-t-2 border-slate-100 dark:border-slate-800 pt-8 md:pt-10 transition-colors gap-8 ${isLocal ? 'md:flex-row-reverse text-center md:text-right' : 'text-center md:text-left'}`}>
                        <div className={`text-[9px] md:text-[10px] font-black text-slate-400 dark:text-slate-500 max-w-xs uppercase tracking-tight order-2 ${isLocal ? 'md:order-2 text-right' : 'md:order-1'}`}>
                            {t.digitalNote}
                        </div>
                        <div className={`text-center w-full md:w-auto order-1 ${isLocal ? 'md:order-1' : 'md:order-2'}`}>
                            <div className="w-32 md:w-40 h-1 bg-[#0f172a] dark:bg-slate-700 mb-3 md:mb-4 mx-auto rounded-full"></div>
                            <p className="text-xs md:text-sm font-black text-[#0f102a] dark:text-slate-200 uppercase">{t.dr} {doctor?.name || appointment.doctorName}</p>
                            <p className="text-[8px] md:text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">{doctor?.specialization || appointment.specialization}</p>
                        </div>
                    </div>
                </div>
            </div>


            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    @page { margin: 0; size: portrait; }
                    body * { visibility: hidden !important; }
                    .print-report-modal, 
                    .print-report-modal *, 
                    .print-area, 
                    .print-area * { 
                        visibility: visible !important; 
                    }
                    .print-report-modal { 
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        height: auto !important;
                        background: white !important;
                        backdrop-filter: none !important;
                        -webkit-backdrop-filter: none !important;
                        z-index: 999999 !important;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    .print-area { 
                        display: block !important;
                        position: relative !important;
                        overflow: visible !important;
                        height: auto !important;
                    }
                    .print\\:hidden { display: none !important; }
                    .bg-[#0f172a]\\/80 { background: white !important; }
                }
            `}} />
        </div>
    );
};

export default PrescriptionView;
