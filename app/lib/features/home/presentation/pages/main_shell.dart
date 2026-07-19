import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/bottom_nav_bar.dart';
import '../bloc/home_bloc.dart';
import '../bloc/home_event.dart';
import 'appointments_screen.dart';
import 'doctors_screen.dart';
import 'home_screen.dart';
import 'profile_screen.dart';

/// Main authenticated shell with bottom navigation tabs.
class MainShell extends StatefulWidget {
  /// Creates a [MainShell].
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _currentIndex = 0;

  static const List<Widget> _screens = [
    HomeScreen(),
    DoctorsScreen(),
    AppointmentsScreen(),
    ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => getIt<HomeBloc>()..add(const GetHomeDataEvent()),
      child: Scaffold(
        body: AnimatedSwitcher(
          duration: AppConstants.tabTransition,
          switchInCurve: Curves.easeOut,
          switchOutCurve: Curves.easeIn,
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
