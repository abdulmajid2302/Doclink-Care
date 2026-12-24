import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_doctor_modals.dart';
import 'admin_repository.dart';
import 'admin_shell.dart';

/// Broadcast Announcements (web: AdminBroadcast.jsx) — publish notices to
/// the doctor portal and manage the active list.
class AdminBroadcastView extends ConsumerStatefulWidget {
  const AdminBroadcastView({super.key});

  @override
  ConsumerState<AdminBroadcastView> createState() => _AdminBroadcastViewState();
}

class _AdminBroadcastViewState extends ConsumerState<AdminBroadcastView> {
  List<Map<String, dynamic>> _announcements = [];
  bool _loading = true;
  String? _error;
  Timer? _messageTimer;
  String? _message;
  bool _messageError = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _messageTimer?.cancel();
    super.dispose();
  }

  void _flash(String text, {bool error = false}) {
    _messageTimer?.cancel();
    setState(() {
      _message = text;
      _messageError = error;
    });
    _messageTimer = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _message = null);
    });
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await ref.read(adminRepositoryProvider).announcements();
      if (!mounted) return;
      setState(() {
        _announcements = rows;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.message;
        });
      }
    }
  }

  Future<void> _create() async {
    final result = await showAdminAnnouncementDialog(context);
    if (result == null || !mounted) return;
    final title = result['title'] ?? '';
    final message = result['message'] ?? '';
    if (title.isEmpty || message.isEmpty) {
      _flash('Title and message are required', error: true);
      return;
    }
    try {
      await ref.read(adminRepositoryProvider).createAnnouncement(
            title: title,
            message: message,
            target: result['target'] ?? 'doctors',
            type: result['type'] ?? 'info',
          );
      _flash('Announcement broadcast successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash('Could not publish announcement. Please try again.', error: true);
      if (mounted) portalToast(context, e.message, error: true);
    }
  }

  Future<void> _delete(Map<String, dynamic> a) async {
    final ok = await portalConfirm(
      context,
      title: 'Delete',
      message: 'Delete this announcement?',
      confirmLabel: 'Delete',
      destructive: true,
    );
    if (!ok || !mounted) return;
    try {
      await ref.read(adminRepositoryProvider).deleteAnnouncement('${a['_id']}');
      _flash('Deleted');
      setState(() => _announcements.removeWhere((x) => x['_id'] == a['_id']));
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_announcements.isEmpty && _loading) {
      return const Center(child: _ListSkeleton());
    }
    if (_error != null && _announcements.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: PortalError(message: _error!, onRetry: _load),
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, c) {
        final pad = c.maxWidth >= 1024 ? 32.0 : 16.0;
        return SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(pad, 26, pad, 44),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1024),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_message != null) ...[
                    AdminMessage(text: _message!, error: _messageError),
                    const SizedBox(height: 14),
                  ],
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            RichText(
                              text: const TextSpan(children: [
                                TextSpan(
                                  text: 'Broadcast ',
                                  style: TextStyle(
                                      fontSize: 34,
                                      fontWeight: FontWeight.w900,
                                      color: PortalColors.ink,
                                      letterSpacing: -0.5),
                                ),
                                TextSpan(
                                  text: 'Announcements',
                                  style: TextStyle(
                                      fontSize: 34,
                                      fontWeight: FontWeight.w900,
                                      color: PortalColors.blue),
                                ),
                              ]),
                            ),
                            const SizedBox(height: 5),
                            Text('SEND NOTICES STRICTLY TO THE DOCTOR PORTAL'.tr,
                                style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 2.2,
                                    color: PortalColors.muted)),
                          ],
                        ),
                      ),
                      const SizedBox(width: 16),
                      FilledButton.icon(
                        onPressed: _create,
                        style: FilledButton.styleFrom(
                          backgroundColor: PortalColors.blue,
                          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          elevation: 0,
                        ),
                        icon: const Icon(LucideIcons.plus, size: 17),
                        label: Text('New Announcement'.tr,
                            style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.8)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 26),
                  if (_announcements.isEmpty)
                    _empty()
                  else
                    for (final a in _announcements) _card(a),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _empty() => Container(
        padding: const EdgeInsets.symmetric(vertical: 64),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: PortalColors.border),
        ),
        child: Column(
          children: [
            const Icon(LucideIcons.megaphone, size: 62, color: Color(0xFFE2E8F0)),
            const SizedBox(height: 16),
            Text('NO ANNOUNCEMENTS YET'.tr,
                style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.8,
                    color: Color(0xFFCBD5E1)),
            ),
            const SizedBox(height: 6),
            Text('Click "New Announcement" to broadcast a message'.tr,
                style: const TextStyle(fontSize: 12, color: PortalColors.muted)),
          ],
        ),
      );

  Widget _card(Map<String, dynamic> a) {
    final type = '${a['type'] ?? 'info'}';
    final target = '${a['target'] ?? 'doctors'}';
    final expired = _isExpired('${a['expiresAt'] ?? ''}');
    final cfg = _typeCfg(type);

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: cfg.$4),
        boxShadow: [
          BoxShadow(color: PortalColors.ink.withValues(alpha: 0.04), blurRadius: 16, offset: const Offset(0, 8)),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 48,
            height: 48,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: cfg.$2,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Icon(cfg.$1, size: 24, color: cfg.$3),
          ),
          const SizedBox(width: 18),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text('${a['title'] ?? ''}'.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.3,
                            color: PortalColors.ink)),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: cfg.$2,
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(color: cfg.$4),
                      ),
                      child: Text(cfg.$5.tr.toUpperCase(),
                          style: TextStyle(
                              fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: cfg.$3)),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(target == 'doctors' ? LucideIcons.stethoscope : LucideIcons.globe,
                            size: 11, color: PortalColors.muted),
                        const SizedBox(width: 4),
                        Text(
                          (target == 'doctors' ? 'Doctors Only' : 'Everyone').tr,
                          style: const TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w700,
                              color: PortalColors.muted),
                        ),
                      ],
                    ),
                    if (expired)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: PortalColors.line,
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: Text('Expired'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.8,
                                color: PortalColors.muted)),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Text('${a['message'] ?? ''}',
                    style: const TextStyle(
                        fontSize: 13.5, color: Color(0xFF475569), height: 1.55)),
                const SizedBox(height: 9),
                Text(
                  'Published ${fmtAdminDate(a['createdAt'])} · Expires ${fmtAdminDate(a['expiresAt'])}'
                      .tr,
                  style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.8,
                      color: PortalColors.muted),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          IconButton(
            tooltip: 'Delete',
            onPressed: () => _delete(a),
            icon: const Icon(LucideIcons.trash2, size: 17, color: PortalColors.muted),
          ),
        ],
      ),
    );
  }

  bool _isExpired(String iso) {
    final d = DateTime.tryParse(iso);
    return d != null && d.isBefore(DateTime.now());
  }

  /// (icon, tint bg, color, border, label) per announcement type.
  (IconData, Color, Color, Color, String) _typeCfg(String type) => switch (type) {
        'warning' => (
            LucideIcons.alertTriangle,
            const Color(0x1AF59E0B),
            const Color(0xFFF59E0B),
            const Color(0x33F59E0B),
            'Warning',
          ),
        'success' => (
            LucideIcons.circleCheck,
            const Color(0x1A7ED957),
            const Color(0xFF5CBF38),
            const Color(0x337ED957),
            'Success',
          ),
        'urgent' => (
            LucideIcons.zap,
            const Color(0x1AEF4444),
            const Color(0xFFEF4444),
            const Color(0x33EF4444),
            'Urgent',
          ),
        _ => (
            LucideIcons.info,
            const Color(0x1A38B6FF),
            const Color(0xFF38B6FF),
            const Color(0x3338B6FF),
            'Info',
          ),
      };
}

