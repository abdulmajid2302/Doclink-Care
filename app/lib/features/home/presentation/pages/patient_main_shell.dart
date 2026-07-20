import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/colors.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/bottom_nav_bar.dart';
import '../../../ai_health/presentation/bloc/ai_health_bloc.dart';
import '../../../ai_health/presentation/pages/ai_health_screen.dart';
import '../../../appointments/presentation/bloc/appointments_bloc.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../profile/presentation/bloc/profile_bloc.dart';
import '../../presentation/bloc/home_bloc.dart';
import '../../presentation/bloc/home_event.dart';
import 'home_screen.dart';
import 'patient_doctors_tab.dart';
import 'patient_elite_tab.dart';

/// Patient shell matching doclink.life: Home, Doctors, Elite tabs.
class PatientMainShell extends StatefulWidget {
  const PatientMainShell({super.key});

  @override
  State<PatientMainShell> createState() => _PatientMainShellState();
}

class _PatientMainShellState extends State<PatientMainShell> {
  int _currentIndex = 0;
  late final List<Widget> _tabs;

  @override
  void initState() {
    super.initState();
    _tabs = [
      HomeScreen(
        key: const PageStorageKey<String>('patient_home'),
        onSwitchToDoctors: () => _switchTab(1),
        onSwitchToElite: () => _switchTab(2),
      ),
      const PatientDoctorsTab(key: PageStorageKey<String>('patient_doctors')),
      const PatientEliteTab(key: PageStorageKey<String>('patient_elite')),
    ];
  }

  void _switchTab(int index) => setState(() => _currentIndex = index);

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
        backgroundColor: AppColors.lightBackground,
        body: SafeArea(
          bottom: false,
          child: IndexedStack(
            index: _currentIndex,
            sizing: StackFit.expand,
            children: _tabs,
          ),
        ),
        floatingActionButton: _currentIndex == 0
            ? FloatingActionButton(
                backgroundColor: AppColors.docLinkBlue,
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const AiHealthScreen()),
                ),
                child: const Icon(Icons.smart_toy_outlined),
              )
            : null,
        bottomNavigationBar: BottomNavBar(
          currentIndex: _currentIndex,
          onItemTapped: _switchTab,
        ),
      ),
    );
  }
}
