import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/session.dart';
import '../clinic/live_queue_view.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Doctor: today's live queue (web `/doctor/queue`) — the same desk the
/// clinic assistant uses.
class DoctorQueueScreen extends ConsumerWidget {
  const DoctorQueueScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final clinics = <String>[
      if (ref.watch(sessionProvider).user['clinics'] is List)
        for (final c in ref.watch(sessionProvider).user['clinics'] as List)
          if (c is Map && c['isDeleted'] != true && (c['clinicName']?.toString().isNotEmpty ?? false))
            c['clinicName'].toString(),
    ];

    return DoctorPage(
      title: 'Live Queue'.tr,
      caption: 'Walk-ins and online bookings in one line'.tr,
      tab: DoctorNavTab.queue,
      body: LiveQueueView(clinics: clinics),
    );
  }
}
