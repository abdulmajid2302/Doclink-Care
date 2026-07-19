import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../data/datasources/profile_remote_datasource.dart';

abstract class ProfileEvent {}

class LoadProfileEvent extends ProfileEvent {}

class SaveProfileEvent extends ProfileEvent {
  SaveProfileEvent(this.profile);
  final PatientProfileModel profile;
}

abstract class ProfileState {}

class ProfileInitial extends ProfileState {}

class ProfileLoading extends ProfileState {}

class ProfileLoaded extends ProfileState {
  ProfileLoaded(this.profile);
  final PatientProfileModel profile;
}

class ProfileSaved extends ProfileState {
  ProfileSaved(this.profile);
  final PatientProfileModel profile;
}

class ProfileError extends ProfileState {
  ProfileError(this.message);
  final String message;
}

class ProfileBloc extends Bloc<ProfileEvent, ProfileState> {
  ProfileBloc(this._dataSource) : super(ProfileInitial()) {
    on<LoadProfileEvent>(_onLoad);
    on<SaveProfileEvent>(_onSave);
  }

  final ProfileRemoteDataSource _dataSource;

  Future<void> _onLoad(LoadProfileEvent event, Emitter<ProfileState> emit) async {
    emit(ProfileLoading());
    try {
      emit(ProfileLoaded(await _dataSource.getProfile()));
    } catch (_) {
      emit(ProfileError(AppStrings.genericError));
    }
  }

  Future<void> _onSave(SaveProfileEvent event, Emitter<ProfileState> emit) async {
    emit(ProfileLoading());
    try {
      final saved = await _dataSource.updateProfile(event.profile);
      emit(ProfileSaved(saved));
    } catch (_) {
      emit(ProfileError(AppStrings.genericError));
    }
  }
}
