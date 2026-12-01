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
}
