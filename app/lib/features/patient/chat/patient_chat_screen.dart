import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/realtime/realtime.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/chat_models.dart';
import '../data/chat_repository.dart';
import '../data/patient_repository.dart';
import '../models/doctor_model.dart';
import 'chat_thread_screen.dart';
import 'chat_widgets.dart';
import '../../../core/l10n/app_lang.dart';

/// "Chat with a doctor" — its own page. Tab one lists every verified doctor
/// (search + specialty chips); tab two lists the patient's conversations.
/// Picking either opens the 1:1 conversation.
///
/// [doctorId] / [threadId] (from `?doctor=` / `?thread=`) open that
/// conversation straight away.
class PatientChatScreen extends ConsumerStatefulWidget {
  const PatientChatScreen({super.key, this.doctorId, this.threadId});

  final String? doctorId;
  final String? threadId;

  @override
  ConsumerState<PatientChatScreen> createState() => _PatientChatScreenState();
}

class _PatientChatScreenState extends ConsumerState<PatientChatScreen> {
  int _tab = 0;

  List<DoctorModel> _doctors = const [];
  bool _loadingDoctors = true;
  String? _doctorsError;

  List<ChatThreadSummary> _threads = const [];
  bool _loadingThreads = true;
  String? _threadsError;

  String _search = '';
  String _specialty = 'all';
  final _searchCtrl = TextEditingController();

  StreamSubscription<RealtimeEvent>? _sub;
  bool _openedDeepLink = false;

