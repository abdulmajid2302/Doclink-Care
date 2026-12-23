import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/utils/app_dates.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';

/// Smart Task Delegation — the doctor creates follow-up work for
/// themselves or hands it to a clinic assistant, and tracks it to done.
class DoctorTasksScreen extends ConsumerStatefulWidget {
  const DoctorTasksScreen({super.key});

  @override
  ConsumerState<DoctorTasksScreen> createState() => _DoctorTasksScreenState();
}

class _DoctorTasksScreenState extends ConsumerState<DoctorTasksScreen> {
  static const _green = Color(0xFF4E9E2F);

  List<DoctorTask> _tasks = const [];
  TaskCounts _counts = const TaskCounts(open: 0, inProgress: 0, done: 0, total: 0);
  List<ClinicAssistant> _assistants = const [];
  bool _loading = true;
  bool _refreshing = false;
  String _statusFilter = 'all';
  String _assigneeFilter = 'all';

  bool _showForm = false;
  bool _saving = false;
  String? _busyId;
  String? _confirmDeleteId;

  final _title = TextEditingController();
  final _details = TextEditingController();
  String _assignedTo = '';
  String _priority = 'normal';
  DateTime? _dueDate = DateTime.now();

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
    _loadAssistants();
  }

  @override
  void dispose() {
    _title.dispose();
    _details.dispose();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    if (quiet) {
      setState(() => _refreshing = true);
    } else {
      setState(() => _loading = true);
    }
    try {
      final (tasks, counts) = await _repo.fetchTasks();
      if (!mounted) return;
      setState(() {
        _tasks = tasks;
        _counts = counts;
        _loading = false;
        _refreshing = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _refreshing = false;
      });
      portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadAssistants() async {
    try {
      final (list, _) = await _repo.fetchAssistants();
      if (!mounted) return;
      setState(() => _assistants = list);
    } catch (_) {
      // The form simply shows "no assistants yet".
    }
  }

  Future<void> _submit() async {
    final title = _title.text.trim();
    if (title.isEmpty) {
      portalToast(context, 'Give the task a title.'.tr, error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final message = await _repo.createTask(
        title: title,
        description: _details.text,
        assignedTo: _assignedTo.isEmpty ? null : _assignedTo,
        priority: _priority,
        dueDate: _dueDate == null ? null : isoDate(_dueDate!),
      );
      if (!mounted) return;
      portalToast(context, message);
      setState(() {
        _title.clear();
        _details.clear();
        _assignedTo = '';
        _priority = 'normal';
        _dueDate = DateTime.now();
        _showForm = false;
        _saving = false;
      });
      await _load(quiet: true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _advance(DoctorTask task) async {
    const next = {'open': 'in_progress', 'in_progress': 'done', 'done': 'open'};
    setState(() => _busyId = task.id);
    try {
      await _repo.updateTaskStatus(task.id, next[task.status] ?? 'open');
      await _load(quiet: true);
    } catch (e) {
      if (mounted) portalToast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  Future<void> _remove(DoctorTask task) async {
    if (_confirmDeleteId != task.id) {
      setState(() => _confirmDeleteId = task.id);
      return;
    }
    setState(() => _busyId = task.id);
    try {
      final message = await _repo.deleteTask(task.id);
      if (!mounted) return;
      portalToast(context, message);
      setState(() => _confirmDeleteId = null);
      await _load(quiet: true);
    } catch (e) {
      if (mounted) portalToast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  List<DoctorTask> get _visible => _tasks.where((task) {
        if (_statusFilter != 'all' && task.status != _statusFilter) return false;
        if (_assigneeFilter == 'mine' && task.isDelegated) return false;
        if (_assigneeFilter == 'delegated' && !task.isDelegated) return false;
        return true;
      }).toList();

  int get _delegatedCount => _tasks.where((t) => t.isDelegated && t.status != 'done').length;

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Tasks & Delegation'.tr,
      caption: 'Hand off the follow-up work — track it to done'.tr,
      backTo: '/doctor/more',
      body: RefreshIndicator(
        onRefresh: () => _load(quiet: true),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            _hero(),
            if (_showForm) ...[const SizedBox(height: 14), _form()],
            const SizedBox(height: 14),
            _filters(),
            const SizedBox(height: 14),
            _list(),
          ],
        ),
      ),
    );
  }

  // ------------------------------------------------------------- header

  Widget _hero() {
    Widget stat(int value, String label) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          ),
          child: Column(children: [
            Text('$value',
                style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
            const SizedBox(height: 2),
            Text(label.toUpperCase(),
                style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: Colors.white.withValues(alpha: 0.75))),
          ]),
        );

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: _green,
        borderRadius: BorderRadius.circular(20),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned(
          top: -60,
          right: -50,
          child: Container(
            width: 150,
            height: 150,
            decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.1)),
          ),
        ),
        Positioned(
          bottom: -70,
          left: -30,
          child: Container(
            width: 150,
            height: 150,
            decoration: BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF38B6FF).withValues(alpha: 0.25)),
          ),
        ),
        Row(children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
            ),
            child: const Icon(LucideIcons.clipboardCheck, size: 22, color: Colors.white),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Wrap(
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                stat(_counts.open, 'Open'.tr),
                stat(_delegatedCount, 'Delegated'.tr),
                GestureDetector(
                  key: const Key('tasks-refresh'),
                  onTap: _refreshing ? null : () => _load(quiet: true),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                    ),
                    child: Icon(LucideIcons.refreshCw, size: 16, color: Colors.white),
                  ),
                ),
                GestureDetector(
                  key: const Key('tasks-new-toggle'),
                  onTap: () => setState(() => _showForm = !_showForm),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(color: Colors.black.withValues(alpha: 0.12), blurRadius: 10, offset: const Offset(0, 4)),
                      ],
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(_showForm ? LucideIcons.x : LucideIcons.plus, size: 15, color: _green),
                      const SizedBox(width: 6),
                      Text(
                        (_showForm ? 'Close' : 'New task').tr,
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _green, letterSpacing: 0.6),
                      ),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        ]),
      ]),
    );
  }

  // --------------------------------------------------------------- form

  Widget _form() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('NEW TASK'.tr.toUpperCase(),
            style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.2, color: Color(0xFF94A3B8))),
        const SizedBox(height: 12),
        TextField(
          key: const Key('task-title'),
          controller: _title,
          maxLength: 200,
          textCapitalization: TextCapitalization.sentences,
          decoration: portalInput('e.g. Call patient about lab results'.tr, label: 'Title *'.tr),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _details,
          minLines: 2,
          maxLines: 4,
          maxLength: 1000,
          textCapitalization: TextCapitalization.sentences,
          decoration: portalInput('What exactly needs to be done?'.tr, label: 'Details (optional)'.tr),
        ),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: _assigneeDropdown()),
          const SizedBox(width: 10),
          Expanded(child: _priorityDropdown()),
        ]),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: _dueField()),
          const SizedBox(width: 10),
          Expanded(child: _statusField()),
        ]),
        const SizedBox(height: 14),
        Row(mainAxisAlignment: MainAxisAlignment.end, children: [
          TextButton(
            onPressed: _saving ? null : () => setState(() => _showForm = false),
            child: Text('Cancel'.tr,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF64748B))),
          ),
          const SizedBox(width: 8),
          SizedBox(
            height: 42,
            child: FilledButton(
              key: const Key('task-create'),
              style: FilledButton.styleFrom(
                backgroundColor: _green,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                padding: const EdgeInsets.symmetric(horizontal: 18),
              ),
              onPressed: _saving ? null : _submit,
              child: _saving
                  ? const SizedBox(width: 15, height: 15, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(LucideIcons.plus, size: 14, color: Colors.white),
                      const SizedBox(width: 6),
                      Text('Create task'.tr,
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.6)),
                    ]),
            ),
          ),
        ]),
      ]),
    );
  }

  Widget _assigneeDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _assignedTo,
      isExpanded: true,
      decoration: portalInput('Assign to'.tr),
      items: [
        const DropdownMenuItem(value: '', child: Text('Me (doctor)', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700))),
        for (final a in _assistants)
          DropdownMenuItem(
            value: a.id,
            child: Text(
              a.isActive ? a.name : '${a.name} (${'inactive'.tr})',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
            ),
          ),
      ],
      onChanged: (v) => setState(() => _assignedTo = v ?? ''),
    );
  }

  Widget _priorityDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _priority,
      decoration: portalInput('Priority'.tr),
      items: [
        for (final (value, label) in [('high', 'High'), ('normal', 'Normal'), ('low', 'Low')])
          DropdownMenuItem(
            value: value,
            child: Text(label.tr, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
          ),
      ],
      onChanged: (v) => setState(() => _priority = v ?? 'normal'),
    );
  }

  Widget _dueField() {
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () async {
        final picked = await showDatePicker(
          context: context,
          initialDate: _dueDate ?? DateTime.now(),
          firstDate: DateTime(2020),
          lastDate: DateTime(2100),
        );
        if (picked != null) setState(() => _dueDate = picked);
      },
      child: InputDecorator(
        decoration: InputDecoration(
          labelText: 'Due date'.tr,
          labelStyle: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
          hintText: _dueDate == null ? 'None'.tr : null,
          hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
          filled: true,
          fillColor: Colors.white,
          isDense: true,
          suffixIcon: _dueDate == null
              ? const Icon(LucideIcons.calendar, size: 16, color: Color(0xFF94A3B8))
              : IconButton(
                  tooltip: 'Clear'.tr,
                  icon: const Icon(LucideIcons.x, size: 15, color: Color(0xFF94A3B8)),
                  onPressed: () => setState(() => _dueDate = null),
                ),
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
        ),
        child: Text(
          _dueDate == null ? '—' : fmtDayMonth(_dueDate),
          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
        ),
      ),
    );
  }

  Widget _statusField() {
    return InputDecorator(
      decoration: InputDecoration(
        labelText: 'Status'.tr,
        labelStyle: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: Text('Open'.tr,
          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
    );
  }

  // ------------------------------------------------------------- filters

  Widget _chip(String label, {IconData? icon, required bool active, required VoidCallback onTap, Color? activeColor}) {
    final color = activeColor ?? PortalColors.ink;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 9),
        decoration: BoxDecoration(
          color: active ? color : Colors.white,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: active ? color : const Color(0xFFE2E8F0)),
          boxShadow: active ? [BoxShadow(color: color.withValues(alpha: 0.25), blurRadius: 8)] : null,
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: active ? Colors.white : const Color(0xFF64748B)),
            const SizedBox(width: 5),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.8,
              color: active ? Colors.white : const Color(0xFF64748B),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _filters() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      SizedBox(
        height: 38,
        child: ListView(scrollDirection: Axis.horizontal, children: [
          for (final (key, label) in [
            ('all', 'All'),
            ('open', 'Open'),
            ('in_progress', 'In Progress'),
            ('done', 'Done'),
          ])
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: _chip(
                label.tr,
                active: _statusFilter == key,
                onTap: () => setState(() => _statusFilter = key),
              ),
            ),
        ]),
      ),
      const SizedBox(height: 8),
      SizedBox(
        height: 38,
        child: ListView(scrollDirection: Axis.horizontal, children: [
          for (final (key, label, icon) in [
            ('all', 'Everyone', null),
            ('mine', 'Mine', LucideIcons.user),
            ('delegated', 'Delegated', LucideIcons.users),
          ])
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: _chip(
                label.tr,
                icon: icon,
                active: _assigneeFilter == key,
                activeColor: const Color(0xFF38B6FF),
                onTap: () => setState(() => _assigneeFilter = key),
              ),
            ),
        ]),
      ),
    ]);
  }

  // --------------------------------------------------------------- list

  Widget _list() {
    if (_loading) {
      return Column(children: [
        for (var i = 0; i < 3; i++) ...[
          Container(
            height: 130,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: PortalColors.line),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ]);
    }
    final visible = _visible;
    if (visible.isEmpty) return _empty();
    return Column(children: [for (final task in visible) ...[_card(task), const SizedBox(height: 12)]]);
  }

  Widget _empty() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(children: [
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(color: _green.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(16)),
          child: Icon(LucideIcons.clipboardCheck, size: 26, color: _green),
        ),
        const SizedBox(height: 14),
        Text('No tasks here'.tr.toUpperCase(),
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF334155))),
        const SizedBox(height: 7),
        Text(
          'Create a follow-up task and delegate it to your clinic assistant — it will show up on their board instantly.'.tr,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8), height: 1.45),
        ),
        const SizedBox(height: 18),
        SizedBox(
          height: 44,
          child: FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: _green,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              padding: const EdgeInsets.symmetric(horizontal: 22),
            ),
            onPressed: () => setState(() => _showForm = true),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              const Icon(LucideIcons.plus, size: 15, color: Colors.white),
              const SizedBox(width: 7),
              Text('New task'.tr,
                  style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.7)),
            ]),
          ),
        ),
      ]),
    );
  }

  (Color fg, Color bg, Color border) _statusColors(String status) => switch (status) {
        'in_progress' => (const Color(0xFF1A8FD4), const Color(0x1A38B6FF), const Color(0x3338B6FF)),
        'done' => (const Color(0xFF4E9E2F), const Color(0x267ED957), const Color(0x4D7ED957)),
        _ => (const Color(0xFF64748B), const Color(0xFFF1F5F9), const Color(0xFFE2E8F0)),
      };

  (Color fg, Color bg, Color border) _priorityColors(String priority) => switch (priority) {
        'high' => (const Color(0xFFEF4444), const Color(0xFFFEF2F2), const Color(0xFFFECACA)),
        'low' => (const Color(0xFF94A3B8), const Color(0xFFF8FAFC), const Color(0xFFE2E8F0)),
        _ => (const Color(0xFF1A8FD4), const Color(0x1A38B6FF), const Color(0x3338B6FF)),
      };

  Widget _tag(String label, {IconData? icon, required Color fg, required Color bg, required Color border}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: border),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[Icon(icon, size: 10, color: fg), const SizedBox(width: 3)],
        Text(label,
            style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.6, color: fg)),
      ]),
    );
  }

  Widget _card(DoctorTask task) {
    final status = switch (task.status) {
      'in_progress' => 'In Progress',
      'done' => 'Done',
      _ => 'Open',
    };
    final priority = switch (task.priority) {
      'high' => 'High',
      'low' => 'Low',
      _ => 'Normal',
    };
    final (sfg, sbg, sborder) = _statusColors(task.status);
    final (pfg, pbg, pborder) = _priorityColors(task.priority);
    final bar = _priorityColors(task.priority).$3;
    final busy = _busyId == task.id;
    final confirming = _confirmDeleteId == task.id;

    final actions = Row(mainAxisSize: MainAxisSize.min, children: [
      SizedBox(
        height: 40,
        child: FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFF38B6FF),
            disabledBackgroundColor: const Color(0xFF38B6FF).withValues(alpha: 0.5),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            padding: const EdgeInsets.symmetric(horizontal: 14),
          ),
          onPressed: busy ? null : () => _advance(task),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(
              switch (task.status) {
                'in_progress' => LucideIcons.checkCircle2,
                'done' => LucideIcons.rotateCcw,
                _ => LucideIcons.play,
              },
              size: 13,
              color: Colors.white,
            ),
            const SizedBox(width: 6),
            Text(
              (switch (task.status) {
                'in_progress' => 'Mark done',
                'done' => 'Reopen',
                _ => 'Start',
              })
                  .tr,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white),
            ),
          ]),
        ),
      ),
      const SizedBox(width: 8),
      GestureDetector(
        key: Key('task-delete-${task.id}'),
        onTap: busy ? null : () => _remove(task),
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: confirming ? PortalColors.red : Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: confirming ? PortalColors.red : const Color(0xFFE2E8F0)),
          ),
          child: Icon(LucideIcons.trash2, size: 14, color: confirming ? Colors.white : const Color(0xFF94A3B8)),
        ),
      ),
    ]);

    final content = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Wrap(spacing: 6, runSpacing: 6, children: [
        _tag(status.tr, fg: sfg, bg: sbg, border: sborder),
        _tag(priority.tr, icon: LucideIcons.flag, fg: pfg, bg: pbg, border: pborder),
        if (task.isDelegated)
          _tag(
            '${'To'.tr}: ${task.assignedToName.isEmpty ? 'assistant'.tr : task.assignedToName}',
            icon: LucideIcons.users,
            fg: const Color(0xFF7C3AED),
            bg: const Color(0xFFF5F3FF),
            border: const Color(0xFFDDD6FE),
          )
        else
          _tag('Me'.tr, icon: LucideIcons.user, fg: const Color(0xFF94A3B8), bg: const Color(0xFFF8FAFC), border: const Color(0xFFE2E8F0)),
      ]),
      const SizedBox(height: 7),
      Text(
        task.title,
        style: TextStyle(
          fontSize: 13.5,
          fontWeight: FontWeight.w900,
          height: 1.3,
          color: task.status == 'done' ? const Color(0xFF94A3B8) : const Color(0xFF1E293B),
          decoration: task.status == 'done' ? TextDecoration.lineThrough : null,
        ),
      ),
      if (task.description.isNotEmpty) ...[
        const SizedBox(height: 4),
        Text(task.description,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF64748B), height: 1.35)),
      ],
      const SizedBox(height: 8),
      Wrap(spacing: 14, runSpacing: 4, children: [
        if (task.dueDate != null)
          Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(task.isOverdue ? LucideIcons.triangleAlert : LucideIcons.calendarClock,
                size: 13, color: task.isOverdue ? PortalColors.red : const Color(0xFF94A3B8)),
            const SizedBox(width: 4),
            Text(
              '${'Due'.tr} ${fmtDayMonth(task.dueDate)}',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: task.isOverdue ? PortalColors.red : const Color(0xFF94A3B8),
              ),
            ),
          ]),
        if (task.completedAt != null)
          Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(LucideIcons.checkCircle2, size: 13, color: Color(0xFF4E9E2F)),
            const SizedBox(width: 4),
            Text(fmtDayMonth(task.completedAt),
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF4E9E2F))),
          ]),
      ]),
    ]);

    // The border must keep the 4px priority bar on the left only.
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border(left: BorderSide(color: bar, width: 4)),
        ),
        padding: const EdgeInsets.all(14),
        child: Opacity(
          opacity: task.status == 'done' ? 0.7 : 1,
          child: LayoutBuilder(builder: (context, constraints) {
            if (constraints.maxWidth >= 560) {
              return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(child: content),
                const SizedBox(width: 12),
                actions,
              ]);
            }
            return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              content,
              const SizedBox(height: 12),
              actions,
            ]);
          }),
        ),
      ),
    );
  }
}
