import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// The doctor's clinic assistants: add one (they sign in on the assistant
/// portal), pause or resume their access, or remove them.
class DoctorAssistantsScreen extends ConsumerStatefulWidget {
  const DoctorAssistantsScreen({super.key});

  @override
  ConsumerState<DoctorAssistantsScreen> createState() => _DoctorAssistantsScreenState();
}

class _DoctorAssistantsScreenState extends ConsumerState<DoctorAssistantsScreen> {
  List<ClinicAssistant> _assistants = const [];
  int? _limit;
  bool _loading = true;
  String? _error;
  final Set<String> _busy = {};

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _assistants.isEmpty;
      _error = null;
    });
    try {
      final (list, limit) = await _repo.fetchAssistants();
      if (!mounted) return;
      setState(() {
        _assistants = list;
        _limit = limit;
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

  bool get _atLimit => _limit != null && _assistants.length >= _limit!;

  Future<void> _add() async {
    final message = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const _AddAssistantScreen()),
    );
    if (message != null && mounted) {
      portalToast(context, message);
      _load();
    }
  }

  Future<void> _toggle(ClinicAssistant a) async {
    setState(() => _busy.add(a.id));
    try {
      await _repo.toggleAssistant(a.id);
      if (mounted) portalToast(context, a.isActive ? '${a.name} paused.' : '${a.name} can sign in again.');
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(a.id));
    }
  }

  Future<void> _delete(ClinicAssistant a) async {
    final ok = await portalConfirm(
      context,
      title: 'Remove {name}?'.trf({'name': a.name}),
      message: 'They will be signed out and can no longer use the clinic desk.'.tr,
      confirmLabel: 'Remove'.tr,
      destructive: true,
    );
    if (!ok) return;
    setState(() => _busy.add(a.id));
    try {
      await _repo.deleteAssistant(a.id);
      if (mounted) portalToast(context, '${a.name} removed.');
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(a.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Clinic assistants'.tr,
      caption: _loading ? null : (_limit == null ? '{n} assistants' : '{n} of {max} assistants').trf({'n': _assistants.length, 'max': _limit}),
      floatingActionButton: _loading || _error != null || _atLimit
          ? null
          : FloatingActionButton.extended(
              onPressed: _add,
              backgroundColor: PortalColors.ink,
              foregroundColor: Colors.white,
              icon: const Icon(LucideIcons.userPlus, size: 18),
              label: Text('Add assistant'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                    children: [
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF0F9FF),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFBAE6FD)),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(LucideIcons.info, size: 16, color: Color(0xFF0369A1)),
                            SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                ('Assistants run your front desk: they check patients in, call the next token, book walk-ins '
                                'and confirm requests. They never see your chats or earnings.').tr,
                                style: TextStyle(fontSize: 12, color: Color(0xFF075985), height: 1.4),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (_assistants.isEmpty)
                        PortalNotice(
                          icon: LucideIcons.userCog,
                          title: 'No assistants yet'.tr,
                          message: 'Add your receptionist so they can manage the queue and bookings.'.tr,
                          actionLabel: 'Add assistant'.tr,
                          onAction: _add,
                          compact: true,
                        ),
                      if (_atLimit)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Text('You have reached the limit of {n} assistants.'.trf({'n': _limit}),
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.amber)),
                        ),
                      for (final a in _assistants)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: PortalCard(
                            padding: const EdgeInsets.all(14),
                            child: Row(
                              children: [
                                CircleAvatar(
                                  radius: 22,
                                  backgroundColor:
                                      (a.isActive ? PortalColors.emerald : PortalColors.muted).withValues(alpha: 0.14),
                                  child: Text(a.name[0].tr.toUpperCase(),
                                      style: TextStyle(
                                          fontWeight: FontWeight.w900,
                                          color: a.isActive ? PortalColors.emerald : PortalColors.muted)),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(a.name.tr,
                                          style: const TextStyle(
                                              fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                      Text([a.email, if (a.phone.isNotEmpty) a.phone].join(' · '),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                                      const SizedBox(height: 4),
                                      Text(a.isActive ? 'ACTIVE' : 'PAUSED',
                                          style: TextStyle(
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w900,
                                              letterSpacing: 1,
                                              color: a.isActive ? PortalColors.emerald : PortalColors.muted)),
                                    ],
                                  ),
                                ),
                                if (_busy.contains(a.id))
                                  const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))
                                else ...[
                                  Switch(
                                    value: a.isActive,
                                    activeTrackColor: PortalColors.emerald,
                                    onChanged: (_) => _toggle(a),
                                  ),
                                  IconButton(
                                    tooltip: 'Remove ${a.name}',
                                    onPressed: () => _delete(a),
                                    icon: const Icon(LucideIcons.trash2, size: 18, color: PortalColors.red),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
    );
  }
}

class _AddAssistantScreen extends ConsumerStatefulWidget {
  const _AddAssistantScreen();

  @override
  ConsumerState<_AddAssistantScreen> createState() => _AddAssistantScreenState();
}

class _AddAssistantScreenState extends ConsumerState<_AddAssistantScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  bool _hide = true;
  bool _saving = false;

  @override
  void dispose() {
    for (final c in [_name, _email, _phone, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    if (_saving || !(_form.currentState?.validate() ?? false)) return;
    setState(() => _saving = true);
    try {
      final message = await ref.read(doctorRepositoryProvider).createAssistant(
            name: _name.text,
            email: _email.text,
            password: _password.text,
            phone: _phone.text,
          );
      if (mounted) Navigator.pop(context, message);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
      setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Add assistant'.tr,
      caption: 'They sign in on the Clinic Assistant portal'.tr,
      backTo: '/doctor/assistants',
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            TextFormField(
              key: const Key('as-name'),
              controller: _name,
              textCapitalization: TextCapitalization.words,
              decoration: portalInput('Full name', label: 'Name'.tr),
              validator: (v) => (v ?? '').trim().isEmpty ? 'Name is required.' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              key: const Key('as-email'),
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: portalInput('name@example.com', label: 'Email (used to sign in)'.tr),
              validator: (v) =>
                  RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch((v ?? '').trim()) ? null : 'Enter a valid email.',
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              decoration: portalInput('03XX XXXXXXX', label: 'Phone (optional)'.tr),
            ),
            const SizedBox(height: 12),
            TextFormField(
              key: const Key('as-password'),
              controller: _password,
              obscureText: _hide,
              autofillHints: const [AutofillHints.newPassword],
              decoration: portalInput('At least 6 characters'.tr, label: 'Temporary password'.tr).copyWith(
                suffixIcon: IconButton(
                  tooltip: _hide ? 'Show password' : 'Hide password',
                  icon: Icon(_hide ? LucideIcons.eye : LucideIcons.eyeOff, size: 18),
                  onPressed: () => setState(() => _hide = !_hide),
                ),
              ),
              validator: (v) => (v ?? '').length < 6 ? 'Password must be at least 6 characters.' : null,
            ),
            const SizedBox(height: 8),
            Text('Share it with your assistant privately. They can change it after signing in.'.tr,
                style: TextStyle(fontSize: 11.5, color: PortalColors.muted)),
            const SizedBox(height: 20),
            SizedBox(
              height: 50,
              child: FilledButton(
                key: const Key('as-save'),
                style: FilledButton.styleFrom(
                  backgroundColor: PortalColors.ink,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : Text('Create assistant login'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
