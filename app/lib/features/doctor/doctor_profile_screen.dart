import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import '../../shared/widgets/verification_code_dialog.dart';
import '../../core/l10n/app_lang.dart';

/// The doctor's own details. Saving identity fields asks for a code sent to
/// the registered email first, exactly as the backend requires.
class DoctorProfileScreen extends ConsumerStatefulWidget {
  const DoctorProfileScreen({super.key});

  @override
  ConsumerState<DoctorProfileScreen> createState() => _DoctorProfileScreenState();
}

class _DoctorProfileScreenState extends ConsumerState<DoctorProfileScreen> {
  DoctorSelf? _self;
  bool _loading = true;
  String? _error;
  bool _saving = false;
  bool _uploading = false;

  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _experience = TextEditingController();
  final _bio = TextEditingController();

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    for (final c in [_name, _phone, _experience, _bio]) {
      c.dispose();
    }
    super.dispose();
  }

  String _raw(String key) {
    final v = _self?.raw[key];
    return v == null || v.toString() == 'null' ? '' : v.toString();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final self = await _repo.fetchProfile();
      if (!mounted) return;
      setState(() {
        _self = self;
        _loading = false;
      });
      _name.text = _raw('name'.tr);
      _phone.text = _raw('phone'.tr);
      _experience.text = _raw('experience');
      _bio.text = _raw('bio');
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  Map<String, dynamic> get _changes => {
        if (_name.text.trim() != _raw('name'.tr)) 'name': _name.text.trim(),
        if (_phone.text.trim() != _raw('phone'.tr)) 'phone': _phone.text.trim(),
        if (_experience.text.trim() != _raw('experience')) 'experience': int.tryParse(_experience.text.trim()) ?? 0,
        if (_bio.text.trim() != _raw('bio')) 'bio': _bio.text.trim(),
      };

  Future<void> _save() async {
    final changes = _changes;
    if (changes.isEmpty) {
      portalToast(context, 'Nothing has changed.');
      return;
    }
    if (_name.text.trim().isEmpty) {
      portalToast(context, 'Name cannot be empty.'.tr, error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final sent = await _repo.sendProfileCode();
      if (!mounted) return;
      final verified = await VerificationCodeDialog.show(
        context,
        title: 'Confirm it is you'.tr,
        message: sent,
        onSubmit: _repo.verifyProfileCode,
        onResend: _repo.sendProfileCode,
      );
      if (!verified || !mounted) return;
      final message = await _repo.updateProfile(changes);
      if (!mounted) return;
      portalToast(context, message);
      await ref.read(sessionProvider.notifier).refreshProfile();
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _pickPhoto() async {
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1200, imageQuality: 85);
    if (file == null) return;
    final bytes = await file.readAsBytes();
    if (bytes.length > 5 * 1024 * 1024) {
      if (mounted) portalToast(context, 'Image is too large (5 MB at most).', error: true);
      return;
    }
    setState(() => _uploading = true);
    try {
      await _repo.uploadProfileImage(bytes, file.name, mimeType: file.mimeType);
      if (!mounted) return;
      portalToast(context, 'Profile photo updated.');
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Profile'.tr,
      caption: _self?.specialization,
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                  children: [
                    PortalCard(
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 30,
                            backgroundColor: PortalColors.blue.withValues(alpha: 0.12),
                            child: Text(
                              _self!.name.isEmpty ? 'D' : _self!.displayName.substring(4, 5).toUpperCase(),
                              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: PortalColors.blue),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(_self!.displayName,
                                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                Text(_raw('email'), style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                                if (_raw('pmdcNumber').isNotEmpty)
                                  Text('PMDC ${_raw('pmdcNumber')}',
                                      style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                              ],
                            ),
                          ),
                          _uploading
                              ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))
                              : IconButton(
                                  tooltip: 'Change photo'.tr,
                                  onPressed: _pickPhoto,
                                  icon: const Icon(LucideIcons.camera, size: 20, color: PortalColors.body),
                                ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    PortalLabel('Your details'.tr),
                    TextField(
                      key: const Key('pf-name'),
                      controller: _name,
                      textCapitalization: TextCapitalization.words,
                      decoration: portalInput('Full name', label: 'Name'.tr),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      key: const Key('pf-phone'),
                      controller: _phone,
                      keyboardType: TextInputType.phone,
                      decoration: portalInput('03XX XXXXXXX', label: 'Phone'.tr),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _experience,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(2)],
                      decoration: portalInput('Years', label: 'Experience (years)'.tr),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      key: const Key('pf-bio'),
                      controller: _bio,
                      minLines: 3,
                      maxLines: 6,
                      maxLength: 1000,
                      decoration: portalInput('A short introduction for patients'.tr, label: 'About you'.tr),
                    ),
                    const SizedBox(height: 12),
                    PortalCard(
                      padding: const EdgeInsets.all(14),
                      child: Row(children: [
                        const Icon(LucideIcons.badgeCheck, size: 18, color: PortalColors.emerald),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(_self!.specialization.isEmpty ? 'Specialization not set' : _self!.specialization,
                                  style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                              Text('Your verified specialty. Changing it needs re-verification, so it is done on the web.'.tr,
                                  style: TextStyle(fontSize: 11.5, color: PortalColors.body)),
                            ],
                          ),
                        ),
                      ]),
                    ),
                    const SizedBox(height: 10),
                    Row(children: [
                      Icon(LucideIcons.shieldCheck, size: 14, color: PortalColors.muted),
                      SizedBox(width: 6),
                      Expanded(
                        child: Text('For your security we email you a code before saving changes.'.tr,
                            style: TextStyle(fontSize: 11.5, color: PortalColors.muted)),
                      ),
                    ]),
                    const SizedBox(height: 18),
                    SizedBox(
                      height: 50,
                      child: FilledButton(
                        key: const Key('pf-save'),
                        style: FilledButton.styleFrom(
                          backgroundColor: PortalColors.ink,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: _saving ? null : _save,
                        child: _saving
                            ? const SizedBox(
                                width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                            : Text('Save changes'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    ),
                  ],
                ),
    );
  }
}
