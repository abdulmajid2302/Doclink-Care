
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generatePrescriptionPDF = (doctor, patient, prescription) => {
    const doc = new jsPDF();
    const date = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // 1. Sleek Header
    doc.setFillColor(15, 23, 42); // Navy Dark
    doc.rect(0, 0, 210, 50, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('DOCLINK', 105, 25, { align: 'center', charSpace: 2 });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('PREMIUM DIGITAL HEALTH SERVICES', 105, 35, { align: 'center', charSpace: 1 });

    // 2. Doctor Information (Right Aligned in Header Area)
    doc.setFontSize(11);
    doc.text(`Dr. ${doctor.name || 'Provider'}`, 190, 20, { align: 'right' });
    doc.setFontSize(9);
    doc.text(doctor.specialization || 'Medical Specialist', 190, 26, { align: 'right' });
    doc.text(doctor.clinicName || 'DocLink Verified Clinic', 190, 32, { align: 'right' });

    // 3. Main Content Wrapper
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('MEDICAL PRESCRIPTION', 20, 70);

    // Appointment Box
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(20, 78, 170, 25, 3, 3, 'F');

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('PATIENT NAME', 30, 88);
    doc.text('DATE OF ISSUE', 130, 88);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text((patient.patientName || patient.name || 'N/A').toUpperCase(), 30, 95);
    doc.text(date, 130, 95);

    // 4. Clinical Observations
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Symptoms & Observations', 20, 120);
    doc.line(20, 122, 190, 122);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(prescription.symptoms || 'No specific symptoms recorded.', 20, 128, { maxWidth: 170 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Diagnosis', 20, 145);
    doc.line(20, 147, 190, 147);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(prescription.diagnosis || 'Clinical diagnosis pending further review.', 20, 153, { maxWidth: 170 });

    // 5. Medication (The Rx Section)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(56, 182, 255);
    doc.text('Rx', 20, 175);

    const tableData = (prescription.medicines || []).map(med => [
        med.name?.toUpperCase(),
        med.dosage,
        med.timing,
        med.duration
    ]);

    doc.autoTable({
        startY: 180,
        head: [['Medication', 'Dosage', 'Frequency', 'Duration']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 5 },
        columnStyles: {
            0: { fontStyle: 'bold', textColor: [15, 23, 42] }
        }
    });

    // 6. Signature Area
    const finalY = doc.lastAutoTable.finalY + 25;
    if (finalY < 250) {
        doc.setDrawColor(200, 200, 200);
        doc.line(140, finalY, 190, finalY);
        doc.setFontSize(8);
        doc.text('Digitally Signed By', 165, finalY + 5, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text(`DR. ${doctor.name?.toUpperCase()}`, 165, finalY + 10, { align: 'center' });
    }

    // 7. Premium Footer
    doc.setFillColor(241, 245, 249);
    doc.rect(0, 280, 210, 20, 'F');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('This document is a DocLink Verified Digital Prescription. Verification ID: DL-' + Math.random().toString(36).substr(2, 9).toUpperCase(), 105, 288, { align: 'center' });
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";
    doc.text(`For support, contact ${supportEmail} | doclinkk.com`, 105, 292, { align: 'center' });

    return doc;
};

export const downloadPrescription = (doctor, patient, prescription) => {
    const doc = generatePrescriptionPDF(doctor, patient, prescription);
    doc.save(`Prescription_${patient.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`);
};
