import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';
import '../../patient/data/chat_models.dart';
import 'doctor_models.dart';

final doctorRepositoryProvider = Provider<DoctorRepository>(
  (ref) => DoctorRepository(ref.watch(apiClientProvider)),
);

/// Everything the doctor portal reads and writes. Each method returns what
/// the backend returned or throws `ApiException`; there is no offline data.
class DoctorRepository {
  DoctorRepository(this._api);

  final ApiClient _api;

  static List<Map<String, dynamic>> _list(Object? raw) => [
        if (raw is List)
          for (final item in raw)
            if (item is Map) Map<String, dynamic>.from(item),
      ];

  static Map<String, dynamic> _map(Object? raw) =>
      raw is Map ? Map<String, dynamic>.from(raw) : <String, dynamic>{};

  // ---------------------------------------------------------------- profile

  /// GET /doctor/profile
  Future<DoctorSelf> fetchProfile() async {
    final res = await _api.get('/doctor/profile');
    return DoctorSelf.fromJson(_map(res['data']));
  }

  /// PUT /doctor/emergency-availability
  Future<bool> setEmergencyAvailable(bool on) async {
    final res = await _api.put('/doctor/emergency-availability', body: {'emergencyAvailableNow': on});
    final data = _map(res['data']);
    return data['emergencyAvailableNow'] is bool ? data['emergencyAvailableNow'] as bool : on;
  }

  /// PUT /doctor/profile. Changing name, phone, experience, bio (and other
  /// identity fields) needs a verified email code from the last 5 minutes.
  Future<String> updateProfile(Map<String, dynamic> changes) async {
    final res = await _api.put('/doctor/profile', body: changes);
    return (res['message'] ?? 'Profile updated.').toString();
  }

  /// PUT /doctor/profile with the full clinics array (soft-deleted clinics
  /// included, untouched), as the web's Manage Clinics does. Clinic fields
  /// do not need an email code.
  Future<String> saveClinics(List<Map<String, dynamic>> clinics) async {
    final res = await _api.put('/doctor/profile', body: {'clinics': clinics});
    return (res['message'] ?? 'Clinics saved.').toString();
  }

  /// POST /doctor/send-verification-otp — emails a code to the doctor.
  Future<String> sendProfileCode() async {
    final res = await _api.post('/doctor/send-verification-otp');
    return (res['message'] ?? 'Verification code sent to your email.').toString();
  }

  /// POST /doctor/verify-profile-otp
  Future<void> verifyProfileCode(String code) async {
    await _api.post('/doctor/verify-profile-otp', body: {'otp': code.trim()});
  }

  /// POST /doctor/profile/upload-image (multipart field `profileImage`).
  Future<void> uploadProfileImage(List<int> bytes, String filename, {String? mimeType}) async {
    await _api.upload(
      '/doctor/profile/upload-image',
      FormData.fromMap({
        'profileImage': MultipartFile.fromBytes(
          bytes,
          filename: filename,
          contentType: mimeType == null ? null : DioMediaType.parse(mimeType),
        ),
      }),
    );
  }

  /// POST /doctor/clinics/request-deletion — checks the PMDC number and
  /// emails a code.
  Future<String> requestClinicDeletion(String clinicId, String pmdcNumber) async {
    final res = await _api.post('/doctor/clinics/request-deletion',
        body: {'clinicId': clinicId, 'pmdcNumber': pmdcNumber.trim()});
    return (res['message'] ?? 'Verification code sent to your email.').toString();
  }

  /// POST /doctor/clinics/verify-deletion
  Future<String> verifyClinicDeletion(String clinicId, String code) async {
    final res = await _api.post('/doctor/clinics/verify-deletion', body: {'clinicId': clinicId, 'otp': code.trim()});
    return (res['message'] ?? 'Clinic removed.').toString();
  }

  // ------------------------------------------------------------ dashboard

  /// GET /doctor/dashboard-stats
  Future<DoctorStats> fetchStats() async {
    final res = await _api.get('/doctor/dashboard-stats');
    return DoctorStats.fromJson(_map(res['data']));
  }

  // --------------------------------------------------------- appointments

  /// GET /doctor/appointments (all statuses; urgent first).
  Future<List<DoctorAppointment>> fetchAppointments({String? status}) async {
    final res = await _api.get(
      '/doctor/appointments',
      query: status == null || status == 'all' ? null : {'status': status},
    );
    return _list(res['data']).map(DoctorAppointment.fromJson).toList();
  }

