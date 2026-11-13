import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/realtime/realtime.dart';
import '../../clinic/data/clinic_models.dart';
import '../data/patient_repository.dart';
import '../../../core/l10n/app_lang.dart';

/// The patient's live place in the clinic queue (web `QueueStatusCard.jsx`):
/// token, people ahead and estimated wait, updated in real time. Shows
/// nothing until the clinic has checked the patient in.
class QueueStatusCard extends ConsumerStatefulWidget {
  const QueueStatusCard({super.key, required this.appointmentId});

  final String appointmentId;

  @override
  ConsumerState<QueueStatusCard> createState() => _QueueStatusCardState();
}

class _QueueStatusCardState extends ConsumerState<QueueStatusCard> {
  PatientQueueStatus? _view;
  StreamSubscription<RealtimeEvent>? _sub;
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    _load();
    _poll = Timer.periodic(const Duration(seconds: 45), (_) => _load());
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'queue:updated', 'queue:called'}).listen((_) => _load());
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final view = await ref.read(patientRepositoryProvider).fetchQueueStatus(widget.appointmentId);
      if (mounted) setState(() => _view = view);
    } on ApiException {
      // Not in a queue (or offline): show nothing rather than stale data.
      if (mounted) setState(() => _view = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final v = _view;
    if (v == null || !v.isActive) return const SizedBox.shrink();

    if (v.status == 'called' || v.status == 'in_consultation') {
      final called = v.status == 'called';
      return Container(
        margin: const EdgeInsets.only(bottom: 6.8),
        padding: const EdgeInsets.all(10.2),
        decoration: BoxDecoration(
          color: const Color(0xFF10B981),
          borderRadius: BorderRadius.circular(10.2),
        ),
        child: Row(
          children: [
            Icon(called ? LucideIcons.bellRing : LucideIcons.stethoscope, size: 17, color: Colors.white),
            const SizedBox(width: 10.2),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'TOKEN {n}'.trf({'n': v.token}),
                    style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Colors.white70),
                  ),
                  Text(
                    called ? "It's your turn — please go in now" : 'You are with the doctor',
                    style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    final wait = v.estimatedWaitMinutes;
    return Container(
      margin: const EdgeInsets.only(bottom: 6.8),
      padding: const EdgeInsets.all(10.2),
      decoration: BoxDecoration(
        color: const Color(0xFF0F172A),
        borderRadius: BorderRadius.circular(10.2),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(10.2),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(LucideIcons.ticket, size: 10, color: Color(0xFF7ED957)),
                Text(
                  '${v.token}',
                  style: const TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, height: 1, color: Colors.white),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10.2),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'LIVE QUEUE'.tr,
                  style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: Color(0xFF7ED957)),
                ),
                Text(
                  '${v.peopleAhead > 0 ? '{n} ahead of you'.trf({'n': v.peopleAhead}) : 'You are next'.tr}'
                  '${v.nowServingToken != null ? ' · ${'now serving {n}'.trf({'n': v.nowServingToken})}' : ''}',
                  style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: Color(0xFFCBD5E1)),
                ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                'WAIT'.tr,
                style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF94A3B8)),
              ),
              Text(
                wait == null ? '—' : (wait <= 0 ? 'Any moment'.tr : '~{n} min'.trf({'n': wait})),
                style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, color: Colors.white),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
