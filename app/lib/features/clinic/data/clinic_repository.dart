import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';
import 'clinic_models.dart';

final clinicRepositoryProvider = Provider<ClinicRepository>(
  (ref) => ClinicRepository(ref.watch(apiClientProvider), ref),
);

/// Clinic-desk calls shared by the doctor and the clinic assistant.
/// Every method returns what the backend returned or throws `ApiException`.
class ClinicRepository {
  ClinicRepository(this._api, this._ref);

  final ApiClient _api;
  final Ref _ref;

  bool get _isAssistant => _ref.read(sessionProvider).role == UserRole.assistant;

  /// GET /clinic/queue — today's queue (optionally one clinic).
  Future<QueueSnapshot> fetchQueue({String? clinicName}) async {
    final res = await _api.get(
      '/clinic/queue',
      query: (clinicName != null && clinicName.isNotEmpty) ? {'clinicName': clinicName} : null,
    );
    final data = res['data'];
    return QueueSnapshot.fromJson(data is Map ? Map<String, dynamic>.from(data) : const {});
  }

  /// POST /clinic/queue/:id/check-in. Returns the server's message ("Checked in. Token 7.").
  Future<String> checkIn(String appointmentId) async {
    final res = await _api.post('/clinic/queue/$appointmentId/check-in');
    return res['message']?.toString() ?? 'Checked in';
  }

  /// Confirm a pending booking (doctor or assistant endpoint), then check in.
  Future<String> confirmAndCheckIn(String appointmentId) async {
    final path = _isAssistant
        ? '/clinic/assistant/appointments/$appointmentId/status'
        : '/doctor/appointments/$appointmentId/status';
    await _api.put(path, body: {'status': 'confirmed'});
    return checkIn(appointmentId);
  }

  /// POST /clinic/queue/call-next.
  Future<String> callNext({String? clinicName}) async {
    final res = await _api.post(
      '/clinic/queue/call-next',
      body: (clinicName != null && clinicName.isNotEmpty) ? {'clinicName': clinicName} : const {},
    );
    return res['message']?.toString() ?? 'Next patient called';
  }

  /// PUT /clinic/queue/:id — start | finish | no_show | requeue | skip | urgent | normal.
  Future<void> updateEntry(String appointmentId, String action) async {
    await _api.put('/clinic/queue/$appointmentId', body: {'action': action});
  }

  /// GET /clinic/assistant/dashboard-stats (assistant only).
  Future<Map<String, dynamic>> fetchAssistantDashboard() async {
    final res = await _api.get('/clinic/assistant/dashboard-stats');
    final data = res['data'];
    return data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
  }
}
