import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../data/datasources/ai_health_remote_datasource.dart';

abstract class AiHealthEvent {}

class SubmitAiHealthEvent extends AiHealthEvent {
  SubmitAiHealthEvent({
    required this.description,
    required this.symptoms,
    this.allergies,
    this.medications,
    this.userCity,
  });

  final String description;
  final List<String> symptoms;
  final String? allergies;
  final String? medications;
  final String? userCity;
}

abstract class AiHealthState {}

class AiHealthInitial extends AiHealthState {}

class AiHealthLoading extends AiHealthState {}

class AiHealthLoaded extends AiHealthState {
  AiHealthLoaded(this.result);
  final AiHealthResult result;
}

class AiHealthError extends AiHealthState {
  AiHealthError(this.message);
  final String message;
}

class AiHealthBloc extends Bloc<AiHealthEvent, AiHealthState> {
  AiHealthBloc(this._dataSource) : super(AiHealthInitial()) {
    on<SubmitAiHealthEvent>(_onSubmit);
  }

  final AiHealthRemoteDataSource _dataSource;

  Future<void> _onSubmit(
    SubmitAiHealthEvent event,
    Emitter<AiHealthState> emit,
  ) async {
    emit(AiHealthLoading());
    try {
      final result = await _dataSource.analyzeHealth(
        description: event.description,
        symptoms: event.symptoms,
        allergies: event.allergies,
        medications: event.medications,
        userCity: event.userCity,
      );
      emit(AiHealthLoaded(result));
    } catch (_) {
      emit(AiHealthError(AppStrings.genericError));
    }
  }
}
