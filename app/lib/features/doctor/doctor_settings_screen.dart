import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/active_devices_panel.dart';
import '../../shared/widgets/portal_ui.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Doctor account settings: real verification status, signed-in devices and
/// password change. (Language and push notifications are not in the app yet,
/// so they are not shown.)
class DoctorSettingsScreen extends ConsumerWidget {
  const DoctorSettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(sessionProvider).user;
    final status = (user['verificationStatus'] ?? (user['isApproved'] == true ? 'approved' : '')).toString();
    final pmdc = (user['pmdcNumber'] ?? '').toString();
    final (statusLabel, statusColor, statusIcon) = switch (status) {
      'approved' => ('Verified', PortalColors.emerald, LucideIcons.badgeCheck),
      'pending' => ('Waiting for admin review', PortalColors.amber, LucideIcons.hourglass),
      'rejected' => ('Not approved', PortalColors.red, LucideIcons.circleX),
      _ => ('Unknown', PortalColors.muted, LucideIcons.circleHelp),
    };

    return DoctorPage(
      title: 'Settings'.tr,
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          const PortalLabel('Verification'),
          PortalCard(
            child: Row(children: [
              Icon(statusIcon, color: statusColor),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(statusLabel.tr, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: statusColor)),
                  Text(pmdc.isEmpty ? 'No PMDC number on file'.tr : 'PMDC $pmdc',
                      style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
                ]),
              ),
            ]),
          ),
          const SizedBox(height: 20),
          const PortalLabel('Account'),
          _tile(context, LucideIcons.userCheck, 'Profile', 'Name, phone, bio', () => context.push('/doctor/profile')),
          _tile(context, LucideIcons.building2, 'Clinics'.tr, 'Locations, fees and hours', () => context.push('/doctor/clinics')),
          _tile(context, LucideIcons.keyRound, 'Change password', 'Other devices are signed out', () => _changePassword(context, ref)),
          const SizedBox(height: 20),
          const PortalLabel('Signed-in devices'),
          const ActiveDevicesPanel(basePath: '/doctor'),
          const SizedBox(height: 24),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: PortalColors.red,
              side: const BorderSide(color: Color(0xFFFECACA)),
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            onPressed: () async {
              final ok = await portalConfirm(context,
                  title: 'Sign out?'.tr, message: 'You will need to sign in again.'.tr, confirmLabel: 'Sign out'.tr, destructive: true);
              if (ok) await ref.read(sessionProvider.notifier).logout();
            },
            icon: const Icon(LucideIcons.logOut, size: 16),
            label: Text('Sign out'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
          ),
        ],
      ),
    );
  }

  Widget _tile(BuildContext context, IconData icon, String title, String subtitle, VoidCallback onTap) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: PortalCard(
          onTap: onTap,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(children: [
            Icon(icon, size: 20, color: PortalColors.blue),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title.tr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                Text(subtitle.tr, style: const TextStyle(fontSize: 12, color: PortalColors.body)),
              ]),
            ),
            const Icon(LucideIcons.chevronRight, size: 18, color: PortalColors.muted),
          ]),
        ),
      );

  Future<void> _changePassword(BuildContext context, WidgetRef ref) async {
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => const _ChangePasswordSheet(path: '/doctor/change-password'),
    );
    if (changed == true && context.mounted) portalToast(context, 'Password changed. Other devices were signed out.');
  }
}

class _ChangePasswordSheet extends ConsumerStatefulWidget {
  const _ChangePasswordSheet({required this.path});
  final String path;

  @override
  ConsumerState<_ChangePasswordSheet> createState() => _ChangePasswordSheetState();
}

class _ChangePasswordSheetState extends ConsumerState<_ChangePasswordSheet> {
  final _current = TextEditingController();
  final _next = TextEditingController();
  bool _hide = true;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _current.dispose();
    _next.dispose();
    super.dispose();
  }

  bool get _ok =>
      _next.text.length >= 8 &&
      RegExp(r'[A-Z]').hasMatch(_next.text) &&
      RegExp(r'[a-z]').hasMatch(_next.text) &&
      RegExp(r'\d').hasMatch(_next.text);

  Future<void> _save() async {
    if (_current.text.isEmpty || !_ok) {
      setState(() => _error = 'Enter your current password and a new one with 8+ characters, a capital, a small letter and a number.'.tr);
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(apiClientProvider).put(widget.path, body: {'currentPassword': _current.text, 'newPassword': _next.text});
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 20, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Change password'.tr, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        const SizedBox(height: 16),
        TextField(controller: _current, obscureText: _hide, decoration: portalInput('Current password')),
        const SizedBox(height: 12),
        TextField(
          controller: _next,
          obscureText: _hide,
          onChanged: (_) => setState(() {}),
          decoration: portalInput('New password').copyWith(
            suffixIcon: IconButton(
              tooltip: _hide ? 'Show passwords' : 'Hide passwords',
              icon: Icon(_hide ? LucideIcons.eye : LucideIcons.eyeOff, size: 20),
              onPressed: () => setState(() => _hide = !_hide),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          _ok ? 'Strong enough ✓' : '8+ characters with a capital, a small letter and a number',
          style: TextStyle(fontSize: 12, color: _ok ? PortalColors.emerald : PortalColors.muted, fontWeight: FontWeight.w600),
        ),
        if (_error != null) ...[
          const SizedBox(height: 10),
          Text(_error!, style: const TextStyle(fontSize: 12.5, color: PortalColors.red, fontWeight: FontWeight.w600)),
        ],
        const SizedBox(height: 16),
        SizedBox(
          height: 52,
          child: FilledButton(
            style: FilledButton.styleFrom(backgroundColor: PortalColors.ink, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
            onPressed: _busy ? null : _save,
            child: _busy
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : Text('Save new password'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
          ),
        ),
      ]),
    );
  }
}
