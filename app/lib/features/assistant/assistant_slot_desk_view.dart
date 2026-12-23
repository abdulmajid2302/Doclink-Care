import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/assistant_repository.dart';

/// Fixed Slot Desk (web `/assistant/slots`): the auto-computed slot grid from
/// the doctor's schedule, the weekly preview and booking an existing patient
/// into a free slot.
class AssistantSlotDeskView extends ConsumerStatefulWidget {
  const AssistantSlotDeskView({super.key});

  @override
  ConsumerState<AssistantSlotDeskView> createState() => _AssistantSlotDeskViewState();
}

class _AssistantSlotDeskViewState extends ConsumerState<AssistantSlotDeskView> {
  List<DeskDay> _days = const [];
  List<DeskScheduleClinic> _clinics = const [];
  SlotSchedule? _schedule;
  List<DeskPatient> _patients = const [];
  bool _loading = true;
  String? _error;
  String _clinicId = '';
  int _dayIndex = 0;

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  static const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  static const _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  Future<void> _loadAll() async {
    setState(() {
      _loading = _days.isEmpty;
      _error = null;
    });
    try {
      final results = await Future.wait([_repo.fetchSlotDesk(), _repo.fetchPatientHistory()]);
      final (days, clinics, schedule) = results[0] as (List<DeskDay>, List<DeskScheduleClinic>, SlotSchedule?);
      if (!mounted) return;
      setState(() {
        _days = days;
        if (clinics.isNotEmpty) _clinics = clinics;
        _schedule = schedule;
        _patients = results[1] as List<DeskPatient>;
        _clinicId = _clinics.isNotEmpty ? _clinics.first.clinicId : '';
        _dayIndex = 0;
        _loading = false;
        _error = null;
      });
      // The web refetches with the default clinic selected so the grid shows
      // only that clinic's slots.
      if (_clinicId.isNotEmpty) await _loadSlots(clinicId: _clinicId);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        if (_days.isEmpty) _error = e is ApiException ? e.message : e.toString();
      });
      if (_days.isNotEmpty) portalToast(context, 'Could not load data. Please refresh and try again.'.tr, error: true);
    }
  }

  Future<void> _loadSlots({String? clinicId}) async {
    try {
      final (days, clinics, schedule) = await _repo.fetchSlotDesk(clinicId: clinicId);
      if (!mounted) return;
      setState(() {
        _days = days;
        if (clinics.isNotEmpty) _clinics = clinics;
        _schedule = schedule;
        _dayIndex = 0;
      });
    } on ApiException {
      if (mounted) portalToast(context, 'Could not load data. Please refresh and try again.'.tr, error: true);
    }
  }

  DeskDay? get _selectedDay => _dayIndex < _days.length ? _days[_dayIndex] : null;

  static (String weekday, String date) _dayLabel(String date) {
    final d = DateTime.tryParse('${date}T12:00:00');
    if (d == null) return ('', date);
    return (
      _weekdays[d.weekday - 1],
      '${_months[d.month - 1]} ${d.day}',
    );
  }

  int _slotNumber(DeskDay day, DeskSlot slot) {
    final i = day.slots.indexWhere((s) => s.time == slot.time);
    return i + 1;
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return PortalError(message: _error!, onRetry: _loadAll);

    final day = _selectedDay;

    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          _header(day),
          if (_clinics.length > 1) ...[const SizedBox(height: 14), _clinicChips()],
          if (_scheduleEntry != null) ...[const SizedBox(height: 14), _weeklyCard()],
          const SizedBox(height: 14),
          _dayStrip(),
          if (day != null) ...[const SizedBox(height: 14), _slotGrid(day)],
        ],
      ),
    );
  }

  // -------------------------------------------------------------- header

  Widget _header(DeskDay? day) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Icon(LucideIcons.layoutGrid, size: 20, color: Color(0xFF7ED957)),
              const SizedBox(width: 8),
              Expanded(
                child: Text('Fixed Slot Desk'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 22, fontWeight: FontWeight.w900, letterSpacing: -0.3, color: PortalColors.ink)),
              ),
            ]),
            const SizedBox(height: 5),
            Text(
              'Slots auto-computed from doctor\'s schedule · {n} min per patient'
                  .trf({'n': '${_schedule?.visitDuration ?? 10}'}),
              style: const TextStyle(fontSize: 12.5, color: PortalColors.muted),
            ),
          ]),
        ),
        if (day != null) ...[
          const SizedBox(width: 10),
          _statBox('${day.available}', 'Available'.tr, const Color(0xFF7ED957)),
          const SizedBox(width: 8),
          _statBox('${day.booked}', 'Booked'.tr, const Color(0xFFEF4444)),
        ],
      ],
    );
  }

  Widget _statBox(String value, String label, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withValues(alpha: 0.2)),
        ),
        child: Column(children: [
          Text(value,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: color, height: 1)),
          const SizedBox(height: 3),
          Text(label.toUpperCase(),
              style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: color)),
        ]),
      );

  // ------------------------------------------------------- clinic chips

  Widget _clinicChips() {
    return Wrap(spacing: 8, runSpacing: 8, children: [
      for (final c in _clinics)
        GestureDetector(
          onTap: () {
            if (_clinicId == c.clinicId) return;
            setState(() => _clinicId = c.clinicId);
            _loadSlots(clinicId: c.clinicId);
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
            decoration: BoxDecoration(
              color: _clinicId == c.clinicId ? const Color(0xFF38B6FF) : Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                  color: _clinicId == c.clinicId ? const Color(0xFF38B6FF) : PortalColors.line),
              boxShadow: _clinicId == c.clinicId
                  ? [BoxShadow(color: const Color(0xFF38B6FF).withValues(alpha: 0.3), blurRadius: 10)]
                  : null,
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              const Icon(LucideIcons.building2, size: 13, color: Color(0xFF38B6FF)),
              const SizedBox(width: 6),
              Text(c.clinicName,
                  style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                      color: _clinicId == c.clinicId ? Colors.white : const Color(0xFF6B7280))),
            ]),
          ),
        ),
    ]);
  }

  // ---------------------------------------------------- weekly schedule

  DeskScheduleClinic? get _scheduleEntry {
    final entries = _schedule?.clinics.isNotEmpty == true ? _schedule!.clinics : _clinics;
    final match = entries.where((c) => c.clinicId == _clinicId).firstOrNull;
    if (match != null) return match;
    final s = _schedule;
    if (s != null) {
      return DeskScheduleClinic(
        clinicId: s.clinicId,
        clinicName: s.clinicName,
        visitDuration: s.visitDuration,
        days: s.days,
      );
    }
    return entries.firstOrNull;
  }

  Widget _weeklyCard() {
    final entry = _scheduleEntry;
    if (entry == null) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(LucideIcons.calendar, size: 15, color: Color(0xFF38B6FF)),
          const SizedBox(width: 7),
          Expanded(
            child: Text('Weekly Schedule — {name}'.trf({'name': entry.clinicName}).toUpperCase(),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                    fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
          ),
        ]),
        const SizedBox(height: 12),
        LayoutBuilder(builder: (context, c) {
          final n = c.maxWidth >= 640 ? 7 : 4;
          final w = (c.maxWidth - 8 * (n - 1)) / n;
          return Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final d in entry.days) SizedBox(width: w, child: _weekDayBox(d)),
            ],
          );
        }),
      ]),
    );
  }

  Widget _weekDayBox(ScheduleDay d) {
    return Opacity(
      opacity: d.isAvailable ? 1 : 0.4,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 11),
        decoration: BoxDecoration(
          color: d.isAvailable ? const Color(0x0D7ED957) : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
              color: d.isAvailable ? const Color(0x337ED957) : PortalColors.line),
        ),
        child: Column(children: [
          Text(d.label.isEmpty ? d.day : d.label.substring(0, 3).toUpperCase(),
              style: const TextStyle(
                  fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF9CA3AF))),
          const SizedBox(height: 5),
          if (d.isAvailable) ...[
            Text('${d.start}–${d.end}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFF334155))),
            const SizedBox(height: 3),
            Text('${d.slotsPerDay} slots',
                style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF7ED957))),
            const SizedBox(height: 2),
            Text('${d.visitDuration}m each',
                style: const TextStyle(fontSize: 8.5, color: Color(0xFF9CA3AF))),
          ] else ...[
            const SizedBox(height: 6),
            Text('Closed'.tr, style: const TextStyle(fontSize: 9.5, color: Color(0xFF9CA3AF))),
          ],
        ]),
      ),
    );
  }

  // ------------------------------------------------------------ day strip

  Widget _dayStrip() {
    return Row(children: [
      _stripArrow(
        disabled: _dayIndex == 0,
        icon: LucideIcons.chevronLeft,
        onTap: () => setState(() => _dayIndex = _dayIndex > 0 ? _dayIndex - 1 : 0),
      ),
      const SizedBox(width: 8),
      Expanded(
        child: SizedBox(
          height: 84,
          child: ListView(scrollDirection: Axis.horizontal, children: [
            for (var i = 0; i < _days.length; i++) _dayChip(i),
          ]),
        ),
      ),
      const SizedBox(width: 8),
      _stripArrow(
        disabled: _dayIndex >= _days.length - 1,
        icon: LucideIcons.chevronRight,
        onTap: () => setState(() =>
            _dayIndex = _dayIndex < _days.length - 1 ? _dayIndex + 1 : _days.length - 1),
      ),
    ]);
  }

  Widget _stripArrow({required bool disabled, required IconData icon, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: disabled ? null : onTap,
      child: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: PortalColors.line),
        ),
        child: Icon(icon, size: 17, color: disabled ? const Color(0xFFD1D5DB) : PortalColors.ink),
      ),
    );
  }

  Widget _dayChip(int i) {
    final day = _days[i];
    final selected = i == _dayIndex;
    final hasFree = day.available > 0;
    final (weekday, date) = _dayLabel(day.date);
    return GestureDetector(
      onTap: () => setState(() => _dayIndex = i),
      child: Container(
        width: 92,
        margin: const EdgeInsets.only(right: 8),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
        decoration: BoxDecoration(
          color: selected
              ? const Color(0xFF38B6FF)
              : hasFree
                  ? Colors.white
                  : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
              color: selected
                  ? const Color(0xFF38B6FF)
                  : PortalColors.line),
          boxShadow: selected
              ? [BoxShadow(color: const Color(0xFF38B6FF).withValues(alpha: 0.25), blurRadius: 12)]
              : null,
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(weekday.toUpperCase(),
              style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                  color: selected ? Colors.white : const Color(0xFF6B7280))),
          const SizedBox(height: 3),
          Text(date,
              style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w900,
                  color: selected ? Colors.white : PortalColors.ink)),
          const SizedBox(height: 3),
          Text('${day.available}/${day.total} free',
              style: TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w700,
                  color: selected
                      ? Colors.white.withValues(alpha: 0.8)
                      : hasFree
                          ? const Color(0xFF7ED957)
                          : const Color(0xFF9CA3AF))),
        ]),
      ),
    );
  }

  // ------------------------------------------------------------ slot grid

  Widget _slotGrid(DeskDay day) {
    final (weekday, date) = _dayLabel(day.date);
    final allSlots = day.slots;
    final availableSlots = allSlots.where((s) => !s.isBooked).toList();
    final bookedSlots = allSlots.where((s) => s.isBooked).toList();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('$weekday, $date'.toUpperCase(),
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
              const SizedBox(height: 4),
              Text(
                'Auto-computed slots · {a} available · {b} booked'
                    .trf({'a': '${day.available}', 'b': '${day.booked}'}),
                style: const TextStyle(fontSize: 11.5, color: PortalColors.muted),
              ),
            ]),
          ),
          const Icon(LucideIcons.calendar, size: 20, color: Color(0xFF38B6FF)),
        ]),
        const SizedBox(height: 16),
        if (!day.isAvailable || allSlots.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 26),
            child: Center(
              child: Column(children: [
                const Icon(LucideIcons.circleAlert, size: 40, color: Color(0xFFE5E7EB)),
                const SizedBox(height: 10),
                Text('No slots on this day'.tr,
                    style: const TextStyle(
                        fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.muted)),
                const SizedBox(height: 4),
                Text('Doctor is not available or all slots are in the past'.tr,
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 11.5, color: PortalColors.muted)),
              ]),
            ),
          )
        else ...[
          if (availableSlots.isNotEmpty) ...[
            Text('Available ({n})'.trf({'n': '${availableSlots.length}'}).toUpperCase(),
                style: const TextStyle(
                    fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.1, color: Color(0xFF7ED957))),
            const SizedBox(height: 10),
            _slotWrap(availableSlots, day, booked: false),
          ],
          if (bookedSlots.isNotEmpty) ...[
            if (availableSlots.isNotEmpty) const SizedBox(height: 16),
            Text('Booked ({n})'.trf({'n': '${bookedSlots.length}'}).toUpperCase(),
                style: const TextStyle(
                    fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.1, color: Color(0xFFEF4444))),
            const SizedBox(height: 10),
            _slotWrap(bookedSlots, day, booked: true),
          ],
        ],
      ]),
    );
  }

  Widget _slotWrap(List<DeskSlot> slots, DeskDay day, {required bool booked}) {
    return LayoutBuilder(builder: (context, c) {
      final w = c.maxWidth;
      final cols = w < 440 ? 3 : w < 700 ? 4 : w < 1000 ? 5 : 6;
      final cardW = (w - 8 * (cols - 1)) / cols;
      return Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final slot in slots)
            SizedBox(width: cardW, child: booked ? _bookedCard(day, slot) : _freeCard(day, slot)),
        ],
      );
    });
  }

  Widget _freeCard(DeskDay day, DeskSlot slot) {
    final n = _slotNumber(day, slot);
    return GestureDetector(
      onTap: () => _openBooking(slot),
      child: Container(
        height: 98,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0x0D7ED957),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0x337ED957)),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('#$n',
              style: const TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                  color: Color(0xFF7ED957))),
          const SizedBox(height: 5),
          const Icon(LucideIcons.clock, size: 14, color: Color(0xFF7ED957)),
          const SizedBox(height: 4),
          Text(slot.displayTime,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF334155))),
          const SizedBox(height: 2),
          Text(slot.clinicName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 8.5, color: Color(0xFF9CA3AF))),
        ]),
      ),
    );
  }

  Widget _bookedCard(DeskDay day, DeskSlot slot) {
    final n = _slotNumber(day, slot);
    return Container(
      height: 98,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFEF2F2).withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFFECACA).withValues(alpha: 0.7)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('#$n',
            style: const TextStyle(
                fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFFF87171))),
        const SizedBox(height: 5),
        const Icon(LucideIcons.clock, size: 14, color: Color(0xFFF87171)),
        const SizedBox(height: 4),
        Text(slot.displayTime,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFFEF4444))),
        const SizedBox(height: 2),
        Text('Booked'.tr, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w700, color: Color(0xFFF87171))),
      ]),
    );
  }

  // ------------------------------------------------------- booking sheet

  void _openBooking(DeskSlot slot) {
    final day = _selectedDay;
    if (day == null) return;
    final n = _slotNumber(day, slot);
    final (weekday, date) = _dayLabel(day.date);
    showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      builder: (_) => _BookingSheet(
        slot: slot,
        slotNumber: n,
        dayLabel: '$weekday, $date',
        dayDate: day.date,
        patients: _patients,
        clinicId: _clinicId,
      ),
    ).then((booked) {
      if (booked == true && mounted) _loadAll();
    });
  }
}

