import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/data/chat_models.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'doctor_chat_thread_screen.dart';
import 'widgets/doctor_page.dart';

/// The doctor's private patient chats (the web's /doctor/chats page).
/// Patients appear only by age and gender.
class DoctorChatsScreen extends ConsumerStatefulWidget {
  const DoctorChatsScreen({super.key});

  @override
  ConsumerState<DoctorChatsScreen> createState() => _DoctorChatsScreenState();
}

class _DoctorChatsScreenState extends ConsumerState<DoctorChatsScreen> {
  List<DoctorThreadSummary> _threads = const [];
  bool _loading = true;
  String? _error;
  StreamSubscription<RealtimeEvent>? _sub;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client
            ?.on({'chat:message', 'chat:threadUpdated', 'chat:read'})
            .listen((_) => _load(quiet: true));
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet) {
      setState(() {
        _loading = _threads.isEmpty;
        _error = null;
      });
    }
    try {
      final threads = await _repo.fetchThreads();
      if (!mounted) return;
      setState(() {
        _threads = threads;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
    }
  }

  Future<void> _openThread(DoctorThreadSummary t) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => DoctorChatThreadScreen(threadId: t.threadId, mask: t.mask, initiallyClosed: t.isClosed),
    ));
    if (mounted) _load(quiet: true);
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Chats'.tr,
      caption: 'Patients are shown by age and gender only'.tr,
      backTo: '/doctor/inbox',
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: () => _load(quiet: true),
                  child: _threads.isEmpty
                      ? ListView(children: [
                          SizedBox(
                            height: 380,
                            child: PortalNotice(
                              icon: LucideIcons.messagesSquare,
                              title: 'No chats yet'.tr,
                              message: 'When a patient starts a private chat with you, it appears here.'.tr,
                            ),
                          ),
                        ])
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                          itemCount: _threads.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, i) {
                            final t = _threads[i];
                            final unread = t.unreadCount > 0;
                            return PortalCard(
                              onTap: () => _openThread(t),
                              borderColor: unread ? PortalColors.blue.withValues(alpha: 0.4) : null,
                              padding: const EdgeInsets.all(14),
                              child: Row(
                                children: [
                                  CircleAvatar(
                                    radius: 22,
                                    backgroundColor:
                                        t.urgent ? const Color(0xFFFEF2F2) : PortalColors.line,
                                    child: Icon(
                                        t.urgent ? LucideIcons.triangleAlert : LucideIcons.user,
                                        size: 18,
                                        color: t.urgent ? PortalColors.red : PortalColors.muted),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(children: [
                                          Expanded(
                                            child: Text(t.mask.label,
                                                style: const TextStyle(
                                                    fontSize: 13.5,
                                                    fontWeight: FontWeight.w900,
                                                    color: PortalColors.ink)),
                                          ),
                                          Text(chatTime(t.lastMessageAt),
                                              style: const TextStyle(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.w700,
                                                  color: PortalColors.muted)),
                                        ]),
                                        const SizedBox(height: 3),
                                        Row(children: [
                                          if (t.isClosed)
                                            const Padding(
                                              padding: EdgeInsets.only(right: 4),
                                              child:
                                                  Icon(LucideIcons.lock, size: 12, color: PortalColors.muted),
                                            ),
                                          Expanded(
                                            child: Text(
                                                t.lastMessagePreview.isEmpty
                                                    ? 'New conversation'
                                                    : t.lastMessagePreview,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: TextStyle(
                                                    fontSize: 12.5,
                                                    fontWeight:
                                                        unread ? FontWeight.w800 : FontWeight.w500,
                                                    color:
                                                        unread ? PortalColors.ink : PortalColors.body)),
                                          ),
                                          if (unread)
                                            Container(
                                              margin: const EdgeInsets.only(left: 6),
                                              padding: const EdgeInsets.symmetric(
                                                  horizontal: 7, vertical: 2),
                                              decoration: BoxDecoration(
                                                  color: PortalColors.blue,
                                                  borderRadius: BorderRadius.circular(99)),
                                              child: Text('${t.unreadCount}',
                                                  style: const TextStyle(
                                                      fontSize: 10.5,
                                                      fontWeight: FontWeight.w900,
                                                      color: Colors.white)),
                                            ),
                                        ]),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                ),
    );
  }
}
