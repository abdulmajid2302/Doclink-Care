import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/clinic_schedule.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import 'widgets/week_schedule_editor.dart';
import '../../core/l10n/app_lang.dart';

/// Add or edit one clinic: name, address, fee, visit length, location and
/// weekly sessions (morning / evening / night per day, like the web).
///
/// [allClinics] is the doctor's full clinics array from the profile; it is
/// saved back whole with this clinic added or replaced, so other clinics and
/// soft-deleted records are kept exactly as they were.
class ClinicEditorScreen extends ConsumerStatefulWidget {
  const ClinicEditorScreen({super.key, required this.allClinics, this.clinicId});

  final List<Map<String, dynamic>> allClinics;

  /// The clinic being edited; null to add a new one.
  final String? clinicId;

  @override
  ConsumerState<ClinicEditorScreen> createState() => _ClinicEditorScreenState();
}

class _ClinicEditorScreenState extends ConsumerState<ClinicEditorScreen> {
  static const _durations = [10, 15, 20, 30];

  final _form = GlobalKey<FormState>();
  late final Map<String, dynamic> _original;
  late final TextEditingController _name;
  late final TextEditingController _city;
  late final TextEditingController _address;
  late final TextEditingController _fee;
  late int _duration;
  late WeekSchedule _week;
  Map<String, dynamic>? _coordinates;
  bool _locating = false;
  bool _saving = false;

  bool get _isNew => widget.clinicId == null;

  static String _s(Object? v) => v == null || v.toString() == 'null' ? '' : v.toString().trim();

  @override
  void initState() {
    super.initState();
    _original = widget.clinicId == null
        ? <String, dynamic>{}
        : Map<String, dynamic>.from(
            widget.allClinics.firstWhere((c) => _s(c['_id']) == widget.clinicId, orElse: () => const {}));
    _name = TextEditingController(text: _s(_original['clinicName']));
    _city = TextEditingController(text: _s(_original['city']));
    _address = TextEditingController(text: _s(_original['address']));
    final fee = num.tryParse(_s(_original['consultationFee']))?.toInt();
    _fee = TextEditingController(text: fee == null || fee == 0 ? '' : '$fee');
    _duration = (num.tryParse(_s(_original['visitDuration']))?.toInt() ?? 20).clamp(5, 60);
    _week = _isNew ? WeekSchedule.standard() : WeekSchedule.fromJson(_original['timings']);
    final coords = _original['coordinates'];
    _coordinates = coords is Map ? Map<String, dynamic>.from(coords) : null;
  }

  @override
  void dispose() {
    for (final c in [_name, _city, _address, _fee]) {
      c.dispose();
    }
    super.dispose();
  }

  bool get _hasLocation {
    final c = _coordinates?['coordinates'];
    return c is List && c.length == 2 && !(c[0] == 0 && c[1] == 0);
  }