/// The picker sheet: search the clinic's patients and confirm the slot.
class _BookingSheet extends ConsumerStatefulWidget {
  const _BookingSheet({
    required this.slot,
    required this.slotNumber,
    required this.dayLabel,
    required this.dayDate,
    required this.patients,
    required this.clinicId,
  });

  final DeskSlot slot;
  final int slotNumber;
  final String dayLabel;

  /// The raw `YYYY-MM-DD` day the slot belongs to.
  final String dayDate;
  final List<DeskPatient> patients;
  final String clinicId;

  @override
  ConsumerState<_BookingSheet> createState() => _BookingSheetState();
}

class _BookingSheetState extends ConsumerState<_BookingSheet> {
  final _searchCtrl = TextEditingController();
  String _patientId = '';
  bool _submitting = false;

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<DeskPatient> get _filtered {
    final q = _searchCtrl.text.trim().toLowerCase();
    if (q.isEmpty) return widget.patients;
    return [
      for (final p in widget.patients)
        if (p.name.toLowerCase().contains(q) || p.phone.contains(q)) p,
    ];
  }

  Future<void> _confirm() async {
    if (_patientId.isEmpty || _submitting) return;
    setState(() => _submitting = true);
    try {
      final message = await ref.read(assistantRepositoryProvider).bookSlot(
            patientId: _patientId,
            date: widget.dayDate,
            time: widget.slot.time,
            clinicId: widget.slot.clinicId.isNotEmpty ? widget.slot.clinicId : widget.clinicId,
          );
      if (!mounted) return;
      portalToast(context, message);
      Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
      setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 20, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Book Fixed Slot'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1.1, color: Color(0xFF7ED957))),
              const SizedBox(height: 4),
              Text(widget.slot.displayTime,
                  style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w900, color: PortalColors.ink)),
              const SizedBox(height: 3),
              Text('Slot #{n} · {day}'.trf({'n': '${widget.slotNumber}', 'day': widget.dayLabel}),
                  style: const TextStyle(fontSize: 11.5, color: PortalColors.muted)),
              if (widget.slot.clinicName.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(widget.slot.clinicName,
                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFF38B6FF))),
              ],
            ]),
          ),
          IconButton(
            onPressed: () => Navigator.pop(context),
            icon: const Icon(LucideIcons.x, size: 20, color: PortalColors.muted),
          ),
        ]),
        const SizedBox(height: 16),
        Text('Select Patient *'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
        const SizedBox(height: 7),
        TextField(
          key: const Key('slot-patient-search'),
          controller: _searchCtrl,
          autofocus: true,
          onChanged: (_) => setState(() {}),
          decoration: portalInput('Search by name or phone...').copyWith(
            prefixIcon: const Padding(
              padding: EdgeInsets.only(left: 12, right: 8),
              child: Icon(LucideIcons.search, size: 17, color: PortalColors.muted),
            ),
            prefixIconConstraints: const BoxConstraints(minWidth: 0),
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 208,
          child: _filtered.isEmpty
              ? Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(LucideIcons.user, size: 32, color: Color(0xFFD1D5DB)),
                  const SizedBox(height: 8),
                  Text('No patients found'.tr,
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: PortalColors.muted)),
                  const SizedBox(height: 4),
                  Text('Register a patient first via Walk-in Desk'.tr,
                      style: const TextStyle(fontSize: 11.5, color: PortalColors.muted)),
                ])
              : ListView.separated(
                  itemCount: _filtered.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final p = _filtered[i];
                    final selected = _patientId == p.id;
                    return GestureDetector(
                      onTap: () => setState(() => _patientId = p.id),
                      child: Container(
                        padding: const EdgeInsets.all(13),
                        decoration: BoxDecoration(
                          color: selected ? const Color(0x147ED957) : const Color(0xFFFAFAFA),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                              color: selected ? const Color(0xFF7ED957) : PortalColors.line),
                        ),
                        child: Row(children: [
                          Container(
                            width: 40,
                            height: 40,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(p.name[0].toUpperCase(),
                                style: const TextStyle(
                                    fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF38B6FF))),
                          ),
                          const SizedBox(width: 11),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(p.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                              const SizedBox(height: 2),
                              Row(children: [
                                const Icon(LucideIcons.phone, size: 11, color: PortalColors.muted),
                                const SizedBox(width: 4),
                                Text(p.phone,
                                    style: const TextStyle(fontSize: 10.5, color: PortalColors.muted)),
                              ]),
                            ]),
                          ),
                          if (selected)
                            const Icon(LucideIcons.checkCircle2, size: 17, color: Color(0xFF7ED957)),
                        ]),
                      ),
                    );
                  },
                ),
        ),
        const SizedBox(height: 16),
        Row(children: [
          Expanded(
            child: GestureDetector(
              onTap: _submitting ? null : () => Navigator.pop(context),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 15),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE5E7EB)),
                ),
                child: Text('Cancel'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: GestureDetector(
              key: const Key('slot-confirm'),
              onTap: _patientId.isEmpty || _submitting ? null : _confirm,
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 15),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: _patientId.isEmpty || _submitting
                      ? const Color(0xFF7ED957).withValues(alpha: 0.5)
                      : const Color(0xFF7ED957),
                  borderRadius: BorderRadius.circular(14),
                  boxShadow: _patientId.isEmpty || _submitting
                      ? null
                      : [BoxShadow(color: const Color(0xFF7ED957).withValues(alpha: 0.3), blurRadius: 12)],
                ),
                child: _submitting
                    ? Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
                        const SizedBox(
                            width: 14,
                            height: 14,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)),
                        const SizedBox(width: 8),
                        Text('Booking...'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
                      ])
                    : Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
                        const Icon(LucideIcons.checkCircle2, size: 15, color: Colors.white),
                        const SizedBox(width: 7),
                        Text('Confirm Slot'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
                      ]),
              ),
            ),
          ),
        ]),
      ]),
    );
  }
}
