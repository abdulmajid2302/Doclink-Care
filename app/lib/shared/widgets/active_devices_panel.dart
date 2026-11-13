import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import 'portal_ui.dart';
import '../../core/l10n/app_lang.dart';

/// Devices signed in to this account, with "sign out" per device and for all
/// others (`GET/DELETE {base}/sessions`, `POST {base}/sessions/revoke-others`).
/// [basePath] is e.g. `/doctor` or `/clinic/assistant`.
class ActiveDevicesPanel extends ConsumerStatefulWidget {
  const ActiveDevicesPanel({super.key, required this.basePath});

  final String basePath;

  @override
  ConsumerState<ActiveDevicesPanel> createState() => _ActiveDevicesPanelState();
}

class _ActiveDevicesPanelState extends ConsumerState<ActiveDevicesPanel> {
  List<Map<String, dynamic>> _sessions = const [];
  bool _loading = true;
  String? _error;
  final Set<String> _busy = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(apiClientProvider).get('${widget.basePath}/sessions');
      if (!mounted) return;
      setState(() {
        _sessions = [
          if (res['data'] is List)
            for (final s in res['data'] as List)
              if (s is Map) Map<String, dynamic>.from(s),
        ];
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  Future<void> _signOut(String id) async {
    setState(() => _busy.add(id));
    try {
      await ref.read(apiClientProvider).delete('${widget.basePath}/sessions/$id');
      if (mounted) portalToast(context, 'Device signed out.');
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(id));
    }
  }

  Future<void> _signOutOthers() async {
    final ok = await portalConfirm(context,
        title: 'Sign out other devices?'.tr, message: 'Every device except this one will be signed out.'.tr, confirmLabel: 'Sign out others'.tr, destructive: true);
    if (!ok) return;
    try {
      final res = await ref.read(apiClientProvider).post('${widget.basePath}/sessions/revoke-others');
      if (mounted) portalToast(context, (res['message'] ?? 'Other devices signed out.').toString());
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    }
  }

  static String _ago(Object? raw) {
    final t = DateTime.tryParse(raw?.toString() ?? '')?.toLocal();
    if (t == null) return '';
    final d = DateTime.now().difference(t);
    if (d.inMinutes < 2) return 'Active now';
    if (d.inHours < 1) return '${d.inMinutes} min ago';
    if (d.inDays < 1) return '${d.inHours} h ago';
    return '${d.inDays} d ago';
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()));
    if (_error != null) return PortalCard(child: PortalError(message: _error!, onRetry: _load, compact: true));
    final others = _sessions.where((s) => s['isCurrent'] != true).length;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final s in _sessions)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: PortalCard(
            padding: const EdgeInsets.fromLTRB(14, 10, 6, 10),
            child: Row(children: [
              Icon(
                (s['deviceLabel'] ?? '').toString().toLowerCase().contains('android') ||
                        (s['deviceLabel'] ?? '').toString().toLowerCase().contains('phone')
                    ? LucideIcons.smartphone
                    : LucideIcons.monitor,
                size: 20,
                color: s['isCurrent'] == true ? PortalColors.emerald : PortalColors.body,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text((s['deviceLabel'] ?? 'Device').toString(),
                      style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
                  Text(
                    s['isCurrent'] == true ? 'This device' : _ago(s['lastActiveAt']),
                    style: TextStyle(fontSize: 12, color: s['isCurrent'] == true ? PortalColors.emerald : PortalColors.body),
                  ),
                ]),
              ),
              if (s['isCurrent'] != true)
                _busy.contains(s['id'])
                    ? const Padding(padding: EdgeInsets.all(12), child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)))
                    : TextButton(
                        onPressed: () => _signOut(s['id'].toString()),
                        child: Text('Sign out'.tr, style: TextStyle(color: PortalColors.red, fontWeight: FontWeight.w800)),
                      ),
            ]),
          ),
        ),
      if (others > 0)
        OutlinedButton.icon(
          onPressed: _signOutOthers,
          style: OutlinedButton.styleFrom(
            foregroundColor: PortalColors.red,
            side: const BorderSide(color: Color(0xFFFECACA)),
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          icon: const Icon(LucideIcons.logOut, size: 16),
          label: Text('Sign out $others other device${others == 1 ? '' : 's'}', style: const TextStyle(fontWeight: FontWeight.w800)),
        ),
    ]);
  }
}
