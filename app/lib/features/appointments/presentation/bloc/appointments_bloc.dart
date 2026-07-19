import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../home/data/models/appointment_model.dart';
import '../../data/datasources/appointments_remote_datasource.dart';

abstract class AppointmentsEvent {}

class LoadAppointmentsEvent extends AppointmentsEvent {}

class CancelAppointmentEvent extends AppointmentsEvent {
  CancelAppointmentEvent(this.appointmentId, {this.reason});
  final String appointmentId;
  final String? reason;
}

class SubmitReviewEvent extends AppointmentsEvent {
  SubmitReviewEvent({
    required this.appointmentId,
    required this.rating,
    this.comment,
  });

  final String appointmentId;
  final int rating;
  final String? comment;
}

abstract class AppointmentsState {}

class AppointmentsInitial extends AppointmentsState {}

class AppointmentsLoading extends AppointmentsState {}

class AppointmentsLoaded extends AppointmentsState {
  AppointmentsLoaded(this.appointments);
  final List<AppointmentModel> appointments;

  List<AppointmentModel> get upcoming =>
      appointments.where((a) => a.isUpcoming).toList();

  List<AppointmentModel> get past => appointments
      .where(
        (a) =>
            a.status == 'completed' ||
            a.status == 'cancelled' ||
            !a.isUpcoming,
      )
      .toList();
}

class AppointmentsError extends AppointmentsState {
  AppointmentsError(this.message);
  final String message;
}

class AppointmentsBloc extends Bloc<AppointmentsEvent, AppointmentsState> {
  AppointmentsBloc(this._dataSource) : super(AppointmentsInitial()) {
    on<LoadAppointmentsEvent>(_onLoad);
    on<CancelAppointmentEvent>(_onCancel);
    on<SubmitReviewEvent>(_onReview);
  }

  final AppointmentsRemoteDataSource _dataSource;

  Future<void> _onLoad(
    LoadAppointmentsEvent event,
    Emitter<AppointmentsState> emit,
  ) async {
    emit(AppointmentsLoading());
    try {
      emit(AppointmentsLoaded(await _dataSource.getAppointments()));
    } catch (_) {
      emit(AppointmentsError(AppStrings.genericError));
    }
  }

  Future<void> _onCancel(
    CancelAppointmentEvent event,
    Emitter<AppointmentsState> emit,
  ) async {
    try {
      await _dataSource.cancelAppointment(event.appointmentId, reason: event.reason);
      add(LoadAppointmentsEvent());
    } catch (_) {
      emit(AppointmentsError(AppStrings.genericError));
    }
  }

  Future<void> _onReview(
    SubmitReviewEvent event,
    Emitter<AppointmentsState> emit,
  ) async {
    try {
      await _dataSource.submitReview(
        appointmentId: event.appointmentId,
        rating: event.rating,
        comment: event.comment,
      );
      add(LoadAppointmentsEvent());
    } catch (_) {
      emit(AppointmentsError(AppStrings.genericError));
    }
  }
}
