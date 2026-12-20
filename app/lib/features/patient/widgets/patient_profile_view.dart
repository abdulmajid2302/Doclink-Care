import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/config/env.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/web_type.dart';
import '../data/patient_repository.dart';
import '../../../shared/widgets/legal_links.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/auth/apple/apple_auth.dart';
import 'health_passport_card.dart';
import 'health_passport_questionnaire.dart';

/// The patient's Profile tab.
///
/// Mirrors `PatientProfileTab.jsx`: a white card with the photo overlapping
/// its top edge, the editable details, the gradient save button, appearance
/// settings and the "Active devices" list. As on the web, saving changed
/// details first asks for a code emailed to the account ("Security Check").
/// Sizes are the web's Tailwind values at 1rem = 13.6px.
class PatientProfileView extends ConsumerStatefulWidget {
  const PatientProfileView({super.key, required this.isDarkMode, required this.onToggleTheme});

  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  @override
  ConsumerState<PatientProfileView> createState() => _PatientProfileViewState();
}

class _PatientProfileViewState extends ConsumerState<PatientProfileView> {
  static const List<String> _bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  static const List<String> _cities = [
    'Karachi',
    'Lahore',
    'Islamabad',
    'Rawalpindi',
    'Faisalabad',
    'Multan',
    'Peshawar',
    'Quetta',
    'Hyderabad',
    'Sialkot',
    'Gujranwala',
    'Bahawalpur',
    'Sargodha',
    'Sukkur',
    'Larkana',
  ];

  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _city = TextEditingController();
  String _gender = 'male';
  String _bloodGroup = '';
  bool _saving = false;
  bool _uploading = false;

  List<Map<String, dynamic>>? _sessions;
  bool _sessionsLoading = true;
  String? _busySessionId;
  bool _revokingAll = false;

  Map<String, dynamic> get _user => ref.read(sessionProvider).user;
  String get _email => _user['email']?.toString() ?? '';

  static String _localPhone(Object? value) => (value?.toString() ?? '').replaceFirst(RegExp(r'^\+92'), '').trim();

  @override
  void initState() {
    super.initState();
    _fillFrom(_user);
    _loadSessions();
  }

  void _fillFrom(Map<String, dynamic> user) {
    _name.text = user['name']?.toString() ?? '';
    _phone.text = _localPhone(user['phone']);
    _city.text = (user['city'] ?? user['location'])?.toString() ?? '';
    final gender = user['gender']?.toString().toLowerCase() ?? '';
    _gender = const ['male', 'female', 'other'].contains(gender) ? gender : 'male';
    final blood = user['bloodGroup']?.toString() ?? '';
    _bloodGroup = _bloodGroups.contains(blood) ? blood : '';
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _city.dispose();
    _cityFocus.dispose();
    super.dispose();
  }

  void _toast(String message, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: const TextStyle(fontWeight: FontWeight.w700)),
        backgroundColor: error ? const Color(0xFFEF4444) : const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  // ------------------------------------------------------------- saving

  /// Same rule as the web: a changed field needs the email code first.
  bool get _hasChanges {
    final user = _user;
    String norm(Object? v) => v?.toString().trim() ?? '';
    return norm(user['name']) != _name.text.trim() ||
        _localPhone(user['phone']) != _phone.text.trim() ||
        norm(user['city'] ?? user['location']) != _city.text.trim() ||
        norm(user['gender']).toLowerCase() != _gender ||
        norm(user['bloodGroup']) != _bloodGroup;
  }

  Future<void> _onSavePressed() async {
    if (_saving) return;
    if (_hasChanges) {
      final verified = await showDialog<bool>(
        context: context,
        barrierDismissible: false,
        builder: (_) => _SecurityCheckDialog(email: _email),
      );
      if (verified != true) return;
    }
    await _performUpdate();
  }

