import 'package:flutter/material.dart';

import 'core/navigation/auth_navigation.dart';
import 'features/home/presentation/pages/home_page.dart';
import 'shared/themes/app_theme.dart';

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DocLink - Premium Medical Access',
      debugShowCheckedModeBanner: false,
      theme: getAppTheme(),
      navigatorKey: AuthNavigation.navigatorKey,
      home: const HomePage(),
    );
  }
}
