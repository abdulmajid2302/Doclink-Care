import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';

final doctorSignupRepositoryProvider = Provider<DoctorSignupRepository>(
  (ref) => DoctorSignupRepository(ref.watch(apiClientProvider)),
);

/// Doctor registration, on the same endpoints as the web sign-up.
class DoctorSignupRepository {
  DoctorSignupRepository(this._api);

  final ApiClient _api;

  /// GET /doctor/validate — field errors for values already in use
  /// (email, phone, CNIC, passcode). Empty map when all are free.
  Future<Map<String, String>> checkAvailability({
    String? email,
    String? phone,
    String? cnic,
    String? passcode,
    String? pmdcNumber,
  }) async {
    final res = await _api.get('/doctor/validate', skipAuth: true, query: {
      if (email != null && email.isNotEmpty) 'email': email,
      if (phone != null && phone.isNotEmpty) 'phone': phone,
      if (cnic != null && cnic.isNotEmpty) 'cnic': cnic,
      if (passcode != null && passcode.isNotEmpty) 'passcode': passcode,
      if (pmdcNumber != null && pmdcNumber.isNotEmpty) 'pmdcNumber': pmdcNumber,
    });
    final errors = res['errors'];
    return {
      if (errors is Map)
        for (final e in errors.entries)
          if (e.value != null && e.value.toString().isNotEmpty) e.key.toString(): e.value.toString(),
    };
  }

  /// POST /doctor/signup (multipart). Returns the server's message.
  Future<String> register({
    required Map<String, String> fields,
    List<int>? licenseBytes,
    String? licenseName,
  }) async {
    final form = FormData.fromMap({
      ...fields,
      if (licenseBytes != null) 'license': MultipartFile.fromBytes(licenseBytes, filename: licenseName ?? 'license.pdf'),
    });
    final res = await _api.upload('/doctor/signup', form);
    return (res['message'] ?? 'Registration successful! Your account is pending admin approval.').toString();
  }
}