  /// PUT /doctor/appointments/:id/status — `confirmed`, `rejected`,
  /// `cancelled` (with a reason) or `completed` (with a prescription).
  Future<String> updateAppointment(
    String id,
    String status, {
    String? reason,
    Map<String, dynamic>? prescription,
  }) async {
    final res = await _api.put('/doctor/appointments/$id/status', body: {
      'status': status,
      if (reason != null && reason.trim().isNotEmpty) 'cancellationReason': reason.trim(),
      'prescription': ?prescription,
    });
    return (res['message'] ?? 'Appointment updated.').toString();
  }

  // ------------------------------------------------------------- patients

  /// GET /doctor/patients
  Future<List<DoctorPatient>> fetchPatients() async {
    final res = await _api.get('/doctor/patients');
    return _list(res['data']).map(DoctorPatient.fromJson).toList();
  }

  // -------------------------------------------------------------- reviews

  /// GET /doctor/reviews
  Future<List<DoctorReview>> fetchReviews() async {
    final res = await _api.get('/doctor/reviews');
    return _list(res['data']).map(DoctorReview.fromJson).toList();
  }

  // ---------------------------------------------------------------- chats

  /// GET /doctor/chats
  Future<List<DoctorThreadSummary>> fetchThreads() async {
    final res = await _api.get('/doctor/chats');
    return _list(res['data']).map(DoctorThreadSummary.fromJson).toList();
  }

  /// GET /doctor/chats/:id — the patient's mask, status and messages.
  Future<(PatientMask, String, List<ChatMessage>)> fetchThread(String threadId) async {
    final res = await _api.get('/doctor/chats/$threadId');
    final data = _map(res['data']);
    return (
      PatientMask.fromJson(data['patientMask']),
      (data['status'] ?? '').toString(),
      _list(data['messages']).map(ChatMessage.fromJson).toList(),
    );
  }

  /// POST /doctor/chats/:id/messages — plain text, or a structured medical
  /// reply (`diagnosis`, `medications[]`, `advice`, `followUp`).
  Future<void> sendMessage(String threadId,
      {String text = '', Map<String, dynamic>? medicalReply, String? clientMessageId}) async {
    await _api.post('/doctor/chats/$threadId/messages', body: {
      'text': text.trim(),
      'clientMessageId': ?clientMessageId,
      'medicalReply': ?medicalReply,
    });
  }

  /// POST /doctor/chats/:id/upload (multipart field `image`).
  Future<void> sendImage(String threadId, List<int> bytes, String filename,
      {String? mimeType, String? clientMessageId}) async {
    await _api.upload(
      '/doctor/chats/$threadId/upload',
      FormData.fromMap({
        'clientMessageId': ?clientMessageId,
        'image': MultipartFile.fromBytes(
          bytes,
          filename: filename,
          contentType: mimeType == null ? null : DioMediaType.parse(mimeType),
        ),
      }),
    );
  }

  /// PUT /doctor/chats/:id/close
  Future<void> closeThread(String threadId) async {
    await _api.put('/doctor/chats/$threadId/close');
  }

  /// POST /doctor/chats/:id/voice (multipart field `audio`).
  Future<void> sendVoice(String threadId, List<int> bytes, String filename,
      {int durationMs = 0, String? clientMessageId}) async {
    await _api.upload(
      '/doctor/chats/$threadId/voice',
      FormData.fromMap({
        'clientMessageId': ?clientMessageId,
        'durationMs': durationMs.toString(),
        'audio': MultipartFile.fromBytes(bytes, filename: filename),
      }),
    );
  }

  /// POST /doctor/chats/:id/action — `passport_request` or `followup_invite`.
  Future<void> sendActionCard(String threadId, String type) async {
    await _api.post('/doctor/chats/$threadId/action', body: {'type': type});
  }

  // --------------------------------------------------------- question board

  /// GET /doctor/questions — open questions this doctor has not answered.
  Future<List<BoardQuestion>> fetchOpenQuestions() async {
    final res = await _api.get('/doctor/questions');
    return _list(res['data']).map(BoardQuestion.fromJson).toList();
  }

  /// GET /doctor/questions/my-answers
  Future<List<MyBoardAnswer>> fetchMyAnswers() async {
    final res = await _api.get('/doctor/questions/my-answers');
    return _list(res['data']).map(MyBoardAnswer.fromJson).toList();
  }

  /// POST /doctor/questions/:id/answer
  Future<void> answerQuestion(String questionId, String body) async {
    await _api.post('/doctor/questions/$questionId/answer', body: {'body': body.trim()});
  }