  Future<void> _performUpdate() async {
    setState(() => _saving = true);
    try {
      // The web sends the phone as +92 followed by the number without leading zeros.
      final digits = _phone.text.trim();
      final phone = digits.isEmpty
          ? null
          : (digits.startsWith('+92') ? digits : '+92${digits.replaceFirst(RegExp(r'^0+'), '')}');
      await ref
          .read(patientRepositoryProvider)
          .updateProfile(name: _name.text, phone: phone, city: _city.text, gender: _gender, bloodGroup: _bloodGroup);
      await ref.read(sessionProvider.notifier).refreshProfile();
      if (mounted) setState(() => _fillFrom(_user));
      _toast('Profile saved successfully!'.tr);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  // -------------------------------------------------------------- photo

  Future<void> _pickPhoto() async {
    if (_uploading) return;
    final XFile? file;
    try {
      file = await ImagePicker().pickImage(
        source: ImageSource.gallery,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 85,
      );
    } on PlatformException {
      _toast('Failed to process image'.tr, error: true);
      return;
    }
    if (file == null || !mounted) return;
    final bytes = await file.readAsBytes();
    if (!mounted) return;

    // web: "Photo Preview — Looks good? Confirm to update your profile photo."
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(34)),
        child: Padding(
          padding: const EdgeInsets.all(27.2),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'PHOTO PREVIEW'.tr,
                style: WebType.heading(size: 25.5, letterSpacing: -1.275, color: AppColors.slate900),
              ),
              const SizedBox(height: 17),
              ClipOval(child: Image.memory(bytes, width: 136, height: 136, fit: BoxFit.cover)),
              const SizedBox(height: 13.6),
              Text(
                'Looks good? Confirm to update your profile photo.'.tr,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w600, color: AppColors.slate500),
              ),
              const SizedBox(height: 20.4),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(onPressed: () => Navigator.of(ctx).pop(false), child: Text('CANCEL'.tr)),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () => Navigator.of(ctx).pop(true),
                      child: Text('UPDATE PHOTO'.tr),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _uploading = true);
    try {
      await ref
          .read(patientRepositoryProvider)
          .uploadProfileImage(
            bytes: bytes,
            filename: file.name.isNotEmpty ? file.name : 'profile.jpg',
            mimeType: file.mimeType,
          );
      await ref.read(sessionProvider.notifier).refreshProfile();
      _toast('Profile photo updated!'.tr);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  // ----------------------------------------------------------- sessions

  Future<void> _loadSessions() async {
    if (mounted) setState(() => _sessionsLoading = true);
    try {
      final list = await ref.read(patientRepositoryProvider).fetchSessions();
      if (mounted) setState(() => _sessions = list);
    } on ApiException catch (e) {
      _toast(e.kind == ApiErrorKind.unauthorized ? e.message : 'Could not load devices'.tr, error: true);
    } finally {
      if (mounted) setState(() => _sessionsLoading = false);
    }
  }

  Future<void> _revokeSession(Map<String, dynamic> session) async {
    final id = session['id']?.toString() ?? '';
    setState(() => _busySessionId = id);
    try {
      if (session['isCurrent'] == true) {
        // Signing out this device is a normal logout.
        await ref.read(sessionProvider.notifier).logout();
        return;
      }
      await ref.read(patientRepositoryProvider).revokeSession(id);
      _toast('Device signed out'.tr);
      await _loadSessions();
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _busySessionId = null);
    }
  }

