/// Spacing and dimension constants matching frontend Tailwind CSS scale.
/// Aligned with doclink.life frontend design system.
class AppDimensions {
  AppDimensions._();

  // Spacing scale (Tailwind CSS: 4px base unit)
  static const double xs = 4;   // 0.25rem
  static const double sm = 8;   // 0.5rem
  static const double md = 12;  // 0.75rem
  static const double lg = 16;  // 1rem
  static const double xl = 24;  // 1.5rem
  static const double xxl = 32; // 2rem
  static const double xxxl = 48; // 3rem

  // Border radius (matching frontend rounded corners)
  static const double radiusSm = 8;   // rounded-lg
  static const double radiusMd = 12;  // rounded-xl
  static const double radiusLg = 16;  // rounded-2xl
  static const double radiusXl = 24;  // rounded-3xl
  static const double radiusXxl = 32; // rounded-[2rem]

  // Legacy aliases used across older screens
  static const double radiusSmall = radiusSm;
  static const double radiusMedium = radiusMd;
  static const double radiusLarge = radiusLg;

  // Component heights
  static const double buttonHeight = 48;
  static const double inputHeight = 48;
  static const double navBarHeight = 56;
  static const double bottomNavHeight = 64;

  // Card dimensions
  static const double cardPadding = lg;
  static const double cardElevation = 0;

  // Icon sizes
  static const double iconSm = 16;
  static const double iconMd = 20;
  static const double iconLg = 24;
  static const double iconXl = 32;

  // Avatar sizes
  static const double avatarSm = 32;
  static const double avatarMd = 40;
  static const double avatarLg = 48;
  static const double avatarXl = 64;

  // Screen padding
  static const double screenPadding = lg;
  static const double screenPaddingSm = md;
}
