import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/bottom_nav_bar.dart';
import '../../../appointments/presentation/pages/appointments_list_screen.dart';
import '../../../doctors/presentation/pages/doctors_list_screen.dart';
import '../../../messages/presentation/pages/messages_screen.dart';
import '../../presentation/bloc/home_bloc.dart';
import '../../presentation/bloc/home_event.dart';
import 'home_screen.dart';
import 'profile_screen.dart';

/// Main authenticated shell with five-tab navigation per reconstruction report.
class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _currentIndex = 0;

  late final List<Widget> _screens = const [
    HomeScreen(),
    DoctorsListScreen(),
    AppointmentsListScreen(),
    MessagesScreen(),
    ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => getIt<HomeBloc>()..add(const GetHomeDataEvent()),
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