  Future<void> _revokeMany({required bool all}) async {
    setState(() => _revokingAll = true);
    try {
      await ref.read(patientRepositoryProvider).revokeOtherSessions(all: all);
      if (all) {
        await ref.read(sessionProvider.notifier).logout();
        return;
      }
      _toast('Other devices signed out'.tr);
      await _loadSessions();
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _revokingAll = false);
    }
  }

  static String _formatWhen(Object? value) {
    final dt = DateTime.tryParse(value?.toString() ?? '')?.toLocal();
    if (dt == null) return '';
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inMinutes < 60) return '{n} min ago'.trf({'n': diff.inMinutes});
    if (diff.inHours < 24) return '{n} h ago'.trf({'n': diff.inHours});
    return '${dt.day}/${dt.month}/${dt.year}';
  }

  // -------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final user = session.user;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 110),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 761.6), // max-w-4xl
          // `mt-20`, then the photo is pulled up by `-mt-[5rem]`
          child: Padding(
            padding: const EdgeInsets.only(top: 68),
            child: Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.topCenter,
              children: [
                Container(
                  width: double.infinity,
                  // `p-6`; extra top room for the overlapping photo (`mb-10` under it)
                  padding: const EdgeInsets.fromLTRB(20.4, 81.6 - 47.6 + 34, 20.4, 20.4),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate900 : Colors.white,
                    borderRadius: BorderRadius.circular(20.4), // rounded-3xl
                    border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate50),
                    boxShadow: AppColors.shadowElevated, // shadow-xl
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // `text-2xl font-black uppercase tracking-tight`
                      Text(
                        session.userName.tr.toUpperCase(),
                        textAlign: TextAlign.center,
                        style: WebType.heading(
                          size: 20.4,
                          letterSpacing: -0.51,
                          height: 1.3,
                          color: isDark ? AppColors.slate100 : AppColors.slate900,
                        ),
                      ),
                      if (_email.isNotEmpty)
                        Text(
                          _email.tr,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            color: AppColors.slate400,
                          ),
                        ),
                      const SizedBox(height: 34), // mb-10

                      _label('Full Name', isDark),
                      _input(isDark: isDark, controller: _name),
                      const SizedBox(height: 27.2), // space-y-8

                      if (_email.isNotEmpty) ...[
                        _label('Email Address (Non-Updatable)', isDark),
                        // disabled: `bg-slate-100/50 text-slate-500 border-2 border-slate-100`
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 13.6),
                          decoration: BoxDecoration(
                            color: isDark
                                ? AppColors.slate800.withValues(alpha: 0.5)
                                : AppColors.slate100.withValues(alpha: 0.5),
                            borderRadius: BorderRadius.circular(13.6),
                            border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate100, width: 2),
                          ),
                          child: Text(
                            _email.tr,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13.6,
                              fontWeight: FontWeight.w700,
                              color: isDark ? AppColors.slate400 : AppColors.slate500,
                            ),
                          ),
                        ),
                        const SizedBox(height: 3.4),
                        Padding(
                          padding: EdgeInsets.symmetric(horizontal: 6.8),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(top: 2),
                                child: Icon(LucideIcons.alertCircle, size: 10.2, color: Color(0xCCD97706)),
                              ),
                              SizedBox(width: 5.1),
                              Expanded(
                                child: Text(
                                  'SECURITY: EMAIL CAN ONLY BE UPDATED BY CONTACT IN FOOTER'.tr,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 1.0,
                                    color: Color(0xCCD97706), // amber-600 at 80%
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 27.2),
                      ],

                      _label('Phone Number', isDark),
                      // `+92` prefix box, then the number
                      Container(
                        clipBehavior: Clip.antiAlias,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(13.6),
                          border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate100),
                          boxShadow: AppColors.shadowSoft,
                        ),
                        child: IntrinsicHeight(
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 13.6),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: isDark ? AppColors.slate800 : AppColors.slate100,
                                  border: Border(
                                    right: BorderSide(color: isDark ? AppColors.slate700 : AppColors.slate200),
                                  ),
                                ),
                                child: const Text(
                                  '+92',
                                  style: TextStyle(
                                    fontSize: 10.2,
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.slate400,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: _input(
                                  isDark: isDark,
                                  controller: _phone,
                                  hint: '03XXXXXXXXX'.tr,
                                  keyboardType: TextInputType.phone,
                                  maxLength: 11,
                                  bare: true,
                                  formatters: [FilteringTextInputFormatter.digitsOnly],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 20.4), // gap-6

                      _label('City / Location', isDark),
                      // text field with the web's city suggestions (datalist)
                      LayoutBuilder(
                        builder: (context, constraints) => RawAutocomplete<String>(
                          textEditingController: _city,
                          focusNode: _cityFocus,
                          optionsBuilder: (value) {
                            final q = value.text.trim().toLowerCase();
                            if (q.isEmpty) return _cities;
                            return _cities.where((c) => c.toLowerCase().contains(q));
                          },
                          fieldViewBuilder: (context, controller, focusNode, onSubmit) => _input(
                            isDark: isDark,
                            controller: controller,
                            focusNode: focusNode,
                            hint: 'Enter your city'.tr,
                          ),
                          optionsViewBuilder: (context, onSelected, options) => Align(
                            alignment: Alignment.topLeft,
                            child: Material(
                              elevation: 8,
                              color: isDark ? AppColors.slate800 : Colors.white,
                              borderRadius: BorderRadius.circular(13.6),
                              child: ConstrainedBox(
                                constraints: BoxConstraints(maxHeight: 200, maxWidth: constraints.maxWidth),
                                child: ListView(
                                  padding: EdgeInsets.zero,
                                  shrinkWrap: true,
                                  children: [
                                    for (final city in options)
                                      ListTile(
                                        dense: true,
                                        title: Text(
                                          city.tr,
                                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                        ),
                                        onTap: () => onSelected(city),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 27.2),

                      // `grid grid-cols-2 gap-6`
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                _label('Gender', isDark),
                                _select(
                                  isDark: isDark,
                                  value: _gender,
                                  items: const {'male': 'Male', 'female': 'Female', 'other': 'Other'},
                                  onChanged: (v) => setState(() => _gender = v),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 20.4),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                _label('Blood Type', isDark),
                                _select(
                                  isDark: isDark,
                                  value: _bloodGroup,
                                  items: {'': 'Select Blood Type', for (final b in _bloodGroups) b: b},
                                  onChanged: (v) => setState(() => _bloodGroup = v),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 27.2 + 20.4), // space-y-8 + pt-6

                      _buildSaveButton(),

                      // Health Record — the classic passport document, as on
                      // the web's My Health page.
                      _buildHealthRecord(isDark),

                      // Appearance — `mt-12 pt-10 border-t-2 border-slate-100`
                      Container(
                        margin: const EdgeInsets.only(top: 40.8 + 27.2),
                        padding: const EdgeInsets.only(top: 34),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate100, width: 2),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                const Icon(LucideIcons.sparkles, size: 20.4, color: AppColors.primary),
                                const SizedBox(width: 10.2 + 10.2),
                                Expanded(
                                  child: Text(
                                    'APPEARANCE SETTINGS'.tr,
                                    style: WebType.heading(
                                      size: 17,
                                      letterSpacing: -0.425,
                                      color: isDark ? AppColors.slate100 : AppColors.slate900,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 20.4),
                            _buildThemeRow(isDark),
                          ],
                        ),
                      ),

                      _buildSessions(isDark),
                      const SizedBox(height: 16),
                      _buildDangerZone(),
                    ],
                  ),
                ),

                // Photo — `w-24 h-24 rounded-full shadow-2xl`, pulled above the card
                Positioned(top: -34, child: _buildPhoto(user, isDark)),
              ],
            ),
          ),
        ),
      ),
    );
  }

  final FocusNode _cityFocus = FocusNode();

  Widget _buildPhoto(Map<String, dynamic> user, bool isDark) {
    final raw = user['profileImage']?.toString() ?? '';
    String? url;
    if (raw.isNotEmpty && raw != 'null' && !raw.contains('dicebear')) {
      url = raw.startsWith('http')
          ? raw
          : '${Env.serverOrigin}/${raw.replaceAll(r'\', '/').replaceFirst(RegExp(r'^/+'), '')}';
    }

    const placeholder = DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFEFF6FF), Color(0xFFEEF2FF)], // blue-50 → indigo-50
        ),
      ),
      child: Center(
        child: Icon(LucideIcons.user, size: 40.8, color: Color(0xFFBFDBFE)), // blue-200
      ),
    );

    return SizedBox(
      width: 81.6,
      height: 81.6,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, boxShadow: AppColors.shadowModal),
            child: ClipOval(
              child: SizedBox.expand(
                child: url == null
                    ? placeholder
                    : CachedNetworkImage(
                        imageUrl: url,
                        fit: BoxFit.cover,
                        placeholder: (_, _) => placeholder,
                        errorWidget: (_, _, _) => placeholder,
                      ),
              ),
            ),
          ),
          // Camera — `absolute bottom-1 right-1 p-3 bg-[#38b6ff] rounded-full shadow-xl`
          Positioned(
            right: -6,
            bottom: -6,
            child: Material(
              color: AppColors.primary,
              shape: const CircleBorder(),
              elevation: 8,
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: _pickPhoto,
                child: Padding(
                  padding: const EdgeInsets.all(10.2),
                  child: _uploading
                      ? const SizedBox(
                          width: 17,
                          height: 17,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(LucideIcons.camera, size: 17, color: Colors.white),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// `text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2`.
  static Widget _label(String text, bool isDark) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(6.8, 0, 6.8, 6.8),
      child: Text(
        text.tr.toUpperCase(),
        style: TextStyle(
          fontSize: 11.9,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.2975,
          color: isDark ? AppColors.slate300 : AppColors.slate700,
        ),
      ),
    );
  }

  /// `px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 border border-slate-100`.
  static Widget _input({
    required bool isDark,
    required TextEditingController controller,
    FocusNode? focusNode,
    String? hint,
    TextInputType? keyboardType,
    int? maxLength,
    bool bare = false,
    List<TextInputFormatter>? formatters,
  }) {
    final radius = bare ? BorderRadius.zero : BorderRadius.circular(13.6);
    OutlineInputBorder border(Color color, [double width = 1]) => OutlineInputBorder(
      borderRadius: radius,
      borderSide: bare ? BorderSide.none : BorderSide(color: color, width: width),
    );
    final idle = isDark ? AppColors.slate700 : AppColors.slate100;

    return TextField(
      controller: controller,
      focusNode: focusNode,
      keyboardType: keyboardType,
      maxLength: maxLength,
      inputFormatters: formatters,
      cursorColor: AppColors.primary,
      style: TextStyle(
        fontSize: 13.6,
        fontWeight: FontWeight.w700,
        color: isDark ? AppColors.slate200 : AppColors.slate800,
      ),
      decoration: InputDecoration(
        isDense: true,
        counterText: '',
        hintText: hint,
        hintStyle: const TextStyle(fontSize: 13.6, fontWeight: FontWeight.w700, color: AppColors.slate400),
        filled: true,
        fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
        contentPadding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 13.6),
        border: border(idle),
        enabledBorder: border(idle),
        // `focus:ring-4 focus:ring-blue-100`
        focusedBorder: border(const Color(0xFFDBEAFE), 3),
      ),
    );
  }

  static Widget _select({
    required bool isDark,
    required String value,
    required Map<String, String> items,
    required ValueChanged<String> onChanged,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20.4),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : AppColors.slate50,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: value,
          isExpanded: true,
          isDense: false,
          itemHeight: 48,
          dropdownColor: isDark ? AppColors.slate800 : Colors.white,
          icon: const Icon(LucideIcons.chevronDown, size: 14, color: AppColors.slate400),
          style: TextStyle(
            fontSize: 13.6,
            fontWeight: FontWeight.w700,
            color: isDark ? AppColors.slate200 : AppColors.slate800,
          ),
          items: [
            for (final entry in items.entries)
              DropdownMenuItem(
                value: entry.key,
                child: Text(entry.value, maxLines: 1, overflow: TextOverflow.ellipsis),
              ),
          ],
          onChanged: (v) {
            if (v != null) onChanged(v);
          },
        ),
      ),
    );
  }

  /// `py-5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] rounded-[2rem]
  /// font-black uppercase tracking-widest`.
  Widget _buildSaveButton() {
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFF38B6FF), Color(0xFF0F172A)]),
        borderRadius: BorderRadius.circular(27.2),
        boxShadow: const [
          BoxShadow(color: Color(0x6638B6FF), blurRadius: 50, offset: Offset(0, 20), spreadRadius: -15),
        ],
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: BorderRadius.circular(27.2),
          onTap: _saving ? null : _onSavePressed,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 17),
            child: Text(
              _saving ? 'PROCESSING...' : 'SAVE PROFILE CHANGES',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 13.6,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.36,
                color: Colors.white,
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// `p-4 bg-gradient-to-br from-slate-50 to-white rounded-[2.5rem] border`.
  Widget _buildThemeRow(bool isDark) {
    final dark = widget.isDarkMode;
    return Container(
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark ? [AppColors.slate800, AppColors.slate900] : [AppColors.slate50, Colors.white],
        ),
        borderRadius: BorderRadius.circular(34),
        border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Row(
        children: [
          Container(
            width: 40.8,
            height: 40.8,
            decoration: BoxDecoration(
              color: dark ? const Color(0xFF3B82F6).withValues(alpha: 0.2) : const Color(0xFFFEF3C7), // amber-100
              borderRadius: BorderRadius.circular(20.4),
            ),
            child: Icon(
              dark ? LucideIcons.moon : LucideIcons.sun,
              size: 20.4,
              color: dark ? const Color(0xFF60A5FA) : const Color(0xFFD97706),
            ),
          ),
          const SizedBox(width: 13.6),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'THEME MODE'.tr,
                  style: WebType.heading(
                    size: 13.6,
                    letterSpacing: -0.34,
                    color: isDark ? AppColors.slate100 : AppColors.slate900,
                  ),
                ),
                const SizedBox(height: 3.4),
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: 'CURRENTLY: '.tr),
                      TextSpan(
                        text: dark ? 'DARK' : 'LIGHT',
                        style: TextStyle(color: dark ? AppColors.primary : const Color(0xFFF59E0B)),
                      ),
                    ],
                  ),
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.0,
                    color: isDark ? AppColors.slate400 : AppColors.slate500,
                  ),
                ),
              ],
            ),
          ),
          Switch(value: dark, activeThumbColor: AppColors.primary, onChanged: (_) => widget.onToggleTheme()),
        ],
      ),
    );
  }

  /// web: `ActiveSessionsPanel` — "Active devices".
  /// Legal pages and "Delete my account" (required by the app stores).
  // -------------------------------------------------------- health record

  /// The classic Health Passport document with status + Edit details —
  /// the web's My Health content, right inside the profile.
  Widget _buildHealthRecord(bool isDark) {
    final user = _user;
    final completed = user['basicsCompleted'] == true;
    final chip = completed ? AppColors.success : const Color(0xFFF59E0B);
    return Container(
      margin: const EdgeInsets.only(top: 40.8),
      padding: const EdgeInsets.only(top: 34),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate100, width: 2),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(LucideIcons.heartPulse, size: 20.4, color: AppColors.secondary),
              const SizedBox(width: 20.4),
              Expanded(
                child: Text(
                  'HEALTH RECORD'.tr,
                  style: WebType.heading(
                    size: 17,
                    letterSpacing: -0.425,
                    color: isDark ? AppColors.slate100 : AppColors.slate900,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: chip.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(color: chip.withValues(alpha: 0.4)),
                ),
                child: Text(
                  (completed ? 'Complete' : 'Incomplete').tr.toUpperCase(),
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                    color: chip,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            'The basic facts your doctor sees at every visit'.tr,
            style: const TextStyle(fontSize: 12.5, height: 1.45, color: AppColors.slate500),
          ),
          const SizedBox(height: 18),
          Align(
            alignment: Alignment.centerLeft,
            child: HealthPassportCard(
              name: user['name']?.toString(),
              patientId: user['_id']?.toString() ?? user['id']?.toString(),
              rows: healthPassportRows(user),
              sealed: completed,
            ),
          ),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: isDark ? AppColors.secondary : const Color(0xFF3F7D23),
              side: BorderSide(color: AppColors.secondary.withValues(alpha: 0.6)),
              padding: const EdgeInsets.symmetric(vertical: 13),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _editHealthRecord,
            icon: const Icon(LucideIcons.pencil, size: 15),
            label: Text(
              'Edit details'.tr,
              style: const TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.8, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _editHealthRecord() async {
    final saved = await HealthPassportQuestionnaire.show(context, initial: _user);
    if (saved == true && mounted) {
      await ref.read(sessionProvider.notifier).refreshProfile();
      if (mounted) setState(() => _fillFrom(_user));
    }
  }

  Widget _buildDangerZone() {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      key: const Key('profile-account-section'),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Full-width labeled logout — visible on the page itself, like the
          // web's row under the account card.
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              key: const Key('logout'),
              icon: const Icon(LucideIcons.logOut, size: 17, color: AppColors.red600),
              label: Text(
                'LOGOUT'.tr,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1,
                  color: AppColors.red600,
                ),
              ),
              style: OutlinedButton.styleFrom(
                backgroundColor: AppColors.red600.withValues(alpha: 0.06),
                side: const BorderSide(color: Color(0xFFFECACA)),
                padding: const EdgeInsets.symmetric(vertical: 13.6),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: () async {
                await ref.read(sessionProvider.notifier).logout();
              },
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Privacy and account'.tr,
            style: TextStyle(
                fontSize: 14, fontWeight: FontWeight.w900, color: isDark ? AppColors.slate100 : AppColors.slate900),
          ),
          const SizedBox(height: 6),
          Wrap(
            children: [
              TextButton(onPressed: () => LegalLinks.open(LegalLinks.privacy), child: Text('Privacy Policy'.tr)),
              TextButton(onPressed: () => LegalLinks.open(LegalLinks.terms), child: Text('Terms of Service'.tr)),
              TextButton(onPressed: () => LegalLinks.open(LegalLinks.help), child: Text('Help Center'.tr)),
            ],
          ),
          const Divider(height: 20, color: AppColors.slate100),
          Text(
            'Delete my account'.tr,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFB91C1C)),
          ),
          const SizedBox(height: 4),
          Text(
            'This removes your profile, chats, questions and upcoming appointments for good. It cannot be undone.'.tr,
            style: const TextStyle(fontSize: 12.5, height: 1.4, color: AppColors.slate500),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const Key('delete-account'),
            style: OutlinedButton.styleFrom(
              foregroundColor: const Color(0xFFB91C1C),
              side: const BorderSide(color: Color(0xFFFECACA)),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _confirmDeleteAccount,
            icon: const Icon(LucideIcons.trash2, size: 16),
            label: Text('Delete my account'.tr, style: const TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  Future<void> _confirmDeleteAccount() async {
    final user = ref.read(sessionProvider).user;
    final usesGoogle = user['signsInWithGoogle'] == true;
    final usesApple = user['signsInWithApple'] == true;
    final deleted = await showDialog<bool>(
      context: context,
      builder: (_) => _DeleteAccountDialog(needsPassword: !usesGoogle && !usesApple, confirmWithApple: usesApple),
    );
    if (deleted == true && mounted) {
      await ref.read(sessionProvider.notifier).logout();
    }
  }

  Widget _buildSessions(bool isDark) {
    final sessions = _sessions ?? const <Map<String, dynamic>>[];
    final others = sessions.where((s) => s['isCurrent'] != true).length;

    return Container(
      margin: const EdgeInsets.only(top: 27.2), // mt-8
      padding: const EdgeInsets.only(top: 20.4), // pt-6
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: isDark ? AppColors.slate800 : const Color(0xFFF3F4F6))),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(LucideIcons.shield, size: 13.6, color: Color(0xFF3B82F6)),
                        const SizedBox(width: 6.8),
                        Text(
                          'Active devices'.tr,
                          style: WebType.heading(
                            size: 11.9,
                            color: isDark ? const Color(0xFFF3F4F6) : const Color(0xFF111827),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3.4),
                    Text(
                      'Devices where your DocLink account is signed in. Sign out any you do not recognize.'.tr,
                      style: TextStyle(fontSize: 10.2, height: 1.4, color: Color(0xFF6B7280)),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'Refresh'.tr,
                onPressed: _sessionsLoading ? null : _loadSessions,
                icon: const Icon(LucideIcons.refreshCw, size: 13.6, color: Color(0xFF9CA3AF)),
              ),
            ],
          ),
          const SizedBox(height: 13.6),
          if (_sessionsLoading && _sessions == null)
            Padding(
              padding: EdgeInsets.symmetric(vertical: 13.6),
              child: Row(
                children: [
                  SizedBox(
                    width: 13.6,
                    height: 13.6,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF9CA3AF)),
                  ),
                  SizedBox(width: 6.8),
                  Text('Loading devices…'.tr, style: TextStyle(fontSize: 11.9, color: Color(0xFF9CA3AF))),
                ],
              ),
            )
          else if (sessions.isEmpty)
            Padding(
              padding: EdgeInsets.symmetric(vertical: 6.8),
              child: Text(
                'No tracked sessions yet. Sign out and sign in again to start device tracking on this account.'.tr,
                style: TextStyle(fontSize: 11.9, height: 1.4, color: Color(0xFF6B7280)),
              ),
            )
          else
            for (final s in sessions)
              // `rounded-xl bg-gray-50 px-4 py-3`
              Container(
                margin: const EdgeInsets.only(bottom: 10.2),
                padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800.withValues(alpha: 0.8) : const Color(0xFFF9FAFB),
                  borderRadius: BorderRadius.circular(10.2),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: isDark ? AppColors.slate900 : Colors.white,
                        borderRadius: BorderRadius.circular(10.2),
                        border: Border.all(color: isDark ? AppColors.slate700 : const Color(0xFFF3F4F6)),
                      ),
                      child: Icon(
                        RegExp(
                              'android|iphone|ipad|app',
                              caseSensitive: false,
                            ).hasMatch(s['deviceLabel']?.toString() ?? '')
                            ? LucideIcons.smartphone
                            : LucideIcons.monitor,
                        size: 17,
                        color: AppColors.slate500,
                      ),
                    ),
                    const SizedBox(width: 10.2),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Wrap(
                            spacing: 6.8,
                            runSpacing: 3.4,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            children: [
                              Text(
                                (s['deviceLabel']?.toString().isNotEmpty ?? false)
                                    ? s['deviceLabel'].toString()
                                    : 'Web browser',
                                style: TextStyle(
                                  fontSize: 11.9,
                                  fontWeight: FontWeight.w700,
                                  color: isDark ? Colors.white : const Color(0xFF111827),
                                ),
                              ),
                              if (s['isCurrent'] == true)
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFECFDF5),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    'THIS DEVICE'.tr,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 0.5,
                                      color: Color(0xFF059669),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          Text(
                            '${'Last active {when}'.trf({'when': _formatWhen(s['lastActiveAt'])})}'
                            '${(s['ip']?.toString().isNotEmpty ?? false) ? ' · ${s['ip']}' : ''}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11, color: Color(0xFF6B7280)),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: _busySessionId == null ? () => _revokeSession(s) : null,
                      child: _busySessionId == s['id']?.toString()
                          ? const SizedBox(
                              width: 13.6,
                              height: 13.6,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFFEF4444)),
                            )
                          : Text(
                              'Sign out'.tr,
                              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: Color(0xFFEF4444)),
                            ),
                    ),
                  ],
                ),
              ),
          const SizedBox(height: 3.4),
          // `py-2.5 rounded-xl text-xs font-black uppercase tracking-wider`
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              foregroundColor: isDark ? const Color(0xFFE5E7EB) : const Color(0xFF374151),
              side: BorderSide(color: isDark ? AppColors.slate700 : const Color(0xFFE5E7EB)),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
              padding: const EdgeInsets.symmetric(vertical: 8.5),
            ),
            onPressed: (_revokingAll || others == 0) ? null : () => _revokeMany(all: false),
            child: Text(
              'SIGN OUT OTHER DEVICES'.tr,
              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, letterSpacing: 0.51),
            ),
          ),
          const SizedBox(height: 6.8),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFEF4444),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
              padding: const EdgeInsets.symmetric(vertical: 8.5),
            ),
            onPressed: (_revokingAll || sessions.isEmpty) ? null : () => _revokeMany(all: true),
            icon: _revokingAll
                ? const SizedBox(
                    width: 13.6,
                    height: 13.6,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Icon(LucideIcons.logOut, size: 13.6),
            label: Text(
              'SIGN OUT ALL DEVICES'.tr,
              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, letterSpacing: 0.51),
            ),
          ),
          const SizedBox(height: 10.2),
          Text(
            'Auto-logout: you will be signed out after 1 hour of inactivity on this device.'.tr,
            style: TextStyle(fontSize: 11, height: 1.4, color: Color(0xFF9CA3AF)),
          ),
        ],
      ),
    );
  }
}

