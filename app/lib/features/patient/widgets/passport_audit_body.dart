import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/app_dates.dart';
import '../../../shared/widgets/health_guardian.dart';
import '../data/patient_repository.dart';
import 'passport_sharing_body.dart';

/// Access Log — the passport's audit trail.
///
/// Flutter twin of the web's Access Log tab: every read of the passport,
/// with a refresh in the header and a quiet empty state.
class PassportAuditBody extends ConsumerStatefulWidget {
  const PassportAuditBody({super.key, required this.isDarkMode});

  final bool isDarkMode;

  @override
  ConsumerState<PassportAuditBody> createState() => _PassportAuditBodyState();
}

class _PassportAuditBodyState extends ConsumerState<PassportAuditBody> {
  List<Map<String, dynamic>> _audit = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final list = await ref.read(patientRepositoryProvider).fetchAccessAudit();
      if (!mounted) return;
      setState(() {
        _audit = list;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not load the access log.'.tr : e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDarkMode;
    final border = isDark ? AppColors.borderDark : AppColors.slate200;

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: border),
        boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 12)],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header — web `px-5 py-4 border-b` with a refresh button.
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 14),
            decoration: BoxDecoration(
              border: Border(
                  bottom: BorderSide(
                      color:
                          isDark ? AppColors.borderDark : AppColors.slate100)),
            ),
            child: Row(
              children: [
                const Icon(LucideIcons.eye,
                    size: 16, color: AppColors.primary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Medical access audit'.tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 8.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.3,
                      color: isDark
                          ? AppColors.slate300
                          : AppColors.slate600,
                    ),
                  ),
                ),
                IconButton(
                  onPressed: _loading ? null : _fetch,
                  icon: Icon(
                    LucideIcons.refreshCw,
                    size: 14,
                    color: AppColors.slate400,
                  ),
                  visualDensity: VisualDensity.compact,
                  padding: EdgeInsets.zero,
                  constraints:
                      const BoxConstraints(minWidth: 28, minHeight: 28),
                ),
              ],
            ),
          ),
          if (_loading && _audit.isEmpty)
            Padding(
              padding: const EdgeInsets.all(17),
              child: Column(
                children: [
                  for (var i = 0; i < 3; i++)
                    Container(
                      height: 56,
                      margin: i > 0 ? const EdgeInsets.only(top: 12) : null,
                      decoration: BoxDecoration(
                        color:
                            isDark ? AppColors.slate800 : AppColors.slate50,
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                ],
              ),
            )
          else if (_audit.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(
                  horizontal: 40, vertical: 40),
              child: Column(
                children: [
                  HealthGuardian(
                    mood: GuardianMood.think,
                    size: 76,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'No doctor has accessed your records yet. Every future access will appear here.'
                        .tr,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      color: AppColors.slate400,
                    ),
                  ),
                ],
              ),
            )
          else
            Column(
              children: [
                for (var i = 0; i < _audit.length; i++)
                  _row(_audit[i], isDark, divider: i > 0),
              ],
            ),
        ],
      ),
    );
  }

  Widget _row(Map<String, dynamic> log, bool isDark,
      {required bool divider}) {
    final doctor = log['doctor'] is Map ? log['doctor'] as Map : const {};
    final name = doctor['name']?.toString() ?? '';
    final stripped = name
        .replaceFirst(RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '')
        .trim();
    final initial =
        stripped.isEmpty ? 'D' : stripped[0].toUpperCase();
    final action = log['action']?.toString() == 'list'
        ? 'opened your record list'
        : 'viewed a record';
    final recordTitle = log['record'] is Map
        ? (log['record'] as Map)['title']?.toString()
        : null;

    return Column(
      children: [
        if (divider)
          Container(
            height: 1,
            color: isDark ? AppColors.borderDark : AppColors.slate100,
          ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: Text(
                  initial,
                  style: const TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w900,
                    color: Color(0xFF1A8FD4),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: passportDoctorName(name),
                            style: TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? Colors.white
                                  : AppColors.slate700,
                            ),
                          ),
                          TextSpan(
                            text: ' ${action.tr}',
                            style: const TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w700,
                              color: AppColors.slate400,
                            ),
                          ),
                        ],
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      [
                        if (recordTitle != null && recordTitle.isNotEmpty)
                          '$recordTitle · ',
                        fmtDateTime(log['createdAt']),
                      ].join(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 8.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.slate400,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
