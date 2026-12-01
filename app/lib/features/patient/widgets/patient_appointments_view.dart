import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../models/appointment_model.dart';
import 'queue_status_card.dart';
import '../../../core/l10n/app_lang.dart';

/// The patient's "My Appointments" tab.
///
/// Mirrors `MyAppointments.jsx`: a centred title, then one card per
/// appointment whose lower half depends on the status (pending → cancel,
/// confirmed → receipt + cancel, completed → receipt/report, cancelled → note).
/// Sizes are the web's Tailwind values at 1rem = 13.6px.
class PatientAppointmentsView extends StatefulWidget {
  const PatientAppointmentsView({
    super.key,
    required this.appointments,
    required this.isLoading,
    required this.onFindDoctor,
    required this.onViewReceipt,
    required this.onViewReport,
    required this.onCancel,
    required this.onDelete,
    this.onViewDoctor,
    this.errorBuilder,
    this.cancellingId,
  });

  final List<AppointmentModel> appointments;
  final bool isLoading;
  final VoidCallback onFindDoctor;
  final ValueChanged<AppointmentModel> onViewReceipt;
  final ValueChanged<AppointmentModel> onViewReport;
  final ValueChanged<AppointmentModel> onCancel;
  final ValueChanged<AppointmentModel> onDelete;
  final ValueChanged<AppointmentModel>? onViewDoctor;

  /// Shown instead of the list when loading failed and there is nothing cached.
  final WidgetBuilder? errorBuilder;
  final String? cancellingId;

  @override
  State<PatientAppointmentsView> createState() => _PatientAppointmentsViewState();
}

/// Which appointments a tab shows.
enum _ApptFilter { upcoming, requests, past, cancelled, all }

class _PatientAppointmentsViewState extends State<PatientAppointmentsView> {
  _ApptFilter? _filter; // null until the first build picks a sensible tab
  String _search = '';

  static const _labels = {
    _ApptFilter.upcoming: 'Upcoming',
    _ApptFilter.requests: 'Requests',
    _ApptFilter.past: 'Past',
    _ApptFilter.cancelled: 'Cancelled',
    _ApptFilter.all: 'All',
  };

  /// When the visit happens (local), or null when the date is not set.
  static DateTime? _when(AppointmentModel a) {
    final d = DateTime.tryParse(a.date);
    if (d == null) return null;
    final m = RegExp(r'(\d{1,2}):(\d{2})\s*([AaPp][Mm])?').firstMatch(a.timeSlot);
    var h = 0, min = 0;
    if (m != null) {
      h = int.parse(m.group(1)!);
      min = int.parse(m.group(2)!);
      final ap = m.group(3)?.toLowerCase();
      if (ap == 'pm' && h < 12) h += 12;
      if (ap == 'am' && h == 12) h = 0;
    }
    return DateTime(d.year, d.month, d.day, h, min);
  }

  static bool _isUpcoming(AppointmentModel a) {
    if (!a.isConfirmed) return false;
    final w = _when(a);
    if (w == null) return true;
    final today = DateTime.now();
    return !DateTime(w.year, w.month, w.day).isBefore(DateTime(today.year, today.month, today.day));
  }

  static bool _matches(AppointmentModel a, _ApptFilter f) => switch (f) {
        _ApptFilter.upcoming => _isUpcoming(a),
        _ApptFilter.requests => a.isPending,
        _ApptFilter.past => a.isCompleted || (a.isConfirmed && !_isUpcoming(a)),
        _ApptFilter.cancelled => a.isCancelled,
        _ApptFilter.all => true,
      };