  // ------------------------------------------------------------ assistants

  /// GET /clinic/assistants — the list and the plan's limit.
  Future<(List<ClinicAssistant>, int?)> fetchAssistants() async {
    final res = await _api.get('/clinic/assistants');
    final limit = res['limit'];
    return (
      _list(res['data']).map(ClinicAssistant.fromJson).toList(),
      limit is num ? limit.toInt() : null,
    );
  }

  /// POST /clinic/assistants
  Future<String> createAssistant({
    required String name,
    required String email,
    required String password,
    String? phone,
  }) async {
    final res = await _api.post('/clinic/assistants', body: {
      'name': name.trim(),
      'email': email.trim(),
      'password': password,
      if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
    });
    return (res['message'] ?? 'Assistant added.').toString();
  }

  /// PUT /clinic/assistants/:id/toggle
  Future<void> toggleAssistant(String id) async {
    await _api.put('/clinic/assistants/$id/toggle');
  }

  /// DELETE /clinic/assistants/:id
  Future<void> deleteAssistant(String id) async {
    await _api.delete('/clinic/assistants/$id');
  }

  // ---------------------------------------------------------------- tasks

  /// GET /doctor/tasks — the sorted list plus the header counters.
  Future<(List<DoctorTask>, TaskCounts)> fetchTasks() async {
    final res = await _api.get('/doctor/tasks');
    final data = _map(res['data']);
    return (
      _list(data['tasks']).map(DoctorTask.fromJson).toList(),
      TaskCounts.fromJson(data['counts']),
    );
  }

  /// POST /doctor/tasks — create a task or delegate it to an assistant.
  Future<String> createTask({
    required String title,
    String description = '',
    String? assignedTo,
    String priority = 'normal',
    String? dueDate,
  }) async {
    final res = await _api.post('/doctor/tasks', body: {
      'title': title.trim(),
      'description': description.trim(),
      'assignedTo': assignedTo,
      'priority': priority,
      if (dueDate != null && dueDate.isNotEmpty) 'dueDate': dueDate,
    });
    return (res['message'] ?? 'Task created.').toString();
  }

  /// PUT /doctor/tasks/:id — the open → in_progress → done cycle.
  Future<void> updateTaskStatus(String id, String status) async {
    await _api.put('/doctor/tasks/$id', body: {'status': status});
  }

  /// DELETE /doctor/tasks/:id
  Future<String> deleteTask(String id) async {
    final res = await _api.delete('/doctor/tasks/$id');
    return (res['message'] ?? 'Task deleted.').toString();
  }

  // ---------------------------------------------------------- intelligent inbox

  /// GET /doctor/inbox — the prioritized feed and its counters.
  Future<(List<InboxItem>, InboxCounts)> fetchInbox() async {
    final res = await _api.get('/doctor/inbox');
    final data = _map(res['data']);
    return (
      _list(data['items']).map(InboxItem.fromJson).toList(),
      InboxCounts.fromJson(data['counts']),
    );
  }

  /// GET /doctor/access-requests — record-access requests this doctor sent.
  Future<List<DoctorAccessRequest>> fetchDoctorAccessRequests() async {
    final res = await _api.get('/doctor/access-requests');
    return _list(res['data']).map(DoctorAccessRequest.fromJson).toList();
  }

  // ------------------------------------------------------- clinical memory

  /// GET /doctor/case-search?q=… — natural-language search over past cases.
  Future<CaseSearchResponse> searchCases(String query) async {
    final res = await _api.get(
      '/doctor/case-search',
      query: query.trim().isEmpty ? null : {'q': query.trim()},
    );
    return CaseSearchResponse.fromJson(_map(res['data']));
  }

  // ------------------------------------------------------ emergency network

  /// GET /doctor/emergency/cases — open cases from other doctors.
  Future<List<EmergencyCase>> fetchOpenEmergencyCases() async {
    final res = await _api.get('/doctor/emergency/cases');
    return _list(res['data']).map(EmergencyCase.fromJson).toList();
  }

  /// GET /doctor/emergency/my-cases — cases this doctor posted.
  Future<List<EmergencyCase>> fetchMyEmergencyCases() async {
    final res = await _api.get('/doctor/emergency/my-cases');
    return _list(res['data']).map(EmergencyCase.fromJson).toList();
  }

