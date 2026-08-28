import 'package:intl/intl.dart';

import '../constants/strings.dart';

/// Time-of-day greeting helpers for the home dashboard.
class GreetingHelper {
  GreetingHelper._();

  /// Returns a greeting based on the current local hour.
  static String timeBasedGreeting([DateTime? dateTime]) {
    final hour = (dateTime ?? DateTime.now()).hour;
    if (hour < 12) {
      return AppStrings.goodMorning;
    }
    if (hour < 17) {
      return AppStrings.goodAfternoon;
    }
    return AppStrings.goodEvening;
  }

  /// Builds a friendly hello message for the given [name].
  static String helloMessage(String name) {
    final trimmed = name.trim();
    if (trimmed.isEmpty) {
      return AppStrings.welcome;
    }
    return AppStrings.helloName.replaceFirst('%s', trimmed);
  }

  /// Returns initials from a full [name] for avatar fallbacks.
  static String initialsFromName(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((part) => part.isNotEmpty).toList();
    if (parts.isEmpty) {
      return 'DL';
    }
    if (parts.length == 1) {
      return parts.first[0].toUpperCase();
    }
    return '${parts.first[0]}${parts[1][0]}'.toUpperCase();
  }

  /// Formats a [dateTime] for appointment cards.
  static String formatAppointmentDate(DateTime? dateTime) {
    if (dateTime == null) {
      return AppStrings.comingSoon;
    }
    return DateFormat('EEE, MMM d, yyyy').format(dateTime);
  }

  /// Formats a relative or absolute [dateTime] label for activity feeds.
  static String formatActivityTime(DateTime dateTime) {
    final now = DateTime.now();
    final difference = now.difference(dateTime);

    if (difference.inMinutes < 1) {
      return AppStrings.today;
    }
    if (difference.inHours < 24 && now.day == dateTime.day) {
      return DateFormat('h:mm a').format(dateTime);
    }
    if (difference.inDays == 1) {
      return AppStrings.tomorrow;
    }
    return DateFormat('MMM d').format(dateTime);
  }
}
