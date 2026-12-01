import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/data/chat_models.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Patient reviews with the average and the spread of ratings.
class DoctorReviewsScreen extends ConsumerStatefulWidget {
  const DoctorReviewsScreen({super.key});

  @override
  ConsumerState<DoctorReviewsScreen> createState() => _DoctorReviewsScreenState();
}

class _DoctorReviewsScreenState extends ConsumerState<DoctorReviewsScreen> {
  List<DoctorReview> _reviews = const [];
  bool _loading = true;
  String? _error;
  int? _stars;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _reviews.isEmpty;
      _error = null;
    });
    try {
      final list = await ref.read(doctorRepositoryProvider).fetchReviews();
      if (!mounted) return;
      setState(() {
        _reviews = list;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final rated = _reviews.where((r) => r.rating > 0).toList();
    final avg = rated.isEmpty ? 0.0 : rated.fold<int>(0, (s, r) => s + r.rating) / rated.length;
    final visible = _stars == null ? _reviews : _reviews.where((r) => r.rating == _stars).toList();
    return DoctorPage(
      title: 'Reviews'.tr,
      caption: _loading ? null : '${_reviews.length} from patients',
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : _reviews.isEmpty
                  ? PortalNotice(
                      icon: LucideIcons.star,
                      title: 'No reviews yet'.tr,
                      message: 'Patients can review you after a completed visit.'.tr,
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                        children: [
                          PortalCard(
                            child: Row(
                              children: [
                                Column(children: [
                                  Text(avg.toStringAsFixed(1),
                                      style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                  _starsRow(avg.round(), 14),
                                  const SizedBox(height: 4),
                                  Text('${rated.length} ratings',
                                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                                ]),
                                const SizedBox(width: 18),
                                Expanded(
                                  child: Column(children: [
                                    for (var s = 5; s >= 1; s--) _bar(s, rated.where((r) => r.rating == s).length, rated.length),
                                  ]),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          PortalChips(
                            options: [
                              ('all', 'All'),
                              for (var s = 5; s >= 1; s--) ('$s', '$s ★'),
                            ],
                            selected: _stars == null ? 'all' : '$_stars',
                            onSelected: (v) => setState(() => _stars = v == 'all' ? null : int.parse(v)),
                          ),
                          const SizedBox(height: 14),
                          if (visible.isEmpty)
                            PortalNotice(
                                icon: LucideIcons.star, title: 'None'.tr, message: 'No review with this rating.'.tr, compact: true),
                          for (final r in visible)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: PortalCard(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(children: [
                                      Expanded(
                                        child: Text(r.patientName.tr,
                                            style: const TextStyle(
                                                fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                      ),
                                      Text(chatTime(r.createdAt),
                                          style: const TextStyle(
                                              fontSize: 11, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                                    ]),
                                    const SizedBox(height: 4),
                                    _starsRow(r.rating, 13),
                                    if (r.comment.isNotEmpty) ...[
                                      const SizedBox(height: 8),
                                      Text(r.comment.tr,
                                          style: const TextStyle(fontSize: 13, color: PortalColors.body, height: 1.4)),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
    );
  }

  Widget _starsRow(int n, double size) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 1; i <= 5; i++)
            Icon(LucideIcons.star,
                size: size, color: i <= n ? PortalColors.amber : PortalColors.border),
        ],
      );

  Widget _bar(int stars, int count, int total) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(children: [
          SizedBox(
            width: 12,
            child: Text('$stars', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: PortalColors.body)),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(9),
              child: LinearProgressIndicator(
                value: total == 0 ? 0 : count / total,
                minHeight: 7,
                backgroundColor: PortalColors.line,
                valueColor: const AlwaysStoppedAnimation(PortalColors.amber),
              ),
            ),
          ),
          const SizedBox(width: 6),
          SizedBox(
            width: 22,
            child: Text('$count',
                textAlign: TextAlign.right,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: PortalColors.muted)),
          ),
        ]),
      );
}
