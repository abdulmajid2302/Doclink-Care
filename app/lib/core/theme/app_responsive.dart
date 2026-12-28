import 'package:flutter/material.dart';

/// Mirrors the web frontend's responsive root-font-size behaviour.
///
/// Web (`frontend/src/index.css`):
/// ```css
/// html { font-size: 90%; }        /* desktop  */
/// @media (max-width: 1024px) { html { font-size: 88%; } }
/// @media (max-width: 640px)  { html { font-size: 85%; } }
/// ```
///
/// Because every Tailwind unit in the web is expressed in `rem`, changing the
/// root font size scales the *entire* UI at once. The Flutter values in this
/// codebase are authored against the **phone** breakpoint (85 %), which is why
/// they looked wrong in a wide desktop window: the app never re-scaled.
///
/// [AppResponsiveShell] reproduces that behaviour by re-applying the same
/// breakpoints at runtime, so a phone, a tablet and a 1920 px desktop window
/// all render with the same proportions the web shows at that width.
class AppResponsive extends InheritedWidget {
  const AppResponsive({
    super.key,
    required this.scale,
    required this.isPhone,
    required this.isTablet,
    required this.isDesktop,
    required this.maxContentWidth,
    required super.child,
  });

  /// Multiplier applied on top of the authored (phone) values.
  /// 1.0 on phones, ~1.035 on tablets, ~1.059 on desktop.
  final double scale;

  /// < 640 px — the web's `85 %` breakpoint.
  final bool isPhone;

  /// 640 – 1023 px — the web's `88 %` breakpoint.
  final bool isTablet;

  /// >= 1024 px — the web's default `90 %` breakpoint.
  final bool isDesktop;

  /// Upper bound for the content column, mirroring the web's `max-w-7xl`.
  final double maxContentWidth;

  /// The breakpoint tuple for a window of [windowWidth] — shared by
  /// [AppResponsiveShell] and the fallback in [of].
  static ({
    double scale,
    bool isPhone,
    bool isTablet,
    bool isDesktop,
    double maxContentWidth,
  })
      breakpoints(double windowWidth) {
    if (windowWidth < 640) {
      // Scale down proportionally on compact phones (< 375 px) so layouts
      // never overflow, while keeping standard phones at 1.0.
      final phoneScale = windowWidth < 375 ? (windowWidth / 375).clamp(0.86, 1.0) : 1.0;
      return (
        scale: phoneScale,
        isPhone: true,
        isTablet: false,
        isDesktop: false,
        maxContentWidth: windowWidth,
      );
    }
    if (windowWidth < 1024) {
      return (
        scale: 88 / 85, // 1.0353
        isPhone: false,
        isTablet: true,
        isDesktop: false,
        maxContentWidth: windowWidth,
      );
    }
    return (
      scale: 90 / 85, // 1.0588
      isPhone: false,
      isTablet: false,
      isDesktop: true,
      maxContentWidth: 1280.0, // web `max-w-7xl`
    );
  }

  /// The responsive context for this subtree.
  ///
  /// Routes are normally wrapped in [AppResponsiveShell]; a bare subtree
  /// (widget tests, isolated snippets) falls back to the same breakpoints
  /// read from the ambient [MediaQuery], so layout behaves identically
  /// either way. Reading [MediaQuery.sizeOf] also registers the rebuild
  /// dependency the missing inherited widget would have provided.
  static AppResponsive of(BuildContext context) {
    final inherited =
        context.dependOnInheritedWidgetOfExactType<AppResponsive>();
    if (inherited != null) return inherited;
    final b = breakpoints(MediaQuery.sizeOf(context).width);
    return AppResponsive(
      scale: b.scale,
      isPhone: b.isPhone,
      isTablet: b.isTablet,
      isDesktop: b.isDesktop,
      maxContentWidth: b.maxContentWidth,
      child: const SizedBox.shrink(),
    );
  }

  /// Convenience: scale a phone-authored value for the current breakpoint.
  static double scaleOf(BuildContext context, double phoneValue) =>
      of(context).scale * phoneValue;

  @override
  bool updateShouldNotify(AppResponsive oldWidget) =>
      scale != oldWidget.scale ||
      isPhone != oldWidget.isPhone ||
      isTablet != oldWidget.isTablet ||
      isDesktop != oldWidget.isDesktop ||
      maxContentWidth != oldWidget.maxContentWidth;
}

/// Wraps the whole app so it adapts exactly like the web frontend.
///
/// Responsibilities:
///  * Constrain the content column to the web's `max-w-7xl` (1280 px) on wide
///    screens, centred, so a desktop window looks intentional instead of
///    stretched.
///  * Re-apply the web's root-font-size breakpoints via [AppResponsive.scale]
///    so typography matches at every width.
///  * Publish a corrected `MediaQuery.size` for the constrained column, so any
///    `MediaQuery`-driven breakpoint logic inside the app behaves like the web.
class AppResponsiveShell extends StatelessWidget {
  const AppResponsiveShell({super.key, required this.child});

  final Widget? child;

  @override
  Widget build(BuildContext context) {
    if (child == null) return const SizedBox.shrink();

    return LayoutBuilder(
      builder: (context, constraints) {
        final windowWidth = constraints.maxWidth;
        final height = constraints.maxHeight;

        // Web root font-size: 85 % phone / 88 % tablet / 90 % desktop.
        // Our values are authored at 85 %, so the multiplier is the ratio of
        // the target breakpoint to the authored one.
        final b = AppResponsive.breakpoints(windowWidth);

        // Web container: `max-w-7xl` = 1280 px. Phones/tablets use full width.
        final contentWidth =
            windowWidth < b.maxContentWidth ? windowWidth : b.maxContentWidth;

        // Compose the design scale with any user/system accessibility scaling
        // so we never remove the platform's font-size preference.
        final userScale =
            MediaQuery.textScalerOf(context).scale(16) / 16;

        final mediaQuery = MediaQuery.of(context);

        return AppResponsive(
          scale: b.scale,
          isPhone: b.isPhone,
          isTablet: b.isTablet,
          isDesktop: b.isDesktop,
          maxContentWidth: b.maxContentWidth,
          child: MediaQuery(
            data: mediaQuery.copyWith(
              size: Size(contentWidth, height),
              textScaler: TextScaler.linear(b.scale * userScale),
            ),
            child: ColoredBox(
              // Matches the web's page background around the centred column.
              color: Theme.of(context).scaffoldBackgroundColor,
              child: Center(
                child: SizedBox(width: contentWidth, child: child),
              ),
            ),
          ),
        );
      },
    );
  }
}
