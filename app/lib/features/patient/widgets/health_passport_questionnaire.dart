import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../shared/widgets/health_guardian.dart';
import '../data/patient_repository.dart';
import 'health_passport_card.dart';

/// Health Passport — the friendly sign-in questionnaire, as a page.
///
/// Flutter twin of `frontend/src/components/patient/PatientBasicsPage.jsx`:
/// reached from the passport, the profile or the home banner as a view of
/// its own, with the app shell (sidebar and bottom tabs) still in place —
/// never as a floating dialog. Proper order gender -> age -> height ->
/// weight -> optional blood group -> illnesses -> allergies -> daily
/// medicines -> review. Every step saves to the patient record as soon as
/// it is confirmed (autosave), a live passport card stamps each answer in,
/// and finishing flips the document to VALID.
class HealthPassportQuestionnaire extends ConsumerStatefulWidget {
  const HealthPassportQuestionnaire({
    super.key,
    this.initial,
    required this.onClose,
    required this.onFinished,
  });

  /// The patient account (profile) used to prefill the questions.
  final Map<String, dynamic>? initial;

  /// Leave the questionnaire without finishing it — the dashboard puts the
  /// passport back on screen.
  final VoidCallback onClose;

  /// The passport is complete — the dashboard refreshes the record and
  /// puts the passport back on screen.
  final VoidCallback onFinished;

  @override
  ConsumerState<HealthPassportQuestionnaire> createState() =>
      _HealthPassportQuestionnaireState();
}

const _totalSteps = 9;

const _genders = ['male', 'female', 'other'];
const _bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const _conditionOptions = [
  'None',
  'Diabetes',
  'Blood pressure',
  'Asthma',
  'Heart problem',
  'Thyroid',
  'Kidney problem',
  'Migraine',
  'Joint pain',
  'Stomach / Ulcer',
  'Hepatitis',
  'Other',
];
const _allergyOptions = ['None', 'Food', 'Medicine', 'Dust', 'Other'];
const _medicineOptions = [
  'None',
  'Diabetes',
  'Blood pressure',
  'Thyroid',
  'Heart',
  'Asthma',
  'Other',
];

