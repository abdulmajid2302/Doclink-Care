import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/l10n/app_lang.dart';
import '../../core/realtime/realtime.dart';

/// Admin broadcasts pinned to the top of the patient dashboard and the
/// doctor portal (web `AnnouncementBanner`): one message at a time, rotating
/// every six seconds, dismissible for the rest of the session.
class AnnouncementBanner extends ConsumerStatefulWidget {
  const AnnouncementBanner({super.key, required this.role});

  /// `patients` or `doctors` — selects the endpoint and the dismiss list.
  final String role;

  @override
  ConsumerState<AnnouncementBanner> createState() => _AnnouncementBannerState();
}

class _AnnouncementBannerState extends ConsumerState<AnnouncementBanner> {
  List<Map<String, dynamic>> _items = const [];
  int _index = 0;
  Timer? _rotate;
  StreamSubscription<RealtimeEvent>? _sub;

  /// Ids dismissed this session (the web keeps them in `sessionStorage`).
  static final Map<String, Set<String>> _dismissed = {};

  @override
  void initState() {
    super.initState();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'new-announcement'}).listen((_) => _load());
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    _rotate?.cancel();
    super.dispose();
  }

  List<Map<String, dynamic>> get _visible {
    final done = _dismissed[widget.role] ?? const <String>{};
    return [
      for (final a in _items)
        if (!done.contains('${a['_id']}')) a,
    ];
  }

  Future<void> _load() async {
    try {
      final res = await ref.read(apiClientProvider).get(
            widget.role == 'patients' ? '/patient/announcements' : '/doctor/announcements',
            query: {'role': widget.role == 'patients' ? 'patients' : 'doctors'},
          );
      if (!mounted) return;
      final data = res['data'];
      setState(() {
        _items = [
          if (data is List)
            for (final a in data)
              if (a is Map) Map<String, dynamic>.from(a),
        ];
        if (_index >= _visible.length) _index = 0;
        _syncRotation();
      });
    } catch (_) {
      // No broadcasts is normal — the banner simply stays hidden.
    }
  }

  void _syncRotation() {
    _rotate?.cancel();
    _rotate = null;
    if (_visible.length > 1) {
      _rotate = Timer.periodic(const Duration(seconds: 6), (_) {
        if (!mounted || _visible.length <= 1) return;
        setState(() => _index = (_index + 1) % _visible.length);
      });
    }
  }

  void _dismiss() {
    final list = _visible;
    if (list.isEmpty) return;
    setState(() {
      _dismissed.putIfAbsent(widget.role, () => <String>{}).add('${list[_index % list.length]['_id']}');
      if (_index >= _visible.length) _index = 0;
      _syncRotation();
    });
  }

  /// (gradient, icon, label) per broadcast type — the web's `getStyles`.
  (List<Color>, IconData, String) _style(String type) => switch (type) {
        'warning' => (
            const [Color(0xFFF59E0B), Color(0xFFF97316), Color(0xFFD97706)],
            LucideIcons.triangleAlert,
            'Warning'.tr,
          ),
        'success' => (
            const [Color(0xFF10B981), Color(0xFF7ED957), Color(0xFF059669)],
            LucideIcons.checkCircle2,
            'Update'.tr,
          ),
        'urgent' => (
            const [Color(0xFFE11D48), Color(0xFFEF4444), Color(0xFFE11D48)],
            LucideIcons.alertOctagon,
            'Urgent'.tr,
          ),
        _ => (
            const [Color(0xFF38B6FF), Color(0xFF38B6FF), Color(0xFF004AAD)],
            LucideIcons.info,
            'Broadcast'.tr,
          ),
      };

  @override
  Widget build(BuildContext context) {
    final list = _visible;
    if (list.isEmpty) return const SizedBox.shrink();

    final current = list[_index % list.length];
    final (colors, icon, label) = _style(current['type']?.toString() ?? '');
    final title = (current['title'] ?? '').toString();
    final message = (current['message'] ?? '').toString();

    return Container(
      width: double.infinity,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: colors),
        border: const Border(bottom: BorderSide(color: Colors.white24)),
        boxShadow: [BoxShadow(color: colors.last.withValues(alpha: 0.35), blurRadius: 18)],
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: IgnorePointer(child: ColoredBox(color: Colors.white.withValues(alpha: 0.05))),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            child: LayoutBuilder(builder: (context, c) {
              final wide = c.maxWidth >= 720;
              return Row(children: [
                if (wide) ...[
                  _pill(label),
                  const SizedBox(width: 10),
                  Container(width: 1, height: 22, color: Colors.white.withValues(alpha: 0.15)),
                  const SizedBox(width: 10),
                ],
                Expanded(
                  child: wide
                      ? Row(children: [
                          _iconTile(icon),
                          const SizedBox(width: 9),
                          Flexible(
                            child: Text(
                              '[ $title ]'.toUpperCase(),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.6,
                                  color: Colors.white),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Container(width: 1, height: 13, color: Colors.white24),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              message,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w500,
                                  color: Colors.white.withValues(alpha: 0.92)),
                            ),
                          ),
                        ])
                      : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Row(children: [
                            _iconTile(icon),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                '[ $title ]'.toUpperCase(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.5,
                                    color: Colors.white),
                              ),
                            ),
                          ]),
                          const SizedBox(height: 3),
                          Padding(
                            padding: const EdgeInsets.only(left: 34),
                            child: Text(
                              message,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                  color: Colors.white.withValues(alpha: 0.92)),
                            ),
                          ),
                        ]),
                ),
                const SizedBox(width: 8),
                if (list.length > 1) ...[
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      for (var i = 0; i < list.length; i++)
                        Container(
                          width: i == _index % list.length ? 12 : 6,
                          height: 6,
                          margin: const EdgeInsets.only(right: 3),
                          decoration: BoxDecoration(
                            color: i == _index % list.length
                                ? Colors.white
                                : Colors.white.withValues(alpha: 0.3),
                            borderRadius: BorderRadius.circular(3),
                          ),
                        ),
                    ]),
                  ),
                  const SizedBox(width: 8),
                ],
                GestureDetector(
                  key: const Key('announcement-dismiss'),
                  onTap: _dismiss,
                  child: Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                    ),
                    child: const Icon(LucideIcons.x, size: 15, color: Colors.white),
                  ),
                ),
              ]);
            }),
          ),
          if (list.length > 1)
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              height: 2,
              child: IgnorePointer(
                child: TweenAnimationBuilder<double>(
                  key: ValueKey(_index),
                  tween: Tween(begin: 0, end: 1),
                  duration: const Duration(seconds: 6),
                  curve: Curves.linear,
                  builder: (_, t, _) => FractionallySizedBox(
                    alignment: Alignment.centerLeft,
                    widthFactor: (1 - t).clamp(0.0, 1.0),
                    child: ColoredBox(color: Colors.white.withValues(alpha: 0.4)),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _pill(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(LucideIcons.megaphone, size: 12, color: Colors.white.withValues(alpha: 0.92)),
        const SizedBox(width: 5),
        Text(
          label.toUpperCase(),
          style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.2,
              color: Colors.white.withValues(alpha: 0.95)),
        ),
      ]),
    );
  }

  Widget _iconTile(IconData icon) {
    return Container(
      width: 26,
      height: 26,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Icon(icon, size: 14, color: Colors.white),
    );
  }
}
