import 'package:flutter_bloc/flutter_bloc.dart';

import '../../data/models/doctor_model.dart';
import '../../data/repositories/doctors_repository_impl.dart';

abstract class DoctorsEvent {}

class LoadDoctorsEvent extends DoctorsEvent {
  LoadDoctorsEvent({this.searchQuery});
  final String? searchQuery;
}

abstract class DoctorsState {}

class DoctorsInitial extends DoctorsState {}

class DoctorsLoading extends DoctorsState {}

class DoctorsLoaded extends DoctorsState {
  DoctorsLoaded(this.doctors);
  final List<DoctorModel> doctors;
}

class DoctorsError extends DoctorsState {
  DoctorsError(this.message);
  final String message;
}

class DoctorsBloc extends Bloc<DoctorsEvent, DoctorsState> {
  DoctorsBloc(this._repository) : super(DoctorsInitial()) {
    on<LoadDoctorsEvent>(_onLoad);
  }

  final DoctorsRepository _repository;

  Future<void> _onLoad(LoadDoctorsEvent event, Emitter<DoctorsState> emit) async {
    emit(DoctorsLoading());
    final result = await _repository.getDoctors(searchQuery: event.searchQuery);
    result.fold(
      (failure) => emit(DoctorsError(failure.message)),
      (doctors) => emit(DoctorsLoaded(doctors)),
    );
  }
}
