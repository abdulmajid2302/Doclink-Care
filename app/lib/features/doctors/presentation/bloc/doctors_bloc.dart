import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/utils/doctor_filter.dart';
import '../../data/models/doctor_model.dart';
import '../../data/repositories/doctors_repository_impl.dart';

abstract class DoctorsEvent {}

class LoadDoctorsEvent extends DoctorsEvent {
  LoadDoctorsEvent({this.searchQuery, this.filter});
  final String? searchQuery;
  final DoctorFilter? filter;
}

class LoadEliteDoctorsEvent extends DoctorsEvent {
  LoadEliteDoctorsEvent({this.filter});
  final DoctorFilter? filter;
}

abstract class DoctorsState {}

class DoctorsInitial extends DoctorsState {}

class DoctorsLoading extends DoctorsState {}

class DoctorsLoaded extends DoctorsState {
  DoctorsLoaded(this.doctors, {this.isElite = false});
  final List<DoctorModel> doctors;
  final bool isElite;
}

class DoctorsError extends DoctorsState {
  DoctorsError(this.message);
  final String message;
}

class DoctorsBloc extends Bloc<DoctorsEvent, DoctorsState> {
  DoctorsBloc(this._repository) : super(DoctorsInitial()) {
    on<LoadDoctorsEvent>(_onLoad);
    on<LoadEliteDoctorsEvent>(_onLoadElite);
  }

  final DoctorsRepository _repository;

  Future<void> _onLoad(LoadDoctorsEvent event, Emitter<DoctorsState> emit) async {
    emit(DoctorsLoading());
    final result = await _repository.getDoctors(
      searchQuery: event.searchQuery,
      filter: event.filter,
    );
    result.fold(
      (failure) => emit(DoctorsError(failure.message)),
      (doctors) => emit(DoctorsLoaded(doctors)),
    );
  }

  Future<void> _onLoadElite(
    LoadEliteDoctorsEvent event,
    Emitter<DoctorsState> emit,
  ) async {
    emit(DoctorsLoading());
    final result = await _repository.getEliteDoctors(filter: event.filter);
    result.fold(
      (failure) => emit(DoctorsError(failure.message)),
      (doctors) => emit(DoctorsLoaded(doctors, isElite: true)),
    );
  }
}
