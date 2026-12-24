import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_client.dart';

/// Every `/master-panel` endpoint the admin portal calls — the same paths
/// as the web's `api(\`/api${ADMIN_PATH}/...\`)`, minus the `/api` prefix
/// the [ApiClient] already carries.
class AdminRepository {
  AdminRepository(this._api);

  final ApiClient _api;

  static const String base = '/master-panel';

  // ── Auth ────────────────────────────────────────────────

  Future<Map<String, dynamic>> signup({
    required String name,
    required String email,
    required String password,
    required String secretKey,
  }) =>
      _api.post(
        '$base/signup',
        skipAuth: true,
        body: {
          'name': name.trim(),
          'email': email.trim(),
          'password': password,
          'secretKey': secretKey,
        },
      );

  /// The web clears stale auth cookies when the login screen mounts.
  Future<void> clearSession() async {
    try {
      await _api.post('$base/clear-session', skipAuth: true);
    } catch (_) {
      // Nothing to clear is not an error.
    }
  }

  // ── Dashboard ───────────────────────────────────────────

  Future<Map<String, dynamic>> dashboardStats() async =>
      _map((await _api.get('$base/dashboard/stats'))['data']);

  Future<List<Map<String, dynamic>>> pendingDoctors() async =>
      _rows((await _api.get('$base/doctors/pending'))['data']);

  // ── Doctor management ───────────────────────────────────

  Future<List<Map<String, dynamic>>> allDoctors({
    String status = '',
    String search = '',
  }) async =>
      _rows((await _api.get(
        '$base/doctors/all',
        query: {
          if (status.isNotEmpty) 'status': status,
          if (search.isNotEmpty) 'search': search,
        },
      ))['data']);

  Future<Map<String, dynamic>> doctorDetails(String id) async =>
      _map((await _api.get('$base/doctors/$id'))['data']);

  Future<void> verifyDoctor(String id) => _api.put('$base/doctors/verify/$id');

  Future<void> rejectDoctor(String id, String reason) => _api.put(
        '$base/doctors/reject/$id',
        body: {'rejectionReason': reason},
      );

  Future<void> suspendDoctor(String id) =>
      _api.put('$base/doctors/suspend/$id');

  Future<void> toggleEliteDoctor(String id) =>
      _api.put('$base/doctors/elite/$id');

  Future<void> updateDoctor(String id, Map<String, dynamic> body) =>
      _api.put('$base/doctors/update/$id', body: body);

  Future<void> deleteDoctor(String id, {String? adminCode}) => _api.delete(
        '$base/doctors/delete/$id',
        body: {if (adminCode != null && adminCode.isNotEmpty) 'adminCode': adminCode},
      );

  /// The licence scan behind Bearer auth (web: the blob fetch).
  Future<List<int>> licenseView(String id) async =>
      (await _api.getForBytes('$base/doctors/license/$id/view')).toList();

  Future<List<int>> licenseDownload(String id) async =>
      (await _api.getForBytes('$base/doctors/license/$id')).toList();

  // ── Patient management ──────────────────────────────────

  Future<List<Map<String, dynamic>>> allPatients({String search = ''}) async =>
      _rows((await _api.get(
        '$base/patients/all',
        query: {if (search.isNotEmpty) 'search': search},
      ))['data']);

  Future<void> updatePatient(String id, Map<String, dynamic> body) =>
      _api.put('$base/patients/update/$id', body: body);

  Future<void> deletePatient(String id, {String? adminCode}) => _api.delete(
        '$base/patients/delete/$id',
        body: {if (adminCode != null && adminCode.isNotEmpty) 'adminCode': adminCode},
      );

  Future<Map<String, dynamic>> suspendPatient(String id, {required String reason}) =>
      _api.put('$base/patients/suspend/$id', body: {'reason': reason});

  // ── Analytics / content ─────────────────────────────────

  Future<Map<String, dynamic>> analytics() async =>
      _map((await _api.get('$base/analytics'))['data']);

  Future<List<Map<String, dynamic>>> announcements() async =>
      _rows((await _api.get('$base/announcements'))['data']);

  Future<void> createAnnouncement({
    required String title,
    required String message,
    String target = 'doctors',
    String type = 'info',
  }) =>
      _api.post(
        '$base/announcements',
        body: {'title': title, 'message': message, 'target': target, 'type': type},
      );

  Future<void> deleteAnnouncement(String id) =>
      _api.delete('$base/announcements/$id');

  Future<List<Map<String, dynamic>>> reviews() async =>
      _rows((await _api.get('$base/reviews'))['data']);

  Future<void> deleteReview(String id) => _api.delete('$base/reviews/$id');

  Future<void> addManualReview(Map<String, dynamic> body) =>
      _api.post('$base/reviews/manual', body: body);

  Future<List<Map<String, dynamic>>> auditLogs() async =>
      _rows((await _api.get('$base/audit-logs'))['data']);

  // ── Security (MFA + active sessions) ────────────────────

  Future<Map<String, dynamic>> mfaStatus() async =>
      _map((await _api.get('$base/mfa/status'))['data']);

  Future<Map<String, dynamic>> mfaSetup() async =>
      _map((await _api.post('$base/mfa/setup'))['data']);

  /// Returns the whole envelope so the caller can read `data.backupCodes`.
  Future<Map<String, dynamic>> mfaVerifySetup(String code, {String? mfaSecret}) =>
      _api.post(
        '$base/mfa/verify-setup',
        body: {
          'code': code,
          if (mfaSecret != null && mfaSecret.isNotEmpty) 'mfaSecret': mfaSecret,
        },
      );

  Future<void> mfaDisable({required String password, required String code}) =>
      _api.post('$base/mfa/disable', body: {'password': password, 'code': code});

  Future<List<String>> mfaRegenerateBackupCodes({required String code}) async {
    final res =
        await _api.post('$base/mfa/regenerate-backup-codes', body: {'code': code});
    final data = res['data'];
    if (data is List) return data.map((e) => '$e').toList();
    if (data is Map && data['backupCodes'] is List) {
      return (data['backupCodes'] as List).map((e) => '$e').toList();
    }
    return const [];
  }

  Future<List<Map<String, dynamic>>> sessions() async =>
      _rows((await _api.get('$base/sessions'))['data']);

  Future<void> revokeSession(String id) => _api.delete('$base/sessions/$id');

  Future<void> revokeOtherSessions() =>
      _api.post('$base/sessions/revoke-others');

  // ── Envelope helpers ────────────────────────────────────

  static Map<String, dynamic> _map(Object? v) =>
      v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

  /// `data` is usually a list; a few endpoints wrap it in an object, so
  /// fall back to the first list inside the envelope.
  static List<Map<String, dynamic>> _rows(Object? v) {
    if (v is List) return _maps(v);
    if (v is Map) {
      for (final value in v.values) {
        if (value is List) return _maps(value);
      }
    }
    return const [];
  }

  static List<Map<String, dynamic>> _maps(List<Object?> list) => list
      .whereType<Map>()
      .map((e) => Map<String, dynamic>.from(e))
      .toList();
}

final adminRepositoryProvider =
    Provider<AdminRepository>((ref) => AdminRepository(ref.read(apiClientProvider)));