  Future<void> _useCurrentLocation() async {
    setState(() => _locating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        if (mounted) portalToast(context, 'Turn on location services first.', error: true);
        return;
      }
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        if (mounted) portalToast(context, 'Location permission was not given.', error: true);
        return;
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 20)),
      );
      if (!mounted) return;
      setState(() => _coordinates = {
            'type': 'Point',
            'coordinates': [pos.longitude, pos.latitude],
          });
      portalToast(context, 'Clinic location set to where you are now.');
    } catch (_) {
      if (mounted) portalToast(context, 'Could not get your location. Try again outdoors or near a window.', error: true);
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _save() async {
    if (!(_form.currentState?.validate() ?? false)) return;
    final err = _week.validate();
    if (err != null) {
      portalToast(context, err, error: true);
      return;
    }
    final clinic = <String, dynamic>{
      ..._original,
      'clinicName': _name.text.trim(),
      'city': _city.text.trim(),
      'address': _address.text.trim(),
      'consultationFee': int.parse(_fee.text.trim()),
      'visitDuration': _duration,
      'timings': _week.toJson(),
      'coordinates': ?_coordinates,
    };
    final all = [
      for (final c in widget.allClinics)
        if (!_isNew && _s(c['_id']) == widget.clinicId) clinic else c,
      if (_isNew) clinic,
    ];
    setState(() => _saving = true);
    try {
      await ref.read(doctorRepositoryProvider).saveClinics(all);
      if (mounted) Navigator.pop(context, _isNew ? 'Clinic added.' : 'Clinic updated.');
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
      setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final weekly = _week.weeklySlots(_duration);
    return DoctorPage(
      title: _isNew ? 'Add clinic' : 'Edit clinic',
      caption: _isNew ? 'Patients can book it once saved' : _s(_original['clinicName']),
      backTo: '/doctor/clinics',
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          children: [
            const PortalLabel('Clinic'),
            TextFormField(
              key: const Key('cl-name'),
              controller: _name,
              maxLength: 100,
              textCapitalization: TextCapitalization.words,
              decoration: portalInput('e.g. City Care Clinic', label: 'Clinic name'.tr),
              validator: (v) => (v ?? '').trim().isEmpty ? 'Clinic name is required.' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              key: const Key('cl-city'),
              controller: _city,
              textCapitalization: TextCapitalization.words,
              decoration: portalInput('e.g. Karachi', label: 'City'.tr),
              validator: (v) => (v ?? '').trim().isEmpty ? 'City is required.' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              key: const Key('cl-address'),
              controller: _address,
              maxLines: 2,
              textCapitalization: TextCapitalization.sentences,
              decoration: portalInput('Street, area, landmark', label: 'Address'.tr),
              validator: (v) => (v ?? '').trim().isEmpty ? 'Address is required.' : null,
            ),
            const SizedBox(height: 10),
            PortalCard(
              padding: const EdgeInsets.all(12),
              child: Row(children: [
                Icon(_hasLocation ? LucideIcons.mapPinCheck : LucideIcons.mapPin,
                    size: 18, color: _hasLocation ? PortalColors.emerald : PortalColors.muted),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _hasLocation
                        ? 'Map location set — patients nearby can find this clinic.'
                        : 'No map location yet. Stand in the clinic and tap the button to set it.',
                    style: const TextStyle(fontSize: 12, color: PortalColors.body),
                  ),
                ),
                const SizedBox(width: 8),
                _locating
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                    : TextButton(
                        onPressed: _useCurrentLocation,
                        child: Text(_hasLocation ? 'Update' : 'Use my location',
                            style: const TextStyle(fontWeight: FontWeight.w900)),
                      ),
              ]),
            ),
            const SizedBox(height: 18),
            const PortalLabel('Fee and visit length'),
            TextFormField(
              key: const Key('cl-fee'),
              controller: _fee,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
              decoration: portalInput('Minimum 500', label: 'Consultation fee (Rs.)'.tr),
              validator: (v) {
                final n = int.tryParse((v ?? '').trim());
                if (n == null) return 'Fee is required.';
                return n < 500 ? 'The minimum fee is Rs. 500.' : null;
              },
            ),
            const SizedBox(height: 12),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final d in {..._durations, _duration}.toList()..sort())
                ChoiceChip(
                  label: Text('$d min'),
                  selected: _duration == d,
                  showCheckmark: false,
                  selectedColor: PortalColors.ink,
                  labelStyle: TextStyle(fontWeight: FontWeight.w800, color: _duration == d ? Colors.white : PortalColors.body),
                  onSelected: (_) => setState(() => _duration = d),
                ),
            ]),
            const SizedBox(height: 6),
            Text('Time per patient. Slots are made from your sessions ÷ visit length — {n} slots a week.'.trf({'n': weekly}),
                style: const TextStyle(fontSize: 11.5, color: PortalColors.muted)),
            const SizedBox(height: 20),
            const PortalLabel('Weekly sessions'),
            WeekScheduleEditor(week: _week, visitMinutes: _duration, onChanged: () => setState(() {})),
            const SizedBox(height: 18),
            SizedBox(
              height: 52,
              child: FilledButton(
                key: const Key('cl-save'),
                style: FilledButton.styleFrom(
                  backgroundColor: PortalColors.ink,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : Text(_isNew ? 'Add clinic' : 'Save changes'.tr, style: const TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