  /// GET /doctor/emergency/my-bids — this doctor's bids with their cases.
  Future<List<MyEmergencyBid>> fetchMyEmergencyBids() async {
    final res = await _api.get('/doctor/emergency/my-bids');
    return _list(res['data']).map(MyEmergencyBid.fromJson).toList();
  }

  /// GET /doctor/emergency/my-assigned — cases where a bid was accepted.
  Future<List<EmergencyCase>> fetchMyAssignedCases() async {
    final res = await _api.get('/doctor/emergency/my-assigned');
    return _list(res['data']).map(EmergencyCase.fromJson).toList();
  }

  /// GET /doctor/emergency/my-resolutions — documented outcomes.
  Future<List<EmergencyCase>> fetchMyResolutions() async {
    final res = await _api.get('/doctor/emergency/my-resolutions');
    return _list(res['data']).map(EmergencyCase.fromJson).toList();
  }

  /// POST /doctor/emergency/cases — post an anonymized case.
  Future<String> postEmergencyCase({
    required int age,
    required String gender,
    required String region,
    required String urgency,
    required String complaint,
    String symptoms = '',
    String priorHistory = '',
    Map<String, String> vitals = const {},
  }) async {
    final res = await _api.post('/doctor/emergency/cases', body: {
      'patientMask': {'age': age, 'gender': gender},
      'region': region.trim(),
      'urgency': urgency,
      'complaint': complaint.trim(),
      'symptoms': symptoms.trim(),
      'priorHistory': priorHistory.trim(),
      'vitals': {
        for (final e in vitals.entries) e.key: e.value.trim(),
      },
    });
    return (res['message'] ?? 'Case posted anonymously.').toString();
  }

  /// GET /doctor/emergency/cases/:id — one case with its bids (poster only).
  Future<EmergencyCase> fetchEmergencyCase(String id) async {
    final res = await _api.get('/doctor/emergency/cases/$id');
    return EmergencyCase.fromJson(_map(res['data']));
  }

  /// POST /doctor/emergency/cases/:id/bids — place (or replace) a bid.
  Future<String> placeEmergencyBid(String caseId, {required num fee, String message = ''}) async {
    final res = await _api.post('/doctor/emergency/cases/$caseId/bids', body: {
      'fee': fee,
      'message': message.trim(),
    });
    return (res['message'] ?? 'Bid placed.').toString();
  }

  /// POST /doctor/emergency/cases/:id/bids/:bidId/accept — accept a bid.
  Future<String> acceptEmergencyBid(String caseId, String bidId) async {
    final res = await _api.post('/doctor/emergency/cases/$caseId/bids/$bidId/accept');
    return (res['message'] ?? 'Bid accepted.').toString();
  }

  /// PUT /doctor/emergency/cases/:id/cancel — cancel a posted case.
  Future<String> cancelEmergencyCase(String id) async {
    final res = await _api.put('/doctor/emergency/cases/$id/cancel');
    return (res['message'] ?? 'Case cancelled.').toString();
  }

  /// POST /doctor/emergency/cases/:id/call/start — start the masked call.
  Future<void> startEmergencyCall(String id) async {
    await _api.post('/doctor/emergency/cases/$id/call/start');
  }

  /// POST /doctor/emergency/cases/:id/call/end — end and log the call.
  Future<String> endEmergencyCall(String id, {String notes = ''}) async {
    final res = await _api.post('/doctor/emergency/cases/$id/call/end', body: {
      'notes': notes.trim(),
    });
    return (res['message'] ?? 'Call logged.').toString();
  }

  /// POST /doctor/emergency/cases/:id/outcome — document the outcome.
  Future<String> documentEmergencyOutcome(
    String id, {
    required String summary,
    String suggestedFollowUp = '',
  }) async {
    final res = await _api.post('/doctor/emergency/cases/$id/outcome', body: {
      'summary': summary.trim(),
      'suggestedFollowUp': suggestedFollowUp.trim(),
    });
    return (res['message'] ?? 'Outcome documented.').toString();
  }

  // ------------------------------------------------------------- doctor AI

  /// POST /doctor/ai/assistant — the Doctor AI chat (practice + learning
  /// modes). Returns the raw envelope: `{ success, reply, sources?, … }`.
  Future<Map<String, dynamic>> askDoctorAI({
    required String mode,
    required String message,
    required List<Map<String, dynamic>> history,
    required String preferredLanguage,
  }) =>
      _api.post('/doctor/ai/assistant', body: {
        'mode': mode,
        'message': message,
        'history': history,
        'preferredLanguage': preferredLanguage,
      });
}
