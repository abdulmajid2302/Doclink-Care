import 'dart:async';
import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/config/env.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/app_dates.dart';
import '../data/patient_repository.dart';

/// One record type — the web's `TYPES` (key, label, icon, tone).
class PassportType {
  const PassportType(this.key, this.label, this.icon, this.tone);

  final String key;
  final String label;
  final IconData icon;
  final String tone; // blue | green | slate
}

const List<PassportType> passportTypes = [
  PassportType('lab', 'Lab Report', LucideIcons.flaskConical, 'blue'),
  PassportType('prescription', 'Prescription', LucideIcons.pill, 'green'),
  PassportType('radiology', 'Radiology', LucideIcons.scanLine, 'blue'),
  PassportType('consultation', 'Consultation', LucideIcons.stethoscope, 'green'),
  PassportType('referral', 'Referral', LucideIcons.forward, 'blue'),
  PassportType('vaccination', 'Vaccination', LucideIcons.syringe, 'green'),
  PassportType('document', 'Document', LucideIcons.fileText, 'slate'),
];

PassportType typeOf(String? key) {
  for (final t in passportTypes) {
    if (t.key == key) return t;
  }
  return passportTypes.last;
}

({Color bg, Color fg, Color border}) toneOf(String tone) => switch (tone) {
      'blue' => (
          bg: AppColors.primary.withValues(alpha: 0.1),
          fg: const Color(0xFF1A8FD4),
          border: AppColors.primary.withValues(alpha: 0.2),
        ),
      'green' => (
          bg: AppColors.secondary.withValues(alpha: 0.15),
          fg: const Color(0xFF4E9E2F),
          border: AppColors.secondary.withValues(alpha: 0.3),
        ),
      _ => (
          bg: AppColors.slate100,
          fg: AppColors.slate500,
          border: AppColors.slate200,
        ),
    };

/// Resolves a relative upload path (`/uploads/…`) against the server origin.
String resolveFileUrl(String? url) {
  if (url == null || url.isEmpty) return '';
  final lower = url.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://')) return url;
  final base = Env.serverOrigin;
  return '$base${url.startsWith('/') ? '' : '/'}$url';
}

/// My Records — upload, search and read the passport's documents.
///
/// Flutter twin of the web's Records tab on the Medical Data Passport:
/// upload panel, search + type filter, the record grid and the detail
/// sheet with the AI-extracted values. Reports the total back up so the
/// blue header can show it.
class PassportRecordsBody extends ConsumerStatefulWidget {
  const PassportRecordsBody({
    super.key,
    required this.isDarkMode,
    required this.onStats,
  });

  final bool isDarkMode;
  final ValueChanged<int> onStats;

  @override
  ConsumerState<PassportRecordsBody> createState() =>
      PassportRecordsBodyState();
}

class PassportRecordsBodyState extends ConsumerState<PassportRecordsBody> {
  List<Map<String, dynamic>> _records = const [];
  bool _loading = true;
  String _typeFilter = 'all';
  String _query = '';
  bool _showUpload = false;
  bool _uploading = false;

  final _title = TextEditingController();
  final _source = TextEditingController();
  final _notes = TextEditingController();
  String _formType = 'lab';
  String _formDate = isoDate(DateTime.now());
  Uint8List? _fileBytes;
  String? _fileName;
  int _fileSize = 0;

