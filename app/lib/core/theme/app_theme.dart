import 'package:flutter/material.dart';
import '../constants/app_colors.dart';
import '../constants/app_dimensions.dart';

/// Central design system for the DocLink app.
///
/// Mirrors the web frontend's visual language (Tailwind tokens): brand blue
/// `#38B6FF` + green `#7ED957` on a slate scale, `rounded-2xl` controls,
/// `rounded-3xl/[2rem]` cards, `rounded-[2.5rem]` modals, heavy (900) headings,
/// uppercase wide-tracked micro-labels and soft elevation.
///
/// Every component below is themed once here so individual screens don't have
/// to restate styling — keeping the app consistent and easy to evolve.
class AppTheme {
  AppTheme._();

  static ThemeData get lightTheme => _build(Brightness.light);
  static ThemeData get darkTheme => _build(Brightness.dark);

  // ---------------------------------------------------------------------------
  // Colour schemes
  // ---------------------------------------------------------------------------
  static const ColorScheme _lightScheme = ColorScheme(
    brightness: Brightness.light,
    primary: AppColors.primary,
    onPrimary: Colors.white,
    primaryContainer: AppColors.primaryLight,
    onPrimaryContainer: AppColors.dark900,
    secondary: AppColors.secondary,
    onSecondary: Colors.white,
    secondaryContainer: AppColors.secondaryLight,
    onSecondaryContainer: AppColors.dark900,
    tertiary: AppColors.elite,
    onTertiary: Colors.white,
    error: AppColors.error,
    onError: Colors.white,
    errorContainer: AppColors.dangerSurface,
    onErrorContainer: AppColors.dangerText,
    surface: Colors.white,
    onSurface: AppColors.slate900,
    surfaceContainerLowest: Colors.white,
    surfaceContainerLow: AppColors.slate50,
    surfaceContainer: AppColors.slate100,
    surfaceContainerHigh: AppColors.slate100,
    surfaceContainerHighest: AppColors.slate200,
    onSurfaceVariant: AppColors.slate500,
    outline: AppColors.slate200,
    outlineVariant: AppColors.slate100,
    shadow: AppColors.slate900,
    scrim: AppColors.slate900,
    inverseSurface: AppColors.slate900,
    onInverseSurface: AppColors.slate50,
    inversePrimary: AppColors.primaryHover,
    surfaceTint: AppColors.primary,
  );

  static const ColorScheme _darkScheme = ColorScheme(
    brightness: Brightness.dark,
    primary: AppColors.primary,
    onPrimary: Colors.white,
    primaryContainer: Color(0xFF0B3A5B),
    onPrimaryContainer: AppColors.primaryLight,
    secondary: AppColors.secondary,
    onSecondary: AppColors.slate900,
    secondaryContainer: Color(0xFF1F3D14),
    onSecondaryContainer: AppColors.secondaryLight,
    tertiary: AppColors.elite,
    onTertiary: AppColors.slate900,
    error: AppColors.error,
    onError: Colors.white,
    errorContainer: Color(0xFF4C1D1D),
    onErrorContainer: AppColors.dangerSurface,
    surface: AppColors.cardDark,
    onSurface: AppColors.slate100,
    surfaceContainerLowest: AppColors.slate950,
    surfaceContainerLow: AppColors.cardDark,
    surfaceContainer: AppColors.slate800,
    surfaceContainerHigh: AppColors.slate800,
    surfaceContainerHighest: AppColors.slate700,
    onSurfaceVariant: AppColors.slate400,
    outline: AppColors.slate800,
    outlineVariant: AppColors.slate800,
    shadow: Colors.black,
    scrim: Colors.black,
    inverseSurface: AppColors.slate100,
    onInverseSurface: AppColors.slate900,
    inversePrimary: AppColors.primaryHover,
    surfaceTint: AppColors.primary,
  );

