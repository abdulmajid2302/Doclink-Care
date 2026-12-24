import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';

/// "12 Dec 2026" — the web shows `toLocaleDateString()`.
String fmtAdminDate(Object? iso) {
  if (iso == null || '$iso'.isEmpty) return '—';
  final d = DateTime.tryParse('$iso');
  if (d == null) return '$iso';
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return '${d.day} ${months[d.month - 1]} ${d.year}';
}

/// The reason prompt of the Reject modal (web: the reject textarea,
/// max 500 characters, with the "email will be sent" note).
Future<String?> promptAdminReject(BuildContext context) => portalPrompt(
      context,
      title: 'Reject Doctor Registration',
      message:
          'The doctor will see your reason and an email notification will be sent.',
      hint: 'Reason (optional)',
      confirmLabel: 'Reject',
      destructive: true,
      maxLength: 500,
      maxLines: 4,
    );

/// The Doctor Details modal (web: showDetailsModal on Dashboard/Doctors):
/// four info sections plus Close / Approve / Reject.
Future<void> showAdminDoctorDetails(
  BuildContext context,
  WidgetRef ref, {
  required Map<String, dynamic> doctor,
  required Future<void> Function() onVerify,
  required Future<void> Function(String reason) onReject,
}) {
  return showDialog<void>(
    context: context,
    builder: (ctx) => _DoctorDetailsDialog(
      doctor: doctor,
      onVerify: onVerify,
      onReject: onReject,
    ),
  );
}

class _DoctorDetailsDialog extends StatelessWidget {
  const _DoctorDetailsDialog({
    required this.doctor,
    required this.onVerify,
    required this.onReject,
  });

  final Map<String, dynamic> doctor;
  final Future<void> Function() onVerify;
  final Future<void> Function(String reason) onReject;

  String _s(String key) {
    final v = doctor[key];
    if (v == null || '$v'.trim().isEmpty) return '—';
    return '$v';
  }

