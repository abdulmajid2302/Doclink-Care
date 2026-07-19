import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:logger/logger.dart';
import '../../../../core/usecases/usecase.dart';
import '../../data/models/activity_model.dart';
import '../../data/models/appointment_model.dart';
import '../../data/models/home_stats_model.dart';
import '../../data/repositories/home_repository_impl.dart';
import '../../domain/repositories/home_repository.dart';
import '../../domain/usecases/get_appointments_usecase.dart';
import '../../domain/usecases/get_recent_activities_usecase.dart';
import '../../domain/usecases/get_user_stats_usecase.dart';
import 'home_event.dart';
import 'home_state.dart';

/// Manages home dashboard loading, refresh, and error states.
class HomeBloc extends Bloc<HomeEvent, HomeState> {
  /// Creates a [HomeBloc].
  HomeBloc({
    required GetAppointmentsUseCase getAppointmentsUseCase,
    required GetUserStatsUseCase getUserStatsUseCase,
    required GetRecentActivitiesUseCase getRecentActivitiesUseCase,
    required HomeRepository homeRepository,
    Logger? logger,
  })  : _getAppointmentsUseCase = getAppointmentsUseCase,
        _getUserStatsUseCase = getUserStatsUseCase,
        _getRecentActivitiesUseCase = getRecentActivitiesUseCase,
        _homeRepository = homeRepository,
        _logger = logger ?? Logger(),
        super(const HomeInitial()) {
    on<GetHomeDataEvent>(_onGetHomeData);
    on<RefreshHomeDataEvent>(_onRefreshHomeData);
  }

  final GetAppointmentsUseCase _getAppointmentsUseCase;
  final GetUserStatsUseCase _getUserStatsUseCase;
  final GetRecentActivitiesUseCase _getRecentActivitiesUseCase;
  final HomeRepository _homeRepository;
  final Logger _logger;

  Future<void> _onGetHomeData(
    GetHomeDataEvent event,
    Emitter<HomeState> emit,
  ) async {
    await _loadHomeData(emit, clearCache: false);
  }

  Future<void> _onRefreshHomeData(
    RefreshHomeDataEvent event,
    Emitter<HomeState> emit,
  ) async {
    await _loadHomeData(emit, clearCache: true);
  }

  Future<void> _loadHomeData(
    Emitter<HomeState> emit, {
    required bool clearCache,
  }) async {
    if (clearCache && _homeRepository is HomeRepositoryImpl) {
      _homeRepository.clearCache();
    }

    emit(const HomeLoading());
    _logger.i('HomeBloc: loading dashboard data');

    List<AppointmentModel> appointments = const [];
    HomeStatsModel stats = HomeStatsModel.empty();
    List<ActivityModel> activities = const [];
    String? errorMessage;

    final appointmentResult = await _getAppointmentsUseCase(const NoParams());
    appointmentResult.fold(
      (failure) => errorMessage ??= failure.message,
      (data) => appointments = data,
    );

    if (errorMessage != null) {
      emit(HomeError(errorMessage!));
      return;
    }

    final statsResult = await _getUserStatsUseCase(const NoParams());
    statsResult.fold(
      (failure) => errorMessage ??= failure.message,
      (data) => stats = data,
    );

    if (errorMessage != null) {
      emit(HomeError(errorMessage!));
      return;
    }

    final activitiesResult = await _getRecentActivitiesUseCase(const NoParams());
    activitiesResult.fold(
      (failure) => errorMessage ??= failure.message,
      (data) => activities = data,
    );

    if (errorMessage != null) {
      emit(HomeError(errorMessage!));
      return;
    }

    emit(
      HomeLoaded(
        appointments: appointments,
        stats: stats,
        activities: activities,
      ),
    );
  }
}
