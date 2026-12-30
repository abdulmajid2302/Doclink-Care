import jsPDF from 'jspdf';

/**
 * Generates a crisp, printable 1-page clinical Health Summary PDF
 * suitable for clinic visits or hospital emergency desks.
 */
export const downloadHealthSummaryPDF = (patient = {}) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const now = new Date();
  const issued = now.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const cleanList = (arr) => {
    const list = Array.isArray(arr) ? arr.filter((x) => x && x !== 'None') : [];
    return list.length ? list.join(', ') : 'None reported';
  };

  const fullName = String(patient.name || 'Patient').trim();
  const gender = patient.gender
    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
    : 'Not specified';
  const age = patient.age != null && patient.age !== '' ? `${patient.age} years` : 'Not specified';
  const height = patient.heightCm ? `${patient.heightCm} cm` : 'Not specified';
  const weight = patient.weightKg ? `${patient.weightKg} kg` : 'Not specified';
  const bloodGroup = patient.bloodGroup || 'Unknown';
  const phone = patient.phone || 'Not provided';
  const email = patient.email || 'Not provided';

  const bmi =
    patient.heightCm && Number(patient.weightKg) > 0
      ? (Number(patient.weightKg) / Math.pow(Number(patient.heightCm) / 100, 2)).toFixed(1)
      : null;

  // 1. Classic Navy Header Bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setFillColor(22, 163, 74); // Subtle emerald accent bar
  doc.rect(0, 36, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('DocLink', 18, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253);
  doc.text('MEDICAL DATA PASSPORT  ·  CLINICAL HEALTH SUMMARY', 18, 25);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(9);
  doc.text(`Issued: ${issued}`, 192, 20, { align: 'right' });

  // 2. Patient Identity Card
  doc.setFillColor(244, 251, 246);
  doc.setDrawColor(198, 235, 209);
  doc.roundedRect(18, 48, 174, 30, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('PATIENT NAME', 25, 56);
  doc.text('BLOOD GROUP', 152, 56);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.text(fullName, 25, 65);

  doc.setTextColor(190, 18, 60);
  doc.setFontSize(15);
  doc.text(bloodGroup, 152, 65);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${gender}  ·  ${age}  ·  ${phone}  ·  ${email}`, 25, 73);

  // 3. Body Metrics Row
  const metricY = 88;
  const metrics = [
    { label: 'HEIGHT', value: height },
    { label: 'WEIGHT', value: weight },
    { label: 'BMI (ESTIMATE)', value: bmi || '—' },
  ];
  const cardW = 55;
  metrics.forEach((m, i) => {
    const x = 18 + i * (cardW + 4.5);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, metricY, cardW, 20, 2.5, 2.5, 'FD');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(m.label, x + 5, metricY + 7);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11.5);
    doc.text(m.value, x + 5, metricY + 15);
  });

  // 4. Clinical Details Sections
  const sections = [
    {
      title: 'Known Allergies',
      body: cleanList(patient.allergies),
      accent: [217, 119, 6],
      bg: [255, 251, 235],
    },
    {
      title: 'Ongoing Health Conditions',
      body: cleanList(patient.medicalConditions),
      accent: [21, 128, 61],
      bg: [242, 251, 245],
    },
    {
      title: 'Daily / Current Medications',
      body: cleanList(patient.currentMedicines),
      accent: [3, 105, 161],
      bg: [240, 249, 255],
    },
  ];

  let y = 120;
  sections.forEach((s) => {
    doc.setFillColor(...s.bg);
    doc.setDrawColor(226, 232, 240);
    const wrapped = doc.splitTextToSize(s.body, 160);
    const boxH = Math.max(24, 15 + wrapped.length * 6);
    doc.roundedRect(18, y, 174, boxH, 3, 3, 'FD');

    doc.setFillColor(...s.accent);
    doc.rect(18, y, 2.5, boxH, 'F');

    doc.setTextColor(...s.accent);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(s.title.toUpperCase(), 26, y + 8.5);

    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(wrapped, 26, y + 16.5);

    y += boxH + 7;
  });

  // 5. Emergency Desk Note
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(18, y + 4, 174, 22, 3, 3, 'FD');
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('IMPORTANT CLINICAL NOTE', 25, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'This summary was provided by the patient via DocLink Care for quick clinical reference. Please verify critical allergies and current medications directly with the patient before prescribing.',
    25,
    y + 18,
    { maxWidth: 160 }
  );

  // 6. Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(18, 276, 192, 276);
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.text('Generated by DocLink Care  ·  https://doclink.life', 18, 282);
  doc.text('Confidential Medical Record', 192, 282, { align: 'right' });

  const safeName = fullName.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'Patient';
  doc.save(`DocLink-Health-Summary-${safeName}.pdf`);
};
