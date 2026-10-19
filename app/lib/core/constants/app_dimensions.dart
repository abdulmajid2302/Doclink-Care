class AppDimensions {
  AppDimensions._();

  // Border radii — the web's values as rendered on a phone.
  // The web sets `html { font-size: 90% }` (85% below 640px), so every Tailwind
  // *rem* radius shrinks ~15% on mobile. Tailwind's px scale -> phone values:
  //   rounded-sm .25rem -> 3.4 | rounded-md .375rem -> 5.1 | rounded-lg .5rem -> 6.8
  //   rounded-xl .75rem -> 10.2 | rounded-2xl 1rem -> 13.6 | rounded-3xl 1.5rem -> 20.4
  static const double radiusSm = 3.0;
  static const double radiusMd = 5.0;
  static const double radiusLg = 7.0;
  static const double radiusXl = 10.0;
  static const double radiusXxl = 14.0;
  static const double radiusCard = 20.0;
  static const double radiusFull = 999.0;

  // Named radii used by the theme (rounded-xl controls / rounded-[2rem] cards
  // / rounded-[2.5rem] modals — matching the web).
  static const double radiusControl = 10.0;
  static const double radiusCardLg = 27.0;
  static const double radiusModal = 34.0;

  // Spacing
  static const double spacingXs = 4.0;
  static const double spacingSm = 8.0;
  static const double spacingMd = 12.0;
  static const double spacingLg = 16.0;
  static const double spacingXl = 20.0;
  static const double spacingXxl = 24.0;
  static const double spacingXxxl = 32.0;

  // Padding
  static const double paddingSm = 8.0;
  static const double paddingMd = 12.0;
  static const double paddingLg = 16.0;
  static const double paddingXl = 20.0;
  static const double paddingXxl = 24.0;

  // Icon sizes
  static const double iconSm = 16.0;
  static const double iconMd = 20.0;
  static const double iconLg = 24.0;
  static const double iconXl = 32.0;
  static const double iconXxl = 48.0;

  // Font sizes (matching webapp)
  static const double fontXs = 10.0;
  static const double fontSm = 12.0;
  static const double fontMd = 14.0;
  static const double fontLg = 16.0;
  static const double fontXl = 18.0;
  static const double fontXxl = 20.0;
  static const double fontXxxl = 24.0;
  static const double fontDisplay = 32.0;
  static const double fontHero = 40.0;

  // Label style (matching webapp uppercase tracking-widest)
  static const double labelSize = 10.0;
  static const double letterSpacing = 1.5;

  // Button heights
  static const double buttonHeight = 48.0;
  static const double buttonHeightLg = 56.0;

  // Card widths
  static const double maxCardWidth = 450.0;
  static const double maxAuthCardWidth = 450.0;
  static const double maxSignupCardWidth = 550.0;

  // Mobile breakpoint
  static const double mobileBreakpoint = 640.0;
  static const double tabletBreakpoint = 1024.0;
  static const double desktopBreakpoint = 1280.0;

  // Duration
  static const Duration animationDuration = Duration(milliseconds: 300);
  static const Duration splashDuration = Duration(seconds: 4);
  static const Duration pageTransition = Duration(milliseconds: 400);
}
