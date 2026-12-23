import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../shared/widgets/portal_ui.dart';
import '../data/doctor_repository.dart';

/// Opens the Doctor AI chat (the web's `openDoctorAI` event).
Future<void> showDoctorAI(BuildContext context) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _DoctorAIChat(),
    );

/// The launcher pill that sits above the bottom navigation on every doctor
/// screen — the app twin of the web's fixed Doctor AI button.
class DoctorAIFab extends StatelessWidget {
  const DoctorAIFab({super.key});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'Doctor AI',
      child: GestureDetector(
        key: const Key('doctor-ai-fab'),
        onTap: () => showDoctorAI(context),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
              colors: [Color(0xFF0F172A), Color(0xFF132337), Color(0xFF1E293B)],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.35),
                blurRadius: 40,
                offset: const Offset(0, 12),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF38B6FF), Color(0xFF7ED957)],
                  ),
                  borderRadius: BorderRadius.circular(14),
                  boxShadow: [
                    BoxShadow(color: const Color(0xFF38B6FF).withValues(alpha: 0.25), blurRadius: 16),
                  ],
                ),
                child: const Icon(LucideIcons.sparkles, size: 20, color: Colors.white),
              ),
              const SizedBox(width: 10),
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'DOCLINK',
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF7ED957),
                      letterSpacing: 1.7,
                      height: 1.1,
                    ),
                  ),
                  Text(
                    'Doctor AI'.tr,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                      height: 1.2,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// One chat message as the web stores it: `{ role, parts: [{ text }] }`
/// plus the reply's `sources` / `sourceQuality` / `searchQuery`.
class _AIMessage {
  _AIMessage(this.role, this.text, {this.sources, this.sourceQuality, this.searchQuery});

  final String role;
  final String text;
  final List<dynamic>? sources;
  final String? sourceQuality;
  final String? searchQuery;

  Map<String, dynamic> toHistory() => {
        'role': role,
        'parts': [
          {'text': text}
        ],
      };
}

String _providerLabel(String provider) => switch (provider) {
      'pubmed' => 'PubMed',
      'europe_pmc' => 'Europe PMC',
      'who' => 'WHO',
      'tavily' => 'Web',
      _ => 'Source',
    };

(Color, Color) _qualityColors(String q) => switch (q) {
      'high' => (const Color(0xFFD1FAE5), const Color(0xFF047857)),
      'medium' => (const Color(0xFFFEF3C7), const Color(0xFFB45309)),
      'low' => (const Color(0xFFffe4e6), const Color(0xFFBE123C)),
      _ => (const Color(0xFFF1F5F9), const Color(0xFF475569)),
    };

String _qualityLabel(String q) => switch (q) {
      'high' => 'Strong research match'.tr,
      'medium' => 'Moderate research match'.tr,
      'low' => 'Weak research match — verify sources'.tr,
      _ => '',
    };

/// The chat itself: dark gradient header with the mode switch, the message
/// list with sources, quick prompts and the composer — the web
/// DoctorAIModal rendered for the phone.
class _DoctorAIChat extends ConsumerStatefulWidget {
  const _DoctorAIChat();

  @override
  ConsumerState<_DoctorAIChat> createState() => _DoctorAIChatState();
}

class _DoctorAIChatState extends ConsumerState<_DoctorAIChat> {
  final _input = TextEditingController();
  final _scroll = ScrollController();

  String _mode = 'practice';
  bool _loading = false;
  late List<_AIMessage> _history;

  static const _welcomePractice =
      'I know your DocLink practice — profile, clinics, timings, slots, appointments, patients, and clinic assistants. Ask anything about your clinic (including how to add staff). Off-topic or admin questions will be declined. For medical study, use Learning mode.';
  static const _welcomeLearn =
      'I am your Learning AI. Ask a medical topic — I search PubMed, Europe PMC, WHO health topics, and trusted web sources, then summarize with citations. For your clinic data, use Practice mode.';

  List<_AIMessage> _welcomeFor(String mode) => [
        _AIMessage('model', mode == 'learn' ? _welcomeLearn.tr : _welcomePractice.tr),
      ];

  @override
  void initState() {
    super.initState();
    _history = _welcomeFor(_mode);
  }

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _setMode(String mode) {
    if (mode == _mode) return;
    setState(() {
      _mode = mode;
      _history = _welcomeFor(mode);
      _input.clear();
    });
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _send([String? preset]) async {
    final text = (preset ?? _input.text).trim();
    if (text.isEmpty || _loading) return;

    // The web sends the history WITHOUT the message being sent (it is passed
    // as `message`); the backend appends it itself.
    final history = [for (final m in _history) m.toHistory()];
    setState(() {
      _input.clear();
      _loading = true;
      _history = [..._history, _AIMessage('user', text)];
    });
    _scrollToEnd();

    try {
      final res = await ref.read(doctorRepositoryProvider).askDoctorAI(
            mode: _mode,
            message: text,
            history: history,
            preferredLanguage: AppLanguage.lang.apiCode,
          );
      if (!mounted) return;
      if (res['success'] == true) {
        final sources = res['sources'];
        setState(() {
          _loading = false;
          _history = [
            ..._history,
            _AIMessage(
              'model',
              (res['reply'] ?? '').toString(),
              sources: sources is List ? sources : null,
              sourceQuality: res['sourceQuality']?.toString(),
              searchQuery: res['searchQuery']?.toString(),
            ),
          ];
        });
        _scrollToEnd();
        if (_mode == 'learn' && res['sourceQuality'] == 'low') {
          portalToast(context, 'Research match is weak — please verify source links.'.tr);
        }
      } else {
        setState(() => _loading = false);
        portalToast(
          context,
          (res['message'] ?? 'The AI is unavailable right now. Please try again.').toString(),
          error: true,
        );
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      portalToast(context, e.message, error: true);
    }
  }

  Future<void> _openSource(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null) return;
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      if (mounted) portalToast(context, 'Could not open the link.'.tr, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final insets = MediaQuery.viewInsetsOf(context).bottom;
    final width = size.width;

    // Full-screen on phones (the web's `h-[100dvh]`), a rounded dialog
    // from the `sm` breakpoint up.
    final radius = width >= 640 ? 28.0 : 0.0;
    var height = size.height * 0.92 - insets;
    if (height < 340) height = 340;

    final prompts = _mode == 'practice'
        ? [
            'How many slots left today?'.tr,
            'Show pending appointments'.tr,
            'How do I add a clinic assistant?'.tr,
            'How do I update my timings?'.tr,
          ]
        : [
            'Diabetes management key points'.tr,
            'Hypertension treatment summary'.tr,
            'Antibiotic stewardship basics'.tr,
          ];

    return Container(
      height: height,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(radius)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          _header(),
          Expanded(child: _messages()),
          _composer(prompts),
        ],
      ),
    );
  }

  // ------------------------------------------------------------- header

  Widget _header() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0B1220), Color(0xFF0F172A), Color(0xFF16324F)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            top: -40,
            right: -40,
            child: ImageFiltered(
              imageFilter: ImageFilter.blur(sigmaX: 30, sigmaY: 30),
              child: Container(
                width: 130,
                height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF38B6FF).withValues(alpha: 0.2),
                ),
              ),
            ),
          ),
          Positioned(
            bottom: -40,
            left: 30,
            child: ImageFiltered(
              imageFilter: ImageFilter.blur(sigmaX: 30, sigmaY: 30),
              child: Container(
                width: 112,
                height: 112,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF7ED957).withValues(alpha: 0.15),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 12, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xFF38B6FF), Color(0xFF7ED957)],
                        ),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                      ),
                      child: const Icon(LucideIcons.sparkles, size: 17, color: Colors.white),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Doctor AI'.tr,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                              height: 1.1,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Row(children: [
                            Container(
                              width: 6,
                              height: 6,
                              decoration: const BoxDecoration(
                                shape: BoxShape.circle,
                                color: Color(0xFF34D399),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              'Online'.tr,
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: const Color(0xFFCBD5E1),
                              ),
                            ),
                          ]),
                        ],
                      ),
                    ),
                    IconButton(
                      key: const Key('doctor-ai-close'),
                      onPressed: () => Navigator.of(context).maybePop(),
                      icon: Icon(LucideIcons.x, size: 20, color: const Color(0xFFCBD5E1).withValues(alpha: 0.9)),
                      tooltip: 'Close'.tr,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                // Compact mode switch: My Practice / Learning.
                Container(
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.05),
                    borderRadius: BorderRadius.circular(9),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                  ),
                  child: Row(children: [
                    _modeButton(
                      mode: 'practice',
                      icon: LucideIcons.stethoscope,
                      label: 'My Practice'.tr,
                      activeColor: const Color(0xFF38B6FF),
                      activeText: Colors.white,
                    ),
                    const SizedBox(width: 4),
                    _modeButton(
                      mode: 'learn',
                      icon: LucideIcons.bookOpen,
                      label: 'Learning'.tr,
                      activeColor: const Color(0xFF7ED957),
                      activeText: const Color(0xFF0F172A),
                    ),
                  ]),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _modeButton({
    required String mode,
    required IconData icon,
    required String label,
    required Color activeColor,
    required Color activeText,
  }) {
    final active = _mode == mode;
    return Expanded(
      child: GestureDetector(
        onTap: () => _setMode(mode),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 7),
          decoration: BoxDecoration(
            color: active ? activeColor : Colors.transparent,
            borderRadius: BorderRadius.circular(7),
            boxShadow: active
                ? [BoxShadow(color: activeColor.withValues(alpha: 0.35), blurRadius: 8)]
                : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 14, color: active ? activeText : const Color(0xFFCBD5E1)),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: active ? activeText : const Color(0xFFCBD5E1),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ------------------------------------------------------------ messages

  Widget _messages() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFF8FAFC), Colors.white],
        ),
      ),
      child: ListView(
        controller: _scroll,
        padding: const EdgeInsets.fromLTRB(16, 18, 16, 12),
        children: [
          for (final m in _history) _row(m),
          if (_loading)
            Padding(
              padding: const EdgeInsets.only(top: 4, left: 2),
              child: Row(children: [
                const SizedBox(
                  width: 15,
                  height: 15,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF38B6FF)),
                ),
                const SizedBox(width: 9),
                Text(
                  'Thinking…'.tr,
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
                ),
              ]),
            ),
        ],
      ),
    );
  }

  Widget _row(_AIMessage m) {
    final isUser = m.role == 'user';
    final avatar = Container(
      width: 36,
      height: 36,
      decoration: BoxDecoration(
        color: isUser ? const Color(0xFF38B6FF) : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: isUser ? null : Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [BoxShadow(color: Color(0xFFF1F5F9), blurRadius: 4)],
      ),
      child: Icon(
        isUser ? LucideIcons.user : LucideIcons.bot,
        size: 17,
        color: isUser ? Colors.white : const Color(0xFF7ED957),
      ),
    );

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        mainAxisAlignment: isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (!isUser) ...[avatar, const SizedBox(width: 9)],
          Flexible(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: isUser ? const Color(0xFF38B6FF) : Colors.white,
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(16),
                  topRight: const Radius.circular(16),
                  bottomLeft: Radius.circular(isUser ? 16 : 6),
                  bottomRight: Radius.circular(isUser ? 6 : 16),
                ),
                border: isUser ? null : Border.all(color: const Color(0xFFF1F5F9)),
                boxShadow: const [BoxShadow(color: Color(0xFFF1F5F9), blurRadius: 6, offset: Offset(0, 2))],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    m.text,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      height: 1.5,
                      color: isUser ? Colors.white : const Color(0xFF334155),
                    ),
                  ),
                  if (!isUser && _mode == 'learn' && m.sourceQuality != null && m.sourceQuality!.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Builder(builder: (_) {
                          final (bg, fg) = _qualityColors(m.sourceQuality!);
                          return Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: bg,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              _qualityLabel(m.sourceQuality!),
                              style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: fg),
                            ),
                          );
                        }),
                        if (m.searchQuery != null && m.searchQuery!.isNotEmpty)
                          Text(
                            '${'Searched as'.tr}: ${m.searchQuery}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF94A3B8),
                            ),
                          ),
                      ],
                    ),
                  ],
                  if (!isUser && m.sources != null && m.sources!.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Divider(height: 1, thickness: 1, color: Color(0xFFF1F5F9)),
                    const SizedBox(height: 10),
                    Text(
                      'Sources'.tr,
                      style: const TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: Color(0xFF94A3B8),
                      ),
                    ),
                    const SizedBox(height: 6),
                    for (final s in m.sources!.take(6)) _sourceRow(s),
                  ],
                ],
              ),
            ),
          ),
          if (isUser) ...[const SizedBox(width: 9), avatar],
        ],
      ),
    );
  }

  Widget _sourceRow(dynamic raw) {
    final map = raw is Map ? Map<String, dynamic>.from(raw) : <String, dynamic>{};
    final url = (map['url'] ?? '').toString();
    final title = (map['title'] ?? url).toString();
    final provider = _providerLabel((map['provider'] ?? '').toString());

    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: GestureDetector(
        onTap: url.isEmpty ? null : () => _openSource(url),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.only(top: 2),
              child: Icon(LucideIcons.externalLink, size: 13, color: Color(0xFF38B6FF)),
            ),
            const SizedBox(width: 7),
            Expanded(
              child: RichText(
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                text: TextSpan(
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, height: 1.35),
                  children: [
                    WidgetSpan(
                      alignment: PlaceholderAlignment.middle,
                      child: Container(
                        margin: const EdgeInsets.only(right: 6),
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          provider,
                          style: const TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ),
                    TextSpan(
                      text: title,
                      style: const TextStyle(color: Color(0xFF38B6FF)),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ------------------------------------------------------------ composer

  Widget _composer(List<String> prompts) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: Color(0xFFF1F5F9))),
      ),
      padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
      child: Column(
        children: [
          SizedBox(
            height: 46,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              children: [
                for (final p in prompts)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: GestureDetector(
                      onTap: () {
                        setState(() => _input.text = p);
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(99),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Text(
                          p,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF475569),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
            child: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: TextField(
                      key: const Key('doctor-ai-input'),
                      controller: _input,
                      minLines: 2,
                      maxLines: 5,
                      maxLength: 4000,
                      textInputAction: TextInputAction.send,
                      onChanged: (_) => setState(() {}),
                      onSubmitted: (_) => _send(),
                      decoration: InputDecoration(
                        counterText: '',
                        isDense: true,
                        border: InputBorder.none,
                        hintText: _mode == 'practice'
                            ? 'e.g. How many slots left today? How do I update timings?'.tr
                            : 'Ask a medical topic to study…'.tr,
                        hintStyle: const TextStyle(fontSize: 13.5, color: Color(0xFF94A3B8)),
                      ),
                      style: const TextStyle(fontSize: 14, color: Color(0xFF0F172A)),
                    ),
                  ),
                  const SizedBox(width: 8),
                  GestureDetector(
                    key: const Key('doctor-ai-send'),
                    onTap: _loading || _input.text.trim().isEmpty ? null : () => _send(),
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: Color(0xFF38B6FF).withValues(
                            alpha: _loading || _input.text.trim().isEmpty ? 0.4 : 1),
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(color: const Color(0xFF38B6FF).withValues(alpha: 0.25), blurRadius: 12),
                        ],
                      ),
                      child: _loading
                          ? const Padding(
                              padding: EdgeInsets.all(12),
                              child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white),
                            )
                          : const Icon(LucideIcons.send, size: 19, color: Colors.white),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Text(
              'DocLink Doctor AI · For clinical support & learning'.tr,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
                color: Color(0xFF94A3B8),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
