import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';
import 'admin_shell.dart';

/// Manage Reviews (web: AdminReviews.jsx) — stats, search/rating filter,
/// review cards and permanent delete.
class AdminReviewsView extends ConsumerStatefulWidget {
  const AdminReviewsView({super.key});

  @override
  ConsumerState<AdminReviewsView> createState() => _AdminReviewsViewState();
}

class _AdminReviewsViewState extends ConsumerState<AdminReviewsView> {
  List<Map<String, dynamic>> _reviews = [];
  bool _loading = true;
  String? _error;
  String _search = '';
  String _rating = 'all';
  String? _message;
  Timer? _messageTimer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _messageTimer?.cancel();
    super.dispose();
  }

  void _flash(String text, {bool error = false}) {
    _messageTimer?.cancel();
    setState(() => _message = text);
    _messageTimer = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _message = null);
    });
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await ref.read(adminRepositoryProvider).reviews();
      if (!mounted) return;
      setState(() {
        _reviews = rows;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.message;
        });
      }
    }
  }

  Future<void> _delete(Map<String, dynamic> review) async {
    final ok = await portalConfirm(
      context,
      title: 'Delete',
      message: 'Delete this review? This action is permanent.',
      confirmLabel: 'Delete Review',
      destructive: true,
    );
    if (!ok || !mounted) return;
    try {
      await ref.read(adminRepositoryProvider).deleteReview('${review['_id']}');
      _flash('Review removed');
      setState(() => _reviews.removeWhere((r) => r['_id'] == review['_id']));
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  // ── Filtering ──────────────────────────────────────────────

  static String _person(Object? v) {
    if (v is Map) return '${v['name'] ?? ''}';
    return '';
  }

  List<Map<String, dynamic>> get _filtered {
    final q = _search.toLowerCase();
    return _reviews.where((r) {
      final matchSearch = _person(r['doctorId']).toLowerCase().contains(q) ||
          _person(r['patientId']).toLowerCase().contains(q) ||
          '${r['comment'] ?? ''}'.toLowerCase().contains(q);
      final matchRating = _rating == 'all' ||
          '${r['rating']}' == _rating;
      return matchSearch && matchRating;
    }).toList();
  }

  int _ratingOf(Map<String, dynamic> r) => ((r['rating'] as num?) ?? 0).toInt();

  // ── Build ──────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    if (_reviews.isEmpty && _loading) return const Center(child: _ListSkeleton());
    if (_error != null && _reviews.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: PortalError(message: _error!, onRetry: _load),
        ),
      );
    }

    final filtered = _filtered;
    final avg = _reviews.isEmpty
        ? '—'
        : (_reviews.fold<double>(0, (s, r) => s + _ratingOf(r)) / _reviews.length)
            .toStringAsFixed(1);
    final low = _reviews.where((r) => _ratingOf(r) <= 2).length;

    return LayoutBuilder(
      builder: (context, c) {
        final pad = c.maxWidth >= 1024 ? 32.0 : 16.0;
        return SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(pad, 26, pad, 44),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1152),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_message != null) ...[
                    AdminMessage(text: _message!, error: false),
                    const SizedBox(height: 14),
                  ],
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      RichText(
                        text: const TextSpan(children: [
                          TextSpan(
                            text: 'Manage ',
                            style: TextStyle(
                                fontSize: 34,
                                fontWeight: FontWeight.w900,
                                color: PortalColors.ink,
                                letterSpacing: -0.5),
                          ),
                          TextSpan(
                            text: 'Reviews',
                            style: TextStyle(
                                fontSize: 34, fontWeight: FontWeight.w900, color: PortalColors.blue),
                          ),
                        ]),
                      ),
                      const SizedBox(height: 5),
                      Text('MONITOR AND REMOVE INAPPROPRIATE PATIENT REVIEWS'.tr,
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.2,
                              color: PortalColors.muted)),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      Expanded(
                          child: _statCard('${_reviews.length}', 'Total Reviews',
                              PortalColors.ink)),
                      const SizedBox(width: 12),
                      Expanded(
                          child: _statCard(avg, 'Avg. Rating', const Color(0xFFF59E0B))),
                      const SizedBox(width: 12),
                      Expanded(
                          child: _statCard('$low', 'Low Ratings', PortalColors.red)),
                    ],
                  ),
                  const SizedBox(height: 18),
                  _filters(),
                  const SizedBox(height: 22),
                  if (filtered.isEmpty)
                    _empty()
                  else
                    for (final r in filtered) _reviewCard(r),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _statCard(String value, String label, Color color) => Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: Column(
          children: [
            Text(value,
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: color)),
            const SizedBox(height: 3),
            Text(label.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.4,
                    color: PortalColors.muted)),
          ],
        ),
      );

  Widget _filters() => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                onChanged: (v) => setState(() => _search = v),
                decoration: InputDecoration(
                  hintText: 'Search by doctor, patient, or comment...'.tr,
                  hintStyle:
                      const TextStyle(fontSize: 13.5, color: PortalColors.muted),
                  prefixIcon:
                      const Icon(LucideIcons.search, size: 18, color: PortalColors.muted),
                  isDense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  filled: true,
                  fillColor: PortalColors.page,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.blue, width: 1.6),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Container(
              padding: const EdgeInsets.only(left: 12, right: 8),
              decoration: BoxDecoration(
                color: PortalColors.page,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: PortalColors.border),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(LucideIcons.filter, size: 15, color: PortalColors.body),
                  const SizedBox(width: 6),
                  DropdownButton<String>(
                    value: _rating,
                    underline: const SizedBox.shrink(),
                    icon: const Icon(LucideIcons.chevronDown, size: 16, color: PortalColors.body),
                    style: const TextStyle(
                        fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink),
                    items: [
                      DropdownMenuItem(value: 'all', child: Text('All Ratings'.tr)),
                      for (var i = 1; i <= 5; i++)
                        DropdownMenuItem(value: '$i', child: Text('$i ${i == 1 ? 'Star' : 'Stars'}'.tr)),
                    ],
                    onChanged: (v) => setState(() => _rating = v ?? 'all'),
                  ),
                ],
              ),
            ),
          ],
        ),
      );

  Widget _empty() {
    final filtered = _search.isNotEmpty || _rating != 'all';
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 64),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: PortalColors.border),
      ),
      child: Column(
        children: [
          const Icon(LucideIcons.messageSquare, size: 62, color: Color(0xFFE2E8F0)),
          const SizedBox(height: 16),
          Text(
            (filtered ? 'No reviews match your filter' : 'No reviews yet').tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.8,
                color: Color(0xFFCBD5E1)),
          ),
        ],
      ),
    );
  }

  Widget _reviewCard(Map<String, dynamic> r) {
    final rating = _ratingOf(r);
    final badgeColor = rating <= 2
        ? PortalColors.red
        : rating >= 4
            ? const Color(0xFF5CBF38)
            : PortalColors.amber;
    final badgeBg = rating <= 2
        ? PortalColors.red.withValues(alpha: 0.06)
        : rating >= 4
            ? PortalColors.green.withValues(alpha: 0.1)
            : PortalColors.amber.withValues(alpha: 0.12);
    final comment = '${r['comment'] ?? ''}';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: rating <= 2 ? PortalColors.red.withValues(alpha: 0.18) : PortalColors.line),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 56,
            height: 56,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: badgeBg,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('$rating',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: badgeColor)),
                Icon(Icons.star, size: 13, color: badgeColor),
              ],
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 16,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    _stars(rating),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(LucideIcons.stethoscope,
                            size: 12, color: Color(0xFF64748B)),
                        const SizedBox(width: 4),
                        Text(
                          'Dr. ${_person(r['doctorId']).isEmpty ? 'Unknown' : _person(r['doctorId'])}'
                          '${_spec(r['doctorId']).isEmpty ? '' : ' · ${_spec(r['doctorId'])}'}',
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF64748B)),
                        ),
                      ],
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(LucideIcons.users, size: 12, color: PortalColors.muted),
                        const SizedBox(width: 4),
                        Text(
                          _person(r['patientId']).isEmpty
                              ? 'Unknown Patient'.tr
                              : _person(r['patientId']),
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: PortalColors.muted),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 9),
                comment.isEmpty
                    ? Text('NO COMMENT'.tr,
                        style: const TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.2,
                            color: PortalColors.muted))
                    : Text('"$comment"',
                        style: const TextStyle(
                            fontSize: 13.5,
                            fontStyle: FontStyle.italic,
                            color: Color(0xFF475569),
                            height: 1.5)),
                const SizedBox(height: 9),
                Text(_withWeekday(r['createdAt']),
                    style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.9,
                        color: PortalColors.muted)),
              ],
            ),
          ),
          const SizedBox(width: 8),
          IconButton(
            tooltip: 'Delete',
            onPressed: () => _delete(r),
            icon: const Icon(LucideIcons.trash2, size: 17, color: PortalColors.muted),
          ),
        ],
      ),
    );
  }

  static String _spec(Object? v) {
    if (v is Map) return '${v['specialization'] ?? ''}';
    return '';
  }

  /// "Thu, Dec 24, 2026" — the web's en-US weekday/date format.
  static String _withWeekday(Object? iso) {
    final d = DateTime.tryParse('$iso');
    if (d == null) return '—';
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${days[(d.weekday - 1) % 7]}, ${months[d.month - 1]} ${d.day}, ${d.year}';
  }

  Widget _stars(int rating) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 1; i <= 5; i++)
            Icon(
              i <= rating ? Icons.star : Icons.star_border,
              size: 15,
              color: i <= rating ? const Color(0xFFFACC15) : const Color(0xFFE2E8F0),
            ),
        ],
      );
}

// ── Skeleton ─────────────────────────────────────────────────────

class _ListSkeleton extends StatelessWidget {
  const _ListSkeleton();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < 4; i++)
            Container(
              height: 110,
              margin: const EdgeInsets.only(bottom: 16),
              decoration: BoxDecoration(
                color: PortalColors.line,
                borderRadius: BorderRadius.circular(18),
              ),
            ),
        ],
      ),
    );
  }
}
