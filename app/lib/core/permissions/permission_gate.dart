import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:permission_handler/permission_handler.dart';

import '../constants/app_colors.dart';
import '../l10n/app_lang.dart';

enum AppPermission { microphone, camera, location }

/// Asks for a device permission the friendly way: first a short sheet in
/// plain words saying why DocLink needs it, then the system prompt. When the
/// patient turned it off for good, the sheet offers to open Settings.
class PermissionGate {
  PermissionGate._();

  static Permission _permission(AppPermission kind) => switch (kind) {
    AppPermission.microphone => Permission.microphone,
    AppPermission.camera => Permission.camera,
    AppPermission.location => Permission.locationWhenInUse,
  };

  static (IconData, String, String) _copy(AppPermission kind) => switch (kind) {
    AppPermission.microphone => (
      LucideIcons.mic,
      'Speak instead of typing',
      'DocLink uses your microphone only while you are recording, to turn your voice into text. '
          'The recording is sent securely, changed into text, and then deleted.',
    ),
    AppPermission.camera => (
      LucideIcons.camera,
      'Take a photo of the problem',
      'DocLink uses your camera only when you take a photo — for example of a rash, a wound or a report — '
          'so the assistant or your doctor can see it.',
    ),
    AppPermission.location => (
      LucideIcons.mapPin,
      'Find doctors near you',
      'DocLink uses your location once to find your city and show nearby doctors. We do not track you.',
    ),
  };

  /// True when the permission is granted (or the platform asks by itself,
  /// like a browser). Never throws.
  static Future<bool> ensure(BuildContext context, AppPermission kind) async {
    if (kIsWeb) return true; // the browser shows its own prompt
    final permission = _permission(kind);
    PermissionStatus status;
    try {
      status = await permission.status;
    } catch (_) {
      return true; // plugin not available (tests / desktop): let the feature try
    }
    if (status.isGranted || status.isLimited) return true;
    if (!context.mounted) return false;

    final blocked = status.isPermanentlyDenied || status.isRestricted;
    final allow = await _explain(context, kind, blocked: blocked);
    if (allow != true) return false;
    if (blocked) {
      await openAppSettings();
      return false;
    }
    try {
      final result = await permission.request();
      return result.isGranted || result.isLimited;
    } catch (_) {
      return false;
    }
  }

  static Future<bool?> _explain(BuildContext context, AppPermission kind, {required bool blocked}) {
    final (icon, title, body) = _copy(kind);
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return SafeArea(
          child: SingleChildScrollView(
            child: Container(
              key: Key('permission-sheet-${kind.name}'),
              margin: const EdgeInsets.all(12),
              padding: const EdgeInsets.fromLTRB(20, 22, 20, 16),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate900 : Colors.white,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(color: const Color(0xFFE0F2FE), borderRadius: BorderRadius.circular(18)),
                    child: Icon(icon, color: const Color(0xFF0369A1), size: 26),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    title.tr,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: isDark ? AppColors.slate100 : AppColors.slate900,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    blocked ? '${body.tr}\n\n${'This is turned off. Open Settings and allow it for DocLink.'.tr}' : body.tr,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.45,
                      color: isDark ? AppColors.slate400 : AppColors.slate500,
                    ),
                  ),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      key: const Key('permission-allow'),
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0369A1),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: () => Navigator.of(ctx).pop(true),
                      child: Text(
                        (blocked ? 'Open Settings' : 'Allow').tr,
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                  TextButton(
                    key: const Key('permission-not-now'),
                    onPressed: () => Navigator.of(ctx).pop(false),
                    child: Text('Not now'.tr, style: TextStyle(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
