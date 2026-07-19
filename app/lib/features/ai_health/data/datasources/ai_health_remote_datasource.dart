import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';
import '../../../doctors/data/models/doctor_model.dart';

/// AI health recommendation response.
class AiHealthResult {
  const AiHealthResult({
    required this.recommendedDoctors,
    required this.explanation,
    required this.recommendedAction,
    required this.riskLevel,
    required this.disclaimer,
    this.followUpQuestion,
    this.isClarificationNeeded = false,
  });

  final List<DoctorModel> recommendedDoctors;
  final String explanation;
  final String recommendedAction;
  final String riskLevel;
  final String disclaimer;
  final String? followUpQuestion;
  final bool isClarificationNeeded;

  factory AiHealthResult.fromJson(Map<String, dynamic> json) {
    final doctors = json['recommendedDoctors'];
    return AiHealthResult(
      recommendedDoctors: doctors is List
          ? doctors
              .whereType<Map<String, dynamic>>()
              .map(DoctorModel.fromJson)
              .toList()
          : const [],
      explanation: json['explanation']?.toString() ?? '',
      recommendedAction: json['recommendedAction']?.toString() ?? '',
      riskLevel: json['riskLevel']?.toString() ?? 'Mild',
      disclaimer: json['disclaimer']?.toString() ?? '',
      followUpQuestion: json['followUpQuestion']?.toString(),
      isClarificationNeeded: json['isClarificationNeeded'] == true,
    );
  }
}

abstract class AiHealthRemoteDataSource {
  Future<AiHealthResult> analyzeHealth({
    required String description,
    required List<String> symptoms,
    String? allergies,
    String? medications,
    String? userCity,
  });
}

class AiHealthRemoteDataSourceImpl implements AiHealthRemoteDataSource {
  AiHealthRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<AiHealthResult> analyzeHealth({
    required String description,
    required List<String> symptoms,
    String? allergies,
    String? medications,
    String? userCity,
  }) async {
    final symptomText = symptoms.join(', ');
    final fullDescription = [
      description,
      if (symptomText.isNotEmpty) 'Symptoms: $symptomText',
      if (allergies?.isNotEmpty == true) 'Allergies: $allergies',
      if (medications?.isNotEmpty == true) 'Medications: $medications',
    ].join('. ');

    final response = await _client.post(
      ApiConfig.aiRecommend,
      data: {
        'description': fullDescription,
        'userCity': userCity,
        'filterType': 'all',
        'preferredLanguage': 'en',
      },
    );

    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    return AiHealthResult.fromJson(data);
  }
}
