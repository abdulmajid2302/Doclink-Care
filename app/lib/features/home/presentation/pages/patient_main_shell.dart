import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/bottom_nav_bar.dart';
import '../../../ai_health/presentation/bloc/ai_health_bloc.dart';
import '../../../appointments/presentation/bloc/appointments_bloc.dart';
import '../../../appointments/presentation/pages/appointments_list_screen.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../profile/presentation/bloc/profile_bloc.dart';
import '../../../profile/presentation/pages/profile_screen.dart';
import '../../../search/presentation/pages/search_screen.dart';
import '../../presentation/bloc/home_bloc.dart';
import '../../presentation/bloc/home_event.dart';
import 'home_screen.dart';

/// Patient shell for guest browsing and authenticated use (doclink.life).
class PatientMainShell extends StatefulWidget {
  const PatientMainShell({super.key});

  @override
  State<PatientMainShell> createState() => _PatientMainShellState();
}

class _PatientMainShellState extends State<PatientMainShell> {
  int _currentIndex = 0;

  late final List<Widget> _screens = const [
    HomeScreen(),
    SearchScreen(),
    AppointmentsListScreen(),
    ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(create: (_) => getIt<HomeBloc>()..add(const GetHomeDataEvent())),
        BlocProvider(create: (_) => getIt<DoctorsBloc>()),
        BlocProvider(create: (_) => getIt<AppointmentsBloc>()),
        BlocProvider(create: (_) => getIt<ProfileBloc>()),
        BlocProvider(create: (_) => getIt<AiHealthBloc>()),
      ],
      child: Scaffold(
        body: AnimatedSwitcher(
          duration: AppConstants.tabTransition,
          child: KeyedSubtree(
            key: ValueKey<int>(_currentIndex),
            child: _screens[_currentIndex],
          ),
        ),
        bottomNavigationBar: BottomNavBar(
          currentIndex: _currentIndex,
          onItemTapped: (index) => setState(() => _currentIndex = index),
        ),
      ),
    );
  }
}
