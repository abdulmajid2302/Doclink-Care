import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../shared/widgets/portal_ui.dart';
import '../data/clinic_schedule.dart';
import '../../../core/l10n/app_lang.dart';

/// Weekly clinic sessions: each day on/off with morning, evening and night
/// sessions (same model as the web's TimingsSection). Edits [week] in place
/// and calls [onChanged].
class WeekScheduleEditor extends StatefulWidget {
  const WeekScheduleEditor({super.key, required this.week, required this.visitMinutes, required this.onChanged});

  final WeekSchedule week;
  final int visitMinutes;
  final VoidCallback onChanged;

  @override
  State<WeekScheduleEditor> createState() => _WeekScheduleEditorState();
}

class _WeekScheduleEditorState extends State<WeekScheduleEditor> {
  static const _blockLabels = {
    'morning': ('Morning', LucideIcons.sun),
    'evening': ('Evening', LucideIcons.sunset),
    'night': ('Night', LucideIcons.moon),
  };

  String _expanded = '';

  void _changed() {
    setState(() {});
    widget.onChanged();
  }

  Future<void> _pickTime(TimeBlock block, bool start) async {
    final current = minutesOf(start ? block.start : block.end) ?? (start ? 9 * 60 : 12 * 60);
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: current ~/ 60, minute: current % 60),
      helpText: start ? 'Session starts' : 'Session ends',
    );
    if (picked == null) return;
    final v = hhmm(picked.hour * 60 + picked.minute);
    if (start) {
      block.start = v;
    } else {
      block.end = v;
    }
    _changed();
  }

  void _copyToWeekdays(String from) {
    for (final d in kWeekDays.take(6)) {
      if (d != from) widget.week.days[d] = widget.week.days[from]!.copy();
    }
    _changed();
    portalToast(context, 'Copied to Monday–Saturday.');
  }

  @override
  Widget build(BuildContext context) {
    return Column(children: [for (final day in kWeekDays) _dayCard(day)]);
  }

  Widget _dayCard(String day) {
    final d = widget.week.days[day]!;
    final open = d.isOpen;
    final expanded = _expanded == day;
    final error = open ? d.validate() : null;
    final label = '${day[0].toUpperCase()}${day.substring(1)}';
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: PortalCard(
        borderColor: error != null ? PortalColors.red.withValues(alpha: 0.4) : null,
        padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Expanded(
                child: InkWell(
                  onTap: open ? () => setState(() => _expanded = expanded ? '' : day) : null,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(label.tr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        Text(
                          open ? '${d.summary()} · ${d.slotCount(widget.visitMinutes)} slots' : 'Closed',
                          style: TextStyle(fontSize: 12, color: open ? PortalColors.body : PortalColors.muted),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              if (open)
                IconButton(
                  tooltip: expanded ? 'Hide $label sessions' : 'Edit $label sessions',
                  onPressed: () => setState(() => _expanded = expanded ? '' : day),
                  icon: Icon(expanded ? LucideIcons.chevronUp : LucideIcons.pencil, size: 16, color: PortalColors.body),
                ),
              Switch(
                key: Key('day-$day'),
                value: open,
                activeTrackColor: PortalColors.emerald,
                onChanged: (on) {
                  if (on) {
                    d.open();
                    _expanded = day;
                  } else {
                    d.close();
                    if (_expanded == day) _expanded = '';
                  }
                  _changed();
                },
              ),
            ]),
            if (error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Text(error, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.red)),
              ),
            if (open && expanded) ...[
              for (final key in kBlockKeys) _blockRow(d, key),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => _copyToWeekdays(day),
                  icon: const Icon(LucideIcons.copy, size: 14),
                  label: Text('Copy to Monday–Saturday'.tr, style: TextStyle(fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _blockRow(DaySchedule d, String key) {
    final b = d.blocks[key]!;
    final (label, icon) = _blockLabels[key]!;
    Widget timeButton(bool start) => OutlinedButton(
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            minimumSize: const Size(0, 36),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
          ),
          onPressed: b.enabled ? () => _pickTime(b, start) : null,
          child: Text(
            (start ? b.start : b.end).isEmpty ? '--:--' : clock12(start ? b.start : b.end),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
          ),
        );
    return Padding(
      padding: const EdgeInsets.only(right: 8, bottom: 6),
      child: Row(children: [
        SizedBox(
          width: 28,
          child: Checkbox(
            key: Key('block-$key'),
            value: b.enabled,
            onChanged: (on) {
              d.toggleBlock(key, on ?? false);
              _changed();
            },
          ),
        ),
        const SizedBox(width: 6),
        Icon(icon, size: 15, color: b.enabled ? PortalColors.amber : PortalColors.muted),
        const SizedBox(width: 6),
        Expanded(
          child: Text(label.tr,
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: b.enabled ? PortalColors.ink : PortalColors.muted)),
        ),
        timeButton(true),
        const Padding(padding: EdgeInsets.symmetric(horizontal: 4), child: Text('–')),
        timeButton(false),
      ]),
    );
  }
}
