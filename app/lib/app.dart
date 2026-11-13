import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/auth/idle_session_guard.dart';
import 'core/l10n/app_lang.dart';
import 'core/theme/app_responsive.dart';
import 'core/theme/app_theme.dart';
import 'core/router/app_router.dart';

class AppScrollBehavior extends MaterialScrollBehavior {
  const AppScrollBehavior();

  @override
  Set<PointerDeviceKind> get dragDevices => {
    PointerDeviceKind.touch,
    PointerDeviceKind.mouse,
    PointerDeviceKind.trackpad,
    PointerDeviceKind.stylus,
    PointerDeviceKind.unknown,
  };
}

class DocLinkApp extends ConsumerWidget {
  const DocLinkApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Rebuilds the whole app when the language changes (English / اردو / سنڌي).
    return ValueListenableBuilder<AppLang>(
      valueListenable: AppLanguage.current,
      builder: (context, lang, _) => MaterialApp.router(
        key: ValueKey(lang),
        title: 'DocLink',
        debugShowCheckedModeBanner: false,
        scrollBehavior: const AppScrollBehavior(),
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        themeMode: ThemeMode.light,
        // Adapts the app to every screen size exactly like the web frontend:
        // the same root-font-size breakpoints (85 % / 88 % / 90 %) and the same
        // `max-w-7xl` content column on wide windows.
        builder: (context, child) => Directionality(
          // Same layout in every language: only the words change (Urdu and
          // Sindhi letters still join and read correctly inside each text).
          textDirection: TextDirection.ltr,
          child: IdleSessionGuard(child: AppResponsiveShell(child: child)),
        ),
        routerConfig: ref.watch(appRouterProvider),
      ),
    );
  }
}
