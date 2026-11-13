import '../../../core/l10n/app_lang.dart';
/// One patient in today's clinic queue (an appointment that has been
/// checked in), exactly as the backend reports it.
class QueueEntry {
  const QueueEntry({
    required this.appointmentId,
    required this.patientName,
    required this.patientPhone,
    required this.preferredTime,
    required this.bookedVia,
    required this.appointmentStatus,
    required this.token,
    required this.status,
    required this.priority,
    required this.position,
    required this.estimatedWaitMinutes,
    required this.checkedInAt,
    required this.startedAt,
  });

  final String appointmentId;
  final String patientName;
  final String patientPhone;
  final String preferredTime;
  final String bookedVia;

  /// The appointment's own status (`pending`, `confirmed`, …).
  final String appointmentStatus;
  final int token;

  /// Queue state: waiting, called, in_consultation, done, no_show, skipped.
  final String status;
  final int priority;
  final int? position;
  final int? estimatedWaitMinutes;
  final DateTime? checkedInAt;
  final DateTime? startedAt;

  bool get isActive => status == 'waiting' || status == 'called' || status == 'in_consultation';
  bool get isUrgent => priority > 0;

  static String _s(Object? v) => v?.toString() ?? '';
  static int? _i(Object? v) => v is num ? v.toInt() : int.tryParse(_s(v));
  static DateTime? _d(Object? v) => DateTime.tryParse(_s(v))?.toLocal();

  factory QueueEntry.fromJson(Map<String, dynamic> json) {
    final q = json['queue'] is Map ? Map<String, dynamic>.from(json['queue']) : const <String, dynamic>{};
    return QueueEntry(
      appointmentId: _s(json['_id'] ?? json['id']),
      patientName: _s(json['patientName']),
      patientPhone: _s(json['patientPhone']),
      preferredTime: _s(json['preferredTime'] ?? json['appointmentTime']),
      bookedVia: _s(json['bookedVia']),
      appointmentStatus: _s(json['status']),
      token: _i(q['token']) ?? 0,
      status: _s(q['status']),
      priority: _i(q['priority']) ?? 0,
      position: _i(q['position']),
      estimatedWaitMinutes: _i(q['estimatedWaitMinutes']),
      checkedInAt: _d(q['checkedInAt']),
      startedAt: _d(q['startedAt']),
    );
  }
}

/// A patient booked for today who has not arrived (no token yet).
class BookedToday {
  const BookedToday({
    required this.appointmentId,
    required this.patientName,
    required this.patientPhone,
    required this.preferredTime,
    required this.status,
  });

  final String appointmentId;
  final String patientName;
  final String patientPhone;
  final String preferredTime;
  final String status;

  bool get isPending => status == 'pending';

  factory BookedToday.fromJson(Map<String, dynamic> json) => BookedToday(
        appointmentId: (json['_id'] ?? json['id'])?.toString() ?? '',
        patientName: json['patientName']?.toString() ?? '',
        patientPhone: json['patientPhone']?.toString() ?? '',
        preferredTime: (json['preferredTime'] ?? json['appointmentTime'])?.toString() ?? '',
        status: json['status']?.toString() ?? '',
      );
}

/// The whole queue for one day, with summary numbers.
class QueueSnapshot {
  const QueueSnapshot({
    required this.date,
    required this.entries,
    required this.notCheckedIn,
    required this.waiting,
    required this.inConsultation,
    required this.called,
    required this.done,
    required this.notArrived,
    required this.averageConsultMinutes,
    required this.nowServingToken,
    required this.estimatedClearMinutes,
  });

  final String date;
  final List<QueueEntry> entries;
  final List<BookedToday> notCheckedIn;
  final int waiting;
  final int inConsultation;
  final int called;
  final int done;
  final int notArrived;
  final int averageConsultMinutes;
  final int? nowServingToken;
  final int estimatedClearMinutes;

  List<QueueEntry> get active => entries.where((e) => e.isActive).toList();
  List<QueueEntry> get finished => entries.where((e) => !e.isActive).toList();

  QueueEntry? get serving {
    for (final s in const ['in_consultation', 'called']) {
      for (final e in entries) {
        if (e.status == s) return e;
      }
    }
    return null;
  }

  factory QueueSnapshot.fromJson(Map<String, dynamic> json) {
    final stats = json['stats'] is Map ? Map<String, dynamic>.from(json['stats']) : const <String, dynamic>{};
    int n(String k) => stats[k] is num ? (stats[k] as num).toInt() : 0;
    List<Map<String, dynamic>> list(Object? raw) => [
          if (raw is List)
            for (final item in raw)
              if (item is Map) Map<String, dynamic>.from(item),
        ];
    return QueueSnapshot(
      date: json['date']?.toString() ?? '',
      entries: list(json['entries']).map(QueueEntry.fromJson).toList(),
      notCheckedIn: list(json['notCheckedIn']).map(BookedToday.fromJson).toList(),
      waiting: n('waiting'),
      inConsultation: n('inConsultation'),
      called: n('called'),
      done: n('done'),
      notArrived: n('notCheckedIn'),
      averageConsultMinutes: n('averageConsultMinutes'),
      nowServingToken: stats['nowServingToken'] is num ? (stats['nowServingToken'] as num).toInt() : null,
      estimatedClearMinutes: n('estimatedClearMinutes'),
    );
  }
}

/// The patient's own place in the queue.
class PatientQueueStatus {
  const PatientQueueStatus({
    required this.token,
    required this.status,
    required this.peopleAhead,
    required this.estimatedWaitMinutes,
    required this.nowServingToken,
  });

  final int token;
  final String status;
  final int peopleAhead;
  final int? estimatedWaitMinutes;
  final int? nowServingToken;

  bool get isActive => status == 'waiting' || status == 'called' || status == 'in_consultation';

  static PatientQueueStatus? fromJson(Object? raw) {
    if (raw is! Map) return null;
    int? i(Object? v) => v is num ? v.toInt() : null;
    return PatientQueueStatus(
      token: i(raw['token']) ?? 0,
      status: raw['status']?.toString() ?? '',
      peopleAhead: i(raw['peopleAhead']) ?? 0,
      estimatedWaitMinutes: i(raw['estimatedWaitMinutes']),
      nowServingToken: i(raw['nowServingToken']),
    );
  }
}

/// "~12 min", "Now", "~1h 5m" — the web's wait wording.
String formatWait(int? minutes) {
  if (minutes == null) return '—';
  if (minutes <= 0) return 'Now';
  if (minutes < 60) return '~{n} min'.trf({'n': minutes});
  final h = minutes ~/ 60;
  final m = minutes % 60;
  return '~${h}h${m > 0 ? ' ${m}m' : ''}';
}
