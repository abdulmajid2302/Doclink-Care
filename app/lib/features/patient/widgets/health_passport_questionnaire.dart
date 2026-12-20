import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../data/patient_repository.dart';
import 'health_passport_card.dart';

/// Health Passport — the friendly sign-in questionnaire.
///
/// Flutter twin of `frontend/src/components/patient/PatientBasicsModal.jsx`:
/// proper order gender -> age -> height -> weight -> optional blood group ->
/// illnesses -> allergies -> daily medicines -> review. Every step saves to
/// the patient record as soon as it is confirmed (autosave), a live passport
/// card stamps each answer in, and finishing flips the document to VALID.
class HealthPassportQuestionnaire extends ConsumerStatefulWidget {
  const HealthPassportQuestionnaire({super.key, this.initial});

  /// The patient account (profile) used to prefill the questions.
  final Map<String, dynamic>? initial;

  static Future<bool?> show(
    BuildContext context, {
    Map<String, dynamic>? initial,
  }) {
    return showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => HealthPassportQuestionnaire(initial: initial),
    );
  }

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

  @override
  void initState() {
    super.initState();
    final i = widget.initial;
    if (i == null) return;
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
      Fluttertoast.showToast(msg: error);
      return false;
    }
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
      if (mounted) setState(() => _celebrated = true);
      Fluttertoast.showToast(msg: 'Saved! Your health record is ready.'.tr);
    } catch (e) {
      Fluttertoast.showToast(msg: _errText(e));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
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

  void _close() => Navigator.of(context).pop(false);

  // ------------------------------------------------------------------ build

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (_celebrated) return _buildCelebration(isDark);

    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 22),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 900),
        child: Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF0F172A) : Colors.white,
            borderRadius: BorderRadius.circular(28),
            border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
            boxShadow: const [
              BoxShadow(color: Color(0x66000000), blurRadius: 48),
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
    );
  }

  Widget _header(bool isDark) {
    final titleColor = isDark ? Colors.white : const Color(0xFF0F172A);
    return Padding(
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: AppColors.secondary,
                  borderRadius: BorderRadius.circular(15),
                ),
                child: const Icon(LucideIcons.heartPulse,
                    color: Color(0xFF123008), size: 23),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$_stepOf · DL-HP-01',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.1,
                        color: AppColors.primary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      "Let's build your Health Passport".tr,
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: titleColor,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: _saving ? null : _close,
                tooltip: 'Maybe later'.tr,
                icon: Icon(LucideIcons.x,
                    size: 20,
                    color: isDark
                        ? const Color(0xFF64748B)
                        : const Color(0xFF94A3B8)),
              ),
            ],
          ),
          const SizedBox(height: 14),
          // Progress.
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: SizedBox(
              height: 7,
              child: Row(
                children: [
                  Expanded(
                    flex: _step,
                    child: Container(
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [AppColors.secondary, AppColors.primary],
                        ),
                      ),
                    ),
                  ),
                  Expanded(flex: _totalSteps - _step, child: Container()),
                ],
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  _subtitle,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: isDark
                        ? const Color(0xFF94A3B8)
                        : const Color(0xFF64748B),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(LucideIcons.lock, size: 12, color: AppColors.success),
                  const SizedBox(width: 4),
                  Text(
                    'Private — only your doctor can see your answers'.tr,
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.6,
                      color: isDark ? AppColors.secondary : AppColors.success,
                    ),
                  ),
                ],
              ),
            ],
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
                Padding(
                  padding: const EdgeInsets.fromLTRB(22, 20, 22, 8),
                  child: _stepContent(isDark),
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
    return Container(
      padding: const EdgeInsets.fromLTRB(22, 14, 22, 18),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(
              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          TextButton.icon(
            onPressed: _saving
                ? null
                : () {
                    if (_step > 1) {
                      setState(() => _step--);
                    } else {
                      _close();
                    }
                  },
            icon: Icon(_step > 1 ? LucideIcons.chevronLeft : null, size: 16),
            label: Text(
              backLabel,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
                color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
              ),
            ),
          ),
          ElevatedButton.icon(
            onPressed: _saving ? null : _next,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.secondary,
              foregroundColor: const Color(0xFF123008),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14)),
              elevation: 0,
            ),
            icon: _step < _totalSteps && !_saving
                ? const Icon(LucideIcons.chevronRight, size: 16)
                : const SizedBox.shrink(),
            label: Text(
              nextLabel,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.1,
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
            _stepTitle('What is your gender?'),
            _stepHelp('Doctors check some medicines by gender.'),
            Row(
              children: [
                for (final g in _genders)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(right: 10),
                      child: _genderTile(g, isDark),
                    ),
                  ),
              ],
            ),
          ],
        );
      case 2:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('How old are you?'),
            _stepHelp('Age helps your doctor choose the right dose.'),
            _numberField(_age, '25', (v) => setState(() => _age = v)),
            _hint(),
          ],
        );
      case 3:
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
                      _numberField(_feet, '5', (v) => setState(() => _feet = v)),
                      const SizedBox(height: 6),
                      _unitLabel('Feet'.tr),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    children: [
                      _numberField(
                          _inches, '6', (v) => setState(() => _inches = v)),
                      const SizedBox(height: 6),
                      _unitLabel('Inches'.tr),
                    ],
                  ),
                ),
              ],
            ),
            _hint(),
          ],
        );
      case 4:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('How much do you weigh?'),
            _stepHelp('Helps calculate safe medicine doses.'),
            _numberField(_weight, '70', (v) => setState(() => _weight = v),
                suffix: 'kg'.tr, width: 220),
            _hint(),
          ],
        );
      case 5:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: _stepTitle('What is your blood group?')),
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
                    onTap: () => setState(() => _blood = bg),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            _chip(
              label: "I don't know".tr,
              plain: true,
              selected: _blood.isEmpty,
              onTap: () => setState(() => _blood = ''),
            ),
          ],
        );
      case 6:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('Do you have any illness?'),
            _stepHelp(
                'Tell us any illness you already have. Choose None if you are healthy.'),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final c in _conditionOptions)
                  _chip(
                    label: c == 'None' ? 'None'.tr : c.tr,
                    selected: _conditions.contains(c),
                    onTap: () =>
                        _toggle(_conditions, c, (v) => _conditions = v),
                  ),
              ],
            ),
          ],
        );
      case 7:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('Do you have any allergies?'),
            _stepHelp(
                'Anything that causes itching, swelling or trouble breathing — food, medicine or dust.'),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final a in _allergyOptions)
                  _chip(
                    label: a == 'None' ? 'None'.tr : a.tr,
                    selected: _allergies.contains(a),
                    onTap: () => _toggle(_allergies, a, (v) => _allergies = v),
                  ),
              ],
            ),
          ],
        );
      case 8:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('Do you take any medicine every day?'),
            _stepHelp(
                'Like sugar or blood-pressure tablets. Choose None if you take nothing.'),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final m in _medicineOptions)
                  _chip(
                    label: m == 'None' ? 'None'.tr : m.tr,
                    selected: _medicines.contains(m),
                    onTap: () => _toggle(_medicines, m, (v) => _medicines = v),
                  ),
              ],
            ),
          ],
        );
      default:
        return _review(isDark);
    }
  }

  Widget _genderTile(String g, bool isDark) {
    final selected = _gender == g;
    final label =
        g == 'male' ? 'Male' : g == 'female' ? 'Female' : 'Other';
    return InkWell(
      onTap: () => setState(() => _gender = g),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 20),
        decoration: BoxDecoration(
          color: selected
              ? AppColors.secondary.withValues(alpha: 0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected
                ? AppColors.secondary
                : (isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
            width: 2,
          ),
        ),
        child: Column(
          children: [
            Icon(LucideIcons.user,
                size: 24,
                color: selected
                    ? AppColors.secondary
                    : (isDark ? const Color(0xFF64748B) : const Color(0xFF94A3B8))),
            const SizedBox(height: 8),
            Text(
              label.tr,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
                color: selected || !isDark
                    ? (selected ? const Color(0xFF0F172A) : const Color(0xFF64748B))
                    : const Color(0xFF94A3B8),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _numberField(
    String value,
    String placeholder,
    ValueChanged<String> onChanged, {
    String? suffix,
    double width = double.infinity,
  }) {
    return SizedBox(
      width: width,
      child: TextField(
        controller: TextEditingController.fromValue(
          TextEditingValue(
            text: value,
            selection: TextSelection.collapsed(offset: value.length),
          ),
        ),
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
    // "I don't know" uses the green brand style, the rest the blue one.
    final activeColor = plain ? AppColors.secondary : AppColors.primary;
    final border = selected
        ? activeColor
        : const Color(0xFFE2E8F0);
    final fg = selected ? activeColor : const Color(0xFF64748B);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
        decoration: BoxDecoration(
          color: selected
              ? activeColor.withValues(alpha: 0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: border, width: 2),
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
                letterSpacing: 0.5,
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
                        onPressed: () => Navigator.of(context).pop(true),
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