  // ---------------------------------------------------------------------------
  // Typography (heavy headings + uppercase micro-labels, as on the web)
  // ---------------------------------------------------------------------------
  static TextTheme _textTheme(bool isDark) {
    final Color strong = isDark ? AppColors.slate100 : AppColors.slate900;
    final Color body = isDark ? AppColors.slate300 : AppColors.slate700;
    final Color subtle = isDark ? AppColors.slate400 : AppColors.slate500;
    return TextTheme(
      displayLarge: TextStyle(
          fontSize: 40,
          fontWeight: FontWeight.w900,
          letterSpacing: -1.0,
          height: 1.05,
          color: strong),
      displayMedium: TextStyle(
          fontSize: 34,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.8,
          height: 1.08,
          color: strong),
      displaySmall: TextStyle(
          fontSize: 30,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.6,
          height: 1.1,
          color: strong),
      headlineLarge: TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.5,
          height: 1.15,
          color: strong),
      headlineMedium: TextStyle(
          fontSize: 24,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.4,
          height: 1.18,
          color: strong),
      headlineSmall: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.2,
          color: strong),
      titleLarge: TextStyle(
          fontSize: 18, fontWeight: FontWeight.w800, letterSpacing: -0.2, color: strong),
      titleMedium:
          TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: strong),
      titleSmall:
          TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: strong),
      bodyLarge: TextStyle(
          fontSize: 16, fontWeight: FontWeight.w500, height: 1.5, color: body),
      bodyMedium: TextStyle(
          fontSize: 14, fontWeight: FontWeight.w500, height: 1.5, color: body),
      bodySmall: TextStyle(
          fontSize: 12, fontWeight: FontWeight.w500, height: 1.45, color: subtle),
      labelLarge: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.4,
          color: strong),
      labelMedium: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.6,
          color: subtle),
      labelSmall: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w900,
          letterSpacing: 1.4,
          color: subtle),
    );
  }

  // ---------------------------------------------------------------------------
  // Theme builder
  // ---------------------------------------------------------------------------
  static ThemeData _build(Brightness brightness) {
    final bool isDark = brightness == Brightness.dark;
    final ColorScheme scheme = isDark ? _darkScheme : _lightScheme;
    final TextTheme text = _textTheme(isDark);

    final Color surface = isDark ? AppColors.cardDark : Colors.white;
    final Color page = isDark ? AppColors.backgroundDark : AppColors.backgroundLight;
    final Color border = isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight;
    final Color fieldFill = isDark ? AppColors.slate800 : AppColors.slate50;

    return ThemeData(
      useMaterial3: true,
      // Measured on the running web app: the page root carries Tailwind's
      // `font-sans`, whose default stack is the platform system font, so the
      // web renders in Roboto on Android (not Inter). Leaving fontFamily unset
      // gives the app the same system font. The fallbacks are the Arabic-script
      // families the web loads for Urdu/Sindhi.
      // Inter ships with the app, so iPhone, Android and web all look the same.
      fontFamily: 'Inter',
      fontFamilyFallback: const <String>[
        'Scheherazade New',
        'Noto Naskh Arabic',
        'Noto Sans Sindhi',
        'Segoe UI',
        'Roboto',
      ],
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: page,
      canvasColor: surface,
      cardColor: surface,
      dividerColor: border,
      splashFactory: InkSparkle.splashFactory,
      visualDensity: VisualDensity.standard,
      textTheme: text,
      primaryTextTheme: text,
      iconTheme: IconThemeData(color: isDark ? AppColors.slate300 : AppColors.slate600, size: 22),

      // App bar — flat, heavy title, no tint on scroll
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: isDark ? AppColors.slate100 : AppColors.slate900,
        surfaceTintColor: Colors.transparent,
        scrolledUnderElevation: 0,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontSize: 18,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.3,
          color: isDark ? AppColors.slate100 : AppColors.slate900,
        ),
        iconTheme: IconThemeData(color: isDark ? AppColors.slate200 : AppColors.slate700),
        actionsIconTheme:
            IconThemeData(color: isDark ? AppColors.slate200 : AppColors.slate700),
      ),

      // Cards — rounded-3xl, hairline border, soft lift
      cardTheme: CardThemeData(
        color: surface,
        surfaceTintColor: Colors.transparent,
        shadowColor: AppColors.slate900.withValues(alpha: 0.10),
        elevation: 0,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
          side: BorderSide(color: border),
        ),
      ),

      // Dialogs — rounded-[2rem]/[2.5rem], no elevation, heavy title
      dialogTheme: DialogThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusModal),
        ),
        titleTextStyle: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w900,
          letterSpacing: -0.3,
          color: isDark ? AppColors.slate100 : AppColors.slate900,
        ),
        contentTextStyle: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          height: 1.5,
          color: isDark ? AppColors.slate300 : AppColors.slate500,
        ),
      ),

      // Bottom sheets — rounded top corners + drag handle
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        modalBackgroundColor: surface,
        elevation: 0,
        showDragHandle: true,
        dragHandleColor: isDark ? AppColors.slate700 : AppColors.slate300,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(AppDimensions.radiusModal),
          ),
        ),
      ),

      // Chips / filter chips
      chipTheme: ChipThemeData(
        backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
        selectedColor: AppColors.primaryLight,
        disabledColor: isDark ? AppColors.slate800 : AppColors.slate100,
        labelStyle: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: isDark ? AppColors.slate200 : AppColors.slate700,
        ),
        secondaryLabelStyle: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          color: AppColors.primaryHover,
        ),
        side: BorderSide(color: border),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      ),

      // Inputs — slate-50 fill, rounded-2xl, blue focus ring
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: fieldFill,
        isDense: false,
        contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
        hintStyle: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: isDark ? AppColors.slate500 : AppColors.slate400,
        ),
        labelStyle: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: isDark ? AppColors.slate300 : AppColors.slate600,
        ),
        floatingLabelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w800,
          color: AppColors.primary,
        ),
        errorStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
        prefixIconColor: isDark ? AppColors.slate400 : AppColors.slate500,
        suffixIconColor: isDark ? AppColors.slate400 : AppColors.slate500,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          borderSide: BorderSide(color: border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          borderSide: BorderSide(color: border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          borderSide: const BorderSide(color: AppColors.primary, width: 1.6),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          borderSide: const BorderSide(color: AppColors.error),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          borderSide: const BorderSide(color: AppColors.error, width: 1.6),
        ),
      ),

      // Buttons — heavy uppercase labels, rounded-2xl
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          disabledBackgroundColor: AppColors.slate200,
          disabledForegroundColor: AppColors.slate400,
          elevation: 0,
          shadowColor: AppColors.primary.withValues(alpha: 0.35),
          minimumSize: const Size(0, AppDimensions.buttonHeight),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          ),
          textStyle: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.4,
          ),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          minimumSize: const Size(0, AppDimensions.buttonHeight),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          ),
          textStyle: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.4,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: isDark ? AppColors.slate100 : AppColors.slate900,
          side: BorderSide(color: isDark ? AppColors.slate700 : AppColors.slate300, width: 1.5),
          minimumSize: const Size(0, AppDimensions.buttonHeight),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
          ),
          textStyle: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.4,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppColors.primary,
          textStyle: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.2,
          ),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          foregroundColor: isDark ? AppColors.slate200 : AppColors.slate700,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
          ),
        ),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        elevation: 4,
        highlightElevation: 6,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        ),
      ),

      // Navigation bar (mobile bottom nav)
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        height: 68,
        indicatorColor: AppColors.primaryLight,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            size: 24,
            color: selected
                ? AppColors.primaryHover
                : (isDark ? AppColors.slate400 : AppColors.slate400),
          );
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.2,
            color: selected
                ? AppColors.primaryHover
                : (isDark ? AppColors.slate400 : AppColors.slate500),
          );
        }),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: surface,
        elevation: 0,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: AppColors.primary,
        unselectedItemColor: AppColors.slate400,
        selectedLabelStyle: const TextStyle(
            fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.2),
        unselectedLabelStyle: const TextStyle(
            fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.2),
      ),
      tabBarTheme: TabBarThemeData(
        labelColor: AppColors.primary,
        unselectedLabelColor: isDark ? AppColors.slate400 : AppColors.slate400,
        indicatorColor: AppColors.primary,
        indicatorSize: TabBarIndicatorSize.label,
        dividerColor: Colors.transparent,
        labelStyle: const TextStyle(
            fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 0.3),
        unselectedLabelStyle:
            const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) return AppColors.primary;
            return surface;
          }),
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) return Colors.white;
            return isDark ? AppColors.slate300 : AppColors.slate600;
          }),
          side: WidgetStatePropertyAll(BorderSide(color: border)),
          textStyle: const WidgetStatePropertyAll(TextStyle(
              fontSize: 12, fontWeight: FontWeight.w800, letterSpacing: 0.3)),
          shape: WidgetStatePropertyAll(RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusMd))),
        ),
      ),

      // Feedback
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.slate900,
        contentTextStyle: const TextStyle(
            fontSize: 13, fontWeight: FontWeight.w700, color: Colors.white),
        actionTextColor: AppColors.primary,
        elevation: 6,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
        ),
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: AppColors.slate900,
          borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        ),
        textStyle: const TextStyle(
            fontSize: 12, fontWeight: FontWeight.w600, color: Colors.white),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: AppColors.primary,
        linearTrackColor: isDark ? AppColors.slate800 : AppColors.slate100,
        circularTrackColor: Colors.transparent,
      ),

      // Controls
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return Colors.white;
          return Colors.white;
        }),
        trackColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppColors.primary;
          return isDark ? AppColors.slate700 : AppColors.slate300;
        }),
        trackOutlineColor:
            const WidgetStatePropertyAll(Colors.transparent),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppColors.primary;
          return Colors.transparent;
        }),
        checkColor: const WidgetStatePropertyAll(Colors.white),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(5),
          side: BorderSide(color: isDark ? AppColors.slate600 : AppColors.slate300, width: 1.6),
        ),
        side: BorderSide(color: isDark ? AppColors.slate600 : AppColors.slate300, width: 1.6),
      ),
      radioTheme: RadioThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppColors.primary;
          return isDark ? AppColors.slate600 : AppColors.slate400;
        }),
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: AppColors.primary,
        inactiveTrackColor: isDark ? AppColors.slate700 : AppColors.slate200,
        thumbColor: AppColors.primary,
        overlayColor: AppColors.primary.withValues(alpha: 0.12),
      ),

      // Menus / lists
      dropdownMenuTheme: DropdownMenuThemeData(
        menuStyle: MenuStyle(
          backgroundColor: WidgetStatePropertyAll(surface),
          surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
          elevation: const WidgetStatePropertyAll(6.0),
          shape: WidgetStatePropertyAll(RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusControl))),
        ),
      ),
      popupMenuTheme: PopupMenuThemeData(
        color: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 8,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
        ),
        textStyle: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: isDark ? AppColors.slate200 : AppColors.slate700),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: isDark ? AppColors.slate400 : AppColors.slate500,
        titleTextStyle: TextStyle(
            fontSize: 14, fontWeight: FontWeight.w700, color: isDark ? AppColors.slate100 : AppColors.slate900),
        subtitleTextStyle: TextStyle(
            fontSize: 12, fontWeight: FontWeight.w500, color: isDark ? AppColors.slate400 : AppColors.slate500),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusControl),
        ),
      ),

      // Misc
      dividerTheme: DividerThemeData(
        color: border,
        thickness: 1,
        space: 1,
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: AppColors.primary,
        selectionColor: AppColors.primary.withValues(alpha: 0.25),
        selectionHandleColor: AppColors.primary,
      ),
      expansionTileTheme: ExpansionTileThemeData(
        iconColor: AppColors.slate500,
        collapsedIconColor: AppColors.slate500,
        textColor: isDark ? AppColors.slate100 : AppColors.slate900,
        collapsedTextColor: isDark ? AppColors.slate100 : AppColors.slate900,
        shape: const Border(),
        collapsedShape: const Border(),
      ),
      scrollbarTheme: ScrollbarThemeData(
        thickness: const WidgetStatePropertyAll(6.0),
        radius: const Radius.circular(999),
        thumbColor: WidgetStatePropertyAll(
            (isDark ? AppColors.slate600 : AppColors.slate300)),
      ),
    );
  }
}
