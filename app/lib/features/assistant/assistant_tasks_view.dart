import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../core/utils/app_dates.dart';
import '../../shared/widgets/portal_ui.dart';
import '../doctor/data/doctor_models.dart';
import 'data/assistant_repository.dart';

/// My Tasks — the tasks the doctor delegated to this assistant (web
/// `/assistant/tasks`). Assistants can start, finish and reopen their own
/// tasks; editing and deleting stay with the doctor.
class AssistantTasksView extends ConsumerStatefulWidget {
  const AssistantTasksView({super.key});

  @override
  ConsumerState<AssistantTasksView> createState() => _AssistantTasksViewState();
}

class _AssistantTasksViewState extends ConsumerState<AssistantTasksView> {
  List<DoctorTask> _tasks = const [];
  TaskCounts _counts = const TaskCounts(open: 0, inProgress: 0, done: 0, total: 0);
  bool _loading = true;
  String? _error;
  String _filter = 'all';
  String? _busyId;

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet) {
      setState(() {
        _loading = _tasks.isEmpty;
        _error = null;
      });
    }
    try {
      final (tasks, counts) = await _repo.fetchMyTasks();
      if (!mounted) return;
      setState(() {
        _tasks = tasks;
        _counts = counts;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
      if (quiet) portalToast(context, e.message, error: true);
    }
  }

  Future<void> _advance(DoctorTask task) async {
    final next = switch (task.status) {
      'open' => 'in_progress',
      'in_progress' => 'done',
      _ => 'open',
    };
    setState(() => _busyId = task.id);
    try {
      await _repo.updateMyTaskStatus(task.id, next);
      await _load(quiet: true);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
      setState(() => _busyId = null);
    }
  }

  (IconData, String, Color) _statusMeta(String status) => switch (status) {
        'in_progress' => (LucideIcons.checkCircle2, 'Mark done'.tr, const Color(0xFF38B6FF)),
        'done' => (LucideIcons.rotateCcw, 'Reopen'.tr, const Color(0xFF4E9E2F)),
        _ => (LucideIcons.play, 'Start'.tr, const Color(0xFF38B6FF)),
      };

  (Color, Color, Color) _statusChip(String status) => switch (status) {
        'in_progress' => (
            const Color(0xFF1A8FD4),
            const Color(0x1A38B6FF),
            const Color(0x3338B6FF),
          ),
        'done' => (
            const Color(0xFF4E9E2F),
            const Color(0x267ED957),
            const Color(0x4D7ED957),
          ),
        _ => (
            const Color(0xFF64748B),
            const Color(0xFFF1F5F9),
            const Color(0xFFE2E8F0),
          ),
      };

  (Color, Color, Color) _priorityChip(String priority) => switch (priority) {
        'high' => (const Color(0xFFEF4444), const Color(0xFFFEF2F2), const Color(0xFFFECACA)),
        'low' => (const Color(0xFF94A3B8), const Color(0xFFF8FAFC), const Color(0xFFE2E8F0)),
        _ => (const Color(0xFF1A8FD4), const Color(0x1A38B6FF), const Color(0x3338B6FF)),
      };

  Color _priorityBar(String priority) => switch (priority) {
        'high' => const Color(0xFFF87171),
        'low' => const Color(0xFFCBD5E1),
        _ => const Color(0xFF38B6FF),
      };

  String _statusLabel(String status) => switch (status) {
        'in_progress' => 'In Progress',
        'done' => 'Done',
        _ => 'Open',
      };

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null && _tasks.isEmpty) {
      return PortalError(message: _error!, onRetry: _load);
    }

    final visible = _filter == 'all' ? _tasks : _tasks.where((t) => t.status == _filter).toList();

    return RefreshIndicator(
      onRefresh: () => _load(quiet: true),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          _hero(),
          const SizedBox(height: 14),
          _filters(),
          const SizedBox(height: 14),
          if (visible.isEmpty)
            _empty()
          else
            for (final task in visible) ...[
              _taskCard(task),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }

  // -------------------------------------------------------------- header

  Widget _hero() {
    Widget stat(int value, String label) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          ),
          child: Column(children: [
            Text('$value',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
            const SizedBox(height: 2),
            Text(label.toUpperCase(),
                style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: Colors.white.withValues(alpha: 0.7))),
          ]),
        );

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: const Color(0xFF4E9E2F), borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned(
          top: -64,
          right: -64,
          child: Container(
            width: 200,
            height: 200,
            decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.1)),
          ),
        ),
        Positioned(
          bottom: -80,
          left: -40,
          child: Container(
            width: 200,
            height: 200,
            decoration: BoxDecoration(
                shape: BoxShape.circle, color: const Color(0xFF38B6FF).withValues(alpha: 0.25)),
          ),
        ),
        Row(children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
            ),
            child: const Icon(LucideIcons.clipboardCheck, size: 24, color: Colors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Wrap(
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                stat(_counts.open, 'Open'.tr),
                stat(_counts.inProgress, 'Doing'.tr),
                GestureDetector(
                  key: const Key('tasks-refresh'),
                  onTap: () => _load(quiet: true),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                    ),
                    child: const Icon(LucideIcons.refreshCw, size: 16, color: Colors.white),
                  ),
                ),
              ],
            ),
          ),
        ]),
      ]),
    );
  }

  // ------------------------------------------------------------- filters

  Widget _filters() {
    const keys = ['all', 'open', 'in_progress', 'done'];
    return SizedBox(
      height: 38,
      child: ListView(scrollDirection: Axis.horizontal, children: [
        for (final key in keys)
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: GestureDetector(
              onTap: () => setState(() => _filter = key),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
                decoration: BoxDecoration(
                  color: _filter == key ? PortalColors.ink : Colors.white,
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(color: _filter == key ? PortalColors.ink : PortalColors.line),
                ),
                child: Text(
                  (key == 'all' ? 'All' : _statusLabel(key)).tr.toUpperCase(),
                  style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                      color: _filter == key ? Colors.white : const Color(0xFF64748B)),
                ),
              ),
            ),
          ),
      ]),
    );
  }

  // ---------------------------------------------------------------- list

  Widget _empty() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFCBD5E1), style: BorderStyle.solid),
      ),
      child: Column(children: [
        Container(
          width: 56,
          height: 56,
          decoration:
              BoxDecoration(color: const Color(0x267ED957), borderRadius: BorderRadius.circular(16)),
          child: const Icon(LucideIcons.inbox, size: 26, color: Color(0xFF4E9E2F)),
        ),
        const SizedBox(height: 14),
        Text('No tasks'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF334155))),
        const SizedBox(height: 7),
        Text(
          'When the doctor delegates work to you, it will appear here.'.tr,
          textAlign: TextAlign.center,
          style: const TextStyle(
              fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8), height: 1.45),
        ),
      ]),
    );
  }

  Widget _taskCard(DoctorTask task) {
    final (sfg, sbg, sborder) = _statusChip(task.status);
    final (pfg, pbg, pborder) = _priorityChip(task.priority);
    final (actionIcon, actionLabel, actionColor) = _statusMeta(task.status);
    final overdue = task.isOverdue;
    final done = task.status == 'done';
    final busy = _busyId == task.id;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: Opacity(
        opacity: done ? 0.7 : 1,
        child: Row(children: [
          Container(width: 5, height: double.infinity, color: _priorityBar(task.priority)),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Wrap(spacing: 7, runSpacing: 6, children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
                    decoration: BoxDecoration(
                      color: sbg,
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(color: sborder),
                    ),
                    child: Text(_statusLabel(task.status).tr.toUpperCase(),
                        style: TextStyle(
                            fontSize: 8.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1,
                            color: sfg)),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: pbg,
                      borderRadius: BorderRadius.circular(5),
                      border: Border.all(color: pborder),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(LucideIcons.flag, size: 10, color: pfg),
                      const SizedBox(width: 3),
                      Text(task.priority.tr.toUpperCase(),
                          style:
                              TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: pfg)),
                    ]),
                  ),
                ]),
                const SizedBox(height: 8),
                Text(task.title,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w900,
                      height: 1.3,
                      color: done ? const Color(0xFF94A3B8) : const Color(0xFF1E293B),
                      decoration: done ? TextDecoration.lineThrough : TextDecoration.none,
                    )),
                if (task.description.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(task.description,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF64748B), height: 1.35)),
                ],
                if (task.dueDate != null) ...[
                  const SizedBox(height: 8),
                  Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(overdue ? LucideIcons.triangleAlert : LucideIcons.calendarClock,
                        size: 13, color: overdue ? const Color(0xFFEF4444) : const Color(0xFF94A3B8)),
                    const SizedBox(width: 5),
                    Text('${'Due'.tr} ${fmtDayMonth(task.dueDate)}',
                        style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: overdue ? const Color(0xFFEF4444) : const Color(0xFF94A3B8))),
                  ]),
                ],
              ]),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: GestureDetector(
              onTap: busy ? null : () => _advance(task),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
                decoration: BoxDecoration(
                  color: actionColor,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [BoxShadow(color: actionColor.withValues(alpha: 0.25), blurRadius: 10)],
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  busy
                      ? const SizedBox(
                          width: 13,
                          height: 13,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Icon(actionIcon, size: 13, color: Colors.white),
                  const SizedBox(width: 6),
                  Text(actionLabel.toUpperCase(),
                      style: const TextStyle(
                          fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: Colors.white)),
                ]),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}
