import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';
import '../../clinic/data/clinic_models.dart';
import '../models/appointment_model.dart';
import '../models/doctor_model.dart';
import '../models/next_slots.dart';

final patientRepositoryProvider = Provider<PatientRepository>(
  (ref) => PatientRepository(ref.watch(apiClientProvider)),
);

class _Cached<T> {
  _Cached(this.data) : at = DateTime.now();
  final T data;
  final DateTime at;
  bool get isFresh => DateTime.now().difference(at) < PatientRepository.cacheTtl;
}

/// Every patient-facing backend call.
///
/// All methods return what the backend returned or throw an `ApiException`.
/// Nothing here invents data: when a request fails the screen shows the error
/// and offers a retry.
class PatientRepository {
  PatientRepository(this._api);

  final ApiClient _api;

  /// The doctor directory is rate-limited (50 requests an hour per client), so
  /// lists are reused across tabs for a few minutes.
  static const Duration cacheTtl = Duration(minutes: 5);

  final Map<String, _Cached<List<DoctorModel>>> _doctorCache = {};
  _Cached<List<DoctorModel>>? _topRatedCache;

  void invalidateDoctorCache() {
    _doctorCache.clear();
    _topRatedCache = null;
  }

  static List<Map<String, dynamic>> _mapList(Object? raw) {
    if (raw is! List) return const [];
    return [
      for (final item in raw)
        if (item is Map) Map<String, dynamic>.from(item),
    ];
  }

  // ------------------------------------------------------------ doctors

  /// GET /doctor/approved (public).
  Future<List<DoctorModel>> fetchApprovedDoctors({
    String? search,
    String? specialty,
    bool emergencyNow = false,
    String? city,
    bool forceRefresh = false,
  }) async {
    final query = <String, dynamic>{
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
      if (specialty != null && specialty.isNotEmpty && specialty != 'all')
        'specialization': specialty,
      if (emergencyNow) 'emergencyNow': 'true',
      if (city != null && city.isNotEmpty && city != 'all') 'city': city,
    };
    final key = query.entries.map((e) => '${e.key}=${e.value}').join('&');

    final cached = _doctorCache[key];
    if (!forceRefresh && cached != null && cached.isFresh) return cached.data;

    final res = await _api.get('/doctor/approved',
        query: query.isEmpty ? null : query, skipAuth: true);
    final doctors = _mapList(res['data']).map(DoctorModel.fromJson).toList();
    _doctorCache[key] = _Cached(doctors);
    return doctors;
  }

  /// GET /doctor/top-rated (public).
  Future<List<DoctorModel>> fetchTopRatedDoctors({
    bool forceRefresh = false,
  }) async {
    final cached = _topRatedCache;
    if (!forceRefresh && cached != null && cached.isFresh) return cached.data;

    final res = await _api.get('/doctor/top-rated', skipAuth: true);
    final doctors = _mapList(res['data']).map(DoctorModel.fromJson).toList();
    _topRatedCache = _Cached(doctors);
    return doctors;
  }

