import '../../../core/l10n/app_lang.dart';
// Chat and Ask-All-Doctors data, exactly as the backend returns it.

String _s(Object? v) => v?.toString() ?? '';
DateTime? _d(Object? v) => DateTime.tryParse(_s(v))?.toLocal();
int _i(Object? v) => v is num ? v.toInt() : int.tryParse(_s(v)) ?? 0;

/// The doctor card the chat endpoints embed (`getDoctorSummary`).
class ChatDoctor {
  const ChatDoctor({
    required this.id,
    required this.name,
    required this.specialization,
    required this.profileImage,
    required this.city,
  });

  final String id;
  final String name;
  final String specialization;
  final String profileImage;
  final String city;

  /// "Dr. Sana Malik" — one title however the name was stored.
  String get displayName {
    final base = name.replaceFirst(RegExp(r'^(dr\.?\s*|doctor\s+)+', caseSensitive: false), '').trim();
    return base.isEmpty ? 'Doctor' : 'Dr. $base';
  }

  static ChatDoctor? fromJson(Object? raw) {
    if (raw is! Map) return null;
    return ChatDoctor(
      id: _s(raw['id'] ?? raw['_id']),
      name: _s(raw['name']),
      specialization: _s(raw['specialization']),
      profileImage: _s(raw['profileImage']),
      city: _s(raw['city']),
    );
  }
}

class ChatThreadSummary {
  const ChatThreadSummary({
    required this.threadId,
    required this.doctor,
    required this.status,
    required this.urgent,
    required this.unreadCount,
    required this.lastMessagePreview,
    required this.lastMessageAt,
  });

  final String threadId;
  final ChatDoctor? doctor;
  final String status;
  final bool urgent;
  final int unreadCount;
  final String lastMessagePreview;
  final DateTime? lastMessageAt;

  bool get isClosed => status == 'closed';

  factory ChatThreadSummary.fromJson(Map<String, dynamic> j) => ChatThreadSummary(
        threadId: _s(j['threadId']),
        doctor: ChatDoctor.fromJson(j['doctor']),
        status: _s(j['status']),
        urgent: j['urgent'] == true,
        unreadCount: _i(j['unreadCount']),
        lastMessagePreview: _s(j['lastMessagePreview']),
        lastMessageAt: _d(j['lastMessageAt']),
      );
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.senderRole,
    required this.text,
    required this.kind,
    required this.imageUrl,
    required this.medicalReply,
    required this.isUrgent,
    required this.readByDoctor,
    required this.createdAt,
    this.readByPatient = false,
    this.clientMessageId,
    this.deliveredAt,
    this.transcript,
    this.durationMs = 0,
    this.actionCard,
  });

  final String id;

  /// `patient` or `doctor`.
  final String senderRole;
  final String text;

  /// `text`, `image`, `medical`, `voice` or `action`.
  final String kind;
  final String? imageUrl;

  /// A doctor's structured reply: diagnosis, medications, advice…
  final Map<String, dynamic>? medicalReply;
  final bool isUrgent;
  final bool readByDoctor;
  final bool readByPatient;
  final DateTime? createdAt;

  /// The sender device's own ID for this message (safe retries).
  final String? clientMessageId;

  /// When the recipient's device received it (two grey ticks).
  final DateTime? deliveredAt;

  final String? transcript;
  final int durationMs;
  final Map<String, dynamic>? actionCard;

  bool get isMine => senderRole == 'patient';

  /// Read by the other side, from the point of view of [myRole].
  bool readByOther(String myRole) => myRole == 'patient' ? readByDoctor : readByPatient;

  factory ChatMessage.fromJson(Map<String, dynamic> j) {
    final attachment = j['attachment'];
    final reply = j['medicalReply'];
    final action = j['actionCard'];
    return ChatMessage(
      id: _s(j['id'] ?? j['_id']),
      senderRole: _s(j['senderRole']),
      text: _s(j['text']),
      kind: _s(j['kind']).isEmpty ? 'text' : _s(j['kind']),
      imageUrl: attachment is Map && _s(attachment['url']).isNotEmpty ? _s(attachment['url']) : null,
      medicalReply: reply is Map ? Map<String, dynamic>.from(reply) : null,
      isUrgent: j['isUrgent'] == true,
      readByDoctor: j['readByDoctor'] == true,
      readByPatient: j['readByPatient'] == true,
      createdAt: _d(j['createdAt']),
      clientMessageId: _s(j['clientMessageId']).isEmpty ? null : _s(j['clientMessageId']),
      deliveredAt: _d(j['deliveredAt']),
      transcript: attachment is Map && _s(attachment['transcript']).isNotEmpty ? _s(attachment['transcript']) : null,
      durationMs: attachment is Map ? _i(attachment['durationMs']) : 0,
      actionCard: action is Map ? Map<String, dynamic>.from(action) : null,
    );
  }
}

/// One open conversation: the doctor and every message in order.
class ChatThread {
  const ChatThread({required this.threadId, required this.doctor, required this.messages});

  final String threadId;
  final ChatDoctor? doctor;
  final List<ChatMessage> messages;

  factory ChatThread.fromJson(Map<String, dynamic> j) => ChatThread(
        threadId: _s(j['threadId']),
        doctor: ChatDoctor.fromJson(j['doctor']),
        messages: [
          if (j['messages'] is List)
            for (final m in j['messages'] as List)
              if (m is Map) ChatMessage.fromJson(Map<String, dynamic>.from(m)),
        ],
      );
}

class HealthQuestion {
  const HealthQuestion({
    required this.questionId,
    required this.title,
    required this.body,
    required this.category,
    required this.status,
    required this.isUrgent,
    required this.answerCount,
    required this.unreadAnswerCount,
    required this.createdAt,
  });

  final String questionId;
  final String title;
  final String body;
  final String category;

  /// `open` or `resolved`.
  final String status;
  final bool isUrgent;
  final int answerCount;
  final int unreadAnswerCount;
  final DateTime? createdAt;

  bool get isOpen => status == 'open';

  factory HealthQuestion.fromJson(Map<String, dynamic> j) => HealthQuestion(
        questionId: _s(j['questionId']),
        title: _s(j['title']),
        body: _s(j['body']),
        category: _s(j['category']),
        status: _s(j['status']),
        isUrgent: j['isUrgent'] == true,
        answerCount: _i(j['answerCount']),
        unreadAnswerCount: _i(j['unreadAnswerCount']),
        createdAt: _d(j['createdAt']),
      );
}

class QuestionAnswer {
  const QuestionAnswer({
    required this.answerId,
    required this.doctor,
    required this.body,
    required this.isHelpful,
    required this.createdAt,
  });

  final String answerId;
  final ChatDoctor? doctor;
  final String body;
  final bool isHelpful;
  final DateTime? createdAt;

  factory QuestionAnswer.fromJson(Map<String, dynamic> j) => QuestionAnswer(
        answerId: _s(j['answerId']),
        doctor: ChatDoctor.fromJson(j['doctor']),
        body: _s(j['body']),
        isHelpful: j['isHelpful'] == true,
        createdAt: _d(j['createdAt']),
      );
}

/// "Jun 19" or "2:05 PM" for today.
String chatTime(DateTime? t) {
  if (t == null) return '';
  final now = DateTime.now();
  final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
  final clock = '$h:${t.minute.toString().padLeft(2, '0')} ${t.hour >= 12 ? 'PM' : 'AM'}';
  if (t.year == now.year && t.month == now.month && t.day == now.day) return clock;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return '${months[t.month - 1].tr} ${t.day}';
}
