import '../../../core/l10n/app_lang.dart';
/// A doctor's next free times (first day in the coming week with free
/// slots), for the "Next available" chips on doctor cards.
class NextSlot {
  const NextSlot({required this.time, required this.displayTime, required this.clinicName});

  /// 24-hour `HH:mm`.
  final String time;
  final String displayTime;
  final String clinicName;
}

class NextSlots {
  const NextSlots({required this.date, required this.slots, required this.moreCount});

  /// `YYYY-MM-DD` (clinic-local day).
  final String date;
  final List<NextSlot> slots;

  /// Free times that day beyond the ones listed.
  final int moreCount;

  static NextSlots? fromJson(Object? raw) {
    if (raw is! Map) return null;
    final slots = [
      if (raw['slots'] is List)
        for (final s in raw['slots'] as List)
          if (s is Map && (s['displayTime'] ?? s['time']) != null)
            NextSlot(
              time: (s['time'] ?? '').toString(),
              displayTime: (s['displayTime'] ?? s['time']).toString(),
              clinicName: (s['clinicName'] ?? '').toString(),
            ),
    ];
    if (slots.isEmpty) return null;
    return NextSlots(
      date: (raw['date'] ?? '').toString(),
      slots: slots,
      moreCount: raw['moreCount'] is num ? (raw['moreCount'] as num).toInt() : 0,
    );
  }

  /// "Today", "Tomorrow" or "Sat 15 Nov".
  String get dayLabel {
    final d = DateTime.tryParse(date);
    if (d == null) return '';
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final diff = DateTime(d.year, d.month, d.day).difference(today).inDays;
    if (diff == 0) return 'Today'.tr;
    if (diff == 1) return 'Tomorrow'.tr;
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return '${days[d.weekday - 1].tr} ${d.day} ${months[d.month - 1].tr}';
  }
}