  @override
  Widget build(BuildContext context) {
    final doc = doctor['verificationDocument'];
    final docName = doc is Map ? (doc['filename']?.toString() ?? '—') : '—';
    final status = '${doctor['verificationStatus'] ?? 'pending'}';

    return Dialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(26),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  width: 52,
                  height: 52,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(colors: [PortalColors.blue, PortalColors.violet]),
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    (_s('name') == '—' ? '?' : _s('name')).characters.first.toUpperCase(),
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 20),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(_s('name'),
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      Text(_s('email'),
                          style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
                    ],
                  ),
                ),
                StatusPill(status),
              ]),
              const SizedBox(height: 20),
              Wrap(
                spacing: 14,
                runSpacing: 14,
                children: [
                  _Section(
                    title: 'Personal',
                    icon: LucideIcons.user,
                    rows: [
                      ('Full Name', _s('name')),
                      ('Email', _s('email')),
                      ('Phone', _s('phone')),
                    ],
                  ),
                  _Section(
                    title: 'Professional',
                    icon: LucideIcons.stethoscope,
                    rows: [
                      ('Specialization', _s('specialization')),
                      ('PMDC Number', _s('pmdcNumber')),
                      ('Experience', _s('experience')),
                      ('Consultation Fee', _s('consultationFee')),
                    ],
                  ),
                  _Section(
                    title: 'Clinic',
                    icon: LucideIcons.mapPin,
                    rows: [
                      ('Clinic Name', _s('clinicName')),
                      ('City', _s('city')),
                      ('Address', _s('address')),
                    ],
                  ),
                  _Section(
                    title: 'Verification',
                    icon: LucideIcons.shieldCheck,
                    rows: [
                      ('Status', status),
                      ('Document', docName),
                      ('Requested', fmtAdminDate(doctor['createdAt'])),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  OutlinedButton(
                    onPressed: () => Navigator.pop(context),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: PortalColors.body,
                      side: const BorderSide(color: PortalColors.border),
                      minimumSize: const Size(0, 46),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    child: Text('Close'.tr,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
                  ),
                  const SizedBox(width: 10),
                  if (status == 'pending') ...[
                    TextButton(
                      onPressed: () {
                        Navigator.pop(context);
                        _run(context, () => onReject(''), isReject: true);
                      },
                      style: TextButton.styleFrom(
                        foregroundColor: PortalColors.red,
                        minimumSize: const Size(0, 46),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text('Reject'.tr,
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
                    ),
                    const SizedBox(width: 6),
                    FilledButton(
                      onPressed: () {
                        Navigator.pop(context);
                        _run(context, onVerify, isReject: false);
                      },
                      style: FilledButton.styleFrom(
                        backgroundColor: PortalColors.emerald,
                        minimumSize: const Size(0, 46),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text('Approve'.tr,
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Approve runs immediately; Reject re-opens the reason prompt first
  /// (the caller passes an empty reason to mean "ask the admin").
  Future<void> _run(BuildContext context, Future<void> Function() action,
      {required bool isReject}) async {
    if (!isReject) {
      await action();
      return;
    }
    if (!context.mounted) return;
    final reason = await promptAdminReject(context);
    if (reason == null) return;
    await onReject(reason.trim().isEmpty ? 'Rejected by admin' : reason.trim());
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.icon, required this.rows});

  final String title;
  final IconData icon;
  final List<(String, String)> rows;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 286,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: PortalColors.page,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Icon(icon, size: 15, color: PortalColors.blue),
            const SizedBox(width: 7),
            Text(title.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                    color: PortalColors.ink)),
          ]),
          const SizedBox(height: 10),
          for (final (label, value) in rows)
            Padding(
              padding: const EdgeInsets.only(bottom: 7),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(
                    width: 108,
                    child: Text(label.tr,
                        style: const TextStyle(fontSize: 12, color: PortalColors.muted)),
                  ),
                  Expanded(
                    child: Text(value,
                        style: const TextStyle(
                            fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.ink)),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

// ── Licence files ────────────────────────────────────────────────

Map<String, dynamic>? _licenseDoc(Map<String, dynamic> doctor) {
  final doc = doctor['verificationDocument'];
  return doc is Map ? Map<String, dynamic>.from(doc) : null;
}

bool _hasLicense(Map<String, dynamic> doctor) {
  final doc = _licenseDoc(doctor);
  final external = doc?['path']?.toString() ?? '';
  return doctor['hasLicenseFile'] == true ||
      (external.startsWith('http://') || external.startsWith('https://'));
}

bool _isPdf(Map<String, dynamic> doctor) =>
    (_licenseDoc(doctor)?['filename']?.toString() ?? '').toLowerCase().endsWith('.pdf');

/// View the licence scan (web: handleViewLicense) — external URLs open
/// directly, local files are fetched with Bearer auth; images show in a
/// modal, PDFs through the system print/viewer flow.
Future<void> viewAdminLicense(BuildContext context, WidgetRef ref, Map<String, dynamic> doctor) async {
  if (!_hasLicense(doctor)) {
    portalToast(context, 'No license file available for this doctor', error: true);
    return;
  }
  final doc = _licenseDoc(doctor);
  final path = doc?['path']?.toString() ?? '';
  final external = path.startsWith('http://') || path.startsWith('https://');

  try {
    if (external) {
      if (_isPdf(doctor)) {
        await launchUrl(Uri.parse(path));
      } else {
        await _showImageDialog(context, NetworkImage(path));
      }
      return;
    }
    final bytes = await ref.read(adminRepositoryProvider).licenseView('${doctor['_id']}');
    if (bytes.isEmpty) throw Exception('empty');
    if (!context.mounted) return;
    if (_isPdf(doctor)) {
      await Printing.layoutPdf(onLayout: (_) => Uint8List.fromList(bytes));
    } else {
      await _showImageDialog(context, MemoryImage(Uint8List.fromList(bytes)));
    }
  } catch (_) {
    if (context.mounted) {
      portalToast(context, 'Failed to load license file. Please try downloading instead.',
          error: true);
    }
  }
}

/// Download the licence (web: handleDownloadLicense) — Cloudinary URLs
/// keep their `fl_attachment` force-download; local bytes are wrapped in
/// a PDF so every file type can be saved or shared.
Future<void> downloadAdminLicense(
    BuildContext context, WidgetRef ref, Map<String, dynamic> doctor) async {
  if (!_hasLicense(doctor)) {
    portalToast(context, 'No license file available for this doctor', error: true);
    return;
  }
  final doc = _licenseDoc(doctor);
  final path = doc?['path']?.toString() ?? '';
  final name = doc?['filename']?.toString() ?? 'license';

  try {
    if (path.startsWith('http')) {
      var url = path;
      if (url.contains('cloudinary.com')) {
        url = url.replaceFirst('/upload/', '/upload/fl_attachment/');
      }
      await launchUrl(Uri.parse(url), mode: LaunchMode.platformDefault);
      return;
    }
    final bytes = await ref.read(adminRepositoryProvider).licenseDownload('${doctor['_id']}');
    if (bytes.isEmpty) throw Exception('empty');
    if (_isPdf(doctor)) {
      await Printing.sharePdf(bytes: Uint8List.fromList(bytes), filename: name);
    } else {
      final out = await _imagePdf(Uint8List.fromList(bytes), name);
      await Printing.sharePdf(
        bytes: out,
        filename: '${name.replaceAll(RegExp(r'\.[^.]+$'), '')}.pdf',
      );
    }
  } catch (_) {
    if (context.mounted) portalToast(context, 'Unable to download license', error: true);
  }
}

Future<Uint8List> _imagePdf(Uint8List bytes, String name) async {
  final doc = pw.Document(title: name);
  final image = pw.MemoryImage(bytes);
  doc.addPage(
    pw.Page(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.all(24),
      build: (_) => pw.Center(child: pw.Image(image, fit: pw.BoxFit.contain)),
    ),
  );
  return doc.save();
}

Future<void> _showImageDialog(BuildContext context, ImageProvider image) {
  return showDialog<void>(
    context: context,
    builder: (ctx) => Dialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 720, maxHeight: 640),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 14, 8, 8),
              child: Row(
                children: [
                  const Icon(LucideIcons.fileCheck, size: 17, color: PortalColors.blue),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text('License Document'.tr,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(ctx),
                    icon: const Icon(LucideIcons.x, size: 20, color: PortalColors.body),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Flexible(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image(
                    image: image,
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) => const SizedBox(
                      height: 240,
                      child: Center(child: Text('Image could not be loaded')),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
