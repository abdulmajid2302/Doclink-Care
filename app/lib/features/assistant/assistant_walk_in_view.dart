import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/assistant_repository.dart';
import '../../core/l10n/app_lang.dart';

/// Walk-in desk: patient details, then a free fixed slot, then book. The
/// backend registers the patient (or finds them by phone) and confirms the
/// appointment in one step.
class AssistantWalkInView extends ConsumerStatefulWidget {
  const AssistantWalkInView({super.key, this.onBooked, this.onOpenQueue});

  final VoidCallback? onBooked;
  final VoidCallback? onOpenQueue;

  @override
  ConsumerState<AssistantWalkInView> createState() => _AssistantWalkInViewState();
}

class _AssistantWalkInViewState extends ConsumerState<AssistantWalkInView> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _notes = TextEditingController();
  String _gender = '';

  List<DeskDay> _days = const [];
  List<DeskClinic> _clinics = const [];
  String? _clinicId;
  int _dayIndex = 0;
  DeskSlot? _slot;
  bool _loadingSlots = true;
  String? _slotsError;
  bool _booking = false;
  WalkInResult? _result;

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _loadSlots();
  }

  @override
  void dispose() {
    for (final c in [_name, _phone, _email, _notes]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _loadSlots() async {
    setState(() {
      _loadingSlots = true;
      _slotsError = null;
      _slot = null;
    });
    try {
      final (days, clinics) = await _repo.fetchSlots(clinicId: _clinicId);
      if (!mounted) return;
      setState(() {
        _days = days;
        _clinics = clinics;
        final firstOpen = days.indexWhere((d) => d.free > 0);
        _dayIndex = firstOpen < 0 ? 0 : firstOpen;
        _loadingSlots = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _slotsError = e.message;
        _loadingSlots = false;
      });
    }
  }

  Future<void> _book() async {
    if (!(_form.currentState?.validate() ?? false)) return;
    final slot = _slot;
    if (slot == null || _days.isEmpty) {
      portalToast(context, 'Choose a free time slot.', error: true);
      return;
    }
    setState(() => _booking = true);
    try {
      final result = await _repo.registerWalkIn(
        name: _name.text,
        phone: _phone.text,
        email: _email.text,
        gender: _gender,
        notes: _notes.text,
        date: _days[_dayIndex].date,
        time: slot.time,
        clinicId: slot.clinicId.isNotEmpty ? slot.clinicId : _clinicId,
      );
      if (!mounted) return;
      setState(() {
        _result = result;
        _booking = false;
      });
      widget.onBooked?.call();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _booking = false);
      portalToast(context, e.message, error: true);
      if (e.statusCode == 409 || e.message.toLowerCase().contains('slot'.tr)) _loadSlots();
    }
  }

  void _reset() {
    for (final c in [_name, _phone, _email, _notes]) {
      c.clear();
    }
    setState(() {
      _gender = '';
      _result = null;
    });
    _loadSlots();
  }

  @override
  Widget build(BuildContext context) {
    if (_result != null) return _success(_result!);
    return Form(
      key: _form,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          const PortalLabel('1 · Patient'),
          TextFormField(
            key: const Key('wi-name'),
            controller: _name,
            textCapitalization: TextCapitalization.words,
            decoration: portalInput('Full name', label: 'Name'.tr),
            validator: (v) => (v ?? '').trim().isEmpty ? 'Patient name is required.' : null,
          ),
          const SizedBox(height: 10),
          TextFormField(
            key: const Key('wi-phone'),
            controller: _phone,
            keyboardType: TextInputType.phone,
            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9+]')), LengthLimitingTextInputFormatter(13)],
            decoration: portalInput('03001234567', label: 'Mobile number'.tr),
            validator: (v) {
              final d = (v ?? '').replaceAll(RegExp(r'\D'), '');
              final ok = RegExp(r'^(03\d{9}|923\d{9})$').hasMatch(d);
              return ok ? null : 'Enter a valid Pakistani mobile number (e.g. 03001234567).'.tr;
            },
          ),
          const SizedBox(height: 10),
          Row(children: [
            for (final (value, label) in const [('male', 'Male'), ('female', 'Female'), ('other', 'Other')]) ...[
              Expanded(
                child: ChoiceChip(
                  label: SizedBox(width: double.infinity, child: Text(label.tr, textAlign: TextAlign.center)),
                  selected: _gender == value,
                  onSelected: (on) => setState(() => _gender = on ? value : ''),
                  showCheckmark: false,
                  selectedColor: PortalColors.ink,
                  labelStyle: TextStyle(
                    fontWeight: FontWeight.w800,
                    color: _gender == value ? Colors.white : PortalColors.body,
                  ),
                ),
              ),
              if (value != 'other') const SizedBox(width: 8),
            ],
          ]),
          const SizedBox(height: 10),
          TextFormField(
            controller: _email,
            keyboardType: TextInputType.emailAddress,
            decoration: portalInput('Optional'.tr, label: 'Email'.tr),
            validator: (v) {
              final t = (v ?? '').trim();
              return t.isEmpty || RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(t) ? null : 'Enter a valid email.';
            },
          ),
          const SizedBox(height: 10),
          TextFormField(
            controller: _notes,
            maxLines: 2,
            maxLength: 500,
            decoration: portalInput('Reason for visit (optional)', label: 'Notes'.tr),
          ),
          const SizedBox(height: 18),
          PortalLabel(
            '2 · Time slot',
            trailing: IconButton(
              tooltip: 'Refresh slots'.tr,
              visualDensity: VisualDensity.compact,
              onPressed: _loadSlots,
              icon: const Icon(LucideIcons.refreshCw, size: 15, color: PortalColors.body),
            ),
          ),
          if (_clinics.length > 1) ...[
            PortalChips(
              options: [('', 'All clinics'), for (final c in _clinics) (c.id, c.name)],
              selected: _clinicId ?? '',
              onSelected: (v) {
                setState(() => _clinicId = v.isEmpty ? null : v);
                _loadSlots();
              },
            ),
            const SizedBox(height: 10),
          ],
          _slotPicker(),
          const SizedBox(height: 20),
          SizedBox(
            height: 52,
            child: FilledButton.icon(
              key: const Key('wi-book'),
              style: FilledButton.styleFrom(
                backgroundColor: PortalColors.ink,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              onPressed: _booking ? null : _book,
              icon: _booking
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(LucideIcons.check, size: 18),
              label: Text(
                _slot == null ? 'Register & book'.tr : 'Book {time}'.trf({'time': _slot!.displayTime}),
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _slotPicker() {
    if (_loadingSlots) {
      return const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
    }
    if (_slotsError != null) return PortalCard(child: PortalError(message: _slotsError!, onRetry: _loadSlots, compact: true));
    if (_days.isEmpty || _days.every((d) => d.slots.isEmpty)) {
      return PortalCard(
        child: PortalNotice(
          icon: LucideIcons.calendarX,
          title: 'No slots in the next two weeks'.tr,
          message: 'The doctor has no open clinic timings. Ask them to set timings on the website.'.tr,
          compact: true,
        ),
      );
    }
    final day = _days[_dayIndex];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 64,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: _days.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (_, i) {
              final d = _days[i];
              final active = i == _dayIndex;
              final date = DateTime.tryParse(d.date);
              return GestureDetector(
                onTap: () => setState(() {
                  _dayIndex = i;
                  _slot = null;
                }),
                child: Container(
                  width: 62,
                  decoration: BoxDecoration(
                    color: active ? PortalColors.ink : Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: active ? PortalColors.ink : PortalColors.border),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(d.day.length >= 3 ? d.day.substring(0, 3).toUpperCase() : d.day.toUpperCase(),
                          style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              color: active ? Colors.white70 : PortalColors.muted)),
                      Text(date == null ? '' : '${date.day}',
                          style: TextStyle(
                              fontSize: 17, fontWeight: FontWeight.w900, color: active ? Colors.white : PortalColors.ink)),
                      Text('{n} free'.trf({'n': d.free}),
                          style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w800,
                              color: d.free == 0
                                  ? PortalColors.red
                                  : (active ? PortalColors.green : PortalColors.emerald))),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        if (day.slots.isEmpty)
          Text('Clinic closed on this day.'.tr, style: TextStyle(fontSize: 12.5, color: PortalColors.body))
        else
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final s in day.slots)
                GestureDetector(
                  onTap: s.isBooked ? null : () => setState(() => _slot = s),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                    decoration: BoxDecoration(
                      color: s.isBooked
                          ? PortalColors.line
                          : identical(_slot, s)
                              ? PortalColors.green
                              : Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                          color: identical(_slot, s) ? PortalColors.green : (s.isBooked ? PortalColors.line : PortalColors.border)),
                    ),
                    child: Column(
                      children: [
                        Text(s.displayTime.tr,
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w900,
                              color: s.isBooked
                                  ? PortalColors.muted
                                  : identical(_slot, s)
                                      ? Colors.white
                                      : PortalColors.ink,
                              decoration: s.isBooked ? TextDecoration.lineThrough : null,
                            )),
                        if (_clinics.length > 1 && _clinicId == null && s.clinicName.isNotEmpty)
                          Text(s.clinicName.tr,
                              style: TextStyle(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w700,
                                  color: identical(_slot, s) ? Colors.white : PortalColors.muted)),
                      ],
                    ),
                  ),
                ),
            ],
          ),
      ],
    );
  }

  Widget _success(WalkInResult r) {
    final rows = <(String, String)>[
      ('Patient', r.patientName),
      ('Phone'.tr, r.phone),
      ('Slot'.tr, [r.time, r.clinicName].where((s) => s.isNotEmpty).join(' · ')),
      if (r.duration > 0) ('Visit length'.tr, '${r.duration} min'),
      if (r.tempPassword.isNotEmpty) ('Temp password', r.tempPassword),
    ];
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 28, 16, 32),
      children: [
        Center(
          child: Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(color: PortalColors.green.withValues(alpha: 0.18), shape: BoxShape.circle),
            child: const Icon(LucideIcons.check, size: 36, color: Color(0xFF16A34A)),
          ),
        ),
        const SizedBox(height: 14),
        Text(r.message,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        const SizedBox(height: 18),
        PortalCard(
          child: Column(
            children: [
              for (final (k, v) in rows)
                if (v.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(children: [
                      Text(k.tr.toUpperCase(),
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1, color: PortalColors.muted)),
                      const Spacer(),
                      Flexible(
                        child: SelectableText(v,
                            textAlign: TextAlign.right,
                            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      ),
                    ]),
                  ),
            ],
          ),
        ),
        if (r.tempPassword.isNotEmpty)
          Padding(
            padding: EdgeInsets.only(top: 10),
            child: Text(
              'Give the temporary password to the patient privately so they can sign in and see this booking.'.tr,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11.5, color: PortalColors.muted),
            ),
          ),
        const SizedBox(height: 20),
        Text(
          'The patient is booked. When they arrive, check them in on the Live Queue to give a token.'.tr,
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 12.5, color: PortalColors.body.withValues(alpha: 0.9)),
        ),
        const SizedBox(height: 16),
        Row(children: [
          Expanded(
            child: OutlinedButton(
              onPressed: widget.onOpenQueue,
              style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
              child: Text('Open queue'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: FilledButton(
              key: const Key('wi-next'),
              onPressed: _reset,
              style: FilledButton.styleFrom(backgroundColor: PortalColors.ink, minimumSize: const Size.fromHeight(48)),
              child: Text('Next walk-in'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ),
        ]),
      ],
    );
  }
}
