// A clinic's weekly timings in the same shape the web's TimingsSection saves:
//
//   timings.monday = {
//     isAvailable, start, end, slotLimit,          // legacy window (min..max)
//     blocks: { morning|evening|night: {enabled, start, end, slotLimit} }
//   }
//
// Older records have only the legacy window; they load as a morning block,
// exactly like the web does.

const kWeekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const kBlockKeys = ['morning', 'evening', 'night'];

const kBlockDefaults = {
  'morning': ('09:00', '12:00'),
  'evening': ('17:00', '21:00'),
  'night': ('21:00', '23:30'),
};

int? minutesOf(String hhmm) {
  final m = RegExp(r'^(\d{1,2}):(\d{2})').firstMatch(hhmm.trim());
  if (m == null) return null;
  final h = int.parse(m.group(1)!), min = int.parse(m.group(2)!);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

String hhmm(int minutes) =>
    '${(minutes ~/ 60).toString().padLeft(2, '0')}:${(minutes % 60).toString().padLeft(2, '0')}';

/// "17:00" → "5:00 PM"
String clock12(String value) {
  final m = minutesOf(value);
  if (m == null) return value;
  final h = m ~/ 60;
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '$h12:${(m % 60).toString().padLeft(2, '0')} ${h >= 12 ? 'PM' : 'AM'}';
}

String _s(Object? v) => v == null || v.toString() == 'null' ? '' : v.toString().trim();
bool _on(Object? v) => v == true || v == 'true' || v == 1;

class TimeBlock {
  TimeBlock({required this.enabled, required this.start, required this.end, this.slotLimit = ''});

  bool enabled;
  String start;
  String end;

  /// Optional cap on bookings in this block ('' = automatic).
  String slotLimit;

  int? get window {
    final a = minutesOf(start), b = minutesOf(end);
    return a == null || b == null || b <= a ? null : b - a;
  }

  Map<String, dynamic> toJson() => {'enabled': enabled, 'start': start, 'end': end, 'slotLimit': slotLimit};

  TimeBlock copy() => TimeBlock(enabled: enabled, start: start, end: end, slotLimit: slotLimit);
}

class DaySchedule {
  DaySchedule(this.blocks);

  /// morning, evening, night — always all three.
  final Map<String, TimeBlock> blocks;

  bool get isOpen => blocks.values.any((b) => b.enabled);

  List<TimeBlock> get enabledBlocks => [for (final k in kBlockKeys) if (blocks[k]!.enabled) blocks[k]!];

  static DaySchedule closed() => DaySchedule({
        for (final k in kBlockKeys) k: TimeBlock(enabled: false, start: '', end: ''),
      });

  static DaySchedule morningOnly(String start, String end) {
    final d = closed();
    d.blocks['morning'] = TimeBlock(enabled: true, start: start, end: end);
    return d;
  }

  factory DaySchedule.fromJson(Object? raw) {
    if (raw is! Map) return closed();
    final blocksRaw = raw['blocks'];
    if (blocksRaw is Map) {
      return DaySchedule({
        for (final k in kBlockKeys)
          k: () {
            final b = blocksRaw[k] is Map ? blocksRaw[k] as Map : const {};
            return TimeBlock(
              enabled: _on(b['enabled']) && _s(b['start']).isNotEmpty && _s(b['end']).isNotEmpty,
              start: _s(b['start']),
              end: _s(b['end']),
              slotLimit: _s(b['slotLimit']),
            );
          }(),
      });
    }
    // Legacy single window → morning block.
    final open = _on(raw['isAvailable']) && _s(raw['start']).isNotEmpty && _s(raw['end']).isNotEmpty;
    if (!open) return closed();
    final d = morningOnly(_s(raw['start']), _s(raw['end']));
    d.blocks['morning']!.slotLimit = _s(raw['slotLimit']);
    return d;
  }

  /// Turns the day on with a default morning block.
  void open() {
    if (isOpen) return;
    final (s, e) = kBlockDefaults['morning']!;
    blocks['morning'] = TimeBlock(enabled: true, start: s, end: e);
  }

  void close() {
    for (final b in blocks.values) {
      b.enabled = false;
    }
  }

  void toggleBlock(String key, bool on) {
    final b = blocks[key]!;
    if (on && (b.start.isEmpty || b.end.isEmpty)) {
      final (s, e) = kBlockDefaults[key]!;
      b.start = s;
      b.end = e;
    }
    b.enabled = on;
  }

  /// Bookable slots this day for a visit length (custom caps respected).
  int slotCount(int visitMinutes) {
    if (visitMinutes <= 0) return 0;
    var total = 0;
    for (final b in enabledBlocks) {
      final w = b.window;
      if (w == null) continue;
      final auto = w ~/ visitMinutes;
      final cap = int.tryParse(b.slotLimit);
      total += cap != null && cap > 0 && cap < auto ? cap : auto;
    }
    return total;
  }

  /// Problem with this day, or null.
  String? validate() {
    final spans = <(int, int)>[];
    for (final k in kBlockKeys) {
      final b = blocks[k]!;
      if (!b.enabled) continue;
      final a = minutesOf(b.start), e = minutesOf(b.end);
      if (a == null || e == null) return '${_cap(k)} needs a start and end time.';
      if (e <= a) return '${_cap(k)} must end after it starts.';
      spans.add((a, e));
    }
    spans.sort((x, y) => x.$1.compareTo(y.$1));
    for (var i = 1; i < spans.length; i++) {
      if (spans[i].$1 < spans[i - 1].$2) return 'Sessions overlap.';
    }
    return null;
  }

  Map<String, dynamic> toJson() {
    final on = enabledBlocks.where((b) => b.window != null).toList();
    final starts = on.map((b) => minutesOf(b.start)!).toList();
    final ends = on.map((b) => minutesOf(b.end)!).toList();
    return {
      'isAvailable': on.isNotEmpty,
      'start': on.isEmpty ? '' : hhmm(starts.reduce((a, b) => a < b ? a : b)),
      'end': on.isEmpty ? '' : hhmm(ends.reduce((a, b) => a > b ? a : b)),
      'slotLimit': '',
      'blocks': {for (final k in kBlockKeys) k: blocks[k]!.toJson()},
    };
  }

  DaySchedule copy() => DaySchedule({for (final e in blocks.entries) e.key: e.value.copy()});

  /// "9:00 AM – 12:00 PM, 5:00 PM – 9:00 PM" or "Closed".
  String summary() {
    final on = enabledBlocks;
    if (on.isEmpty) return 'Closed';
    return on.map((b) => '${clock12(b.start)} – ${clock12(b.end)}').join(', ');
  }
}

String _cap(String s) => s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';

class WeekSchedule {
  WeekSchedule(this.days);

  final Map<String, DaySchedule> days;

  factory WeekSchedule.fromJson(Object? raw) {
    final m = raw is Map ? raw : const {};
    return WeekSchedule({for (final d in kWeekDays) d: DaySchedule.fromJson(m[d])});
  }

  /// What the web offers a new clinic: Mon–Fri 9–12, Sat 10–2, Sun closed.
  factory WeekSchedule.standard() => WeekSchedule({
        for (final d in kWeekDays.take(5)) d: DaySchedule.morningOnly('09:00', '12:00'),
        'saturday': DaySchedule.morningOnly('10:00', '14:00'),
        'sunday': DaySchedule.closed(),
      });

  bool get anyOpen => days.values.any((d) => d.isOpen);

  /// First problem as "Monday: Sessions overlap.", or null.
  String? validate() {
    for (final d in kWeekDays) {
      final err = days[d]!.validate();
      if (err != null) return '${_cap(d)}: $err';
    }
    return anyOpen ? null : 'Open the clinic on at least one day.';
  }

  int weeklySlots(int visitMinutes) => days.values.fold(0, (s, d) => s + d.slotCount(visitMinutes));

  Map<String, dynamic> toJson() => {for (final d in kWeekDays) d: days[d]!.toJson()};
}
