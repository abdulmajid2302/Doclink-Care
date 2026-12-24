import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';
import 'admin_shell.dart';

/// Security (web: AdminSecurity.jsx) — two-factor authentication setup,
/// backup codes, regeneration and disable.
class AdminSecurityView extends ConsumerStatefulWidget {
  const AdminSecurityView({super.key});

  @override
  ConsumerState<AdminSecurityView> createState() => _AdminSecurityViewState();
}

class _AdminSecurityViewState extends ConsumerState<AdminSecurityView> {
  bool _loading = true;
  bool _mfaEnabled = false;
  String? _error;
  String? _message;
  bool _messageError = false;

  Map<String, dynamic>? _setupData;
  final _setupCode = TextEditingController();
  final _setupSecret = TextEditingController();

  final _regenCode = TextEditingController();
  final _disablePassword = TextEditingController();
  final _disableCode = TextEditingController();

  bool _busy = false;
  bool _copiedKey = false;
  List<String>? _backupCodes;
  Timer? _copyTimer;
  Timer? _messageTimer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _copyTimer?.cancel();
    _messageTimer?.cancel();
    for (final c in [
      _setupCode,
      _setupSecret,
      _regenCode,
      _disablePassword,
      _disableCode,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  void _flash(String text, {bool error = false}) {
    _messageTimer?.cancel();
    setState(() {
      _message = text;
      _messageError = error;
    });
    _messageTimer = Timer(const Duration(seconds: 4), () {
      if (mounted) setState(() => _message = null);
    });
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ref.read(adminRepositoryProvider).mfaStatus();
      if (!mounted) return;
      setState(() {
        _mfaEnabled = data['mfaEnabled'] == true;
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

  Future<void> _startSetup() async {
    setState(() => _busy = true);
    try {
      final data = await ref.read(adminRepositoryProvider).mfaSetup();
      if (!mounted) return;
      setState(() {
        _setupData = data;
        _busy = false;
      });
      _flash('Scan the QR code with Google Authenticator or Authy');
    } on ApiException {
      if (mounted) {
        setState(() => _busy = false);
        _flash('Failed to start MFA setup', error: true);
      }
    }
  }

  Future<void> _confirmSetup() async {
    final code = _setupCode.text.replaceAll(RegExp(r'\s'), '');
    if (code.length != 6) return;
    setState(() => _busy = true);
    try {
      final secret = _setupSecret.text.replaceAll(RegExp(r'\s'), '');
      final res = await ref.read(adminRepositoryProvider).mfaVerifySetup(
            code,
            mfaSecret: secret.isEmpty ? null : secret,
          );
      if (!mounted) return;
      final data = res['data'];
      final codes = data is Map && data['backupCodes'] is List
          ? (data['backupCodes'] as List).map((e) => '$e').toList()
          : <String>[];
      setState(() {
        _mfaEnabled = true;
        _setupData = null;
        _setupCode.clear();
        _setupSecret.clear();
        _backupCodes = codes;
        _busy = false;
      });
      _flash('Two-factor authentication enabled');
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _busy = false);
        _flash(e.message.isEmpty ? 'Invalid code' : e.message, error: true);
      }
    }
  }

  Future<void> _disableMfa() async {
    if (_disablePassword.text.isEmpty || _disableCode.text.length != 6) return;
    setState(() => _busy = true);
    try {
      await ref.read(adminRepositoryProvider).mfaDisable(
            password: _disablePassword.text,
            code: _disableCode.text.replaceAll(RegExp(r'\s'), ''),
          );
      if (!mounted) return;
      setState(() {
        _mfaEnabled = false;
        _disablePassword.clear();
        _disableCode.clear();
        _backupCodes = null;
        _busy = false;
      });
      _flash('Two-factor authentication disabled');
    } on ApiException {
      if (mounted) {
        setState(() => _busy = false);
        _flash('Failed to disable MFA', error: true);
      }
    }
  }

  Future<void> _regenerate() async {
    if (_regenCode.text.length != 6) return;
    setState(() => _busy = true);
    try {
      final codes = await ref.read(adminRepositoryProvider).mfaRegenerateBackupCodes(
            code: _regenCode.text.replaceAll(RegExp(r'\s'), ''),
          );
      if (!mounted) return;
      setState(() {
        _regenCode.clear();
        _backupCodes = codes;
        _busy = false;
      });
      _flash('New backup codes generated');
    } on ApiException {
      if (mounted) {
        setState(() => _busy = false);
        _flash('Failed to regenerate backup codes', error: true);
      }
    }
  }

  Future<void> _copy(String text, {bool markKey = false}) async {
    try {
      await Clipboard.setData(ClipboardData(text: text));
      if (markKey && mounted) {
        setState(() => _copiedKey = true);
        _copyTimer?.cancel();
        _copyTimer = Timer(const Duration(seconds: 2), () {
          if (mounted) setState(() => _copiedKey = false);
        });
      }
      _flash('Copied to clipboard');
    } catch (_) {
      _flash('Copy failed', error: true);
    }
  }

  // ── Build ──────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: _CardSkeleton());
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: PortalError(message: _error!, onRetry: _load),
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 26, 20, 44),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 768),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_message != null) ...[
                AdminMessage(text: _message!, error: _messageError),
                const SizedBox(height: 14),
              ],
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: PortalColors.blue.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: const Icon(LucideIcons.shield, size: 24, color: PortalColors.blue),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Security'.tr,
                            style: const TextStyle(
                                fontSize: 26, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        const SizedBox(height: 3),
                        Text('Protect your admin account with two-factor authentication'.tr,
                            style: const TextStyle(fontSize: 13.5, color: PortalColors.body)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              _mainCard(),
              if (_backupCodes != null && _backupCodes!.isNotEmpty) ...[
                const SizedBox(height: 24),
                _backupCard(),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _mainCard() => Container(
        padding: const EdgeInsets.all(26),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(26),
          border: Border.all(color: PortalColors.line),
          boxShadow: [
            BoxShadow(color: PortalColors.ink.withValues(alpha: 0.05), blurRadius: 18, offset: const Offset(0, 9)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('STATUS'.tr,
                style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.6,
                    color: PortalColors.muted)),
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  _mfaEnabled ? LucideIcons.shieldCheck : LucideIcons.shieldOff,
                  size: 20,
                  color: _mfaEnabled ? const Color(0xFF22C55E) : PortalColors.amber,
                ),
                const SizedBox(width: 8),
                Text(
                  (_mfaEnabled ? '2FA Enabled' : '2FA Not Enabled').tr,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    color: _mfaEnabled ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              (_mfaEnabled
                      ? 'Your admin login requires a code from your authenticator app after your password.'
                      : 'Enable TOTP using Google Authenticator, Authy, or Microsoft Authenticator. No API keys required.')
                  .tr,
              style: const TextStyle(fontSize: 13.5, color: PortalColors.body, height: 1.5),
            ),
            const SizedBox(height: 22),
            if (!_mfaEnabled && _setupData == null)
              FilledButton(
                onPressed: _busy ? null : _startSetup,
                style: FilledButton.styleFrom(
                  backgroundColor: PortalColors.ink,
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                child: Text(
                  (_busy ? 'Starting…' : 'Enable Two-Factor Authentication').tr.toUpperCase(),
                  style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2),
                ),
              ),
            if (!_mfaEnabled && _setupData != null) _setupSection(),
            if (_mfaEnabled) _enabledSection(),
          ],
        ),
      );

  // ── Setup (QR + confirm) ───────────────────────────────────

  Widget _setupSection() {
    final qr = '${_setupData?['qrCodeDataUrl'] ?? ''}';
    final key = '${_setupData?['manualEntryKey'] ?? ''}';
    ImageProvider? qrImage;
    if (qr.startsWith('data:image')) {
      final b6 = qr.split(',').last;
      try {
        qrImage = MemoryImage(base64Decode(b6));
      } catch (_) {
        qrImage = null;
      }
    }

    return Container(
      padding: const EdgeInsets.only(top: 24),
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: PortalColors.line)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 200,
                height: 200,
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: PortalColors.border),
                ),
                child: qrImage != null
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: Image(image: qrImage, fit: BoxFit.contain),
                      )
                    : const Center(
                        child: Icon(LucideIcons.shield, size: 48, color: PortalColors.muted),
                      ),
              ),
              const SizedBox(width: 22),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: 8),
                    Text('1. Scan this QR code with your authenticator app'.tr,
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w700, color: Color(0xFF334155), height: 1.5)),
                    const SizedBox(height: 14),
                    Text('2. Or enter this key manually:'.tr,
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w700, color: Color(0xFF334155))),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: PortalColors.page,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(key,
                                style: const TextStyle(
                                    fontFamily: 'monospace',
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: PortalColors.ink)),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          tooltip: 'Copy',
                          onPressed: () => _copy(key, markKey: true),
                          icon: Icon(
                            _copiedKey ? LucideIcons.circleCheck : LucideIcons.copy,
                            size: 18,
                            color: _copiedKey ? const Color(0xFF22C55E) : PortalColors.body,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Text('ENTER 6-DIGIT CODE TO CONFIRM'.tr,
              style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.5,
                  color: PortalColors.muted)),
          const SizedBox(height: 8),
          SizedBox(
            width: 240,
            child: TextField(
              controller: _setupCode,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, letterSpacing: 12),
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                counterText: '',
                hintText: '000000',
                hintStyle: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, letterSpacing: 12, color: Color(0xFFCBD5E1)),
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
                filled: true,
                fillColor: PortalColors.page,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: PortalColors.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: PortalColors.border),
                ),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Text('OR PASTE MFA SECRET (OPTIONAL — FROM ABOVE KEY OR ATLAS)'.tr,
              style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.5,
                  color: PortalColors.muted)),
          const SizedBox(height: 8),
          TextField(
            controller: _setupSecret,
            style: const TextStyle(fontFamily: 'monospace', fontSize: 12.5, fontWeight: FontWeight.w700),
            onChanged: (v) => _setupSecret.text = v.toUpperCase().replaceAll(RegExp(r'\s'), ''),
            decoration: InputDecoration(
              hintText: 'MFA secret key'.tr,
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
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
          ),
          const SizedBox(height: 22),
          Row(
            children: [
              FilledButton(
                onPressed: _busy || _setupCode.text.length != 6 ? null : _confirmSetup,
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF16A34A),
                  padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                ),
                child: Text(
                  (_busy ? 'Confirming…' : 'Confirm & Enable').tr.toUpperCase(),
                  style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2),
                ),
              ),
              const SizedBox(width: 12),
              TextButton(
                onPressed: () => setState(() {
                  _setupData = null;
                  _setupCode.clear();
                }),
                style: TextButton.styleFrom(
                  backgroundColor: PortalColors.line,
                  foregroundColor: PortalColors.body,
                  padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                ),
                child: Text('Cancel'.tr.toUpperCase(),
                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Enabled (regenerate + disable) ─────────────────────────

  Widget _enabledSection() => Container(
        padding: const EdgeInsets.only(top: 24),
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: PortalColors.line)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(LucideIcons.keyRound, size: 16, color: PortalColors.blue),
                const SizedBox(width: 8),
                Text('Regenerate backup codes'.tr,
                    style: const TextStyle(
                        fontSize: 13.5, fontWeight: FontWeight.w700, color: Color(0xFF1E293B))),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _regenCode,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, letterSpacing: 4),
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      counterText: '',
                      hintText: 'Authenticator code'.tr,
                      isDense: true,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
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
                  ),
                ),
                const SizedBox(width: 12),
                FilledButton.icon(
                  onPressed: _busy || _regenCode.text.length != 6 ? null : _regenerate,
                  style: FilledButton.styleFrom(
                    backgroundColor: PortalColors.blue,
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(LucideIcons.refreshCw, size: 15),
                  label: Text('New Codes'.tr.toUpperCase(),
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1)),
                ),
              ],
            ),
            const SizedBox(height: 26),
            Container(
              padding: const EdgeInsets.only(top: 22),
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: PortalColors.line)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(LucideIcons.circleX, size: 16, color: PortalColors.red),
                      const SizedBox(width: 8),
                      Text('Disable two-factor authentication'.tr,
                          style: const TextStyle(
                              fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.red)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _disablePassword,
                    obscureText: true,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                    decoration: _inputDecoration('Your password'.tr),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _disableCode,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, letterSpacing: 4),
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    onChanged: (_) => setState(() {}),
                    decoration: _inputDecoration('Authenticator code'.tr).copyWith(counterText: ''),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: _busy ? null : _disableMfa,
                    style: FilledButton.styleFrom(
                      backgroundColor: PortalColors.red.withValues(alpha: 0.1),
                      foregroundColor: PortalColors.red,
                      side: BorderSide(color: PortalColors.red.withValues(alpha: 0.25)),
                      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 15),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                    ),
                    child: Text(
                      (_busy ? 'Disabling…' : 'Disable 2FA').tr.toUpperCase(),
                      style: const TextStyle(
                          fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );

  InputDecoration _inputDecoration(String hint) => InputDecoration(
        hintText: hint,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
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
      );

  // ── Backup codes ───────────────────────────────────────────

  Widget _backupCard() {
    final codes = _backupCodes ?? const <String>[];
    return Container(
      padding: const EdgeInsets.all(26),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: const Color(0xFFFDE68A)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Save your backup codes'.tr,
              style: const TextStyle(
                  fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF92400E))),
          const SizedBox(height: 8),
          Text(
            'Each code works once if you lose your phone. Store them securely — they will not be shown again.'
                .tr,
            style: const TextStyle(fontSize: 13, color: Color(0xFFB45309), height: 1.5),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final code in codes)
                Container(
                  width: 150,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFFDE68A)),
                  ),
                  child: Text(code,
                      style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF78350F)),
                      ),
                ),
            ],
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: () => _copy(codes.join('\n')),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFD97706),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            icon: const Icon(LucideIcons.copy, size: 14),
            label: Text('Copy all codes'.tr.toUpperCase(),
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
          ),
        ],
      ),
    );
  }
}

// ── Skeleton ─────────────────────────────────────────────────────

class _CardSkeleton extends StatelessWidget {
  const _CardSkeleton();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            height: 190,
            decoration: BoxDecoration(
              color: PortalColors.line,
              borderRadius: BorderRadius.circular(26),
            ),
          ),
        ],
      ),
    );
  }
}
