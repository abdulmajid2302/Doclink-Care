/// Date helpers shared by the passport and journey screens.
///
/// The web formats these with `toLocaleDateString('en-PK', …)`; these
/// helpers reproduce the same output (`5 Jan 2026`) without pulling in
/// `intl`, which the app does not otherwise use.
library;

const List<String> _months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const List<String> _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

DateTime? tryParseDate(Object? value) {
  if (value == null) return null;
  if (value is DateTime) return value;
  final raw = value.toString().trim();
  if (raw.isEmpty) return null;
  return DateTime.tryParse(raw);
}

String _rawSlice(Object? value) {
  final raw = value?.toString() ?? '';
  return raw.length > 10 ? raw.substring(0, 10) : raw;
}

/// `5 Jan 2026` — the web's `formatDate`.
String fmtDate(Object? value) {
  final d = tryParseDate(value);
  if (d == null) return _rawSlice(value);
  return '${d.day} ${_months[d.month - 1]} ${d.year}';
}

/// `5 Jan 2026, 3:45 PM` — the web's `toLocaleString` for the audit log.
String fmtDateTime(Object? value) {
  final d = tryParseDate(value);
  if (d == null) return _rawSlice(value);
  final h24 = d.hour;
  final h = h24 % 12 == 0 ? 12 : h24 % 12;
  final ampm = h24 < 12 ? 'AM' : 'PM';
  final mm = d.minute.toString().padLeft(2, '0');
  return '${fmtDate(value)}, $h:$mm $ampm';
}

/// `Today` / `Yesterday` / `Mon, 5 Jan 2026` — the web's `formatDayLabel`.
/// The web returns these labels untranslated; the app mirrors that.
String fmtDayLabel(Object? value) {
  final d = tryParseDate(value);
  if (d == null) return _rawSlice(value);
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  final day = DateTime(d.year, d.month, d.day);
  if (day == today) return 'Today';
  if (day == today.subtract(const Duration(days: 1))) return 'Yesterday';
  final base = '${_weekdays[d.weekday - 1]}, ${d.day} ${_months[d.month - 1]}';
  return d.year == now.year ? base : '$base ${d.year}';
}

/// `5 Jan` — the web's task `formatDate` (`day` + `month: 'short'`).
String fmtDayMonth(Object? value) {
  final d = tryParseDate(value);
  if (d == null) return _rawSlice(value);
  return '${d.day} ${_months[d.month - 1]}';
}

/// `Jan 5, 03:45 PM` — the emergency marketplace's `toLocaleString`
/// (`month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'`).
String fmtShortStamp(Object? value) {
  final d = tryParseDate(value);
  if (d == null) return _rawSlice(value);
  final h24 = d.hour;
  final h = h24 % 12 == 0 ? 12 : h24 % 12;
  final ampm = h24 < 12 ? 'AM' : 'PM';
  final mm = d.minute.toString().padLeft(2, '0');
  return '${_months[d.month - 1]} ${d.day}, ${h.toString().padLeft(2, '0')}:$mm $ampm';
}

/// `2026-01-05` — the value a `<input type="date">` uses.
String isoDate(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
