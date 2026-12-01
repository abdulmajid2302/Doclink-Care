import 'dart:convert';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../doctor/data/clinic_schedule.dart';
import '../doctor/widgets/week_schedule_editor.dart';
import 'data/doctor_signup_repository.dart';
import '../../core/l10n/app_lang.dart';

/// Doctor registration in short, one-topic steps (easy on a phone), sending
/// exactly what the web sign-up and the backend validators expect:
///
/// 1. Account — name, email, mobile, password (with a live checklist)
/// 2. About you — CNIC or passport, gender, date of birth
/// 3. Practice — specialty, experience, PMDC number and/or licence file
/// 4. Clinic — name, city, address, fee
/// 5. Hours — pick days and sessions (custom per day if needed)
/// 6. Review — check everything, accept terms, submit for approval
class DoctorSignupScreen extends ConsumerStatefulWidget {
  const DoctorSignupScreen({super.key});

  @override
  ConsumerState<DoctorSignupScreen> createState() => _DoctorSignupScreenState();
}

class _DoctorSignupScreenState extends ConsumerState<DoctorSignupScreen> {
  static const _steps = ['Account', 'About you', 'Practice', 'Clinic', 'Hours', 'Review'];
  static const _specializations = [
    'General Physician', 'Pediatrics', 'Gynecologist', 'Dermatology', 'Cardiology', 'Dentist',
    'Eye Specialist', 'ENT Specialist', 'Orthopedics', 'Neurology', 'Psychiatry', 'Gastroenterology',
    'Endocrinology', 'Urologist', 'Nephrologist', 'Oncology', 'Radiology', 'Surgeon',
  ];
  static const _weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  static const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  int _step = 0;
  bool _checking = false;
  bool _submitting = false;
  final Map<String, String> _errors = {};
  final _scroll = ScrollController();

  // 1 Account
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  bool _hidePassword = true;

  // 2 About you
  String _idType = 'cnic';
  final _cnic = TextEditingController();
  final _passcode = TextEditingController();
  String _gender = '';
  int? _dobDay;
  int? _dobMonth;
  int? _dobYear;

  // 3 Practice
  String _specialization = '';
  final _experience = TextEditingController();
  final _pmdc = TextEditingController();
  final _bio = TextEditingController();
  List<int>? _licenseBytes;
  String? _licenseName;

  // 4 Clinic
  final _clinicName = TextEditingController();
  final _city = TextEditingController();
  final _address = TextEditingController();
  final _fee = TextEditingController();
  List<double>? _coords; // [lng, lat]
  bool _locating = false;

  // 5 Hours
  int _visitMinutes = 15;
  final Set<String> _days = {'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'};
  final Map<String, TimeBlock> _sessions = {
    'morning': TimeBlock(enabled: true, start: '09:00', end: '13:00'),
    'evening': TimeBlock(enabled: false, start: '17:00', end: '21:00'),
    'night': TimeBlock(enabled: false, start: '21:00', end: '23:30'),
  };
  bool _customDays = false;
  WeekSchedule _week = WeekSchedule.standard();

  // 6 Review
  bool _terms = false;

  DoctorSignupRepository get _repo => ref.read(doctorSignupRepositoryProvider);

  @override
  void dispose() {
    for (final c in [
      _name, _email, _phone, _password, _cnic, _passcode,
      _experience, _pmdc, _bio, _clinicName, _city, _address, _fee,
    ]) {
      c.dispose();
    }
    _scroll.dispose();
    super.dispose();
  }

  // ---------------------------------------------------------------- rules

  String get _cnicDigits => _cnic.text.replaceAll(RegExp(r'\D'), '');
  String get _phoneDigits => _phone.text.replaceAll(RegExp(r'\D'), '');

  DateTime? get _dob =>
      _dobDay == null || _dobMonth == null || _dobYear == null ? null : DateTime(_dobYear!, _dobMonth!, _dobDay!);

  int? get _age {
    final d = _dob;
    if (d == null) return null;
    final now = DateTime.now();
    var a = now.year - d.year;
    if (now.month < d.month || (now.month == d.month && now.day < d.day)) a--;
    return a;
  }

  bool get _pwLength => _password.text.length >= 8;
  bool get _pwUpper => RegExp(r'[A-Z]').hasMatch(_password.text);
  bool get _pwLower => RegExp(r'[a-z]').hasMatch(_password.text);
  bool get _pwDigit => RegExp(r'\d').hasMatch(_password.text);