  /// GET /doctor/:id (public) — the full public record (timings, clinics…).
  Future<Map<String, dynamic>> fetchDoctorDetail(String doctorId) async {
    final res = await _api.get('/doctor/$doctorId', skipAuth: true);
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// GET /patient/doctors/:id/reviews (public).
  Future<List<Map<String, dynamic>>> fetchDoctorReviews(String doctorId) async {
    final res =
        await _api.get('/patient/doctors/$doctorId/reviews', skipAuth: true);
    return _mapList(res['data']);
  }

  /// GET /patient/doctors/:id/slots (needs a signed-in user).
  /// GET /doctor/next-slots?ids=… (public) — each doctor's next free times.
  /// Doctors with nothing free in the coming week map to null.
  Future<Map<String, NextSlots?>> fetchNextSlots(List<String> doctorIds) async {
    final ids = doctorIds.where((id) => id.isNotEmpty).toSet().take(30).toList();
    if (ids.isEmpty) return {};
    final res = await _api.get('/doctor/next-slots', query: {'ids': ids.join(',')}, skipAuth: true);
    final data = res['data'];
    return {
      for (final id in ids) id: data is Map ? NextSlots.fromJson(data[id]) : null,
    };
  }

  Future<List<Map<String, dynamic>>> fetchDoctorSlots(
    String doctorId, {
    String? clinicId,
  }) async {
    final res = await _api.get(
      '/patient/doctors/$doctorId/slots',
      query: (clinicId != null && clinicId.isNotEmpty)
          ? {'clinicId': clinicId}
          : null,
    );
    return _mapList(res['data']);
  }

  // ------------------------------------------------------- appointments

  /// Health Passport answers from the sign-in questionnaire.
  ///
  /// Each step PUTs only the fields it has (partial body), so nothing that
  /// was not answered is overwritten. `''` for `bloodGroup` clears it.
  Future<Map<String, dynamic>> saveBasics(Map<String, Object> body) async {
    final res = await _api.put('/patient/profile', body: body);
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// GET /patient/appointments.
  Future<List<AppointmentModel>> fetchAppointments() async {
    final res = await _api.get('/patient/appointments');
    return _mapList(res['data']).map(AppointmentModel.fromJson).toList();
  }

  /// POST /patient/appointments/book.
  ///
  /// The backend enforces the rules (3 active appointments at most, no past
  /// times, one patient per slot, urgent only when the doctor is on emergency
  /// duty) and its message is surfaced as-is on failure.
  Future<AppointmentModel> bookAppointment({
    required DoctorModel doctor,
    required String date,
    required String time,
    String? clinicName,
    String? city,
    int? duration,
    bool isUrgent = false,
    String? notes,
  }) async {
    final res = await _api.post('/patient/appointments/book', body: {
      'doctorId': doctor.id,
      'doctorName': doctor.name,
      'specialization': doctor.specialty,
      'consultationFee': doctor.fees,
      'preferredDate': date,
      'preferredTime': time,
      if (clinicName != null && clinicName.isNotEmpty) 'clinicName': clinicName,
      if (city != null && city.isNotEmpty) 'city': city,
      'duration': ?duration,
      'isUrgent': isUrgent,
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    });
    final data = res['data'];
    return AppointmentModel.fromJson(
      data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{},
    );
  }

  /// PUT /patient/appointments/:id/cancel.
  Future<void> cancelAppointment(String id, {String? reason}) async {
    await _api.put('/patient/appointments/$id/cancel', body: {
      if (reason != null && reason.trim().isNotEmpty)
        'cancellationReason': reason.trim(),
    });
  }

  /// DELETE /patient/appointments/:id — only cancelled or completed ones.
  Future<void> deleteAppointment(String id) async {
    await _api.delete('/patient/appointments/$id');
  }

  /// GET /patient/queue/:appointmentId — the patient's live place in the
  /// clinic queue, or null when they have not been checked in.
  Future<PatientQueueStatus?> fetchQueueStatus(String appointmentId) async {
    final res = await _api.get('/patient/queue/$appointmentId');
    return PatientQueueStatus.fromJson(res['data']);
  }

  /// POST /patient/appointments/review — only after a completed appointment.
  Future<void> submitReview({
    required String appointmentId,
    required int rating,
    String? comment,
  }) async {
    await _api.post('/patient/appointments/review', body: {
      'appointmentId': appointmentId,
      'rating': rating,
      'comment': comment?.trim() ?? '',
    });
  }

  // ------------------------------------------------------------ profile

  /// PUT /patient/profile. Returns the updated account.
  Future<Map<String, dynamic>> updateProfile({
    String? name,
    String? phone,
    String? city,
    String? gender,
    String? bloodGroup,
  }) async {
    final res = await _api.put('/patient/profile', body: {
      if (name != null && name.trim().isNotEmpty) 'name': name.trim(),
      if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
      if (city != null && city.trim().isNotEmpty) 'city': city.trim(),
      if (gender != null && gender.isNotEmpty) 'gender': gender,
      if (bloodGroup != null && bloodGroup.isNotEmpty) 'bloodGroup': bloodGroup,
    });
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// POST /patient/send-otp — emails a 6-digit code (used by the web's
  /// "Security Check" before profile changes are saved).
  Future<void> sendProfileOtp(String email) async {
    await _api.post('/patient/send-otp', body: {'email': email});
  }

  /// POST /patient/verify-otp.
  Future<void> verifyProfileOtp({required String email, required String otp}) async {
    await _api.post('/patient/verify-otp', body: {'email': email, 'otp': otp});
  }

  /// POST /patient/profile/upload-image (multipart field `profileImage`).
  Future<void> uploadProfileImage({
    required List<int> bytes,
    required String filename,
    String? mimeType,
  }) async {
    final form = FormData.fromMap({
      'profileImage': MultipartFile.fromBytes(
        bytes,
        filename: filename,
        contentType: mimeType == null ? null : DioMediaType.parse(mimeType),
      ),
    });
    await _api.upload('/patient/profile/upload-image', form);
  }

  /// GET /patient/sessions — devices where this account is signed in.
  Future<List<Map<String, dynamic>>> fetchSessions() async {
    final res = await _api.get('/patient/sessions');
    return _mapList(res['data']);
  }

  /// DELETE /patient/sessions/:id.
  Future<void> revokeSession(String id) async {
    await _api.delete('/patient/sessions/$id');
  }

  /// POST /patient/sessions/revoke-others (`all: true` also ends this device).
  Future<void> revokeOtherSessions({bool all = false}) async {
    await _api.post('/patient/sessions/revoke-others', body: {'all': all});
  }

  /// POST /patient/signup. Returns the auth response (`token` + `data`).
  Future<Map<String, dynamic>> signup({
    required String name,
    required String email,
    required String phone,
    required String password,
    String? gender,
    String? dateOfBirth,
  }) {
    return _api.post('/patient/signup', skipAuth: true, body: {
      'name': name.trim(),
      'email': email.trim(),
      'phone': phone.trim(),
      'password': password,
      if (gender != null && gender.isNotEmpty) 'gender': gender,
      if (dateOfBirth != null && dateOfBirth.isNotEmpty)
        'dateOfBirth': dateOfBirth,
      'deviceLabel': SessionController.deviceLabel,
    });
  }

  /// DELETE /patient/account — the patient deletes their own account.
  /// [password] is required unless the account only signs in with Google.
  Future<void> deleteAccount({String? password, String? appleAuthorizationCode}) async {
    await _api.delete('/patient/account', body: {
      'confirm': 'DELETE',
      if (password != null && password.isNotEmpty) 'password': password,
      'appleAuthorizationCode': ?appleAuthorizationCode,
    });
  }

  // ----------------------------------------------------------------- AI

  /// POST /patient/ai-recommend (public). Guides the patient to the right
  /// kind of doctor; it does not diagnose.
  Future<Map<String, dynamic>> getAIRecommendation({
    required String description,
    String filterType = 'all',
    String? userCity,
    List<Map<String, String>> history = const [],
    String preferredLanguage = 'en',
    String? imageBase64,
    String? imageMimeType,
    Map<String, dynamic>? patientContext,
  }) async {
    final res = await _api.post('/patient/ai-recommend', body: {
      'patientContext': ?patientContext,
      'description': description,
      'filterType': filterType,
      'history': history,
      'preferredLanguage': preferredLanguage,
      if (userCity != null && userCity.isNotEmpty) 'userCity': userCity,
      'imageBase64': ?imageBase64,
      'imageMimeType': ?imageMimeType,
    });
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// POST /patient/ai/transcribe (public): the patient's voice note as text,
  /// in the language they spoke.
  Future<String> transcribeVoice(List<int> bytes, {String fileName = 'voice.m4a', String preferredLanguage = 'en'}) async {
    final res = await _api.upload(
      '/patient/ai/transcribe',
      FormData.fromMap({
        'audio': MultipartFile.fromBytes(bytes, filename: fileName),
        'preferredLanguage': preferredLanguage,
      }),
    );
    return (res['text'] ?? '').toString().trim();
  }

  /// POST /patient/ai/speech (public): MP3 audio reading [text] aloud.
  Future<Uint8List> speak(String text) =>
      _api.postForBytes('/patient/ai/speech', body: {'text': text});

  // --------------------------------------------------- medical passport

  /// GET /patient/records?type= — the passport's documents plus stats
  /// (`{ records, stats: { total, byType } }`).
  Future<Map<String, dynamic>> fetchRecords({String type = 'all'}) async {
    final res = await _api.get(
      '/patient/records',
      query: type != 'all' ? {'type': type} : null,
    );
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// GET /patient/records/:id — one record; used to poll while the AI
  /// structuring of an upload is still running.
  Future<Map<String, dynamic>> fetchRecord(String id) async {
    final res = await _api.get('/patient/records/$id');
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// POST /patient/records (multipart) — `title`, `type` and `recordDate`
  /// are required; `source`, `description` and the file (max 5 MB) are
  /// optional. Returns the created record.
  Future<Map<String, dynamic>> uploadRecord({
    required String title,
    required String type,
    required String recordDate,
    String? source,
    String? description,
    List<int>? fileBytes,
    String? fileName,
  }) async {
    final res = await _api.upload(
      '/patient/records',
      FormData.fromMap({
        'title': title,
        'type': type,
        'recordDate': recordDate,
        if (source != null && source.isNotEmpty) 'source': source,
        if (description != null && description.isNotEmpty)
          'description': description,
        if (fileBytes != null)
          'file': MultipartFile.fromBytes(
            fileBytes,
            filename: fileName ?? 'record',
          ),
      }),
    );
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// DELETE /patient/records/:id.
  Future<void> deleteRecord(String id) async {
    await _api.delete('/patient/records/$id');
  }

  /// GET /patient/access-requests — `{ requests, counts: { pending,
  /// approved } }`: who asked for the passport and who is reading it.
  Future<Map<String, dynamic>> fetchAccessRequests() async {
    final res = await _api.get('/patient/access-requests');
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }

  /// POST /patient/access-requests/share — patient proactively shares records.
  Future<void> sharePassportWithDoctor({
    required String doctorId,
    List<String> scopes = const ['all'],
    String? reason,
  }) async {
    await _api.post(
      '/patient/access-requests/share',
      body: {
        'doctorId': doctorId,
        'scopes': scopes,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      },
    );
  }

  /// PUT /patient/access-requests/:id — `{ decision: approve | deny }`.
  Future<void> decideAccessRequest(String id, String decision) async {
    await _api.put(
      '/patient/access-requests/$id',
      body: {'decision': decision},
    );
  }

  /// DELETE /patient/access-requests/:id — revoke an approved share.
  Future<void> revokeAccess(String id) async {
    await _api.delete('/patient/access-requests/$id');
  }

  /// GET /patient/access-audit — every read of the passport.
  Future<List<Map<String, dynamic>>> fetchAccessAudit() async {
    final res = await _api.get('/patient/access-audit');
    return _mapList(res['data']);
  }

  // -------------------------------------------------- healthcare journey

  /// GET /patient/journey — `{ timeline, openItems, stats }`: every
  /// appointment, record and chat reply as one chronological story.
  Future<Map<String, dynamic>> fetchJourney() async {
    final res = await _api.get('/patient/journey');
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }
}
