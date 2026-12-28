import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';
import 'chat_models.dart';

final chatRepositoryProvider = Provider<ChatRepository>(
  (ref) => ChatRepository(ref.watch(apiClientProvider)),
);

/// Patient chat (1:1 with a doctor) and Ask All Doctors.
/// Every method returns what the backend returned or throws `ApiException`.
class ChatRepository {
  ChatRepository(this._api);

  final ApiClient _api;

  static List<Map<String, dynamic>> _list(Object? raw) => [
        if (raw is List)
          for (final item in raw)
            if (item is Map) Map<String, dynamic>.from(item),
      ];

  static Map<String, dynamic> _map(Object? raw) =>
      raw is Map ? Map<String, dynamic>.from(raw) : <String, dynamic>{};

  // ------------------------------------------------------------- 1:1 chat

  /// GET /patient/chats
  Future<List<ChatThreadSummary>> listThreads() async {
    final res = await _api.get('/patient/chats');
    return _list(res['data']).map(ChatThreadSummary.fromJson).toList();
  }

  /// POST /patient/chats — opens (or reuses) the chat with this doctor.
  Future<ChatThread> openWithDoctor(String doctorId) async {
    final res = await _api.post('/patient/chats', body: {'doctorId': doctorId});
    return ChatThread.fromJson(_map(res['data']));
  }

  /// GET /patient/chats/:id
  Future<ChatThread> getThread(String threadId) async {
    final res = await _api.get('/patient/chats/$threadId');
    return ChatThread.fromJson(_map(res['data']));
  }

  /// POST /patient/chats/:id/messages. Also reports the backend's AI
  /// urgent scan so the UI can warn the patient, like the web's
  /// `res.data.scan.isUrgent` toast.
  Future<(ChatMessage? message, bool urgentScan)> sendMessage(
      String threadId, String text,
      {String? clientMessageId}) async {
    final res = await _api.post('/patient/chats/$threadId/messages', body: {
      'text': text,
      'clientMessageId': ?clientMessageId,
    });
    final data = _map(res['data']);
    final msg = data['message'] ?? data;
    final scan = data['scan'];
    final message = msg is Map && (msg['id'] ?? msg['_id']) != null
        ? ChatMessage.fromJson(Map<String, dynamic>.from(msg))
        : null;
    return (message, scan is Map && scan['isUrgent'] == true);
  }

  /// POST /patient/chats/:id/upload (multipart field `image`).
  Future<void> sendImage(String threadId, List<int> bytes, String filename,
      {String? mimeType, String? clientMessageId}) async {
    final form = FormData.fromMap({
      'clientMessageId': ?clientMessageId,
      'image': MultipartFile.fromBytes(
        bytes,
        filename: filename,
        contentType: mimeType == null ? null : DioMediaType.parse(mimeType),
      ),
    });
    await _api.upload('/patient/chats/$threadId/upload', form);
  }

  /// POST /patient/chats/:id/voice (multipart field `audio`).
  Future<void> sendVoice(String threadId, List<int> bytes, String filename,
      {int durationMs = 0, String? clientMessageId}) async {
    final form = FormData.fromMap({
      'clientMessageId': ?clientMessageId,
      'durationMs': durationMs.toString(),
      'audio': MultipartFile.fromBytes(bytes, filename: filename),
    });
    await _api.upload('/patient/chats/$threadId/voice', form);
  }

  /// PUT /patient/chats/:id/messages/:msgId/action — accept or decline.
  Future<void> respondActionCard(
      String threadId, String messageId, String decision) async {
    await _api.put(
      '/patient/chats/$threadId/messages/$messageId/action',
      body: {'decision': decision},
    );
  }

  // ------------------------------------------------------ Ask All Doctors

  /// GET /patient/questions
  Future<List<HealthQuestion>> listQuestions() async {
    final res = await _api.get('/patient/questions');
    return _list(res['data']).map(HealthQuestion.fromJson).toList();
  }

  /// POST /patient/questions — sent to every verified doctor.
  Future<HealthQuestion> askQuestion({
    required String title,
    required String body,
    required int age,
    String? category,
    String? lastDisease,
  }) async {
    final res = await _api.post('/patient/questions', body: {
      'title': title.trim(),
      'body': body.trim(),
      'age': age,
      if (category != null && category.trim().isNotEmpty) 'category': category.trim(),
      if (lastDisease != null && lastDisease.trim().isNotEmpty) 'lastDisease': lastDisease.trim(),
    });
    return HealthQuestion.fromJson(_map(_map(res['data'])['question']));
  }

  /// GET /patient/questions/:id — the question and every doctor's answer.
  Future<(HealthQuestion, List<QuestionAnswer>)> getQuestion(String questionId) async {
    final res = await _api.get('/patient/questions/$questionId');
    final data = _map(res['data']);
    return (
      HealthQuestion.fromJson(_map(data['question'])),
      _list(data['answers']).map(QuestionAnswer.fromJson).toList(),
    );
  }

  /// PUT /patient/questions/:id/answers/:answerId/helpful
  Future<void> markHelpful(String questionId, String answerId, {bool helpful = true}) async {
    await _api.put('/patient/questions/$questionId/answers/$answerId/helpful', body: {'isHelpful': helpful});
  }

  /// PUT /patient/questions/:id/close
  Future<void> closeQuestion(String questionId) async {
    await _api.put('/patient/questions/$questionId/close');
  }
}
