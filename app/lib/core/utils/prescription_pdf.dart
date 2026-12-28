import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';

/// Flutter port of the web's `utils/prescriptionPDF.js`
/// (`generatePrescriptionPDF` / `downloadPrescription`): a branded DocLink
/// prescription — navy header, patient box, symptoms, diagnosis, the Rx
/// medicines table, a signature line and the verification footer.
///
/// [prescription] accepts both backend spellings of the list
/// (`medicines` for appointments, `medications` for chat medical replies).
Future<void> downloadPrescriptionPdf({
  required String doctorName,
  String doctorSpecialty = '',
  String doctorClinic = '',
  required String patientName,
  required Map<String, dynamic> prescription,
}) async {
  String s(Object? v) => (v ?? '').toString().trim();

  final rawMeds = (prescription['medicines'] ?? prescription['medications']) as List?;
  final medicines = rawMeds?.whereType<Map>().toList() ?? const <Map>[];

  final date = DateTime.now().toLocal().toString().split(' ').first;
  final doctorDisplay = doctorName.isEmpty ? 'Provider' : doctorName;

  final doc = pw.Document();

  pw.Widget section(String title, String body) => pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Text(title,
              style: pw.TextStyle(
                  fontSize: 12, fontWeight: pw.FontWeight.bold, color: PdfColors.blueGrey800)),
          pw.Container(height: 1, color: PdfColors.blueGrey200, margin: const pw.EdgeInsets.only(top: 2, bottom: 5)),
          pw.Text(body.isEmpty ? '—' : body,
              style: const pw.TextStyle(fontSize: 10, color: PdfColors.blueGrey900, height: 1.4)),
          pw.SizedBox(height: 12),
        ],
      );

  doc.addPage(
    pw.Page(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.all(0),
      build: (context) => pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.stretch,
        children: [
          // 1. Navy header with the brand and the doctor's details.
          pw.Container(
            height: 140,
            color: const PdfColor.fromInt(0xFF0F172A),
            padding: const pw.EdgeInsets.fromLTRB(20, 22, 20, 18),
            child: pw.Stack(
              children: [
                pw.Column(
                  mainAxisAlignment: pw.MainAxisAlignment.center,
                  children: [
                    pw.Text('DOCLINK',
                        textAlign: pw.TextAlign.center,
                        style: pw.TextStyle(
                          fontSize: 28,
                          fontWeight: pw.FontWeight.bold,
                          color: PdfColors.white,
                          letterSpacing: 4,
                        )),
                    pw.SizedBox(height: 6),
                    pw.Text('PREMIUM DIGITAL HEALTH SERVICES',
                        textAlign: pw.TextAlign.center,
                        style: pw.TextStyle(
                          fontSize: 9,
                          color: PdfColors.white,
                          letterSpacing: 1.5,
                        )),
                  ],
                ),
                pw.Positioned(
                  right: 0,
                  top: 0,
                  child: pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.end,
                    children: [
                      pw.Text('Dr. $doctorDisplay',
                          style: pw.TextStyle(fontSize: 11, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                      pw.SizedBox(height: 3),
                      pw.Text(doctorSpecialty.isEmpty ? 'Medical Specialist' : doctorSpecialty,
                          style: const pw.TextStyle(fontSize: 9, color: PdfColor.fromInt(0xFFCBD5E1))),
                      pw.SizedBox(height: 3),
                      pw.Text(doctorClinic.isEmpty ? 'DocLink Verified Clinic' : doctorClinic,
                          style: const pw.TextStyle(fontSize: 9, color: PdfColor.fromInt(0xFFCBD5E1))),
                    ],
                  ),
                ),
              ],
            ),
          ),

          pw.Padding(
            padding: const pw.EdgeInsets.fromLTRB(20, 24, 20, 0),
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Text('MEDICAL PRESCRIPTION',
                    style: pw.TextStyle(
                        fontSize: 14, fontWeight: pw.FontWeight.bold, color: PdfColors.blueGrey900)),
                pw.SizedBox(height: 8),

                // 2. Patient box.
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                  decoration: const pw.BoxDecoration(color: PdfColor.fromInt(0xFFF8FAFC)),
                  child: pw.Row(
                    children: [
                      pw.Expanded(
                        child: pw.Column(
                          crossAxisAlignment: pw.CrossAxisAlignment.start,
                          children: [
                            pw.Text('PATIENT NAME',
                                style: pw.TextStyle(fontSize: 8, color: PdfColors.blueGrey400, letterSpacing: 0.8)),
                            pw.SizedBox(height: 3),
                            pw.Text(patientName.toUpperCase(),
                                style: pw.TextStyle(fontSize: 11, fontWeight: pw.FontWeight.bold, color: PdfColors.blueGrey900)),
                          ],
                        ),
                      ),
                      pw.Expanded(
                        child: pw.Column(
                          crossAxisAlignment: pw.CrossAxisAlignment.start,
                          children: [
                            pw.Text('DATE OF ISSUE',
                                style: pw.TextStyle(fontSize: 8, color: PdfColors.blueGrey400, letterSpacing: 0.8)),
                            pw.SizedBox(height: 3),
                            pw.Text(date,
                                style: pw.TextStyle(fontSize: 11, fontWeight: pw.FontWeight.bold, color: PdfColors.blueGrey900)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                pw.SizedBox(height: 16),

                section('Symptoms & Observations', s(prescription['symptoms'])),
                section('Diagnosis', s(prescription['diagnosis'])),

                // 3. Rx medicines table.
                pw.Row(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    pw.Text('Rx',
                        style: pw.TextStyle(
                            fontSize: 16, fontWeight: pw.FontWeight.bold, color: PdfColors.blue600)),
                    pw.SizedBox(width: 8),
                    pw.Expanded(child: pw.Container(height: 1, color: PdfColors.blueGrey200)),
                  ],
                ),
                pw.SizedBox(height: 6),
                pw.TableHelper.fromTextArray(
                  headers: ['Medication', 'Dosage', 'Frequency', 'Duration'],
                  data: [
                    for (final m in medicines)
                      [
                        s(m['name']).toUpperCase(),
                        s(m['dosage']),
                        s(m['timing']),
                        s(m['duration']),
                      ],
                  ],
                  headerDecoration: const pw.BoxDecoration(color: PdfColor.fromInt(0xFF0F172A)),
                  headerStyle: pw.TextStyle(fontSize: 9, fontWeight: pw.FontWeight.bold, color: PdfColors.white),
                  cellStyle: const pw.TextStyle(fontSize: 9, color: PdfColors.blueGrey900),
                  cellAlignments: {
                    0: pw.Alignment.centerLeft,
                    1: pw.Alignment.center,
                    2: pw.Alignment.center,
                    3: pw.Alignment.center,
                  },
                  cellPadding: const pw.EdgeInsets.all(5),
                  border: pw.TableBorder.all(color: PdfColors.blueGrey100),
                ),
                if (medicines.isEmpty)
                  pw.Padding(
                    padding: const pw.EdgeInsets.only(top: 4),
                    child: pw.Text('No medicines recorded.',
                        style: const pw.TextStyle(fontSize: 9, color: PdfColors.blueGrey400)),
                  ),

                if (s(prescription['additionalNotes']).isNotEmpty) ...[
                  pw.SizedBox(height: 14),
                  section('Advice', s(prescription['additionalNotes'])),
                ],

                // 4. Signature.
                pw.SizedBox(height: 22),
                pw.Container(
                  alignment: pw.Alignment.centerRight,
                  child: pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.center,
                    children: [
                      pw.Container(width: 150, height: 1, color: PdfColors.blueGrey300),
                      pw.SizedBox(height: 4),
                      pw.Text('Digitally Signed By',
                          style: const pw.TextStyle(fontSize: 8, color: PdfColors.blueGrey500)),
                      pw.SizedBox(height: 2),
                      pw.Text('DR. ${doctorDisplay.toUpperCase()}',
                          style: pw.TextStyle(fontSize: 9, fontWeight: pw.FontWeight.bold, color: PdfColors.blueGrey800)),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // 5. Verification footer.
          pw.Spacer(),
          pw.Container(
            color: const PdfColor.fromInt(0xFFF1F5F9),
            padding: const pw.EdgeInsets.symmetric(vertical: 10),
            child: pw.Column(
              children: [
                pw.Text(
                  'This document is a DocLink Verified Digital Prescription. '
                  'Verification ID: DL-${DateTime.now().millisecondsSinceEpoch.toRadixString(36).toUpperCase()}',
                  textAlign: pw.TextAlign.center,
                  style: const pw.TextStyle(fontSize: 7.5, color: PdfColors.blueGrey500),
                ),
                pw.SizedBox(height: 3),
                pw.Text(
                  'For support, contact contact@doclink.life | doclink.life',
                  textAlign: pw.TextAlign.center,
                  style: const pw.TextStyle(fontSize: 7.5, color: PdfColors.blueGrey500),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );

  final bytes = await doc.save();
  final safeName = patientName.isEmpty
      ? 'patient'
      : patientName.replaceAll(RegExp(r'\s+'), '_');
  await Printing.sharePdf(
    bytes: bytes,
    filename: 'Prescription_${safeName}_${DateTime.now().millisecondsSinceEpoch}.pdf',
  );
}
