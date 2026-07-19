import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../data/models/appointment_model.dart';
import '../../domain/repositories/home_repository.dart';

/// Loads upcoming appointments for the home dashboard.
class GetAppointmentsUseCase implements UseCase<List<AppointmentModel>, NoParams> {
  /// Creates a [GetAppointmentsUseCase].
  GetAppointmentsUseCase(this._repository, {Logger? logger})
      : _logger = logger ?? Logger();

  final HomeRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, List<AppointmentModel>>> call(NoParams params) async {
    _logger.i('Executing GetAppointmentsUseCase');
    return _repository.getUpcomingAppointments();
  }
}