/// web: "Security Check — Protecting your profile". Emails a 6-digit code to
/// the account and returns true once it has been verified.
class _SecurityCheckDialog extends ConsumerStatefulWidget {
  const _SecurityCheckDialog({required this.email});

  final String email;

  @override
  ConsumerState<_SecurityCheckDialog> createState() => _SecurityCheckDialogState();
}

class _SecurityCheckDialogState extends ConsumerState<_SecurityCheckDialog> {
  final _otp = TextEditingController();
  bool _sent = false;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _otp.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(patientRepositoryProvider).sendProfileOtp(widget.email);
      if (mounted) setState(() => _sent = true);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verify() async {
    if (_otp.text.trim().length != 6) {
      setState(() => _error = 'Please enter valid 6-digit code'.tr);
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(patientRepositoryProvider).verifyProfileOtp(email: widget.email, otp: _otp.text.trim());
      if (mounted) Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.all(13.6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(34)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(27.2),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Container(
                    width: 40.8,
                    height: 40.8,
                    decoration: BoxDecoration(
                      color: AppColors.primary.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(13.6),
                    ),
                    child: const Icon(LucideIcons.shieldCheck, size: 20.4, color: AppColors.primary),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'SECURITY CHECK'.tr,
                          style: WebType.heading(size: 17, letterSpacing: -0.425, color: AppColors.slate900),
                        ),
                        Text(
                          'PROTECTING YOUR PROFILE'.tr,
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.9,
                            color: AppColors.slate400,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: _busy ? null : () => Navigator.of(context).pop(false),
                    icon: const Icon(LucideIcons.x, size: 18, color: AppColors.slate400),
                  ),
                ],
              ),
              const SizedBox(height: 17),
              Text(
                'You are updating your profile information. Please verify your identity via email OTP to proceed.'.tr,
                style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w600, height: 1.5, color: AppColors.slate500),
              ),
              const SizedBox(height: 17),
              if (!_sent) ...[
                Text(
                  'VERIFY VIA EMAIL'.tr,
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 3.4),
                Text(
                  widget.email.tr,
                  style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w800, color: AppColors.slate800),
                ),
              ] else ...[
                Text(
                  'ENTER 6-DIGIT CODE'.tr,
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 6.8),
                TextField(
                  controller: _otp,
                  autofocus: true,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  style: const TextStyle(
                    fontSize: 20.4,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 10,
                    color: AppColors.slate900,
                  ),
                  decoration: InputDecoration(
                    counterText: '',
                    filled: true,
                    fillColor: AppColors.slate50,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(13.6),
                      borderSide: const BorderSide(color: AppColors.slate100),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(13.6),
                      borderSide: const BorderSide(color: AppColors.slate100),
                    ),
                  ),
                ),
              ],
              if (_error != null) ...[
                const SizedBox(height: 10.2),
                Text(
                  _error!,
                  style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: Color(0xFFDC2626)),
                ),
              ],
              const SizedBox(height: 17),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
                  padding: const EdgeInsets.symmetric(vertical: 13.6),
                ),
                onPressed: _busy ? null : (_sent ? _verify : _send),
                child: Text(
                  _sent
                      ? (_busy ? 'VERIFYING...' : 'VERIFY & SAVE PROFILE')
                      : (_busy ? 'SENDING...' : 'SEND VERIFICATION CODE'),
                  style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, letterSpacing: 1.02),
                ),
              ),
              if (_sent)
                TextButton(
                  onPressed: _busy ? null : () => setState(() => _sent = false),
                  child: Text(
                    'Change email or Resend code'.tr,
                    style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Explains what deletion removes, asks for the password (unless the account
/// signs in with Google) and the word DELETE, then deletes the account.
class _DeleteAccountDialog extends ConsumerStatefulWidget {
  const _DeleteAccountDialog({required this.needsPassword, this.confirmWithApple = false});

  final bool needsPassword;

  /// Apple accounts confirm with Apple once more; the fresh code lets the
  /// server revoke DocLink's Apple access (Apple requires this).
  final bool confirmWithApple;

  @override
  ConsumerState<_DeleteAccountDialog> createState() => _DeleteAccountDialogState();
}

class _DeleteAccountDialogState extends ConsumerState<_DeleteAccountDialog> {
  final _password = TextEditingController();
  final _word = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _password.dispose();
    _word.dispose();
    super.dispose();
  }

  bool get _ready =>
      _word.text.trim().toUpperCase() == 'DELETE' && (!widget.needsPassword || _password.text.isNotEmpty);

  Future<void> _delete() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      String? appleCode;
      if (widget.confirmWithApple && AppleAuth.isAvailable) {
        appleCode = await AppleAuth.authorizationCodeForDeletion();
        if (appleCode == null) return; // cancelled on Apple's sheet
      }
      await ref.read(patientRepositoryProvider).deleteAccount(
            password: widget.needsPassword ? _password.text : null,
            appleAuthorizationCode: appleCode,
          );
      if (mounted) Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    Widget line(IconData icon, Color color, String text) => Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 15, color: color),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text.tr, style: const TextStyle(fontSize: 13, height: 1.35, color: AppColors.slate600)),
          ),
        ],
      ),
    );
    return AlertDialog(
      key: const Key('delete-account-dialog'),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      title: Text('Delete your account?'.tr, style: const TextStyle(fontWeight: FontWeight.w900)),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            line(
              LucideIcons.trash2,
              const Color(0xFFB91C1C),
              'Removed for good: your profile, chats, questions and upcoming appointments.',
            ),
            line(
              LucideIcons.fileText,
              AppColors.slate500,
              'Kept: completed visit records held by your doctor, as medical records.',
            ),
            const SizedBox(height: 10),
            if (widget.needsPassword) ...[
              TextField(
                key: const Key('delete-account-password'),
                controller: _password,
                obscureText: true,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(labelText: 'Password'.tr, border: const OutlineInputBorder()),
              ),
              const SizedBox(height: 10),
            ],
            TextField(
              key: const Key('delete-account-word'),
              controller: _word,
              textCapitalization: TextCapitalization.characters,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(labelText: 'Type DELETE to confirm'.tr, border: const OutlineInputBorder()),
            ),
            if (_error != null) ...[
              const SizedBox(height: 8),
              Text(
                _error!,
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Color(0xFFB91C1C)),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: _busy ? null : () => Navigator.of(context).pop(false), child: Text('Keep my account'.tr)),
        FilledButton(
          key: const Key('delete-account-confirm'),
          style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626)),
          onPressed: _ready && !_busy ? _delete : null,
          child: _busy
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : Text('Delete'.tr),
        ),
      ],
    );
  }
}