  List<AppointmentModel> _visible(_ApptFilter f) {
    final q = _search.trim().toLowerCase();
    final list = widget.appointments.where((a) => _matches(a, f)).where((a) {
      if (q.isEmpty) return true;
      return a.doctorName.toLowerCase().contains(q) ||
          a.doctorSpecialty.toLowerCase().contains(q) ||
          a.clinicName.toLowerCase().contains(q);
    }).toList();
    final far = DateTime(9999);
    final old = DateTime(0);
    if (f == _ApptFilter.upcoming || f == _ApptFilter.requests) {
      list.sort((x, y) => (_when(x) ?? far).compareTo(_when(y) ?? far)); // soonest first
    } else {
      list.sort((x, y) => (_when(y) ?? old).compareTo(_when(x) ?? old)); // newest first
    }
    return list;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final all = widget.appointments;
    final filter = _filter ??
        (all.any(_isUpcoming)
            ? _ApptFilter.upcoming
            : all.any((a) => a.isPending)
                ? _ApptFilter.requests
                : _ApptFilter.all);
    final upcoming = _visible(_ApptFilter.upcoming);
    final next = upcoming.isEmpty ? null : upcoming.first;
    final visible = _visible(filter);

    Widget body;
    if (widget.isLoading) {
      body = const Padding(
        padding: EdgeInsets.all(40),
        child: Center(child: CircularProgressIndicator(color: AppColors.primary)),
      );
    } else if (widget.errorBuilder != null && all.isEmpty) {
      body = widget.errorBuilder!(context);
    } else if (all.isEmpty) {
      body = _buildEmpty(isDark);
    } else {
      body = Column(
        children: [
          if (next != null) _nextVisit(next, isDark),
          _filters(filter, isDark),
          const SizedBox(height: 10),
          _searchField(isDark),
          const SizedBox(height: 16),
          if (visible.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 30),
              child: Text(
                _search.isNotEmpty ? 'No appointment matches your search.'.tr : 'Nothing in {list}.'.trf({'list': _labels[filter]!.tr.toLowerCase()}),
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: isDark ? AppColors.slate500 : AppColors.slate400),
              ),
            ),
          for (final a in visible)
            if (a.id != next?.id || filter != _ApptFilter.upcoming)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: _AppointmentRow(appointment: a, onTap: () => _openDetails(a)),
              ),
        ],
      );
    }

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      // page gutter `px-4 py-4`, room for the floating buttons
      padding: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 110),
      child: Column(
        children: [
          // `text-3xl font-black tracking-tighter` + `text-xl font-medium`
          Text.rich(
            TextSpan(
              children: [
                TextSpan(text: bidiStart + 'My '.trRaw),
                TextSpan(text: 'Appointments'.trRaw + bidiEnd, style: TextStyle(color: AppColors.primary)),
              ],
              style: WebType.heading(
                size: 25.5,
                letterSpacing: -1.275,
                height: 1.2,
                color: isDark ? AppColors.slate100 : AppColors.slate900,
              ),
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 13.6), // space-y-4
          Text(
            'Upcoming visits, requests and your medical history.'.tr,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 15.5,
              fontWeight: FontWeight.w500,
              height: 1.4,
              color: isDark ? AppColors.slate400 : AppColors.slate500,
            ),
          ),
          const SizedBox(height: 20.4),
          body,
        ],
      ),
    );
  }

  /// Full appointment card (receipt, report, cancel, queue) in a sheet.
  void _openDetails(AppointmentModel a) {
    void close(VoidCallback then) {
      Navigator.of(context).pop();
      then();
    }

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheet) => DraggableScrollableSheet(
        initialChildSize: 0.75,
        minChildSize: 0.4,
        maxChildSize: 0.95,
        expand: false,
        builder: (_, controller) => Container(
          decoration: BoxDecoration(
            color: Theme.of(sheet).brightness == Brightness.dark ? AppColors.slate950 : AppColors.slate50,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: ListView(
            key: const Key('appt-details-sheet'),
            controller: controller,
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 32),
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(color: AppColors.slate300, borderRadius: BorderRadius.circular(2)),
                ),
              ),
              _AppointmentCard(
                appointment: a,
                isCancelling: widget.cancellingId == a.id,
                onViewReceipt: (x) => close(() => widget.onViewReceipt(x)),
                onViewReport: (x) => close(() => widget.onViewReport(x)),
                onCancel: (x) => close(() => widget.onCancel(x)),
                onDelete: (x) => close(() => widget.onDelete(x)),
                onViewDoctor: widget.onViewDoctor == null ? null : (x) => close(() => widget.onViewDoctor!(x)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static Future<void> _directions(AppointmentModel a) async {
    final q = [a.clinicName, a.clinicAddress, a.city].where((s) => s.trim().isNotEmpty).join(', ');
    if (q.isEmpty) return;
    await launchUrl(
      Uri.https('www.google.com', '/maps/search/', {'api': '1', 'query': q}),
      mode: LaunchMode.externalApplication,
    );
  }

  /// The soonest upcoming visit, highlighted at the top.
  Widget _nextVisit(AppointmentModel a, bool isDark) {
    final w = _when(a);
    String inWords = '';
    if (w != null) {
      final now = DateTime.now();
      final days = DateTime(w.year, w.month, w.day).difference(DateTime(now.year, now.month, now.day)).inDays;
      inWords = days == 0 ? 'Today'.tr : days == 1 ? 'Tomorrow'.tr : 'In {n} days'.trf({'n': days});
    }
    final place = [a.clinicName, a.city.tr].where((x) => x.isNotEmpty).join(' · ');
    final doctor = [a.doctorName.isEmpty ? 'Doctor' : a.doctorName, if (a.doctorSpecialty.isNotEmpty) a.doctorSpecialty].join(' · ');
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          key: const Key('next-visit-card'),
          borderRadius: BorderRadius.circular(24),
          onTap: () => _openDetails(a),
          child: Ink(
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFF0F172A), Color(0xFF0C4A6E)],
              ),
              borderRadius: BorderRadius.circular(24),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                  decoration: BoxDecoration(color: const Color(0x337ED957), borderRadius: BorderRadius.circular(20)),
                  child: Text(
                    inWords.isEmpty ? 'Next visit'.tr : 'Next visit · {when}'.trf({'when': inWords}),
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFFA3E635)),
                  ),
                ),
                const Spacer(),
                if (a.isPending)
                  Text('Waiting for doctor'.tr,
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFFDE68A))),
              ]),
              const SizedBox(height: 12),
              Text(
                a.displayTime.isEmpty ? a.displayDate : a.displayTime,
                style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: -1, height: 1),
              ),
              if (a.displayTime.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 3),
                  child: Text(a.displayDate.tr,
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFFBAE6FD))),
                ),
              const SizedBox(height: 14),
              _heroLine(LucideIcons.stethoscope, doctor, bold: true),
              if (place.isNotEmpty) ...[
                const SizedBox(height: 4),
                _heroLine(LucideIcons.mapPin, place),
              ],
              const SizedBox(height: 16),
              Row(children: [
                if (place.isNotEmpty) ...[
                  Expanded(
                    child: _heroButton(
                      key: const Key('next-visit-directions'),
                      icon: LucideIcons.navigation,
                      label: 'Directions'.tr,
                      filled: true,
                      onTap: () => _directions(a),
                    ),
                  ),
                  const SizedBox(width: 10),
                ],
                Expanded(
                  child: _heroButton(
                    key: const Key('next-visit-details'),
                    icon: LucideIcons.ticket,
                    label: 'Details'.tr,
                    onTap: () => _openDetails(a),
                  ),
                ),
              ]),
            ]),
          ),
        ),
      ),
    );
  }

  static Widget _heroLine(IconData icon, String text, {bool bold = false}) => Row(children: [
        Icon(icon, size: 15, color: Colors.white70),
        const SizedBox(width: 6),
        Expanded(
          child: Text(text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: bold ? 14 : 13,
                fontWeight: bold ? FontWeight.w800 : FontWeight.w600,
                color: bold ? Colors.white : const Color(0xFFCBD5E1),
              )),
        ),
      ]);

  static Widget _heroButton({Key? key, required IconData icon, required String label, required VoidCallback onTap, bool filled = false}) {
    return Material(
      key: key,
      color: filled ? Colors.white : Colors.white.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: SizedBox(
          height: 44,
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(icon, size: 16, color: filled ? AppColors.slate900 : Colors.white),
            const SizedBox(width: 6),
            Text(label.tr,
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: filled ? AppColors.slate900 : Colors.white)),
          ]),
        ),
      ),
    );
  }

  Widget _filters(_ApptFilter selected, bool isDark) {
    return SizedBox(
      height: 38,
      child: ListView(
        scrollDirection: Axis.horizontal,
        children: [
          for (final f in _ApptFilter.values)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                key: Key('appt-filter-${f.name}'),
                label: Text('${_labels[f]!.tr} ${widget.appointments.where((a) => _matches(a, f)).length}'),
                selected: f == selected,
                showCheckmark: false,
                selectedColor: isDark ? AppColors.primary : AppColors.slate900,
                labelStyle: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                  color: f == selected ? Colors.white : (isDark ? AppColors.slate300 : AppColors.slate600),
                ),
                onSelected: (_) => setState(() => _filter = f),
              ),
            ),
        ],
      ),
    );
  }

  Widget _searchField(bool isDark) {
    return TextField(
      onChanged: (v) => setState(() => _search = v),
      decoration: InputDecoration(
        hintText: 'Search by doctor, specialty or clinic'.tr,
        hintStyle: TextStyle(fontSize: 13, color: isDark ? AppColors.slate500 : AppColors.slate400),
        prefixIcon: const Icon(LucideIcons.search, size: 18),
        isDense: true,
        filled: true,
        fillColor: isDark ? AppColors.slate900 : Colors.white,
        contentPadding: const EdgeInsets.symmetric(vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate200),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate200),
        ),
      ),
    );
  }

  /// `py-20 rounded-[3rem] border-2 border-dashed border-slate-200`.
  Widget _buildEmpty(bool isDark) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 68, horizontal: 20.4),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900.withValues(alpha: 0.5) : Colors.white,
        borderRadius: BorderRadius.circular(40.8),
        border: Border.all(
          color: isDark ? AppColors.slate800 : AppColors.slate200,
          width: 2,
        ),
      ),
      child: Column(
        children: [
          Text(
            "You haven't booked any appointments yet.",
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w700,
              color: isDark ? AppColors.slate500 : AppColors.slate400,
            ),
          ),
          const SizedBox(height: 20.4), // mb-6
          // `px-8 py-4 bg-[#38b6ff] rounded-2xl font-black uppercase tracking-widest`
          Material(
            color: AppColors.primary,
            borderRadius: BorderRadius.circular(13.6),
            elevation: 6,
            shadowColor: Colors.black26,
            child: InkWell(
              borderRadius: BorderRadius.circular(13.6),
              onTap: widget.onFindDoctor,
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: 27.2, vertical: 13.6),
                child: Text(
                  'FIND A DOCTOR NOW'.tr,
                  style: TextStyle(
                    fontSize: 13.6,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.36,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AppointmentCard extends StatelessWidget {
  const _AppointmentCard({
    required this.appointment,
    required this.isCancelling,
    required this.onViewReceipt,
    required this.onViewReport,
    required this.onCancel,
    required this.onDelete,
    this.onViewDoctor,
  });

  final AppointmentModel appointment;
  final bool isCancelling;
  final ValueChanged<AppointmentModel> onViewReceipt;
  final ValueChanged<AppointmentModel> onViewReport;
  final ValueChanged<AppointmentModel> onCancel;
  final ValueChanged<AppointmentModel> onDelete;
  final ValueChanged<AppointmentModel>? onViewDoctor;

  static const Color _blue500 = Color(0xFF3B82F6);

  /// Status badge colours: bg-50 / text-600 / ring-200 per status.
  (Color, Color, Color) get _statusColors {
    if (appointment.isConfirmed) {
      return (const Color(0xFFECFDF5), const Color(0xFF059669), const Color(0xFFA7F3D0));
    }
    if (appointment.isCompleted) {
      return (const Color(0xFFEFF6FF), const Color(0xFF2563EB), const Color(0xFFBFDBFE));
    }
    if (appointment.isCancelled) {
      return (const Color(0xFFFEF2F2), const Color(0xFFDC2626), const Color(0xFFFECACA));
    }
    return (const Color(0xFFFEFCE8), const Color(0xFFCA8A04), const Color(0xFFFEF08A));
  }

  String get _doctorTitle {
    var name = appointment.doctorName.trim();
    final title = RegExp(r'^(?:doctor\s+|dr\.\s*|dr\s+)', caseSensitive: false);
    while (title.hasMatch(name)) {
      name = name.replaceFirst(title, '').trim();
    }
    return 'Dr. $name'.trim();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final a = appointment;
    final (statusBg, statusFg, statusRing) = _statusColors;
    final location = [a.clinicName, a.city.tr].where((s) => s.isNotEmpty).join(' · ');

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(13.6), // rounded-2xl
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header — `p-4 pb-0 flex justify-between items-start gap-2`
          Padding(
            padding: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 0),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      GestureDetector(
                        onTap: onViewDoctor == null ? null : () => onViewDoctor!(a),
                        child: Text(
                          _doctorTitle.tr.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          // `text-base font-black tracking-tight leading-tight uppercase`
                          style: WebType.heading(
                            size: 13.6,
                            letterSpacing: -0.34,
                            height: 1.25,
                            color: isDark ? AppColors.slate100 : AppColors.slate900,
                          ),
                        ),
                      ),
                      const SizedBox(height: 3.4), // space-y-1
                      if (a.doctorSpecialty.isNotEmpty)
                        _tag(
                          background: isDark
                              ? const Color(0xFF1E3A8A).withValues(alpha: 0.2)
                              : const Color(0xFFEFF6FF),
                          child: Text(
                            a.doctorSpecialty.tr.toUpperCase(),
                            style: const TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.9,
                              color: _blue500,
                            ),
                          ),
                        ),
                      if (a.bookedAtClinic) ...[
                        const SizedBox(height: 5.1),
                        _tag(
                          background: const Color(0xFF7ED957).withValues(alpha: 0.1),
                          border: const Color(0xFF7ED957).withValues(alpha: 0.3),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(LucideIcons.stethoscope, size: 8.5, color: Color(0xFF7ED957)),
                              SizedBox(width: 3.4),
                              Text(
                                'BOOKED AT CLINIC'.tr,
                                style: TextStyle(
                                  fontSize: 8,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.8,
                                  color: Color(0xFF7ED957),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 6.8),
                if (a.isCompleted || a.isCancelled) ...[
                  InkWell(
                    borderRadius: BorderRadius.circular(6.8),
                    onTap: () => onDelete(a),
                    child: Tooltip(
                      message: 'Delete from history'.tr,
                      child: Padding(
                        padding: EdgeInsets.all(5.1),
                        child: Icon(LucideIcons.trash2, size: 11.9, color: AppColors.slate300),
                      ),
                    ),
                  ),
                  const SizedBox(width: 5.1),
                ],
                // Status — `px-2.5 py-1 rounded-lg text-[9px] ring-1 ring-inset`
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
                  decoration: BoxDecoration(
                    color: statusBg,
                    borderRadius: BorderRadius.circular(6.8),
                    border: Border.all(color: statusRing),
                    boxShadow: AppColors.shadowSoft,
                  ),
                  child: Text(
                    a.status.tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                      color: statusFg,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Content — `p-4 space-y-3`
          Padding(
            padding: const EdgeInsets.all(13.6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _infoTile(
                        isDark: isDark,
                        icon: LucideIcons.calendar,
                        iconColor: _blue500,
                        label: 'Date'.tr,
                        value: a.displayDate.isEmpty ? 'Pending' : a.displayDate,
                      ),
                    ),
                    const SizedBox(width: 8.5), // gap-2.5
                    Expanded(
                      child: _infoTile(
                        isDark: isDark,
                        icon: LucideIcons.clock,
                        iconColor: const Color(0xFF6366F1), // indigo-500
                        label: 'Time'.tr,
                        value: a.displayTime.isEmpty ? 'Pending' : a.displayTime,
                      ),
                    ),
                  ],
                ),
                if (location.isNotEmpty) ...[
                  const SizedBox(height: 10.2),
                  // `p-2.5 bg-[#38b6ff]/5 border-[#38b6ff]/20 rounded-lg`
                  Container(
                    padding: const EdgeInsets.all(8.5),
                    decoration: BoxDecoration(
                      color: AppColors.primary.withValues(alpha: 0.05),
                      borderRadius: BorderRadius.circular(6.8),
                      border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 23.8,
                          height: 23.8,
                          decoration: BoxDecoration(
                            color: isDark ? AppColors.slate800 : Colors.white,
                            borderRadius: BorderRadius.circular(5.1),
                          ),
                          child: const Icon(LucideIcons.clock4, size: 11.9, color: AppColors.primary),
                        ),
                        const SizedBox(width: 8.5),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'CLINIC'.tr,
                                style: TextStyle(
                                  fontSize: 7,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.7,
                                  color: AppColors.slate400,
                                ),
                              ),
                              Text(
                                location.tr,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: isDark ? AppColors.slate200 : AppColors.slate700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 10.2),
                ..._statusSection(isDark),
              ],
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _statusSection(bool isDark) {
    final a = appointment;

    if (a.isPending) {
      return [
        // `p-3 bg-amber-50 border border-amber-100 rounded-xl`
        Container(
          padding: const EdgeInsets.all(10.2),
          decoration: BoxDecoration(
            color: const Color(0xFFFFFBEB),
            borderRadius: BorderRadius.circular(10.2),
            border: Border.all(color: const Color(0xFFFEF3C7)),
          ),
          child: Row(
            children: [
              Container(
                width: 5.1,
                height: 5.1,
                decoration: const BoxDecoration(color: Color(0xFFFBBF24), shape: BoxShape.circle),
              ),
              const SizedBox(width: 8.5),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'AWAITING DOCTOR ACCEPTANCE'.tr,
                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8,
                        color: Color(0xFFD97706),
                      ),
                    ),
                    SizedBox(height: 1.7),
                    Text(
                      'Your receipt will appear here once the doctor accepts.'.tr,
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w600,
                        height: 1.375,
                        color: Color(0xB3B45309), // amber-700/70
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 6.8),
        _cancelButton('Cancel booking'),
      ];
    }

    if (a.isConfirmed) {
      return [
        // Token and live wait once the clinic has checked the patient in.
        QueueStatusCard(appointmentId: a.id),
        _banner(
          background: const Color(0xFFEFF6FF),
          border: const Color(0xFFDBEAFE),
          color: AppColors.primary,
          text: a.bookedAtClinic ? 'Confirmed by clinic desk' : 'Accepted — receipt ready',
        ),
        const SizedBox(height: 6.8),
        _solidButton(
          isDark: isDark,
          label: 'View Receipt'.tr,
          icon: LucideIcons.fileText,
          fontSize: 9,
          iconSize: 11.9,
          onTap: () => onViewReceipt(a),
        ),
        const SizedBox(height: 6.8),
        _cancelButton('Cancel appointment'),
      ];
    }

    if (a.isCompleted) {
      final receipt = _solidButton(
        isDark: isDark,
        label: 'Receipt'.tr,
        icon: LucideIcons.fileText,
        fontSize: 8,
        iconSize: 10.2,
        onTap: () => onViewReceipt(a),
      );
      return [
        _banner(
          background: const Color(0xFFECFDF5),
          border: const Color(0xFFD1FAE5),
          color: const Color(0xFF10B981),
          text: a.hasPrescription ? 'Medical report available' : 'Session completed',
        ),
        const SizedBox(height: 6.8),
        if (a.hasPrescription)
          Row(
            children: [
              Expanded(child: receipt),
              const SizedBox(width: 6.8),
              Expanded(
                child: _solidButton(
                  isDark: isDark,
                  label: 'Report'.tr,
                  icon: LucideIcons.stethoscope,
                  fontSize: 8,
                  iconSize: 10.2,
                  color: AppColors.primary,
                  onTap: () => onViewReport(a),
                ),
              ),
            ],
          )
        else
          receipt,
      ];
    }

    // Cancelled — `p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl`
    return [
      Container(
        padding: const EdgeInsets.all(10.2),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800.withValues(alpha: 0.5) : AppColors.slate50,
          borderRadius: BorderRadius.circular(10.2),
          border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate200),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(LucideIcons.xCircle, size: 11.9, color: Color(0xFFF87171)),
            SizedBox(width: 6.8),
            Text(
              'SESSION CANCELLED'.tr,
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.9,
                color: AppColors.slate400,
              ),
            ),
          ],
        ),
      ),
    ];
  }

  /// `px-2 py-0.5 rounded-md`.
  static Widget _tag({required Color background, Color? border, required Widget child}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(5.1),
        border: border == null ? null : Border.all(color: border),
      ),
      child: child,
    );
  }

  /// `p-2.5 bg-slate-50 rounded-xl border border-slate-100`, icon tile `w-8 h-8`.
  static Widget _infoTile({
    required bool isDark,
    required IconData icon,
    required Color iconColor,
    required String label,
    required String value,
  }) {
    return Container(
      padding: const EdgeInsets.all(8.5),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800.withValues(alpha: 0.5) : AppColors.slate50,
        borderRadius: BorderRadius.circular(10.2),
        border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate100),
      ),
      child: Row(
        children: [
          Container(
            width: 27.2,
            height: 27.2,
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate700 : Colors.white,
              borderRadius: BorderRadius.circular(6.8),
              boxShadow: AppColors.shadowSoft,
            ),
            child: Icon(icon, size: 13.6, color: iconColor),
          ),
          const SizedBox(width: 8.5),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 7,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.7,
                    height: 1,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 1.7),
                Text(
                  value,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w700,
                    height: 1.375,
                    color: isDark ? AppColors.slate200 : AppColors.slate800,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// `p-2.5 rounded-lg border`, check icon + `text-[9px] font-black tracking-widest`.
  static Widget _banner({
    required Color background,
    required Color border,
    required Color color,
    required String text,
  }) {
    return Container(
      padding: const EdgeInsets.all(8.5),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(6.8),
        border: Border.all(color: border),
      ),
      child: Row(
        children: [
          Icon(LucideIcons.checkCircle, size: 11.9, color: color),
          const SizedBox(width: 6.8),
          Expanded(
            child: Text(
              text.toUpperCase(),
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.9,
                height: 1.375,
                color: color,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// `py-2.5 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest shadow-md`.
  static Widget _solidButton({
    required bool isDark,
    required String label,
    required IconData icon,
    required double fontSize,
    required double iconSize,
    required VoidCallback onTap,
    Color? color,
  }) {
    final background = color ?? (isDark ? Colors.white : AppColors.slate900);
    final foreground = color != null ? Colors.white : (isDark ? AppColors.slate900 : Colors.white);
    return Material(
      color: background,
      borderRadius: BorderRadius.circular(10.2),
      elevation: 3,
      shadowColor: Colors.black38,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 8.5, horizontal: 6.8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: iconSize, color: foreground),
              const SizedBox(width: 6.8),
              Flexible(
                child: Text(
                  label.tr.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: fontSize,
                    fontWeight: FontWeight.w900,
                    letterSpacing: fontSize * 0.1,
                    color: foreground,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// `py-2 border border-red-300/50 text-red-400 rounded-xl text-[8px]`.
  Widget _cancelButton(String label) {
    const red400 = Color(0xFFF87171);
    return Opacity(
      opacity: isCancelling ? 0.5 : 1,
      child: Material(
        color: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10.2),
          side: BorderSide(color: const Color(0xFFFCA5A5).withValues(alpha: 0.5)),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(10.2),
          onTap: isCancelling ? null : () => onCancel(appointment),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 6.8, horizontal: 6.8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(LucideIcons.xCircle, size: 10.2, color: red400),
                const SizedBox(width: 5.1),
                Flexible(
                  child: Text(
                    label.tr.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color: red400,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// One slim line per appointment: date block, doctor, time · clinic, status.
/// Tapping opens the full card in a sheet.
class _AppointmentRow extends StatelessWidget {
  const _AppointmentRow({required this.appointment, required this.onTap});

  final AppointmentModel appointment;
  final VoidCallback onTap;

  static const _months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  (Color, Color, String) get _status {
    final a = appointment;
    if (a.isConfirmed) return (const Color(0xFFECFDF5), const Color(0xFF047857), 'Confirmed');
    if (a.isCompleted) return (const Color(0xFFEFF6FF), const Color(0xFF1D4ED8), 'Completed');
    if (a.isCancelled) return (const Color(0xFFFEF2F2), const Color(0xFFB91C1C), 'Cancelled');
    return (const Color(0xFFFEFCE8), const Color(0xFFA16207), 'Requested');
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final a = appointment;
    final d = DateTime.tryParse(a.date);
    final (bg, fg, label) = _status;
    final faded = a.isCancelled;
    final sub = [a.displayTime, a.clinicName].where((x) => x.isNotEmpty).join(' · ');

    return Material(
      color: isDark ? AppColors.slate900 : Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        key: Key('appt-row-${a.id}'),
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate100),
          ),
          child: Row(children: [
            Container(
              width: 50,
              height: 54,
              decoration: BoxDecoration(
                color: faded
                    ? (isDark ? AppColors.slate800 : AppColors.slate100)
                    : AppColors.primary.withValues(alpha: isDark ? 0.18 : 0.1),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                Text(d == null ? '--' : _months[d.month - 1],
                    style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.8,
                        color: faded ? AppColors.slate400 : const Color(0xFF0369A1))),
                Text(d == null ? '' : '${d.day}',
                    style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        height: 1.1,
                        color: faded ? AppColors.slate400 : (isDark ? Colors.white : AppColors.slate900))),
              ]),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(a.doctorName.isEmpty ? 'Doctor' : a.doctorName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      color: isDark ? AppColors.slate100 : AppColors.slate900,
                      decoration: faded ? TextDecoration.lineThrough : null,
                    )),
                const SizedBox(height: 2),
                Text(sub.isEmpty ? a.displayDate : sub,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 12.5, color: isDark ? AppColors.slate400 : AppColors.slate500)),
              ]),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                  color: isDark ? fg.withValues(alpha: 0.25) : bg, borderRadius: BorderRadius.circular(20)),
              child: Text(label.tr, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: isDark ? bg : fg)),
            ),
            Icon(LucideIcons.chevronRight, size: 18, color: isDark ? AppColors.slate600 : AppColors.slate300),
          ]),
        ),
      ),
    );
  }
}
