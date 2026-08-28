class AppConstants {
  AppConstants._();

  static const String appName = 'DocLink';
  static const String appVersion = '1.0.0';
  static const String buildNumber = '1';

  static const Duration animationFast = Duration(milliseconds: 150);
  static const Duration animationNormal = Duration(milliseconds: 300);
  static const Duration animationSlow = Duration(milliseconds: 500);
  static const Duration pageTransition = Duration(milliseconds: 400);
  static const Duration tabTransition = Duration(milliseconds: 200);
  static const Duration refreshIndicator = Duration(milliseconds: 800);

  static const double fieldHeight = 56;
  static const double buttonHeight = 56;
  static const double authHeaderHeight = 56;
  static const double homeAppBarHeight = 120;
  static const double bottomNavHeight = 70;
  static const double statCardWidth = 80;
  static const double statCardHeight = 100;
  static const double appointmentCardHeight = 140;
  static const double homeBottomPadding = 80;

  static const String buttonVariantPrimary = 'primary';
  static const String buttonVariantSecondary = 'secondary';

  static const Duration splashDuration = Duration(milliseconds: 4500);
  static const Duration debounceDuration = Duration(milliseconds: 400);

  static const String displayDateFormat = 'MMM d, yyyy';
  static const String displayDateTimeFormat = 'MMM d, yyyy • h:mm a';

  static const String genericErrorMessage = 'Something went wrong. Please try again.';
  static const String networkErrorMessage = 'Network error. Please check your connection.';
  static const String timeoutErrorMessage = 'Request timed out. Please try again.';
  static const String authErrorMessage = 'Authentication failed. Please log in again.';
  static const String validationErrorMessage = 'Please check your input and try again.';

  static const String docLinkLogoAsset = 'assets/images/doclink_logo.png';
}