  /// The schedule that will be sent: quick picks, or the per-day editor.
  WeekSchedule get _schedule {
    if (_customDays) return _week;
    return WeekSchedule({
      for (final d in _weekdays)
        d: _days.contains(d)
            ? DaySchedule({for (final e in _sessions.entries) e.key: e.value.copy()})
            : DaySchedule.closed(),
    });
  }

  Map<String, String> _validateStep(int step) {
    final e = <String, String>{};
    switch (step) {
      case 0:
        final name = _name.text.trim();
        if (name.length < 3) {
          e['name'] = 'Enter your full name.'.tr;
        } else if (!RegExp(r"^[A-Za-z .'-]+$").hasMatch(name)) {
          e['name'] = 'Use letters only (no numbers).';
        }
        if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(_email.text.trim())) e['email'] = 'Enter a valid email address.';
        if (!RegExp(r'^0\d{10}$').hasMatch(_phoneDigits)) e['phone'] = 'Enter 11 digits starting with 0, e.g. 0300 1234567.';
        if (!(_pwLength && _pwUpper && _pwLower && _pwDigit)) e['password'] = 'Your password needs all four ticks below.'.tr;
      case 1:
        if (_idType == 'cnic') {
          if (_cnicDigits.length != 13) e['cnic'] = 'CNIC has 13 digits, e.g. 42101-1234567-1.';
        } else if (_passcode.text.trim().length < 6) {
          e['passcode'] = 'Enter at least 6 characters.';
        }
        if (_gender.isEmpty) e['gender'] = 'Choose one.';
        final age = _age;
        if (age == null) {
          e['dob'] = 'Choose day, month and year.';
        } else if (age < 23 || age > 80) {
          e['dob'] = 'Doctors must be 23 to 80 years old.';
        }
      case 2:
        if (_specialization.isEmpty) e['specialization'] = 'Choose your specialty.';
        final exp = int.tryParse(_experience.text.trim());
        if (exp == null) {
          e['experience'] = 'Enter years of experience (0 is fine).';
        } else if (exp > 50) {
          e['experience'] = 'Maximum 50 years.';
        }
        final pmdc = _pmdc.text.trim().toUpperCase();
        if (pmdc.isEmpty && _licenseBytes == null) {
          e['verification'] = 'Add your PMDC number or upload your licence — one is enough.';
        } else if (pmdc.isNotEmpty && !RegExp(r'^[A-Z0-9-]{6,15}$').hasMatch(pmdc)) {
          e['pmdcNumber'] = '6 to 15 letters, numbers or dashes.';
        }
      case 3:
        if (_clinicName.text.trim().isEmpty) e['clinicName'] = 'Enter your clinic name.';
        if (_city.text.trim().length < 2) e['city'] = 'Enter the city.';
        if (_address.text.trim().isEmpty) e['address'] = 'Enter the address.';
        final fee = int.tryParse(_fee.text.trim());
        if (fee == null) {
          e['consultationFee'] = 'Enter your fee.';
        } else if (fee < 500) {
          e['consultationFee'] = 'The minimum fee is Rs. 500.';
        }
      case 4:
        if (!_customDays) {
          if (_days.isEmpty) e['timings'] = 'Pick at least one day.';
          if (!_sessions.values.any((b) => b.enabled)) e['timings'] = 'Pick at least one session.';
        }
        final err = e['timings'] == null ? _schedule.validate() : null;
        if (err != null) e['timings'] = err;
      case 5:
        if (!_terms) e['terms'] = 'Please tick the box to agree.';
    }
    return e;
  }

  Future<void> _next() async {
    FocusScope.of(context).unfocus();
    final e = _validateStep(_step);
    setState(() {
      _errors
        ..clear()
        ..addAll(e);
    });
    if (e.isNotEmpty) return; // shown under each field

    // Already registered? Ask the server before moving on (like the web).
    if (_step == 0 || _step == 1) {
      setState(() => _checking = true);
      try {
        final taken = _step == 0
            ? await _repo.checkAvailability(email: _email.text.trim().toLowerCase(), phone: _phoneDigits)
            : await _repo.checkAvailability(
                cnic: _idType == 'cnic' ? _cnicDigits : null,
                passcode: _idType == 'passcode' ? _passcode.text.trim() : null,
              );
        if (!mounted) return;
        if (taken.isNotEmpty) {
          setState(() => _errors.addAll(taken));
          return;
        }
      } on ApiException catch (ex) {
        if (mounted) portalToast(context, ex.message, error: true);
        return;
      } finally {
        if (mounted) setState(() => _checking = false);
      }
    }
    _goTo(_step + 1);
  }

  void _goTo(int step) {
    setState(() {
      _step = step.clamp(0, _steps.length - 1);
      _errors.clear();
    });
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  void _back() {
    if (_step == 0) {
      context.canPop() ? context.pop() : context.go('/role-selection');
    } else {
      _goTo(_step - 1);
    }
  }

  Future<void> _pickLicense() async {
    final files = await FilePicker.pickFiles(type: FileType.custom, allowedExtensions: const ['pdf', 'jpg', 'jpeg', 'png']);
    if (files.isEmpty) return;
    final file = files.first;
    final bytes = await file.readAsBytes();
    if (bytes.length > 5 * 1024 * 1024) {
      if (mounted) portalToast(context, 'The file must be under 5 MB.', error: true);
      return;
    }
    if (!mounted) return;
    setState(() {
      _licenseBytes = bytes;
      _licenseName = file.name;
      _errors.remove('verification');
    });
  }

  Future<void> _useLocation() async {
    setState(() => _locating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        if (mounted) portalToast(context, 'Turn on location first.', error: true);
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
      if (mounted) setState(() => _coords = [pos.longitude, pos.latitude]);
    } catch (_) {
      if (mounted) portalToast(context, 'Could not get your location. You can skip this.', error: true);
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _pickTime(TimeBlock block, bool start) async {
    final current = minutesOf(start ? block.start : block.end) ?? 9 * 60;
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: current ~/ 60, minute: current % 60),
      helpText: start ? 'Starts at' : 'Ends at',
    );
    if (picked == null) return;
    setState(() {
      final v = hhmm(picked.hour * 60 + picked.minute);
      if (start) {
        block.start = v;
      } else {
        block.end = v;
      }
      _errors.remove('timings');
    });
  }

  Future<void> _submit() async {
    for (var s = 0; s < _steps.length; s++) {
      final e = _validateStep(s);
      if (e.isNotEmpty) {
        setState(() {
          _step = s;
          _errors
            ..clear()
            ..addAll(e);
        });
        return;
      }
    }
    final d = _dob!;
    final fields = <String, String>{
      'name': _name.text.trim(),
      'email': _email.text.trim().toLowerCase(),
      'phone': _phoneDigits,
      'idType': _idType,
      if (_idType == 'cnic') 'cnic': _cnicDigits else 'passcode': _passcode.text.trim(),
      'password': _password.text,
      'gender': _gender,
      'dob': '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}',
      'specialization': _specialization,
      'experience': _experience.text.trim(),
      if (_pmdc.text.trim().isNotEmpty) 'pmdcNumber': _pmdc.text.trim().toUpperCase(),
      if (_bio.text.trim().isNotEmpty) 'bio': _bio.text.trim(),
      'clinicType': 'single',
      'clinicName': _clinicName.text.trim(),
      'city': _city.text.trim(),
      'address': _address.text.trim(),
      'consultationFee': _fee.text.trim(),
      'visitDuration': '$_visitMinutes',
      if (_coords != null) 'coordinates': jsonEncode(_coords),
      'timings': jsonEncode(_schedule.toJson()),
      'terms': 'true',
    };
    setState(() => _submitting = true);
    try {
      await _repo.register(fields: fields, licenseBytes: _licenseBytes, licenseName: _licenseName);
      if (!mounted) return;
      context.go('/doctor/pending');
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      final field = e.data['fieldErrors'];
      if (field is Map && field.isNotEmpty) {
        setState(() {
          _errors.clear();
          field.forEach((k, v) => _errors[k.toString()] = v.toString());
        });
      }
      portalToast(context, e.message, error: true);
    }
  }

  // ------------------------------------------------------------------ UI

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _step == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _back();
      },
      child: Scaffold(
        backgroundColor: PortalColors.page,
        body: SafeArea(
          child: Column(
            children: [
              _header(),
              Expanded(
                child: ListView(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
                  children: [
                    switch (_step) {
                      0 => _account(),
                      1 => _aboutYou(),
                      2 => _practice(),
                      3 => _clinic(),
                      4 => _hours(),
                      _ => _review(),
                    },
                  ],
                ),
              ),
              _footer(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _header() {
    final progress = (_step + 1) / _steps.length;
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(4, 4, 18, 12),
      child: Column(children: [
        Row(children: [
          IconButton(
            tooltip: _step == 0 ? 'Back' : 'Previous step',
            onPressed: _submitting ? null : _back,
            icon: const Icon(LucideIcons.arrowLeft, size: 22, color: PortalColors.ink),
          ),
          Expanded(
            child: Text.rich(TextSpan(
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: PortalColors.ink),
              children: [TextSpan(text: bidiStart + 'Join as '.trRaw), TextSpan(text: 'Doctor'.trRaw + bidiEnd, style: TextStyle(color: PortalColors.blue))],
            )),
          ),
          Text('${_step + 1}/${_steps.length}',
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: PortalColors.muted)),
        ]),
        Padding(
          padding: const EdgeInsets.only(left: 14),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(9),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 6,
              backgroundColor: PortalColors.line,
              valueColor: const AlwaysStoppedAnimation(PortalColors.blue),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _footer() {
    final last = _step == _steps.length - 1;
    final busy = _checking || _submitting;
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
      decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: PortalColors.line))),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        SizedBox(
          width: double.infinity,
          height: 54,
          child: FilledButton(
            key: const Key('ds-next'),
            style: FilledButton.styleFrom(
              backgroundColor: last ? PortalColors.emerald : PortalColors.blue,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            onPressed: busy ? null : (last ? _submit : _next),
            child: busy
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                : Text(last ? 'Submit for approval' : 'Next'.tr, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
          ),
        ),
        if (_step == 0)
          TextButton(
            onPressed: () => context.go('/doctor/login'),
            child: Text.rich(TextSpan(children: [
              TextSpan(text: 'Already have an account? '.tr, style: TextStyle(color: PortalColors.body)),
              TextSpan(text: 'Sign in'.tr, style: TextStyle(fontWeight: FontWeight.w900, color: PortalColors.blue)),
            ])),
          ),
      ]),
    );
  }

  /// Big friendly title for a step.
  Widget _title(String title, String subtitle) => Padding(
        padding: const EdgeInsets.only(bottom: 20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title.tr, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: PortalColors.ink, letterSpacing: -0.5)),
          const SizedBox(height: 4),
          Text(subtitle.tr, style: const TextStyle(fontSize: 14, color: PortalColors.body, height: 1.4)),
        ]),
      );

  Widget _label(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(text.tr, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
      );

  Widget _field(
    String key,
    TextEditingController c,
    String label,
    String hint, {
    TextInputType? keyboard,
    List<TextInputFormatter>? formatters,
    bool obscure = false,
    Widget? suffix,
    Widget? prefix,
    int maxLines = 1,
    int? maxLength,
    TextCapitalization caps = TextCapitalization.none,
    List<String>? autofill,
    TextInputAction action = TextInputAction.next,
    String? helper,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _label(label),
        TextField(
          key: Key('ds-$key'),
          controller: c,
          keyboardType: keyboard,
          inputFormatters: formatters,
          obscureText: obscure,
          maxLines: obscure ? 1 : maxLines,
          maxLength: maxLength,
          textCapitalization: caps,
          textInputAction: maxLines > 1 ? TextInputAction.newline : action,
          autofillHints: autofill,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          onChanged: (_) {
            if (_errors.containsKey(key)) setState(() => _errors.remove(key));
            if (key == 'password') setState(() {});
          },
          onSubmitted: (_) {
            if (action == TextInputAction.done) _next();
          },
          decoration: portalInput(hint).copyWith(
            errorText: _errors[key],
            errorMaxLines: 3,
            helperText: helper,
            helperMaxLines: 2,
            suffixIcon: suffix,
            prefixIcon: prefix,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          ),
        ),
      ]),
    );
  }

  Widget _choice(String label, bool selected, VoidCallback onTap, {Key? key, IconData? icon}) => Expanded(
        child: GestureDetector(
          key: key,
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: selected ? PortalColors.blue.withValues(alpha: 0.1) : Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: selected ? PortalColors.blue : PortalColors.border, width: selected ? 2 : 1),
            ),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              if (icon != null) ...[Icon(icon, size: 16, color: selected ? PortalColors.blue : PortalColors.body), const SizedBox(width: 6)],
              Flexible(
                child: Text(label.tr,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: selected ? PortalColors.blue : PortalColors.body)),
              ),
            ]),
          ),
        ),
      );

  Widget _error(String key) => _errors[key] == null
      ? const SizedBox(height: 16)
      : Padding(
          padding: const EdgeInsets.only(top: 6, bottom: 12),
          child: Row(children: [
            const Icon(LucideIcons.circleAlert, size: 14, color: PortalColors.red),
            const SizedBox(width: 6),
            Expanded(child: Text(_errors[key]!, style: const TextStyle(fontSize: 12.5, color: PortalColors.red, fontWeight: FontWeight.w600))),
          ]),
        );

  Widget _tick(bool ok, String text) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(children: [
          Icon(ok ? LucideIcons.circleCheck : LucideIcons.circle, size: 16, color: ok ? PortalColors.emerald : PortalColors.muted),
          const SizedBox(width: 8),
          Text(text.tr, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: ok ? PortalColors.ink : PortalColors.body)),
        ]),
      );

  // ---- step 1
  Widget _account() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('Create your account'.tr, 'You will use your email and password to sign in.'.tr),
      _field('name'.tr, _name, 'Full name', 'e.g. Sana Malik',
          caps: TextCapitalization.words, autofill: const [AutofillHints.name], prefix: const Icon(LucideIcons.user, size: 18)),
      _field('email', _email, 'Email', 'name@example.com',
          keyboard: TextInputType.emailAddress, autofill: const [AutofillHints.email], prefix: const Icon(LucideIcons.mail, size: 18)),
      _field('phone'.tr, _phone, 'Mobile number'.tr, '03XX XXXXXXX',
          keyboard: TextInputType.phone,
          formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(11), _PhoneFormatter()],
          autofill: const [AutofillHints.telephoneNumber],
          prefix: const Icon(LucideIcons.phone, size: 18)),
      _field('password', _password, 'Password', 'Create a password',
          obscure: _hidePassword,
          autofill: const [AutofillHints.newPassword],
          action: TextInputAction.done,
          prefix: const Icon(LucideIcons.lock, size: 18),
          suffix: IconButton(
            tooltip: _hidePassword ? 'Show password' : 'Hide password',
            icon: Icon(_hidePassword ? LucideIcons.eye : LucideIcons.eyeOff, size: 20),
            onPressed: () => setState(() => _hidePassword = !_hidePassword),
          )),
      _tick(_pwLength, 'At least 8 characters'),
      _tick(_pwUpper, 'One capital letter (A–Z)'),
      _tick(_pwLower, 'One small letter (a–z)'),
      _tick(_pwDigit, 'One number (0–9)'),
    ]);
  }

  // ---- step 2
  Widget _aboutYou() {
    final now = DateTime.now();
    final years = [for (var y = now.year - 23; y >= now.year - 80; y--) y];
    final daysInMonth = _dobMonth == null || _dobYear == null ? 31 : DateTime(_dobYear!, _dobMonth! + 1, 0).day;
    InputDecoration dd(String hint) => portalInput(hint).copyWith(contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14));
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('About you'.tr, 'Used only to verify you. Patients do not see these details.'.tr),
      _label('ID document'.tr),
      Row(children: [
        _choice('CNIC', _idType == 'cnic', () => setState(() => _idType = 'cnic'), icon: LucideIcons.idCard),
        const SizedBox(width: 10),
        _choice('Passport', _idType == 'passcode', () => setState(() => _idType = 'passcode'), icon: LucideIcons.bookUser),
      ]),
      const SizedBox(height: 16),
      if (_idType == 'cnic')
        _field('cnic', _cnic, 'CNIC number'.tr, 'XXXXX-XXXXXXX-X',
            keyboard: TextInputType.number,
            formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(13), _CnicFormatter()])
      else
        _field('passcode', _passcode, 'Passport number', 'e.g. AB1234567', maxLength: 30),
      _label('Gender'.tr),
      Row(children: [
        _choice('Male', _gender == 'male', () => setState(() {
              _gender = 'male';
              _errors.remove('gender'.tr);
            }), key: const Key('ds-gender-male')),
        const SizedBox(width: 10),
        _choice('Female', _gender == 'female', () => setState(() {
              _gender = 'female';
              _errors.remove('gender'.tr);
            }), key: const Key('ds-gender-female')),
        const SizedBox(width: 10),
        _choice('Other', _gender == 'other', () => setState(() {
              _gender = 'other';
              _errors.remove('gender'.tr);
            })),
      ]),
      _error('gender'.tr),
      _label('Date of birth'.tr),
      Row(children: [
        Expanded(
          flex: 3,
          child: DropdownButtonFormField<int>(
            key: const Key('ds-dob-day'),
            initialValue: _dobDay != null && _dobDay! <= daysInMonth ? _dobDay : null,
            isExpanded: true,
            decoration: dd('Day'),
            items: [for (var d = 1; d <= daysInMonth; d++) DropdownMenuItem(value: d, child: Text('$d'))],
            onChanged: (v) => setState(() {
              _dobDay = v;
              _errors.remove('dob');
            }),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          flex: 4,
          child: DropdownButtonFormField<int>(
            key: const Key('ds-dob-month'),
            initialValue: _dobMonth,
            isExpanded: true,
            decoration: dd('Month'),
            items: [for (var m = 1; m <= 12; m++) DropdownMenuItem(value: m, child: Text(_months[m - 1].tr))],
            onChanged: (v) => setState(() {
              _dobMonth = v;
              _errors.remove('dob');
            }),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          flex: 4,
          child: DropdownButtonFormField<int>(
            key: const Key('ds-dob-year'),
            initialValue: _dobYear,
            isExpanded: true,
            decoration: dd('Year'),
            items: [for (final y in years) DropdownMenuItem(value: y, child: Text('$y'))],
            onChanged: (v) => setState(() {
              _dobYear = v;
              _errors.remove('dob');
            }),
          ),
        ),
      ]),
      _error('dob'),
    ]);
  }

  // ---- step 3
  Widget _practice() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('Your practice', 'Patients find you by specialty. An admin checks your PMDC number or licence.'),
      _label('Specialty'),
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final s in _specializations)
          ChoiceChip(
            key: Key('ds-spec-$s'),
            label: Text(s.tr),
            selected: _specialization == s,
            showCheckmark: false,
            selectedColor: PortalColors.blue.withValues(alpha: 0.12),
            side: BorderSide(color: _specialization == s ? PortalColors.blue : PortalColors.border),
            labelStyle: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: _specialization == s ? PortalColors.blue : PortalColors.body,
            ),
            onSelected: (_) => setState(() {
              _specialization = s;
              _errors.remove('specialization');
            }),
          ),
      ]),
      _error('specialization'),
      _field('experience', _experience, 'Years of experience', 'e.g. 8',
          keyboard: TextInputType.number,
          formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(2)]),
      _field('pmdcNumber', _pmdc, 'PMDC number'.tr, 'e.g. 12345-P',
          formatters: [FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9-]')), LengthLimitingTextInputFormatter(15)],
          caps: TextCapitalization.characters,
          helper: 'Don’t have it to hand? Upload your licence instead.'),
      SizedBox(
        width: double.infinity,
        child: OutlinedButton.icon(
          key: const Key('ds-license'),
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 14),
            alignment: Alignment.centerLeft,
            side: BorderSide(color: _errors['verification'] != null ? PortalColors.red : PortalColors.border),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          onPressed: _pickLicense,
          icon: Icon(_licenseBytes == null ? LucideIcons.upload : LucideIcons.fileCheck,
              size: 18, color: _licenseBytes == null ? PortalColors.body : PortalColors.emerald),
          label: Text(
            _licenseName ?? 'Upload licence (photo or PDF)',
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontWeight: FontWeight.w700, color: _licenseBytes == null ? PortalColors.body : PortalColors.ink),
          ),
        ),
      ),
      _error('verification'),
      _field('bio', _bio, 'Short introduction (optional)', 'e.g. 8 years treating skin conditions in children and adults.',
          maxLines: 3, maxLength: 1000, caps: TextCapitalization.sentences),
    ]);
  }

  // ---- step 4
  Widget _clinic() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('Your clinic', 'Where patients come to see you. You can add more clinics after approval.'),
      _field('clinicName', _clinicName, 'Clinic name', 'e.g. City Care Clinic', caps: TextCapitalization.words, maxLength: 100),
      _field('city', _city, 'City', 'e.g. Karachi', caps: TextCapitalization.words),
      _field('address', _address, 'Address', 'Street, area, nearby landmark', maxLines: 2, caps: TextCapitalization.sentences),
      _field('consultationFee', _fee, 'Consultation fee (Rs.)', 'e.g. 2000',
          keyboard: TextInputType.number,
          formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
          prefix: const Icon(LucideIcons.wallet, size: 18),
          helper: 'Minimum Rs. 500.'),
      PortalCard(
        padding: const EdgeInsets.all(14),
        child: Row(children: [
          Icon(_coords != null ? LucideIcons.mapPinCheck : LucideIcons.mapPin,
              size: 20, color: _coords != null ? PortalColors.emerald : PortalColors.muted),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              _coords != null ? 'Map location saved.' : 'At the clinic now? Save its map location so nearby patients find you. (Optional)',
              style: const TextStyle(fontSize: 13, color: PortalColors.body, height: 1.35),
            ),
          ),
          _locating
              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
              : TextButton(onPressed: _useLocation, child: Text(_coords != null ? 'Redo' : 'Save', style: const TextStyle(fontWeight: FontWeight.w900))),
        ]),
      ),
    ]);
  }

  // ---- step 5
  Widget _hours() {
    final sched = _schedule;
    const shortDays = {'monday': 'Mon', 'tuesday': 'Tue', 'wednesday': 'Wed', 'thursday': 'Thu', 'friday': 'Fri', 'saturday': 'Sat', 'sunday': 'Sun'};
    const sessionNames = {'morning': ('Morning', LucideIcons.sun), 'evening': ('Evening', LucideIcons.sunset), 'night': ('Night', LucideIcons.moon)};
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('Your hours', 'When can patients book you? You can change this any time later.'),
      _label('Time per patient'),
      Row(children: [
        for (final m in const [10, 15, 20, 30]) ...[
          if (m != 10) const SizedBox(width: 8),
          _choice('$m min', _visitMinutes == m, () => setState(() => _visitMinutes = m)),
        ],
      ]),
      const SizedBox(height: 22),
      if (!_customDays) ...[
        _label('Days'),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final d in _weekdays)
            FilterChip(
              key: Key('ds-day-$d'),
              label: Text(shortDays[d]!),
              selected: _days.contains(d),
              showCheckmark: false,
              selectedColor: PortalColors.blue.withValues(alpha: 0.12),
              side: BorderSide(color: _days.contains(d) ? PortalColors.blue : PortalColors.border),
              labelStyle: TextStyle(fontWeight: FontWeight.w800, color: _days.contains(d) ? PortalColors.blue : PortalColors.body),
              onSelected: (on) => setState(() {
                on ? _days.add(d) : _days.remove(d);
                _errors.remove('timings');
              }),
            ),
        ]),
        const SizedBox(height: 22),
        _label('Sessions (tap a time to change it)'),
        for (final e in _sessions.entries)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: PortalCard(
              borderColor: e.value.enabled ? PortalColors.blue : null,
              padding: const EdgeInsets.fromLTRB(4, 6, 8, 6),
              child: Row(children: [
                Checkbox(
                  key: Key('ds-session-${e.key}'),
                  value: e.value.enabled,
                  onChanged: (on) => setState(() {
                    e.value.enabled = on ?? false;
                    _errors.remove('timings');
                  }),
                ),
                Icon(sessionNames[e.key]!.$2, size: 18, color: e.value.enabled ? PortalColors.amber : PortalColors.muted),
                const SizedBox(width: 8),
                Expanded(child: Text(sessionNames[e.key]!.$1, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800))),
                TextButton(onPressed: e.value.enabled ? () => _pickTime(e.value, true) : null, child: Text(clock12(e.value.start))),
                const Text('–'),
                TextButton(onPressed: e.value.enabled ? () => _pickTime(e.value, false) : null, child: Text(clock12(e.value.end))),
              ]),
            ),
          ),
      ] else ...[
        _label('Each day'),
        WeekScheduleEditor(week: _week, visitMinutes: _visitMinutes, onChanged: () => setState(() => _errors.remove('timings'))),
      ],
      _error('timings'),
      Container(
        width: double.infinity,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: const Color(0xFFF0FDF4), borderRadius: BorderRadius.circular(14)),
        child: Text(
          '${sched.weeklySlots(_visitMinutes)} appointments a week can be booked.',
          style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: Color(0xFF166534)),
        ),
      ),
      const SizedBox(height: 8),
      Center(
        child: TextButton.icon(
          onPressed: () => setState(() {
            if (!_customDays) _week = _schedule; // start from the quick picks
            _customDays = !_customDays;
            _errors.remove('timings');
          }),
          icon: Icon(_customDays ? LucideIcons.layoutList : LucideIcons.calendarCog, size: 16),
          label: Text(_customDays ? 'Use the simple picker' : 'Different hours on different days?',
              style: const TextStyle(fontWeight: FontWeight.w800)),
        ),
      ),
    ]);
  }

  // ---- step 6
  Widget _review() {
    final d = _dob;
    Widget group(String title, int step, List<(String, String)> rows) => Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: PortalCard(
            padding: const EdgeInsets.fromLTRB(16, 10, 6, 12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text(title.tr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink))),
                TextButton(onPressed: () => _goTo(step), child: Text('Edit'.tr, style: TextStyle(fontWeight: FontWeight.w900))),
              ]),
              for (final (k, v) in rows)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4, right: 10),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(width: 100, child: Text(k.tr, style: const TextStyle(fontSize: 13, color: PortalColors.body))),
                    Expanded(
                        child: Text(v.isEmpty ? '—' : v,
                            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink))),
                  ]),
                ),
            ]),
          ),
        );
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title('Check and submit', 'Tap Edit to fix anything. An admin approves new doctors before patients can book.'),
      group('Account', 0, [('Name'.tr, 'Dr. ${_name.text.trim()}'), ('Email', _email.text.trim()), ('Mobile', _phone.text)]),
      group('About you'.tr, 1, [
        (_idType == 'cnic' ? 'CNIC' : 'Passport', _idType == 'cnic' ? _cnic.text : _passcode.text.trim()),
        ('Gender'.tr, _gender.isEmpty ? '' : '${_gender[0].toUpperCase()}${_gender.substring(1)}'),
        ('Born', d == null ? '' : '${d.day} ${_months[d.month - 1]} ${d.year}'),
      ]),
      group('Practice', 2, [
        ('Specialty', _specialization),
        ('Experience', _experience.text.trim().isEmpty ? '' : '${_experience.text.trim()} years'),
        ('Verification', [
          if (_pmdc.text.trim().isNotEmpty) 'PMDC ${_pmdc.text.trim().toUpperCase()}',
          if (_licenseName != null) 'Licence uploaded',
        ].join(' + ')),
      ]),
      group('Clinic', 3, [
        ('Clinic', _clinicName.text.trim()),
        ('Where', [_address.text.trim(), _city.text.trim()].where((x) => x.isNotEmpty).join(', ')),
        ('Fee', formatRupees(int.tryParse(_fee.text.trim()) ?? 0)),
      ]),
      group('Hours', 4, [
        ('Per patient', '$_visitMinutes min'),
        ('Weekly', '{n} appointments'.trf({'n': _schedule.weeklySlots(_visitMinutes)})),
      ]),
      const SizedBox(height: 4),
      InkWell(
        key: const Key('ds-terms'),
        borderRadius: BorderRadius.circular(14),
        onTap: () => setState(() {
          _terms = !_terms;
          _errors.remove('terms');
        }),
        child: Container(
          padding: const EdgeInsets.fromLTRB(4, 8, 12, 8),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _errors['terms'] != null ? PortalColors.red : PortalColors.border),
          ),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Checkbox(
                value: _terms,
                onChanged: (v) => setState(() {
                      _terms = v ?? false;
                      _errors.remove('terms');
                    })),
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(top: 12),
                child: Text(
                  ('I agree to the Terms of Service and Privacy Policy, and confirm I am a licensed medical professional '
                  'and these details are correct.').tr,
                  style: TextStyle(fontSize: 13, color: PortalColors.body, height: 1.4),
                ),
              ),
            ),
          ]),
        ),
      ),
      _error('terms'),
    ]);
  }
}

/// "03001234567" → "0300 1234567"
class _PhoneFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final digits = newValue.text.replaceAll(RegExp(r'\D'), '');
    final text = digits.length > 4 ? '${digits.substring(0, 4)} ${digits.substring(4)}' : digits;
    return TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));
  }
}

/// "4210112345671" → "42101-1234567-1"
class _CnicFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final d = newValue.text.replaceAll(RegExp(r'\D'), '');
    final b = StringBuffer();
    for (var i = 0; i < d.length; i++) {
      if (i == 5 || i == 12) b.write('-');
      b.write(d[i]);
    }
    final text = b.toString();
    return TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));
  }
}