class _HealthPassportQuestionnaireState
    extends ConsumerState<HealthPassportQuestionnaire> {
  int _step = 1;
  String _gender = '';
  String _age = '';
  String _feet = '';
  String _inches = '';
  String _weight = '';
  String _blood = '';
  List<String> _conditions = [];
  List<String> _allergies = [];
  List<String> _medicines = [];
  bool _saving = false;
  bool _celebrated = false;
  String? _inlineError;
  final _customConditionCtrl = TextEditingController();
  final _customAllergyCtrl = TextEditingController();
  final _customMedicineCtrl = TextEditingController();
  late final TextEditingController _ageCtrl;
  late final TextEditingController _feetCtrl;
  late final TextEditingController _inchesCtrl;
  late final TextEditingController _weightCtrl;

  @override
  void dispose() {
    _customConditionCtrl.dispose();
    _customAllergyCtrl.dispose();
    _customMedicineCtrl.dispose();
    _ageCtrl.dispose();
    _feetCtrl.dispose();
    _inchesCtrl.dispose();
    _weightCtrl.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    final i = widget.initial;
    if (i != null) {
      final g = i['gender']?.toString() ?? '';
      if (_genders.contains(g)) _gender = g;
      _blood = _bloodGroups.contains(i['bloodGroup']?.toString() ?? '')
          ? i['bloodGroup'].toString()
          : '';
      _weight = _asWeight(i['weightKg']);
      _age = _asAge(i);
      _feet = _asFeet(i['heightCm']);
      _inches = _asInches(i['heightCm']);
      _conditions = _asList(i['medicalConditions']);
      _allergies = _asList(i['allergies']);
      _medicines = _asList(i['currentMedicines']);
    }
    _ageCtrl = TextEditingController(text: _age);
    _feetCtrl = TextEditingController(text: _feet);
    _inchesCtrl = TextEditingController(text: _inches);
    _weightCtrl = TextEditingController(text: _weight);
  }

  void _syncCtrl(TextEditingController c, String v) {
    if (c.text != v) {
      c.value = TextEditingValue(
        text: v,
        selection: TextSelection.collapsed(offset: v.length),
      );
    }
  }

  static String _asWeight(Object? v) {
    final n = v is num ? v.toDouble() : double.tryParse(v?.toString() ?? '');
    if (n == null) return '';
    return n == n.roundToDouble() ? n.round().toString() : n.toString();
  }

  static String _asAge(Map<String, dynamic> i) {
    final age = i['age'];
    if (age is num && age > 0) return age.round().toString();
    final dob = i['dateOfBirth']?.toString();
    if (dob == null || dob.isEmpty) return '';
    final parsed = DateTime.tryParse(dob);
    if (parsed == null) return '';
    final now = DateTime.now();
    var years = now.year - parsed.year;
    if (now.month < parsed.month ||
        (now.month == parsed.month && now.day < parsed.day)) {
      years--;
    }
    return years > 0 ? years.toString() : '';
  }

  static String _asFeet(Object? cm) {
    final n = cm is num ? cm.toDouble() : double.tryParse(cm?.toString() ?? '');
    if (n == null || n <= 0) return '';
    final total = (n / 2.54).round();
    return (total ~/ 12).toString();
  }

  static String _asInches(Object? cm) {
    final n = cm is num ? cm.toDouble() : double.tryParse(cm?.toString() ?? '');
    if (n == null || n <= 0) return '';
    final total = (n / 2.54).round();
    return (total % 12).toString();
  }

  static List<String> _asList(Object? v) => v is List
      ? v.map((e) => e.toString()).where((s) => s.isNotEmpty).toList()
      : <String>[];

  double? get _heightCm {
    if (_feet.isEmpty && _inches.isEmpty) return null;
    final f = double.tryParse(_feet) ?? 0;
    final i = double.tryParse(_inches) ?? 0;
    final total = f * 12 + i;
    return total > 0 ? (total * 2.54).roundToDouble() : null;
  }

  String get _stepOf => 'Question {x} of {y}'.trf({'x': _step, 'y': _totalSteps});
  String get _subtitle =>
      '{x} quick questions. Your doctor sees this before every visit. Not sure? A guess is fine.'
          .trf({'x': _totalSteps - 1});

  // ------------------------------------------------------------- validation

  bool _validate() {
    String? error;
    if (_step == 1 && _gender.isEmpty) {
      error = 'Please choose one option'.tr;
    } else if (_step == 2) {
      final a = double.tryParse(_age);
      if (a == null || a < 1 || a > 120) {
        error = 'Please enter your age — a guess is fine'.tr;
      }
    } else if (_step == 3) {
      final f = double.tryParse(_feet) ?? -1;
      final inc = _inches.isEmpty ? 0 : (double.tryParse(_inches) ?? -1);
      if (f < 0 || f > 8 || inc < 0 || inc > 11 || (f == 0 && inc == 0)) {
        error = 'Please enter your height'.tr;
      }
    } else if (_step == 4) {
      final w = double.tryParse(_weight);
      if (w == null || w < 1 || w > 400) {
        error = 'Please enter your weight'.tr;
      }
    } else if (_step == 6 && _conditions.isEmpty) {
      error = 'Please choose one option (or None)'.tr;
    } else if (_step == 7 && _allergies.isEmpty) {
      error = 'Please choose one option (or None)'.tr;
    } else if (_step == 8 && _medicines.isEmpty) {
      error = 'Please choose one option (or None)'.tr;
    }
    if (error != null) {
      setState(() => _inlineError = error);
      Fluttertoast.showToast(msg: error);
      return false;
    }
    if (_inlineError != null) setState(() => _inlineError = null);
    return true;
  }

  // ----------------------------------------------------------------- saving

  Map<String, Object> _partialPayload() {
    final age = int.tryParse(_age);
    final h = _heightCm;
    final w = double.tryParse(_weight);
    final out = <String, Object>{
      if (_gender.isNotEmpty) 'gender': _gender,
      if (_blood.isNotEmpty) 'bloodGroup': _blood,
      if (_conditions.isNotEmpty) 'medicalConditions': _conditions,
      if (_allergies.isNotEmpty) 'allergies': _allergies,
      if (_medicines.isNotEmpty) 'currentMedicines': _medicines,
    };
    if (age != null) out['age'] = age;
    if (h != null) out['heightCm'] = h;
    if (w != null && w >= 1) out['weightKg'] = w;
    return out;
  }

  String _errText(Object e) {
    final msg = e is ApiException ? e.message : e.toString();
    return msg.trim().isEmpty
        ? 'Could not save. Please try again.'.tr
        : msg;
  }

  Future<void> _putBasics(Map<String, Object> body) =>
      ref.read(patientRepositoryProvider).saveBasics(body);

  Future<void> _next() async {
    if (_saving) return;
    if (!_validate()) return;
    if (_step == _totalSteps) {
      await _save();
      return;
    }
    setState(() => _saving = true);
    try {
      await _putBasics(_partialPayload());
      if (mounted) {
        setState(() {
          _step++;
          _saving = false;
          _inlineError = null;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _saving = false);
      Fluttertoast.showToast(msg: _errText(e));
    }
  }

  Future<void> _save() async {
    if (_saving) return;
    setState(() => _saving = true);
    try {
      await _putBasics({
        ..._partialPayload(),
        // '' clears — "I don't know" must not leave a stale blood group.
        'bloodGroup': _blood,
        'basicsCompleted': true,
      });
      if (mounted) {
        HapticFeedback.mediumImpact();
        setState(() => _celebrated = true);
      }
      Fluttertoast.showToast(msg: 'Saved! Your health record is ready.'.tr);
    } catch (e) {
      Fluttertoast.showToast(msg: _errText(e));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  String get _encouragement {
    if (_step == 1) return 'Takes ~20 seconds'.tr;
    if (_step <= 3) return 'Great start!'.tr;
    if (_step <= 5) return 'Halfway there!'.tr;
    if (_step <= 8) return 'Almost done!'.tr;
    return 'Ready to seal!'.tr;
  }

  // ------------------------------------------------------------------ chips

  /// "None" is exclusive in every chip list.
  void _toggle(List<String> list, String id, void Function(List<String>) set) {
    setState(() {
      if (id == 'None') {
        set(list.contains('None') ? <String>[] : <String>['None']);
        return;
      }
      final withoutNone = list.where((c) => c != 'None').toList();
      set(withoutNone.contains(id)
          ? withoutNone.where((c) => c != id).toList()
          : [...withoutNone, id]);
    });
  }

  List<HealthPassportRow> get _passportRows {
    String? join(List<String> list) =>
        list.isEmpty ? null : list.map((c) => c.tr).join(', ');
    final genderLabel = _gender.isEmpty
        ? null
        : (_gender == 'male'
            ? 'Male'
            : _gender == 'female' ? 'Female' : 'Other').tr;
    final h = _heightCm;
    return [
      HealthPassportRow(label: 'Gender'.tr, value: genderLabel),
      HealthPassportRow(
          label: 'Age'.tr,
          value: _age.isEmpty ? null : '$_age ${'years'.tr}'),
      HealthPassportRow(
          label: 'Height'.tr,
          value: h == null
              ? null
              : '${_feet.isEmpty ? '0' : _feet}\' ${_inches.isEmpty ? '0' : _inches}" (${h.round()} cm)'),
      HealthPassportRow(
          label: 'Weight'.tr,
          value: _weight.isEmpty ? null : '$_weight ${'kg'.tr}'),
      HealthPassportRow(label: 'Blood group'.tr, value: _blood.isEmpty ? null : _blood),
      HealthPassportRow(label: 'Conditions'.tr, value: join(_conditions)),
      HealthPassportRow(label: 'Allergies'.tr, value: join(_allergies)),
      HealthPassportRow(label: 'Medicines'.tr, value: join(_medicines)),
    ];
  }

  void _close() => widget.onClose();

  // ------------------------------------------------------------------ build

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (_celebrated) return _buildCelebration(isDark);

    // A page inside the app shell, not a dialog route: padded like the
    // other views and centred, but without `Dialog` so the keyboard
    // insets still reach the Scaffold and the question pane can scroll
    // the focused field into view.
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(minWidth: 280, maxWidth: 900),
          child: Container(
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF0F172A) : const Color(0xFFFDFCF9),
              borderRadius: BorderRadius.circular(28),
              border: Border.all(
                color: isDark
                    ? const Color(0xFF1E293B)
                    : kPassportGold.withValues(alpha: 0.45),
                width: 1.5,
              ),
              boxShadow: const [
                BoxShadow(color: Color(0x73000000), blurRadius: 52, offset: Offset(0, 18)),
              ],
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _header(isDark),
                Container(height: 3, color: kPassportGold),
                Container(height: 1, color: kPassportGold.withValues(alpha: 0.45)),
                Flexible(child: _body(isDark)),
                _footer(isDark),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _header(bool isDark) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0B192C), Color(0xFF132A46)],
        ),
      ),
      padding: const EdgeInsets.fromLTRB(22, 18, 18, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.secondary,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: kPassportGold, width: 1.5),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.secondary.withValues(alpha: 0.35),
                      blurRadius: 12,
                    ),
                  ],
                ),
                child: const Icon(LucideIcons.heartPulse,
                    color: Color(0xFF123008), size: 23),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$_stepOf · DL-HP-01',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.3,
                        color: kPassportGold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      "Let's build your Health Passport".tr,
                      style: const TextStyle(
                        fontFamily: 'serif',
                        fontSize: 18.5,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              const HealthGuardian(
                mood: GuardianMood.think,
                size: 40,
                animate: false,
              ),
              IconButton(
                onPressed: _saving ? null : _close,
                tooltip: 'Maybe later'.tr,
                icon: const Icon(LucideIcons.x,
                    size: 20, color: Color(0xFF94A3B8)),
              ),
            ],
          ),
          const SizedBox(height: 14),
          // Interactive passport step stamps + animated progress bar.
          Row(
            children: [
              for (int s = 1; s <= _totalSteps; s++) ...[
                GestureDetector(
                  onTap: !_saving && s < _step
                      ? () {
                          HapticFeedback.selectionClick();
                          setState(() {
                            _step = s;
                            _inlineError = null;
                          });
                        }
                      : null,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    width: s == _step ? 22 : 9,
                    height: 9,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(99),
                      color: s < _step
                          ? AppColors.secondary
                          : s == _step
                              ? kPassportGold
                              : Colors.white.withValues(alpha: 0.2),
                    ),
                  ),
                ),
                if (s < _totalSteps) const SizedBox(width: 5),
              ],
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                decoration: BoxDecoration(
                  color: kPassportGold.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(
                    color: kPassportGold.withValues(alpha: 0.4),
                  ),
                ),
                child: Text(
                  '${((_step / _totalSteps) * 100).round()}% · $_encouragement',
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: kPassportGold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            _subtitle,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Color(0xFFCBD5E1),
            ),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: AppColors.secondary.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(99),
              border: Border.all(
                color: AppColors.secondary.withValues(alpha: 0.3),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  LucideIcons.lock,
                  size: 12,
                  color: AppColors.secondary,
                ),
                const SizedBox(width: 5),
                Flexible(
                  child: Text(
                    'Private — only your doctor can see your answers'.tr,
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.3,
                      color: AppColors.secondary,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _body(bool isDark) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 760;
        final cardPane = Container(
          width: wide ? 360 : double.infinity,
          padding: EdgeInsets.fromLTRB(20, wide ? 20 : 24, 20, 24),
          decoration: BoxDecoration(
            color: isDark
                ? const Color(0xFF0F172A).withValues(alpha: 0.4)
                : const Color(0xFFF6F2E9),
            border: wide
                ? Border(
                    left: BorderSide(
                        color: isDark
                            ? const Color(0xFF1E293B)
                            : const Color(0xFFE2E8F0)))
                : null,
          ),
          child: wide
              ? SingleChildScrollView(child: _liveCard())
              : _liveCard(),
        );

        // Phones: one scroll for questions + card, so nothing overflows.
        if (!wide) {
          return SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _liveStrip(isDark),
                Padding(
                  padding: const EdgeInsets.fromLTRB(22, 14, 22, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (_inlineError != null) _inlineErrorBanner(isDark),
                      AnimatedSwitcher(
                        duration: const Duration(milliseconds: 220),
                        switchInCurve: Curves.easeOutCubic,
                        transitionBuilder: (child, anim) => FadeTransition(
                          opacity: anim,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0.04, 0),
                              end: Offset.zero,
                            ).animate(anim),
                            child: child,
                          ),
                        ),
                        child: KeyedSubtree(
                          key: ValueKey(_step),
                          child: _stepContent(isDark),
                        ),
                      ),
                    ],
                  ),
                ),
                cardPane,
              ],
            ),
          );
        }
        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(22, 20, 22, 24),
                child: _stepContent(isDark),
              ),
            ),
            cardPane,
          ],
        );
      },
    );
  }

  Widget _liveCard() => Center(
        child: HealthPassportCard(
          name: widget.initial?['name']?.toString(),
          patientId: widget.initial?['_id']?.toString(),
          rows: _passportRows,
          sealed: false,
        ),
      );

  Widget _footer(bool isDark) {
    final backLabel = _step > 1 ? 'Back'.tr : 'Maybe later'.tr;
    final nextLabel = _step == _totalSteps
        ? (_saving ? 'Saving...'.tr : 'Save to Health Passport'.tr)
        : (_saving ? 'Saving...'.tr : 'Continue'.tr);
    final compact = MediaQuery.sizeOf(context).width < 380;
    return Container(
      padding: EdgeInsets.fromLTRB(compact ? 14 : 22, 12, compact ? 14 : 22, 16),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(
              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(
            child: TextButton.icon(
              onPressed: _saving
                  ? null
                  : () {
                      if (_step > 1) {
                        setState(() => _step--);
                      } else {
                        _close();
                      }
                    },
              icon: _step > 1
                  ? const Icon(LucideIcons.chevronLeft, size: 16)
                  : const SizedBox.shrink(),
              label: Text(
                backLabel,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.8,
                  color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Flexible(
            flex: 2,
            child: ElevatedButton.icon(
              onPressed: _saving ? null : _next,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.secondary,
                foregroundColor: const Color(0xFF123008),
                padding: EdgeInsets.symmetric(
                  horizontal: compact ? 14 : 22,
                  vertical: 13,
                ),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                elevation: 0,
              ),
              icon: _step < _totalSteps && !_saving
                  ? const Icon(LucideIcons.chevronRight, size: 16)
                  : const SizedBox.shrink(),
              label: Text(
                nextLabel,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.9,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------ step content

  Widget _stepTitle(String text) => Text(
        text.tr,
        style: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w900,
          color: Theme.of(context).brightness == Brightness.dark
              ? Colors.white
              : const Color(0xFF0F172A),
        ),
      );

  Widget _stepHelp(String text) => Padding(
        padding: const EdgeInsets.only(top: 4, bottom: 16),
        child: Text(
          text.tr,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: Theme.of(context).brightness == Brightness.dark
                ? const Color(0xFF64748B)
                : const Color(0xFF94A3B8),
          ),
        ),
      );

  Widget _hint() => Padding(
        padding: const EdgeInsets.only(top: 16),
        child: Row(
          children: [
            const Icon(LucideIcons.lightbulb, size: 15, color: AppColors.primary),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                "Don't know exactly? Your best guess is fine.".tr,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF64748B),
                ),
              ),
            ),
          ],
        ),
      );

  Widget _stepContent(bool isDark) {
    switch (_step) {
      case 1:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepBadge(LucideIcons.userCheck, 'PATIENT PROFILE'),
            _stepTitle('What is your gender?'),
            _stepHelp('Doctors check some medicines and reference ranges by gender.'),
            Row(
              children: [
                for (int idx = 0; idx < _genders.length; idx++)
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(right: idx < _genders.length - 1 ? 10 : 0),
                      child: _genderTile(_genders[idx], isDark),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 18),
            _passportBenefitCard(isDark),
          ],
        );
      case 2:
        final ageVal = (double.tryParse(_age) ?? 25).clamp(1.0, 100.0);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('How old are you?'),
            _stepHelp('Age helps your doctor choose the right dose.'),
            _numberField(_ageCtrl, '25', (v) => setState(() {
                  _age = v;
                  _inlineError = null;
                })),
            const SizedBox(height: 8),
            SliderTheme(
              data: SliderTheme.of(context).copyWith(
                activeTrackColor: AppColors.primary,
                thumbColor: AppColors.secondary,
                overlayColor: AppColors.secondary.withValues(alpha: 0.2),
              ),
              child: Slider(
                min: 1,
                max: 100,
                divisions: 99,
                value: ageVal,
                onChanged: (v) {
                  HapticFeedback.selectionClick();
                  final next = v.round().toString();
                  setState(() {
                    _age = next;
                    _syncCtrl(_ageCtrl, next);
                    _inlineError = null;
                  });
                },
              ),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final preset in ['18', '25', '30', '35', '45', '60'])
                  _chip(
                    label: '$preset ${'years'.tr}',
                    selected: _age == preset,
                    onTap: () {
                      HapticFeedback.selectionClick();
                      setState(() {
                        _age = preset;
                        _syncCtrl(_ageCtrl, preset);
                        _inlineError = null;
                      });
                    },
                  ),
              ],
            ),
            _hint(),
          ],
        );
      case 3:
        final fNow = int.tryParse(_feet) ?? 5;
        final iNow = int.tryParse(_inches) ?? 6;
        final totalInches = (fNow * 12 + iNow).clamp(36, 84).toDouble();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('How tall are you?'),
            _stepHelp('Part of your basic health picture.'),
            Row(
              children: [
                Expanded(
                  child: Column(
                    children: [
                      _numberField(_feetCtrl, '5', (v) => setState(() {
                            _feet = v;
                            _inlineError = null;
                          })),
                      const SizedBox(height: 6),
                      _unitLabel('Feet'.tr),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    children: [
                      _numberField(_inchesCtrl, '6', (v) => setState(() {
                            _inches = v;
                            _inlineError = null;
                          })),
                      const SizedBox(height: 6),
                      _unitLabel('Inches'.tr),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            SliderTheme(
              data: SliderTheme.of(context).copyWith(
                activeTrackColor: AppColors.primary,
                thumbColor: AppColors.secondary,
                overlayColor: AppColors.secondary.withValues(alpha: 0.2),
              ),
              child: Slider(
                min: 36,
                max: 84,
                divisions: 48,
                value: totalInches,
                onChanged: (v) {
                  HapticFeedback.selectionClick();
                  final inc = v.round();
                  final f = (inc ~/ 12).toString();
                  final inch = (inc % 12).toString();
                  setState(() {
                    _feet = f;
                    _inches = inch;
                    _syncCtrl(_feetCtrl, f);
                    _syncCtrl(_inchesCtrl, inch);
                    _inlineError = null;
                  });
                },
              ),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final h in [('5', '2'), ('5', '5'), ('5', '8'), ('5', '10'), ('6', '0')])
                  _chip(
                    label: "${h.$1}' ${h.$2}\"",
                    selected: _feet == h.$1 && _inches == h.$2,
                    onTap: () {
                      HapticFeedback.selectionClick();
                      setState(() {
                        _feet = h.$1;
                        _inches = h.$2;
                        _syncCtrl(_feetCtrl, h.$1);
                        _syncCtrl(_inchesCtrl, h.$2);
                        _inlineError = null;
                      });
                    },
                  ),
              ],
            ),
            _hint(),
          ],
        );
      case 4:
        final weightVal = (double.tryParse(_weight) ?? 70).clamp(20.0, 160.0);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('How much do you weigh?'),
            _stepHelp('Helps calculate safe medicine doses.'),
            _numberField(_weightCtrl, '70', (v) => setState(() {
                  _weight = v;
                  _inlineError = null;
                }),
                suffix: 'kg'.tr, width: 220),
            const SizedBox(height: 8),
            SliderTheme(
              data: SliderTheme.of(context).copyWith(
                activeTrackColor: AppColors.primary,
                thumbColor: AppColors.secondary,
                overlayColor: AppColors.secondary.withValues(alpha: 0.2),
              ),
              child: Slider(
                min: 20,
                max: 160,
                divisions: 140,
                value: weightVal,
                onChanged: (v) {
                  HapticFeedback.selectionClick();
                  final w = v.round().toString();
                  setState(() {
                    _weight = w;
                    _syncCtrl(_weightCtrl, w);
                    _inlineError = null;
                  });
                },
              ),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final w in ['50', '60', '70', '80', '90'])
                  _chip(
                    label: '$w ${'kg'.tr}',
                    selected: _weight == w,
                    onTap: () {
                      HapticFeedback.selectionClick();
                      setState(() {
                        _weight = w;
                        _syncCtrl(_weightCtrl, w);
                        _inlineError = null;
                      });
                    },
                  ),
              ],
            ),
            _hint(),
          ],
        );
      case 5:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: _stepBadge(
                    LucideIcons.droplet,
                    'EMERGENCY BLOOD ID',
                    color: const Color(0xFFDC2626),
                  ),
                ),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(99),
                    border: Border.all(
                        color: AppColors.primary.withValues(alpha: 0.25)),
                  ),
                  child: Text(
                    'Optional'.tr,
                    style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                      color: AppColors.primary,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            _stepTitle('What is your blood group?'),
            _stepHelp(
                'Optional — add it if you know it. It can save time in an emergency.'),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final bg in _bloodGroups)
                  _chip(
                    label: bg,
                    selected: _blood == bg,
                    onTap: () {
                      HapticFeedback.selectionClick();
                      setState(() => _blood = bg);
                    },
                  ),
              ],
            ),
            const SizedBox(height: 14),
            _chip(
              label: "I don't know".tr,
              plain: true,
              selected: _blood.isEmpty,
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _blood = '');
              },
            ),
          ],
        );
      case 6:
        return _multiSelectStep(
          isDark: isDark,
          icon: LucideIcons.stethoscope,
          badgeText: 'MEDICAL CONDITIONS',
          badgeColor: AppColors.primary,
          title: 'Do you have any illness?',
          help: 'Tap any condition you have, or type a specific disease below. Choose None if healthy.',
          presets: _conditionOptions,
          selectedList: _conditions,
          onUpdate: (v) => _conditions = v,
          controller: _customConditionCtrl,
          customHint: 'Type any other disease (e.g. Migraine, PCOS)...',
          noneReason: 'Confirmed: No ongoing illnesses. Your doctor knows standard treatments are safe for you.',
          otherPrompt: 'Please specify which disease or condition you have so your doctor is fully informed.',
          quickFollowUps: const ['Mild', 'Moderate', 'Managed with medicine', 'Long-term'],
        );
      case 7:
        return _multiSelectStep(
          isDark: isDark,
          icon: LucideIcons.shieldCheck,
          badgeText: 'ALLERGY SHIELD',
          badgeColor: const Color(0xFFD97706),
          title: 'Do you have any allergies?',
          help: 'Anything that causes itching, swelling or trouble breathing — tap or add exact allergen below.',
          presets: _allergyOptions,
          selectedList: _allergies,
          onUpdate: (v) => _allergies = v,
          controller: _customAllergyCtrl,
          customHint: 'Type specific allergy (e.g. Penicillin, Peanuts)...',
          noneReason: 'Confirmed: No known allergies. Your doctor can prescribe safely without allergy restrictions.',
          otherPrompt: 'Please name the exact medicine, food, or substance you react to.',
          quickFollowUps: const ['Skin rash / itching', 'Breathing trouble', 'Mild sensitivity'],
        );
      case 8:
        return _multiSelectStep(
          isDark: isDark,
          icon: LucideIcons.pill,
          badgeText: 'DAILY MEDICATIONS',
          badgeColor: AppColors.success,
          title: 'Do you take any medicine every day?',
          help: 'Tap a category or add the exact medicine name you take daily.',
          presets: _medicineOptions,
          selectedList: _medicines,
          onUpdate: (v) => _medicines = v,
          controller: _customMedicineCtrl,
          customHint: 'Type medicine name (e.g. Metformin, Panadol)...',
          noneReason: 'Confirmed: No daily medications. Your doctor knows there are no daily drug interactions.',
          otherPrompt: 'Please enter the exact medicine name or dose you take regularly.',
          quickFollowUps: const ['Morning dose', 'Night dose', 'Twice daily'],
        );
      default:
        return _review(isDark);
    }
  }

  Widget _stepBadge(IconData icon, String label, {Color color = AppColors.primary}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 5),
          Text(
            label.tr,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.1,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  Widget _liveStrip(bool isDark) {
    final items = <String>[
      if (_gender.isNotEmpty) (_gender == 'male' ? 'Male' : _gender == 'female' ? 'Female' : 'Other').tr,
      if (_age.isNotEmpty) '$_age ${'yrs'.tr}',
      if (_heightCm != null) '${_feet.isEmpty ? '0' : _feet}\'${_inches.isEmpty ? '0' : _inches}"',
      if (_weight.isNotEmpty) '$_weight ${'kg'.tr}',
      if (_blood.isNotEmpty) _blood,
    ];
    if (items.isEmpty) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.fromLTRB(22, 12, 22, 0),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF6F2E9),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: kPassportGold.withValues(alpha: 0.4)),
      ),
      child: Row(
        children: [
          const Icon(LucideIcons.badgeCheck, size: 14, color: AppColors.success),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              items.join('  •  '),
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: isDark ? Colors.white : const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _multiSelectStep({
    required bool isDark,
    required IconData icon,
    required String badgeText,
    required Color badgeColor,
    required String title,
    required String help,
    required List<String> presets,
    required List<String> selectedList,
    required void Function(List<String>) onUpdate,
    required TextEditingController controller,
    required String customHint,
    required String noneReason,
    required String otherPrompt,
    required List<String> quickFollowUps,
  }) {
    final customEntries =
        selectedList.where((item) => !presets.contains(item)).toList();
    final hasNone = selectedList.contains('None');
    final hasOther = selectedList.contains('Other');
    final hasSpecific = selectedList.any((e) => e != 'None');

    void addCustom([String? direct]) {
      final val = (direct ?? controller.text).trim();
      if (val.isEmpty) return;
      HapticFeedback.selectionClick();
      setState(() {
        _inlineError = null;
        final cleaned = selectedList.where((e) => e != 'None').toList();
        if (!cleaned.any((e) => e.toLowerCase() == val.toLowerCase())) {
          onUpdate([...cleaned, val]);
        }
        if (direct == null) controller.clear();
      });
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _stepBadge(icon, badgeText, color: badgeColor),
        _stepTitle(title),
        _stepHelp(help),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final item in presets)
              _chip(
                label: item == 'None' ? 'None'.tr : item.tr,
                plain: item == 'None',
                selected: selectedList.contains(item),
                onTap: () {
                  HapticFeedback.selectionClick();
                  _inlineError = null;
                  _toggle(selectedList, item, onUpdate);
                },
              ),
            for (final custom in customEntries)
              _chip(
                label: custom,
                selected: true,
                onTap: () {
                  HapticFeedback.selectionClick();
                  setState(() {
                    onUpdate(selectedList.where((e) => e != custom).toList());
                  });
                },
              ),
          ],
        ),
        if (hasNone) ...[
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.secondary.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: AppColors.secondary.withValues(alpha: 0.45),
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(LucideIcons.checkCircle2,
                    size: 17, color: AppColors.success),
                const SizedBox(width: 9),
                Expanded(
                  child: Text(
                    noneReason.tr,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: isDark ? Colors.white : const Color(0xFF1E293B),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
        if (hasSpecific) ...[
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: (hasOther ? kPassportGold : AppColors.primary)
                  .withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: (hasOther ? kPassportGold : AppColors.primary)
                    .withValues(alpha: 0.35),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(
                      LucideIcons.info,
                      size: 15,
                      color: hasOther ? const Color(0xFFB45309) : AppColors.primary,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        (hasOther
                                ? otherPrompt
                                : 'Add helpful context for your doctor (optional):')
                            .tr,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final tag in quickFollowUps)
                      ActionChip(
                        label: Text(
                          '+ ${tag.tr}',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        onPressed: () => addCustom(tag),
                        backgroundColor: isDark
                            ? const Color(0xFF1E293B)
                            : Colors.white,
                        side: BorderSide(
                          color: AppColors.primary.withValues(alpha: 0.35),
                        ),
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: controller,
                onSubmitted: (_) => addCustom(),
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                decoration: InputDecoration(
                  hintText: customHint.tr,
                  hintStyle: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                  isDense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  filled: true,
                  fillColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide(
                      color: hasOther
                          ? kPassportGold
                          : (isDark
                              ? const Color(0xFF334155)
                              : const Color(0xFFE2E8F0)),
                      width: hasOther ? 1.8 : 1.0,
                    ),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: AppColors.primary, width: 1.5),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton.icon(
              onPressed: addCustom,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                elevation: 0,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              icon: const Icon(LucideIcons.plus, size: 15),
              label: Text(
                'Add'.tr,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _inlineErrorBanner(bool isDark) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: AppColors.emergency.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.emergency.withValues(alpha: 0.35)),
        ),
        child: Row(
          children: [
            const Icon(LucideIcons.circleAlert, size: 16, color: AppColors.emergency),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                _inlineError!,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: isDark ? Colors.white : AppColors.emergency,
                ),
              ),
            ),
          ],
        ),
      );

  Widget _passportBenefitCard(bool isDark) {
    Widget row(IconData icon, String title, String desc) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, size: 15, color: AppColors.primary),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title.tr,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: isDark ? Colors.white : const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      desc.tr,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                        color: isDark
                            ? const Color(0xFF94A3B8)
                            : const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 4),
      decoration: BoxDecoration(
        color: isDark
            ? const Color(0xFF1E293B).withValues(alpha: 0.65)
            : const Color(0xFFF6F2E9).withValues(alpha: 0.75),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: kPassportGold.withValues(alpha: 0.35),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          row(
            LucideIcons.stethoscope,
            'Faster, smarter consultations',
            'Your doctor reviews your profile before your visit even begins.',
          ),
          row(
            LucideIcons.shieldCheck,
            'Safer prescriptions',
            'Prevents unsafe medicine doses and allergy conflicts.',
          ),
          row(
            LucideIcons.lock,
            'Private medical record',
            'Visible only to verified doctors you choose.',
          ),
        ],
      ),
    );
  }

  Widget _genderTile(String g, bool isDark) {
    final selected = _gender == g;
    final label =
        g == 'male' ? 'Male' : g == 'female' ? 'Female' : 'Other';
    final icon = g == 'male'
        ? LucideIcons.user
        : g == 'female'
            ? LucideIcons.userRound
            : LucideIcons.sparkles;
    final accent = g == 'female'
        ? AppColors.primary
        : g == 'male'
            ? const Color(0xFF0F172A)
            : AppColors.secondary;
    return InkWell(
      onTap: _saving
          ? null
          : () {
              HapticFeedback.selectionClick();
              setState(() {
                _gender = g;
                _inlineError = null;
              });
              _next();
            },
      borderRadius: BorderRadius.circular(16),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 8),
        decoration: BoxDecoration(
          color: selected
              ? AppColors.secondary.withValues(alpha: 0.14)
              : (isDark ? const Color(0xFF1E293B) : Colors.white),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected
                ? AppColors.secondary
                : (isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
            width: 2,
          ),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: AppColors.secondary.withValues(alpha: 0.2),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ]
              : null,
        ),
        child: Column(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: (selected ? AppColors.secondary : accent)
                    .withValues(alpha: selected ? 0.22 : 0.08),
              ),
              child: Icon(
                selected ? LucideIcons.check : icon,
                size: 20,
                color: selected
                    ? const Color(0xFF123008)
                    : (isDark ? const Color(0xFF94A3B8) : accent),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              label.tr,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.6,
                color: selected
                    ? (isDark ? Colors.white : const Color(0xFF0F172A))
                    : (isDark ? const Color(0xFF94A3B8) : const Color(0xFF475569)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _numberField(
    TextEditingController controller,
    String placeholder,
    ValueChanged<String> onChanged, {
    String? suffix,
    double width = double.infinity,
  }) {
    return SizedBox(
      width: width,
      child: TextField(
        controller: controller,
        onChanged: onChanged,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        inputFormatters: [
          FilteringTextInputFormatter.allow(RegExp(r'[0-9.]')),
        ],
        style: const TextStyle(
          fontSize: 26,
          fontWeight: FontWeight.w900,
          letterSpacing: 1,
        ),
        textAlign: TextAlign.center,
        decoration: InputDecoration(
          hintText: placeholder,
          suffixText: suffix,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: Color(0xFFE2E8F0), width: 2),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: AppColors.primary, width: 2),
          ),
          filled: true,
          fillColor: const Color(0xFFF8FAFC),
        ),
      ),
    );
  }

  Widget _unitLabel(String text) => Text(
        text.toUpperCase(),
        style: const TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w900,
          letterSpacing: 1.6,
          color: Color(0xFF94A3B8),
        ),
      );

  Widget _chip({
    required String label,
    required bool selected,
    required VoidCallback onTap,
    bool plain = false,
  }) {
    // "I don't know" / "None" uses the green brand style, the rest the blue one.
    final activeColor = plain ? AppColors.secondary : AppColors.primary;
    final border = selected
        ? activeColor
        : const Color(0xFFE2E8F0);
    final fg = selected ? activeColor : const Color(0xFF64748B);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
        decoration: BoxDecoration(
          color: selected
              ? activeColor.withValues(alpha: 0.12)
              : Colors.white.withValues(alpha: 0.7),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: border, width: 2),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: activeColor.withValues(alpha: 0.18),
                    blurRadius: 10,
                    offset: const Offset(0, 3),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (selected) ...[
              Icon(LucideIcons.check, size: 13, color: activeColor),
              const SizedBox(width: 5),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.4,
                color: fg,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ----------------------------------------------------------------- review

  Widget _review(bool isDark) {
    final rows = _passportRows;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _stepTitle('Your Health Passport'),
        _stepHelp(
            'Check your answers — this becomes your medical record for every appointment.'),
        Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0)),
          ),
          child: Column(
            children: [
              for (var i = 0; i < rows.length; i++)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    border: i < rows.length - 1
                        ? Border(
                            bottom: BorderSide(
                                color: isDark
                                    ? const Color(0xFF1E293B)
                                    : const Color(0xFFF1F5F9)))
                        : null,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              rows[i].label.toUpperCase(),
                              style: const TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.4,
                                color: Color(0xFF94A3B8),
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              rows[i].value ??
                                  'Not set'.tr,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w900,
                                color: rows[i].value == null
                                    ? const Color(0xFFCBD5E1)
                                    : (isDark
                                        ? Colors.white
                                        : const Color(0xFF0F172A)),
                              ),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () => setState(() => _step = i + 1),
                        child: Text(
                          'Edit'.tr,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1,
                            color: AppColors.primary,
                          ),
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

  // -------------------------------------------------------------- celebration

  Widget _buildCelebration(bool isDark) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 22),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF0F172A) : Colors.white,
            borderRadius: BorderRadius.circular(28),
            boxShadow: const [
              BoxShadow(color: Color(0x66000000), blurRadius: 48),
            ],
          ),
          clipBehavior: Clip.antiAlias,
          child: SingleChildScrollView(
            child: Stack(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 36, 24, 32),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: 1),
                            duration: const Duration(milliseconds: 550),
                            curve: Curves.easeOutBack,
                            builder: (context, t, child) =>
                                Transform.scale(scale: t, child: child),
                            child: const HealthGuardian(
                              mood: GuardianMood.cheer,
                              size: 78,
                            ),
                          ),
                          const SizedBox(width: 14),
                          TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: 1),
                            duration: const Duration(milliseconds: 550),
                            curve: Curves.easeOutBack,
                            builder: (context, t, child) =>
                                Transform.scale(scale: t, child: child),
                            child: Container(
                              width: 76,
                              height: 76,
                              decoration: const BoxDecoration(
                                color: AppColors.secondary,
                                shape: BoxShape.circle,
                                boxShadow: [
                                  BoxShadow(
                                      color: Color(0x667ED957), blurRadius: 24),
                                ],
                              ),
                              child: const Icon(LucideIcons.check,
                                  size: 38, color: Color(0xFF123008)),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      Text(
                        'Your Health Passport is ready!'.tr,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 21,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Container(height: 1, width: 96, color: kPassportGold.withValues(alpha: 0.6)),
                      const SizedBox(height: 12),
                      Text(
                        'Your doctor will see these answers before every visit — that helps them treat you better.'
                            .tr,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          height: 1.5,
                          color: Color(0xFF64748B),
                        ),
                      ),
                      const SizedBox(height: 22),
                      HealthPassportCard(
                        name: widget.initial?['name']?.toString(),
                        patientId: widget.initial?['_id']?.toString(),
                        rows: _passportRows,
                        sealed: true,
                      ),
                      const SizedBox(height: 24),
                      ElevatedButton(
                        onPressed: widget.onFinished,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.secondary,
                          foregroundColor: const Color(0xFF123008),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 40, vertical: 15),
                          shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14)),
                          elevation: 0,
                        ),
                        child: Text(
                          'Get started'.tr,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Positioned.fill(
                  child: IgnorePointer(
                    child: TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0, end: 1),
                      duration: const Duration(milliseconds: 2600),
                      curve: Curves.linear,
                      builder: (context, t, _) => CustomPaint(
                        painter: _ConfettiPainter(t),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// One-shot confetti fall for the finish screen — brand colours, no assets.
class _ConfettiPainter extends CustomPainter {
  _ConfettiPainter(this._t);

  /// Animation progress 0..1, driven by a [TweenAnimationBuilder].
  final double _t;

  static const _colors = [
    Color(0xFF7ED957),
    Color(0xFF38B6FF),
    Color(0xFFFFFFFF),
    Color(0xFFFBBF24),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final t = _t.clamp(0.0, 1.0);
    for (var i = 0; i < 28; i++) {
      final left = ((i * 3.7 + (i % 5) * 4) % 100) / 100 * size.width;
      final delay = (i % 7) * 0.13;
      final local = ((t - delay) / (1 - delay)).clamp(0.0, 1.0);
      final y = -30 + local * (size.height + 60);
      final s = 6.0 + (i % 4) * 3.0;
      final paint = Paint()
        ..color = _colors[i % _colors.length]
            .withValues(alpha: 1 - local * 0.9);
      canvas.save();
      canvas.translate(left, y);
      canvas.rotate(local * 10 + i);
      canvas.drawRect(Rect.fromLTWH(0, 0, s, s * 1.6), paint);
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _ConfettiPainter oldDelegate) =>
      oldDelegate._t != _t;
}