  final _selected = ValueNotifier<Map<String, dynamic>?>(null);
  bool _sheetOpen = false;
  Timer? _pollTimer;
  int _pollTries = 0;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _title.dispose();
    _source.dispose();
    _notes.dispose();
    _selected.dispose();
    super.dispose();
  }

  /// Opens the upload panel — called by the header's "Add Record" button.
  void openUpload() => setState(() => _showUpload = true);

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final data = await ref
          .read(patientRepositoryProvider)
          .fetchRecords(type: _typeFilter);
      if (!mounted) return;
      setState(() {
        _records = _mapList(data['records']);
        _loading = false;
      });
      final stats = data['stats'];
      final total =
          stats is Map && stats['total'] is num ? (stats['total'] as num).toInt() : 0;
      widget.onStats(total);
      // An upload whose AI structuring is still running keeps polling —
      // even when this body was remounted after a tab switch.
      if (!_pollTimerCaseActive()) {
        for (final rec in _records) {
          final extracted = rec['extracted'];
          if (extracted is Map && extracted['status'] == 'pending') {
            _startPoll(rec['_id'].toString());
            break;
          }
        }
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not load your medical records.'.tr : e.message);
    }
  }

  bool _pollTimerCaseActive() => _pollTimer != null && _pollTimer!.isActive;

  void _startPoll(String id) {
    _pollTimer?.cancel();
    _pollTries = 0;
    _pollTimer = Timer.periodic(const Duration(seconds: 4), (t) async {
      _pollTries += 1;
      try {
        final rec = await ref.read(patientRepositoryProvider).fetchRecord(id);
        if (!mounted) return;
        final extracted = rec['extracted'];
        final status = extracted is Map ? extracted['status'] : null;
        if (status != null && status != 'pending') {
          t.cancel();
          setState(() {
            final i = _records.indexWhere((r) => r['_id'] == id);
            if (i >= 0) _records[i] = rec;
            if (_selected.value?['_id'] == id) _selected.value = rec;
          });
        }
      } catch (_) {
        // Keep trying quietly, like the web.
      }
      if (_pollTries >= 15) t.cancel();
    });
  }

  List<Map<String, dynamic>> _mapList(Object? value) {
    if (value is! List) return const [];
    return value
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  // ---------------------------------------------------------------- upload

  Future<void> _pickFile() async {
    final files = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
    );
    if (files.isEmpty) return;
    final file = files.first;
    final bytes = await file.readAsBytes();
    if (bytes.length > 5 * 1024 * 1024) {
      Fluttertoast.showToast(msg: 'File must be 5 MB or smaller.'.tr);
      return;
    }
    if (!mounted) return;
    setState(() {
      _fileBytes = bytes;
      _fileName = file.name;
      _fileSize = bytes.length;
    });
  }

  Future<void> _submit() async {
    final title = _title.text.trim();
    if (title.isEmpty) {
      Fluttertoast.showToast(msg: 'Add a title for this record.'.tr);
      return;
    }
    if (_fileBytes != null && _fileBytes!.length > 5 * 1024 * 1024) {
      Fluttertoast.showToast(msg: 'File must be 5 MB or smaller.'.tr);
      return;
    }
    setState(() => _uploading = true);
    try {
      final rec = await ref.read(patientRepositoryProvider).uploadRecord(
            title: title,
            type: _formType,
            recordDate: _formDate,
            source: _source.text.trim().isEmpty ? null : _source.text.trim(),
            description:
                _notes.text.trim().isEmpty ? null : _notes.text.trim(),
            fileBytes: _fileBytes,
            fileName: _fileName,
          );
      if (!mounted) return;
      Fluttertoast.showToast(msg: 'Record added to your passport.'.tr);
      setState(() {
        _showUpload = false;
        _clearForm();
      });
      await _fetch();
      final extracted = rec['extracted'];
      if (rec['_id'] != null && extracted is Map && extracted['status'] == 'pending') {
        _startPoll(rec['_id'].toString());
      }
    } on ApiException catch (e) {
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not save the record.'.tr : e.message);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  void _clearForm() {
    _title.clear();
    _source.clear();
    _notes.clear();
    _formType = 'lab';
    _formDate = isoDate(DateTime.now());
    _fileBytes = null;
    _fileName = null;
    _fileSize = 0;
  }

  Future<void> _deleteRecord(String id) async {
    try {
      await ref.read(patientRepositoryProvider).deleteRecord(id);
      Fluttertoast.showToast(msg: 'Record removed.'.tr);
      if (!mounted) return;
      if (_sheetOpen) Navigator.of(context).pop();
      _selected.value = null;
      await _fetch();
    } on ApiException catch (e) {
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not delete the record.'.tr : e.message);
    }
  }

  // ------------------------------------------------------------------ open

  Future<void> _openRecord(Map<String, dynamic> rec) async {
    _selected.value = rec;
    _sheetOpen = true;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _buildSheet(),
    );
    _sheetOpen = false;
    if (mounted && _selected.value != null) _selected.value = null;
  }

  // ---------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDarkMode;
    final filtered = _visibleRecords();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (_showUpload) ...[
          _uploadPanel(isDark),
          const SizedBox(height: 16),
        ],
        _toolbar(isDark),
        const SizedBox(height: 16),
        if (_loading)
          _skeletonGrid(context, isDark)
        else if (filtered.isEmpty)
          _emptyState(isDark)
        else
          _grid(context, filtered, isDark),
      ],
    );
  }

  List<Map<String, dynamic>> _visibleRecords() {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return _records;
    return _records.where((r) {
      final extracted = r['extracted'];
      final summary = extracted is Map ? extracted['summary'] : null;
      return r['title'].toString().toLowerCase().contains(q) ||
          r['source'].toString().toLowerCase().contains(q) ||
          summary.toString().toLowerCase().contains(q);
    }).toList();
  }

  // ------------------------------------------------------------- upload UI

  Widget _uploadPanel(bool isDark) {
    final border = isDark ? AppColors.borderDark : AppColors.slate200;
    final fieldBg = isDark ? AppColors.slate800 : AppColors.slate50;

    Widget label(String text) => Padding(
          padding: const EdgeInsets.only(bottom: 4),
          child: Text(
            text.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 7.65,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.2,
              color: AppColors.slate400,
            ),
          ),
        );

    InputDecoration deco(String? hint) => InputDecoration(
          hintText: hint?.tr,
          hintStyle: const TextStyle(
              fontSize: 11.9,
              color: AppColors.slate400,
              fontWeight: FontWeight.w700),
          filled: true,
          fillColor: fieldBg,
          isDense: true,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide(color: border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: AppColors.primary),
          ),
        );

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: border),
        boxShadow: const [BoxShadow(color: Color(0x0D000000), blurRadius: 20)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'New Record'.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.4,
                    color: AppColors.slate400,
                  ),
                ),
              ),
              IconButton(
                onPressed: () => setState(() => _showUpload = false),
                icon: const Icon(LucideIcons.x, size: 16, color: AppColors.slate400),
                visualDensity: VisualDensity.compact,
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
              ),
            ],
          ),
          const SizedBox(height: 12),
          label('Title'),
          TextField(
            controller: _title,
            maxLength: 200,
            style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700),
            decoration: deco('e.g. CBC Blood Test — City Lab')
                .copyWith(counterText: ''),
          ),
          const SizedBox(height: 12),
          LayoutBuilder(
            builder: (context, c) {
              Widget typeField() => Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      label('Record type'),
                      DropdownButtonFormField<String>(
                        initialValue: _formType,
                        isExpanded: true,
                        style: TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w700,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                        dropdownColor:
                            isDark ? AppColors.slate800 : Colors.white,
                        decoration: deco(null),
                        items: [
                          for (final t in passportTypes)
                            DropdownMenuItem(
                              value: t.key,
                              child: Text(t.label.tr),
                            ),
                        ],
                        onChanged: (v) =>
                            setState(() => _formType = v ?? 'lab'),
                      ),
                    ],
                  );

              Widget dateField() => Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      label('Record date'),
                      InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: () async {
                          final now = DateTime.now();
                          final picked = await showDatePicker(
                            context: context,
                            initialDate: tryParseDate(_formDate) ?? now,
                            firstDate: DateTime(1900),
                            lastDate: DateTime(now.year + 10),
                          );
                          if (picked != null) {
                            setState(() => _formDate = isoDate(picked));
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 12),
                          decoration: BoxDecoration(
                            color: fieldBg,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: border),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  _formDate,
                                  style: const TextStyle(
                                      fontSize: 11.9,
                                      fontWeight: FontWeight.w700),
                                ),
                              ),
                              const Icon(LucideIcons.calendar,
                                  size: 14, color: AppColors.slate400),
                            ],
                          ),
                        ),
                      ),
                    ],
                  );

              if (c.maxWidth < 480) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    typeField(),
                    const SizedBox(height: 12),
                    dateField(),
                  ],
                );
              }
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: typeField()),
                  const SizedBox(width: 12),
                  Expanded(child: dateField()),
                ],
              );
            },
          ),
          const SizedBox(height: 12),
          label('Source (lab / hospital)'),
          TextField(
            controller: _source,
            maxLength: 200,
            style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700),
            decoration: deco('e.g. Aga Khan University Hospital')
                .copyWith(counterText: ''),
          ),
          const SizedBox(height: 12),
          label('Attachment (image or PDF, max 5 MB)'),
          InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: _pickFile,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
              decoration: BoxDecoration(
                color: fieldBg,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: border),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.paperclip,
                      size: 14, color: AppColors.primary),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _fileName ?? 'No file chosen'.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.9,
                        fontWeight: FontWeight.w700,
                        color: _fileBytes == null
                            ? AppColors.slate400
                            : (isDark ? Colors.white : AppColors.slate700),
                      ),
                    ),
                  ),
                  if (_fileBytes != null)
                    Text(
                      '${(_fileSize / 1024).toStringAsFixed(0)} KB',
                      style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          color: AppColors.slate400),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          label('Notes (optional)'),
          TextField(
            controller: _notes,
            maxLength: 2000,
            maxLines: 2,
            style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700),
            decoration: deco(null).copyWith(counterText: ''),
          ),
          const SizedBox(height: 16),
          Container(height: 1, color: isDark ? AppColors.borderDark : AppColors.slate100),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, c) {
              final left = c.maxWidth >= 560
                  ? Text(
                      'Original file is always preserved'.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 7.65,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                        color: AppColors.slate400,
                      ),
                    )
                  : const SizedBox.shrink();
              return Row(
                children: [
                  left,
                  const Spacer(),
                  TextButton(
                    onPressed: () => setState(() {
                      _showUpload = false;
                      _clearForm();
                    }),
                    style: TextButton.styleFrom(
                      foregroundColor: AppColors.slate500,
                      backgroundColor: AppColors.slate100.withValues(alpha: 0.6),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 17, vertical: 10),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                    child: Text(
                      'Cancel'.tr,
                      style: const TextStyle(
                          fontSize: 8.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton.icon(
                    onPressed: _uploading ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      disabledBackgroundColor:
                          AppColors.primary.withValues(alpha: 0.6),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 20, vertical: 10),
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: Icon(
                      _uploading ? LucideIcons.refreshCw : LucideIcons.upload,
                      size: 14,
                    ),
                    label: Text(
                      (_uploading ? 'Saving...' : 'Save Record').tr,
                      style: const TextStyle(
                          fontSize: 8.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1),
                    ),
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------- toolbar

  Widget _toolbar(bool isDark) {
    final border = isDark ? AppColors.borderDark : AppColors.slate200;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 44,
          child: TextField(
            onChanged: (v) => setState(() => _query = v),
            style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700),
            decoration: InputDecoration(
              hintText: 'Search records by title, source or summary...'.tr,
              hintStyle: const TextStyle(
                  fontSize: 11.9,
                  fontWeight: FontWeight.w700,
                  color: AppColors.slate400),
              prefixIcon: const Padding(
                padding: EdgeInsets.only(left: 14, right: 10),
                child: Icon(LucideIcons.search,
                    size: 16, color: AppColors.slate400),
              ),
              prefixIconConstraints:
                  const BoxConstraints(minWidth: 0, minHeight: 0),
              filled: true,
              fillColor: isDark ? AppColors.slate800 : Colors.white,
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide(color: border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: const BorderSide(color: AppColors.primary),
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 34,
          child: ListView(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            children: [
              _chip('all', 'All', isDark),
              for (final t in passportTypes) _chip(t.key, t.label, isDark),
            ],
          ),
        ),
      ],
    );
  }

  Widget _chip(String key, String label, bool isDark) {
    final selected = _typeFilter == key;
    final Color bg;
    final Color fg;
    if (selected) {
      if (key == 'all') {
        bg = AppColors.slate900;
        fg = Colors.white;
      } else {
        bg = AppColors.primary;
        fg = Colors.white;
      }
    } else {
      bg = isDark ? AppColors.slate800 : Colors.white;
      fg = AppColors.slate500;
    }
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: InkWell(
        borderRadius: BorderRadius.circular(99),
        onTap: () {
          if (_typeFilter == key) return;
          setState(() => _typeFilter = key);
          _fetch();
        },
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 9),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(99),
            border: Border.all(
              color: selected
                  ? bg
                  : (isDark ? AppColors.borderDark : AppColors.slate200),
            ),
            boxShadow: selected
                ? [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.2),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    )
                  ]
                : null,
          ),
          child: Text(
            label.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 7.65,
              fontWeight: FontWeight.w900,
              letterSpacing: 1,
              color: fg,
            ),
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------- grid

  Widget _skeletonGrid(BuildContext context, bool isDark) {
    final cols = _cols(context);
    return LayoutBuilder(
      builder: (context, c) {
        final w = (c.maxWidth - (cols - 1) * 16) / cols;
        return Wrap(
          spacing: 16,
          runSpacing: 16,
          children: [
            for (var i = 0; i < 3; i++)
              Container(
                width: w,
                height: 108,
                decoration: BoxDecoration(
                  color: isDark ? AppColors.cardDark : Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                      color:
                          isDark ? AppColors.borderDark : AppColors.slate100),
                ),
              ),
          ],
        );
      },
    );
  }

  int _cols(BuildContext context) {
    final w = MediaQuery.sizeOf(context).width;
    if (w >= 1280) return 3;
    if (w >= 768) return 2;
    return 1;
  }

  Widget _emptyState(bool isDark) {
    final filtered = _query.trim().isNotEmpty || _typeFilter != 'all';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 48),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: AppColors.slate300,
          style: BorderStyle.solid,
        ),
      ),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: AppColors.secondary.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(16),
            ),
            child: const Icon(LucideIcons.heartPulse,
                size: 28, color: Color(0xFF4E9E2F)),
          ),
          const SizedBox(height: 16),
          Text(
            (filtered ? 'No matching records' : 'Your passport is empty')
                .tr
                .toUpperCase(),
            style: TextStyle(
              fontSize: 10.2,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.4,
              color: isDark ? Colors.white : AppColors.slate700,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            (filtered
                    ? 'Try a different search or filter.'
                    : 'Upload lab reports, prescriptions and referrals to build one complete health history.')
                .tr,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 10.2,
              fontWeight: FontWeight.w700,
              color: AppColors.slate400,
            ),
          ),
          if (!filtered) ...[
            const SizedBox(height: 20),
            ElevatedButton.icon(
              onPressed: () => setState(() => _showUpload = true),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 24, vertical: 13),
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
              ),
              icon: const Icon(LucideIcons.plus, size: 16),
              label: Text(
                'Add your first record'.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 8.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.1),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _grid(
      BuildContext context, List<Map<String, dynamic>> items, bool isDark) {
    final cols = _cols(context);
    return LayoutBuilder(
      builder: (context, c) {
        final w = (c.maxWidth - (cols - 1) * 16) / cols;
        return Wrap(
          spacing: 16,
          runSpacing: 16,
          children: [
            for (final rec in items)
              SizedBox(width: w, child: _recordCard(rec, isDark)),
          ],
        );
      },
    );
  }

  Widget _recordCard(Map<String, dynamic> rec, bool isDark) {
    final type = typeOf(rec['type']?.toString());
    final tone = toneOf(type.tone);

    return Material(
      color: isDark ? AppColors.cardDark : Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => _openRecord(rec),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: tone.border),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: tone.bg,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(type.icon, size: 20, color: tone.fg),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: tone.bg,
                            borderRadius: BorderRadius.circular(4),
                            border: Border.all(color: tone.border),
                          ),
                          child: Text(
                            type.label.tr.toUpperCase(),
                            style: TextStyle(
                              fontSize: 6.8,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.8,
                              color: tone.fg,
                            ),
                          ),
                        ),
                        extractionBadge(rec),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      rec['title']?.toString() ?? '',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.9,
                        fontWeight: FontWeight.w900,
                        height: 1.3,
                        color: isDark ? Colors.white : AppColors.slate800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Text(
                          fmtDate(rec['recordDate']),
                          style: const TextStyle(
                            fontSize: 8.5,
                            fontWeight: FontWeight.w700,
                            color: AppColors.slate400,
                          ),
                        ),
                        if (rec['source'] != null &&
                            rec['source'].toString().isNotEmpty) ...[
                          Container(
                            width: 4,
                            height: 4,
                            margin: const EdgeInsets.symmetric(horizontal: 6),
                            decoration: const BoxDecoration(
                                color: AppColors.slate300,
                                shape: BoxShape.circle),
                          ),
                          Expanded(
                            child: Text(
                              rec['source'].toString(),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w700,
                                color: AppColors.slate400,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(LucideIcons.chevronRight,
                  size: 16, color: AppColors.slate300),
            ],
          ),
        ),
      ),
    );
  }

  /// `Analyzing` / `Structured` / `Extracted` / `Manual` — the web's
  /// `extractionBadge`. Returns an empty box when there is nothing to say.
  Widget extractionBadge(Map<String, dynamic> rec) {
    final extracted = rec['extracted'];
    final status = extracted is Map ? extracted['status'] : null;

    (IconData, String, Color, Color, Color)? spec;
    if (status == 'pending') {
      spec = (LucideIcons.refreshCw, 'Analyzing', const Color(0xFFD97706),
          const Color(0xFFFEF3C7), const Color(0xFFFDE68A));
    } else if (status == 'complete') {
      spec = (LucideIcons.checkCircle2, 'Structured', const Color(0xFF4E9E2F),
          AppColors.secondary.withValues(alpha: 0.1),
          AppColors.secondary.withValues(alpha: 0.3));
    } else if (status == 'partial') {
      spec = (LucideIcons.checkCircle2, 'Extracted', const Color(0xFF1A8FD4),
          AppColors.primary.withValues(alpha: 0.1),
          AppColors.primary.withValues(alpha: 0.2));
    } else if (status == 'failed') {
      spec = (LucideIcons.xCircle, 'Manual', AppColors.slate400,
          AppColors.slate50, AppColors.slate200);
    }
    if (spec == null) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: spec.$4,
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: spec.$5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(spec.$1, size: 9, color: spec.$3),
          const SizedBox(width: 3),
          Text(
            spec.$2.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 6.8,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.7,
              color: spec.$3,
            ),
          ),
        ],
      ),
    );
  }

  // ----------------------------------------------------------- detail sheet

  Widget _buildSheet() {
    final isDark = widget.isDarkMode;
    return ValueListenableBuilder<Map<String, dynamic>?>(
      valueListenable: _selected,
      builder: (context, rec, _) {
        if (rec == null) return const SizedBox.shrink();
        final type = typeOf(rec['type']?.toString());
        final tone = toneOf(type.tone);

        return Container(
          height: MediaQuery.sizeOf(context).height * 0.92,
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius:
                const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            children: [
              // Header
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                decoration: BoxDecoration(
                  border: Border(
                      bottom:
                          BorderSide(color: isDark ? AppColors.borderDark : AppColors.slate100)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: tone.bg,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(type.icon, size: 20, color: tone.fg),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            rec['title']?.toString() ?? '',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w900,
                              color: isDark ? Colors.white : AppColors.slate800,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            [
                              fmtDate(rec['recordDate']),
                              if (rec['source'] != null &&
                                  rec['source'].toString().isNotEmpty)
                                rec['source'].toString(),
                            ].join(' · ').toUpperCase(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.9,
                              color: AppColors.slate400,
                            ),
                          ),
                        ],
                      ),
                    ),
                    extractionBadge(rec),
                    const SizedBox(width: 8),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: Icon(LucideIcons.x,
                          size: 20,
                          color: isDark
                              ? AppColors.slate400
                              : AppColors.slate400),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
              ),
              // Content
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _filePreview(rec, isDark),
                      if (rec['description'] != null &&
                          rec['description'].toString().isNotEmpty) ...[
                        const SizedBox(height: 20),
                        _notesBox(rec['description'].toString(), isDark),
                      ],
                      ..._extractedBlocks(rec, isDark),
                      const SizedBox(height: 16),
                      Text(
                        'Extracted data is generated from your document for convenience — the original file above remains the source of truth.'
                            .tr
                            .toUpperCase(),
                        style: const TextStyle(
                          fontSize: 7.65,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.8,
                          height: 1.5,
                          color: AppColors.slate400,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              // Footer
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                decoration: BoxDecoration(
                  border: Border(
                      top: BorderSide(
                          color: isDark ? AppColors.borderDark : AppColors.slate100)),
                ),
                child: Row(
                  children: [
                    _DeleteButton(
                      onDelete: () => _deleteRecord(rec['_id'].toString()),
                    ),
                    const Spacer(),
                    ElevatedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isDark
                            ? AppColors.slate700
                            : AppColors.slate900,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 24, vertical: 11),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12)),
                      ),
                      child: Text(
                        'Close'.tr.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 7.65,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.1),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _filePreview(Map<String, dynamic> rec, bool isDark) {
    final url = resolveFileUrl(
        rec['file'] is Map ? (rec['file'] as Map)['url']?.toString() : null);
    final mime = rec['file'] is Map
        ? (rec['file'] as Map)['mimeType']?.toString() ?? ''
        : '';

    if (url.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : AppColors.slate50,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
              color: isDark ? AppColors.borderDark : AppColors.slate100),
        ),
        child: Column(
          children: [
            const Icon(LucideIcons.fileText,
                size: 32, color: AppColors.slate300),
            const SizedBox(height: 8),
            Text(
              'No file attached — manual entry'.tr,
              style: const TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w700,
                  color: AppColors.slate400),
            ),
          ],
        ),
      );
    }

    if (mime.startsWith('image/')) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : AppColors.slate50,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
              color: isDark ? AppColors.borderDark : AppColors.slate100),
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: Image.network(
            url,
            height: 320,
            fit: BoxFit.contain,
            errorBuilder: (_, _, _) => const Padding(
              padding: EdgeInsets.all(24),
              child: Icon(LucideIcons.imageOff,
                  size: 32, color: AppColors.slate300),
            ),
          ),
        ),
      );
    }

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => launchUrl(Uri.parse(url), mode: LaunchMode.platformDefault),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 20),
        decoration: BoxDecoration(
          color: AppColors.primary.withValues(alpha: 0.05),
          borderRadius: BorderRadius.circular(16),
          border:
              Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(LucideIcons.externalLink,
                size: 16, color: Color(0xFF1A8FD4)),
            const SizedBox(width: 8),
            Text(
              'Open original document'.tr.toUpperCase(),
              style: const TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.1,
                color: Color(0xFF1A8FD4),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _notesBox(String text, bool isDark) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : AppColors.slate50,
        borderRadius: BorderRadius.circular(12),
        border:
            Border.all(color: isDark ? AppColors.borderDark : AppColors.slate100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Notes'.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 7.65,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.1,
              color: AppColors.slate400,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            text,
            style: TextStyle(
              fontSize: 11.9,
              fontWeight: FontWeight.w700,
              height: 1.45,
              color: isDark ? AppColors.slate300 : AppColors.slate600,
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _extractedBlocks(Map<String, dynamic> rec, bool isDark) {
    final extracted = rec['extracted'];
    if (extracted is! Map) return const [];
    final status = extracted['status'];
    final summary = extracted['summary']?.toString();
    final fields = extracted['fields'];
    final out = <Widget>[];

    if (status == 'pending') {
      out.add(const SizedBox(height: 20));
      out.add(
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFFEF3C7),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFFDE68A)),
          ),
          child: Row(
            children: [
              const Icon(LucideIcons.refreshCw,
                  size: 16, color: Color(0xFFF59E0B)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Analyzing document...'.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: Color(0xFFB45309),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Structured data will appear here automatically.'.tr,
                      style: const TextStyle(
                        fontSize: 9.35,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFD97706),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (summary != null && summary.isNotEmpty) {
      out.add(const SizedBox(height: 20));
      out.add(
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppColors.primary.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(12),
            border:
                Border.all(color: AppColors.primary.withValues(alpha: 0.15)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Extracted summary'.tr.toUpperCase(),
                style: const TextStyle(
                  fontSize: 7.65,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: Color(0xFF1A8FD4),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                summary,
                style: TextStyle(
                  fontSize: 11.9,
                  fontWeight: FontWeight.w700,
                  height: 1.5,
                  color: isDark ? AppColors.slate300 : AppColors.slate600,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (fields is List && fields.isNotEmpty) {
      out.add(const SizedBox(height: 20));
      out.add(_fieldsTable(fields, isDark));
    }

    return out;
  }

  Widget _fieldsTable(List<dynamic> fields, bool isDark) {
    final headerStyle = const TextStyle(
      fontSize: 6.8,
      fontWeight: FontWeight.w900,
      letterSpacing: 1,
      color: AppColors.slate400,
    );

    TableRow row(List<Widget> cells, {bool last = false}) => TableRow(
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(
                color: last
                    ? Colors.transparent
                    : (isDark ? AppColors.borderDark : AppColors.slate50),
              ),
            ),
          ),
          children: [
            for (final c in cells)
              Padding(
                padding: const EdgeInsets.symmetric(
                    horizontal: 14, vertical: 10),
                child: c,
              ),
          ],
        );

    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        border:
            Border.all(color: isDark ? AppColors.borderDark : AppColors.slate200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate800 : AppColors.slate50,
              border: Border(
                  bottom: BorderSide(
                      color:
                          isDark ? AppColors.borderDark : AppColors.slate100)),
            ),
            child: Text('Extracted values'.tr.toUpperCase(),
                style: headerStyle),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minWidth: 460),
              child: Table(
                columnWidths: const {
                  0: FlexColumnWidth(1.4),
                  1: FlexColumnWidth(1.4),
                  2: FlexColumnWidth(1.2),
                  3: FlexColumnWidth(0.9),
                },
                children: [
                  row([
                    Text('Test'.tr.toUpperCase(), style: headerStyle),
                    Text('Result'.tr.toUpperCase(), style: headerStyle),
                    Text('Reference'.tr.toUpperCase(), style: headerStyle),
                    Text('Flag'.tr.toUpperCase(), style: headerStyle),
                  ]),
                  for (var i = 0; i < fields.length; i++)
                    if (fields[i] is Map)
                      _fieldRow(
                          Map<String, dynamic>.from(fields[i] as Map),
                          isDark,
                          last: i == fields.length - 1,
                          row: row),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  TableRow _fieldRow(
    Map<String, dynamic> f,
    bool isDark, {
    required bool last,
    required TableRow Function(List<Widget> cells, {bool last}) row,
  }) {
    final flag = f['flag']?.toString() ?? '';
    late final Color fg;
    late final Color bg;
    late final Color border;
    switch (flag) {
      case 'high':
      case 'critical':
        fg = const Color(0xFFEF4444);
        bg = const Color(0xFFFEF2F2);
        border = const Color(0xFFFECACA);
      case 'low':
        fg = const Color(0xFFD97706);
        bg = const Color(0xFFFEF3C7);
        border = const Color(0xFFFDE68A);
      case 'normal':
        fg = const Color(0xFF4E9E2F);
        bg = AppColors.secondary.withValues(alpha: 0.1);
        border = AppColors.secondary.withValues(alpha: 0.3);
      default:
        fg = AppColors.slate400;
        bg = AppColors.slate50;
        border = AppColors.slate200;
    }

    final valueStyle = const TextStyle(
      fontSize: 10.2,
      fontWeight: FontWeight.w900,
      color: AppColors.slate900,
    );
    final cellStyle = TextStyle(
      fontSize: 10.2,
      fontWeight: FontWeight.w700,
      color: isDark ? AppColors.slate400 : AppColors.slate400,
    );

    return row([
      Text(f['name']?.toString() ?? '',
          style: cellStyle.copyWith(
              color: isDark ? AppColors.slate300 : AppColors.slate700)),
      Row(
        children: [
          Flexible(
            child: Text(
              f['value']?.toString() ?? '',
              style: valueStyle.copyWith(
                  color: isDark ? Colors.white : AppColors.slate900),
            ),
          ),
          if (f['unit'] != null && f['unit'].toString().isNotEmpty) ...[
            const SizedBox(width: 4),
            Text(f['unit'].toString(), style: cellStyle),
          ],
        ],
      ),
      Text(
        (f['referenceRange'] == null || f['referenceRange'].toString().isEmpty)
            ? '—'
            : f['referenceRange'].toString(),
        style: cellStyle,
      ),
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(4),
          border: Border.all(color: border),
        ),
        child: Text(
          flag.toUpperCase(),
          style: TextStyle(
            fontSize: 6.8,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.7,
            color: fg,
          ),
        ),
      ),
    ], last: last);
  }
}

/// Two-step delete: one tap arms the button, the second tap deletes.
class _DeleteButton extends StatefulWidget {
  const _DeleteButton({required this.onDelete});

  final VoidCallback onDelete;

  @override
  State<_DeleteButton> createState() => _DeleteButtonState();
}

class _DeleteButtonState extends State<_DeleteButton> {
  bool _confirm = false;

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: () {
        if (_confirm) {
          widget.onDelete();
        } else {
          setState(() => _confirm = true);
        }
      },
      style: TextButton.styleFrom(
        foregroundColor: _confirm ? Colors.white : AppColors.slate400,
        backgroundColor: _confirm ? AppColors.error : Colors.transparent,
        side: _confirm
            ? BorderSide.none
            : const BorderSide(color: AppColors.slate200),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      icon: const Icon(LucideIcons.trash2, size: 14),
      label: Text(
        (_confirm ? 'Tap again to confirm' : 'Delete').tr.toUpperCase(),
        style: const TextStyle(
            fontSize: 7.65, fontWeight: FontWeight.w900, letterSpacing: 1),
      ),
    );
  }
}