  @override
  void initState() {
    super.initState();
    _loadDoctors();
    _loadThreads();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client
            ?.on({'chat:message', 'chat:threadUpdated', 'chat:closed', 'chat:read'})
            .listen((_) => _loadThreads(quiet: true));
      },
      fireImmediately: true,
    );
    WidgetsBinding.instance.addPostFrameCallback((_) => _openDeepLink());
  }

  @override
  void dispose() {
    _sub?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _openDeepLink() {
    if (_openedDeepLink || !mounted) return;
    _openedDeepLink = true;
    final thread = widget.threadId?.trim() ?? '';
    final doctor = widget.doctorId?.trim() ?? '';
    if (thread.isNotEmpty) {
      _openThread(threadId: thread);
    } else if (doctor.isNotEmpty) {
      _openThread(doctorId: doctor);
    }
  }

  Future<void> _loadDoctors() async {
    setState(() {
      _loadingDoctors = true;
      _doctorsError = null;
    });
    try {
      final list = await ref.read(patientRepositoryProvider).fetchApprovedDoctors();
      if (!mounted) return;
      setState(() {
        _doctors = list;
        _loadingDoctors = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _doctorsError = e.message;
        _loadingDoctors = false;
      });
    }
  }

  Future<void> _loadThreads({bool quiet = false}) async {
    if (!isPatientSessionRead()) return;
    if (!quiet) {
      setState(() {
        _loadingThreads = true;
        _threadsError = null;
      });
    }
    try {
      final list = await ref.read(chatRepositoryProvider).listThreads();
      if (!mounted) return;
      setState(() {
        _threads = list;
        _loadingThreads = false;
        _threadsError = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _threadsError = e.message;
        _loadingThreads = false;
      });
    }
  }

  bool isPatientSessionRead() {
    final s = ref.read(sessionProvider);
    return s.isSignedIn && s.role == UserRole.patient;
  }

  Future<void> _openThread({String? doctorId, String? threadId, ChatDoctor? doctor}) async {
    final known = _threads.where((t) => t.threadId == threadId || (doctorId != null && t.doctor?.id == doctorId)).firstOrNull;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatThreadScreen(
          doctorId: doctorId,
          threadId: threadId,
          doctor: doctor ?? known?.doctor,
          initiallyClosed: known?.isClosed ?? false,
        ),
      ),
    );
    if (mounted) _loadThreads(quiet: true);
  }

  List<String> get _specialties {
    final set = <String>{};
    for (final d in _doctors) {
      final s = d.specialty.trim();
      if (s.isNotEmpty) set.add(s);
    }
    final list = set.toList()..sort();
    return list;
  }

  List<DoctorModel> get _filteredDoctors {
    final q = _search.trim().toLowerCase();
    return _doctors.where((d) {
      if (_specialty != 'all' && d.specialty != _specialty) return false;
      if (q.isEmpty) return true;
      return d.name.toLowerCase().contains(q) ||
          d.specialty.toLowerCase().contains(q) ||
          d.city.toLowerCase().contains(q) ||
          d.clinicName.toLowerCase().contains(q);
    }).toList();
  }

  int get _unreadTotal => _threads.fold(0, (sum, t) => sum + t.unreadCount);

  @override
  Widget build(BuildContext context) {
    final signedIn = isPatientSession(ref);
    return Scaffold(
      backgroundColor: ChatPalette.page,
      appBar: ChatPageHeader(
        title: 'Chat with a Doctor'.tr,
        caption: 'Private 1:1 consultation'.tr,
        onBack: () => context.canPop() ? context.pop() : context.go('/patient'),
      ),
      body: !signedIn
          ? const ChatSignInRequired(what: 'chat with a doctor')
          : Column(
              children: [
                _tabs(),
                Expanded(child: _tab == 0 ? _doctorList() : _threadList()),
              ],
            ),
    );
  }

  Widget _tabs() {
    Widget tab(int index, String label, IconData icon, {int badge = 0}) {
      final active = _tab == index;
      return Expanded(
        child: GestureDetector(
          onTap: () => setState(() => _tab = index),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            padding: const EdgeInsets.symmetric(vertical: 11),
            decoration: BoxDecoration(
              color: active ? ChatPalette.ink : Colors.transparent,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, size: 15, color: active ? Colors.white : ChatPalette.body),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(
                    label.tr,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: active ? Colors.white : ChatPalette.body,
                    ),
                  ),
                ),
                if (badge > 0) ...[
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(
                      color: ChatPalette.danger,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      '$badge',
                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.white),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 14, 16, 4),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: ChatPalette.line),
      ),
      child: Row(
        children: [
          tab(0, 'Find a doctor'.tr, LucideIcons.search),
          tab(1, 'My chats', LucideIcons.messageCircle, badge: _unreadTotal),
        ],
      ),
    );
  }

  Widget _doctorList() {
    if (_loadingDoctors) return const Center(child: CircularProgressIndicator());
    if (_doctorsError != null) {
      return ChatNotice(
        icon: LucideIcons.wifiOff,
        title: 'Could not load doctors'.tr,
        message: _doctorsError!,
        actionLabel: 'Try again'.tr,
        onAction: _loadDoctors,
      );
    }
    final doctors = _filteredDoctors;
    final specialties = _specialties;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
          child: TextField(
            controller: _searchCtrl,
            onChanged: (v) => setState(() => _search = v),
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              hintText: 'Search by name, specialty or city'.tr,
              hintStyle: const TextStyle(fontSize: 13, color: ChatPalette.muted),
              prefixIcon: const Icon(LucideIcons.search, size: 18, color: ChatPalette.muted),
              suffixIcon: _search.isEmpty
                  ? null
                  : IconButton(
                      tooltip: 'Clear search'.tr,
                      icon: const Icon(LucideIcons.x, size: 16, color: ChatPalette.muted),
                      onPressed: () {
                        _searchCtrl.clear();
                        setState(() => _search = '');
                      },
                    ),
              filled: true,
              fillColor: Colors.white,
              contentPadding: const EdgeInsets.symmetric(vertical: 14),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: ChatPalette.brandBlue, width: 1.5),
              ),
            ),
          ),
        ),
        if (specialties.isNotEmpty)
          SizedBox(
            height: 46,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              children: [
                for (final s in ['all', ...specialties])
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: _chip(s == 'all' ? 'All' : s, _specialty == s, () => setState(() => _specialty = s)),
                  ),
              ],
            ),
          ),
        Expanded(
          child: doctors.isEmpty
              ? ChatNotice(
                  icon: LucideIcons.userSearch,
                  title: _doctors.isEmpty ? 'No doctors yet' : 'No doctor matches',
                  message: _doctors.isEmpty
                      ? 'No verified doctors are available right now.'
                      : 'Try another name, specialty or city.',
                )
              : RefreshIndicator(
                  onRefresh: _loadDoctors,
                  child: ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                    itemCount: doctors.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (_, i) => _doctorTile(doctors[i]),
                  ),
                ),
        ),
      ],
    );
  }

  Widget _chip(String label, bool active, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          color: active ? ChatPalette.brandBlue : Colors.white,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: active ? ChatPalette.brandBlue : const Color(0xFFE2E8F0)),
        ),
        child: Text(
          label.tr,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: active ? Colors.white : ChatPalette.body,
          ),
        ),
      ),
    );
  }

  Widget _doctorTile(DoctorModel d) {
    final existing = _threads.where((t) => t.doctor?.id == d.id).firstOrNull;
    final subtitle = [d.specialty, d.city].where((s) => s.trim().isNotEmpty).join(' · ');
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => _openThread(doctorId: d.id),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: ChatPalette.line),
          ),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: SizedBox(
                  width: 48,
                  height: 48,
                  child: DoctorPhoto(
                    doctor: d,
                    width: 144,
                    placeholderIconSize: 22,
                    placeholderBackground: ChatPalette.line,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      d.displayName.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: ChatPalette.ink),
                    ),
                    if (subtitle.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle.tr,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12, color: ChatPalette.body, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: existing != null ? ChatPalette.line : ChatPalette.brandGreen,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(LucideIcons.messageCircle,
                        size: 14, color: existing != null ? ChatPalette.ink : Colors.white),
                    const SizedBox(width: 5),
                    Text(
                      existing != null ? 'Open'.tr : 'Chat'.tr,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        color: existing != null ? ChatPalette.ink : Colors.white,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _threadList() {
    if (_loadingThreads) return const Center(child: CircularProgressIndicator());
    if (_threadsError != null) {
      return ChatNotice(
        icon: LucideIcons.wifiOff,
        title: 'Could not load your chats'.tr,
        message: _threadsError!,
        actionLabel: 'Try again'.tr,
        onAction: _loadThreads,
      );
    }
    if (_threads.isEmpty) {
      return ChatNotice(
        icon: LucideIcons.messagesSquare,
        title: 'No conversations yet'.tr,
        message: 'Pick a doctor from the list to start your first chat.'.tr,
        actionLabel: 'Find a doctor'.tr,
        onAction: () => setState(() => _tab = 0),
      );
    }
    return RefreshIndicator(
      onRefresh: _loadThreads,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        itemCount: _threads.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (_, i) => _threadTile(_threads[i]),
      ),
    );
  }

  Widget _threadTile(ChatThreadSummary t) {
    final unread = t.unreadCount > 0;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => _openThread(threadId: t.threadId, doctor: t.doctor),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: unread ? ChatPalette.brandBlue.withValues(alpha: 0.4) : ChatPalette.line),
          ),
          child: Row(
            children: [
              ChatDoctorAvatar(doctor: t.doctor, size: 48),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            t.doctor?.displayName ?? 'Doctor',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: ChatPalette.ink),
                          ),
                        ),
                        Text(
                          chatTime(t.lastMessageAt),
                          style: const TextStyle(fontSize: 11, color: ChatPalette.muted, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        if (t.urgent)
                          const Padding(
                            padding: EdgeInsets.only(right: 4),
                            child: Icon(LucideIcons.triangleAlert, size: 13, color: ChatPalette.danger),
                          ),
                        if (t.isClosed)
                          const Padding(
                            padding: EdgeInsets.only(right: 4),
                            child: Icon(LucideIcons.lock, size: 12, color: ChatPalette.muted),
                          ),
                        Expanded(
                          child: Text(
                            t.lastMessagePreview.isEmpty
                                ? (t.doctor?.specialization ?? '')
                                : t.lastMessagePreview,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              color: unread ? ChatPalette.ink : ChatPalette.body,
                              fontWeight: unread ? FontWeight.w800 : FontWeight.w500,
                            ),
                          ),
                        ),
                        if (unread)
                          Container(
                            margin: const EdgeInsets.only(left: 6),
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              color: ChatPalette.brandBlue,
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: Text(
                              '${t.unreadCount}',
                              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Colors.white),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