// ── Create dialog (web: New Announcement modal) ──────────────────

/// Returns `{title, message, target, type}`, or null when cancelled.
Future<Map<String, String>?> showAdminAnnouncementDialog(BuildContext context) {
  return showDialog<Map<String, String>>(
    context: context,
    builder: (ctx) => const _AnnouncementDialog(),
  );
}

class _AnnouncementDialog extends StatefulWidget {
  const _AnnouncementDialog();

  @override
  State<_AnnouncementDialog> createState() => _AnnouncementDialogState();
}

class _AnnouncementDialogState extends State<_AnnouncementDialog> {
  final _title = TextEditingController();
  final _message = TextEditingController();
  String _type = 'info';
  String _target = 'doctors';

  @override
  void dispose() {
    _title.dispose();
    _message.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(40)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(30),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('NEW ANNOUNCEMENT'.tr,
                            style: const TextStyle(
                                fontSize: 22, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        const SizedBox(height: 3),
                        Text('BROADCAST TO PLATFORM USERS'.tr,
                            style: const TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1.6,
                                color: PortalColors.muted)),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(LucideIcons.x, size: 21, color: PortalColors.muted),
                  ),
                ],
              ),
              const SizedBox(height: 22),
              CustomTextField(
                label: 'Title'.tr,
                controller: _title,
                hint: 'System Maintenance Notice...',
              ),
              const SizedBox(height: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CustomTextField(
                    label: 'Message'.tr,
                    controller: _message,
                    hint: 'Write your announcement here...',
                    maxLines: 4,
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: 5),
                  Text('${_message.text.length}/1000',
                      style: const TextStyle(
                          fontSize: 9.5, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Target Audience'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.2,
                                color: PortalColors.body)),
                        const SizedBox(height: 7),
                        DropdownButtonFormField<String>(
                          initialValue: _target,
                          style: const TextStyle(
                              fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink),
                          decoration: InputDecoration(
                            isDense: true,
                            contentPadding:
                                const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                            filled: true,
                            fillColor: PortalColors.page,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(color: PortalColors.border),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(color: PortalColors.border),
                            ),
                          ),
                          items: [
                            DropdownMenuItem(value: 'doctors', child: Text('Doctors Only'.tr)),
                          ],
                          onChanged: (v) => setState(() => _target = v ?? 'doctors'),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Message Type'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.2,
                                color: PortalColors.body)),
                        const SizedBox(height: 7),
                        DropdownButtonFormField<String>(
                          initialValue: _type,
                          style: const TextStyle(
                              fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink),
                          decoration: InputDecoration(
                            isDense: true,
                            contentPadding:
                                const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                            filled: true,
                            fillColor: PortalColors.page,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(color: PortalColors.border),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(color: PortalColors.border),
                            ),
                          ),
                          items: [
                            DropdownMenuItem(value: 'info', child: Text('Info'.tr)),
                            DropdownMenuItem(value: 'warning', child: Text('Warning'.tr)),
                            DropdownMenuItem(value: 'success', child: Text('Success'.tr)),
                            DropdownMenuItem(value: 'urgent', child: Text('Urgent'.tr)),
                          ],
                          onChanged: (v) => setState(() => _type = v ?? 'info'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 26),
              Row(
                children: [
                  Expanded(
                    child: TextButton(
                      onPressed: () => Navigator.pop(context),
                      style: TextButton.styleFrom(
                        backgroundColor: PortalColors.line,
                        foregroundColor: PortalColors.body,
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape:
                            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      child: Text('Cancel'.tr.toUpperCase(),
                          style: const TextStyle(
                              fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: FilledButton.icon(
                      onPressed: () => Navigator.pop(context, <String, String>{
                        'title': _title.text.trim(),
                        'message': _message.text.trim(),
                        'target': _target,
                        'type': _type,
                      }),
                      style: FilledButton.styleFrom(
                        backgroundColor: PortalColors.blue,
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape:
                            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      icon: const Icon(LucideIcons.megaphone, size: 16),
                      label: Text('Publish Announcement'.tr.toUpperCase(),
                          style: const TextStyle(
                              fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Skeleton ─────────────────────────────────────────────────────

class _ListSkeleton extends StatelessWidget {
  const _ListSkeleton();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < 3; i++)
            Container(
              height: 110,
              margin: const EdgeInsets.only(bottom: 16),
              decoration: BoxDecoration(
                color: PortalColors.line,
                borderRadius: BorderRadius.circular(28),
              ),
            ),
        ],
      ),
    );
  }
}
