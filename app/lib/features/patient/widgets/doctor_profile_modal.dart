import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/patient_repository.dart';
import '../models/doctor_model.dart';
import '../../../core/l10n/app_lang.dart';

/// A doctor's public profile.
///
/// Mirrors `DoctorPublicProfile.jsx`: a centred window with a pastel header
/// band, the photo overlapping it, three tabs (Overview, Clinical Info,
/// Patient Reviews) and a footer with the fee, a chat button and the booking
/// button (red "Emergency" when the doctor is on emergency duty). The profile
/// and the reviews are loaded from the backend, like the web does.
/// Sizes are the web's Tailwind values at 1rem = 13.6px.
class DoctorProfileModal extends ConsumerStatefulWidget {
  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback onChat;

  /// Booking from the red "Emergency" button; defaults to [onBook].
  final VoidCallback? onBookUrgent;

  const DoctorProfileModal({
    super.key,
    required this.doctor,
    required this.onBook,
    required this.onChat,
    this.onBookUrgent,
  });

  /// Opens the profile the way the web does: a centred window over a dimmed,
  /// `bg-slate-900/60` backdrop with `p-3` around it.
  static Future<void> show(
    BuildContext context, {
    required DoctorModel doctor,
    required VoidCallback onBook,
    required VoidCallback onChat,
    VoidCallback? onBookUrgent,
  }) {
    return showDialog<void>(
      context: context,
      barrierColor: const Color(0x990F172A),
      builder: (_) => DoctorProfileModal(
        doctor: doctor,
        onBook: onBook,
        onChat: onChat,
        onBookUrgent: onBookUrgent,
      ),
    );
  }

  @override
  ConsumerState<DoctorProfileModal> createState() => _DoctorProfileModalState();
}

class _DoctorProfileModalState extends ConsumerState<DoctorProfileModal> {
  static const Color _blue = AppColors.primary;
  static const Color _emerald500 = Color(0xFF10B981);

  int _tab = 0;
  Map<String, dynamic> _detail = const {};
  List<Map<String, dynamic>> _reviews = const [];
  bool _reviewsLoading = true;
  ApiException? _reviewsError;

  DoctorModel get _doctor => widget.doctor;

  @override
  void initState() {
    super.initState();
    _loadReviews();
    _loadDetail();
  }

  Future<void> _loadReviews() async {
    setState(() {
      _reviewsLoading = true;
      _reviewsError = null;
    });
    try {
      final list = await ref.read(patientRepositoryProvider).fetchDoctorReviews(_doctor.id);
      if (mounted) setState(() => _reviews = list);
    } on ApiException catch (e) {
      if (mounted) setState(() => _reviewsError = e);
    } finally {
      if (mounted) setState(() => _reviewsLoading = false);
    }
  }

  /// Secondary, like the web: the card data is shown at once and enriched
  /// with the full record (timings, patients treated) when it arrives.
  Future<void> _loadDetail() async {
    try {
      final data = await ref.read(patientRepositoryProvider).fetchDoctorDetail(_doctor.id);
      if (mounted) setState(() => _detail = data);
    } on ApiException {
      // The directory data already on screen stays.
    }
  }

  Future<void> _openDirections() async {
    final query = '${_clinicName.isEmpty ? 'Clinic' : _clinicName}, ${_doctor.address} ${_doctor.city}';
    final uri = Uri.parse(
      'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}',
    );
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {}
  }

  String get _clinicName {
    final fromDetail = _detail['clinicName']?.toString() ?? '';
    return fromDetail.isNotEmpty ? fromDetail : _doctor.clinicName;
  }

  int get _patientsTreated {
    for (final key in const ['totalPatients', 'completedAppointments', 'patientsCount']) {
      final v = _detail[key];
      if (v is num && v > 0) return v.toInt();
    }
    return 0;
  }

  /// The rating shown in the header and stats (reviews average once loaded).
  String get _displayRating {
    if (_reviews.isNotEmpty) {
      final sum = _reviews.fold<double>(
        0,
        (total, r) => total + (r['rating'] is num ? (r['rating'] as num).toDouble() : 0),
      );
      return (sum / _reviews.length).toStringAsFixed(1);
    }
    return _doctor.rating.toStringAsFixed(1);
  }

  int get _reviewCount => _reviews.isNotEmpty ? _reviews.length : _doctor.numReviews;

  // ------------------------------------------------------------ timings

  /// The web's `getEnabledBlocks`: the enabled time blocks of a day.
  static List<(String, String)> _enabledBlocks(Object? dayTiming) {
    if (dayTiming is! Map) return const [];
    final available = dayTiming['isAvailable'];
    if (!(available == true || available == 'true')) return const [];

    final blocks = dayTiming['blocks'];
    if (blocks is Map) {
      final out = <(String, String)>[];
      for (final key in const ['morning', 'afternoon', 'evening', 'night']) {
        final b = blocks[key];
        if (b is! Map) continue;
        if (!(b['enabled'] == true || b['enabled'] == 'true')) continue;
        final start = b['start']?.toString() ?? '';
        final end = b['end']?.toString() ?? '';
        final s = _minutes(start);
        final e = _minutes(end);
        if (s == null || e == null || e <= s) continue;
        out.add((start, end));
      }
      if (out.isNotEmpty) return out;
    }
    // Older records store one start/end pair per day.
    final start = (dayTiming['start'] ?? dayTiming['startTime'])?.toString() ?? '';
    final end = (dayTiming['end'] ?? dayTiming['endTime'])?.toString() ?? '';
    if (_minutes(start) != null && _minutes(end) != null) return [(start, end)];
    return const [];
  }

  static int? _minutes(String time) {
    final parts = time.split(':');
    if (parts.length < 2) return null;
    final h = int.tryParse(parts[0]);
    final m = int.tryParse(parts[1].replaceAll(RegExp(r'\D'), ''));
    if (h == null || m == null) return null;
    return h * 60 + m;
  }

  static String _formatTime(String time) {
    final parts = time.split(':');
    final hour = int.tryParse(parts.first);
    if (hour == null || parts.length < 2) return time;
    final suffix = hour >= 12 ? 'PM' : 'AM';
    final h12 = hour % 12 == 0 ? 12 : hour % 12;
    return '$h12:${parts[1]} $suffix';
  }

  // -------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);

    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.all(10.2), // p-3
      child: ConstrainedBox(
        // `max-w-4xl max-h-[92vh]`
        constraints: BoxConstraints(maxWidth: 761.6, maxHeight: size.height * 0.92),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20.4), // rounded-3xl
            border: Border.all(color: AppColors.slate200.withValues(alpha: 0.5)),
            boxShadow: AppColors.shadowModal,
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildHeader(),
              Flexible(
                child: ColoredBox(
                  color: const Color(0x80F8FAFC), // slate-50/50
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 20.4),
                    child: switch (_tab) {
                      0 => _buildOverview(),
                      1 => _buildClinicalInfo(),
                      _ => _buildReviews(),
                    },
                  ),
                ),
              ),
              _buildFooter(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Stack(
      children: [
        Column(
          children: [
            // `h-20 bg-gradient-to-r from-blue-50 via-sky-50 to-emerald-50 border-b`
            Container(
              height: 68,
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFFEFF6FF), Color(0xFFF0F9FF), Color(0xFFECFDF5)],
                ),
                border: Border(bottom: BorderSide(color: AppColors.slate100)),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 13.6),
              child: Column(
                children: [
                  // room for the photo that overlaps the band (`-mt-10`)
                  const SizedBox(height: 81.6 + 6.8 + 2 - 34),
                  const SizedBox(height: 10.2 + 3.4), // gap-3 + pt-1
                  // `text-xl font-black text-slate-800 tracking-tight`
                  Text(
                    _doctor.displayName.tr,
                    textAlign: TextAlign.center,
                    style: WebType.heading(
                      size: 17,
                      letterSpacing: -0.425,
                      color: AppColors.slate800,
                    ),
                  ),
                  const SizedBox(height: 1.7),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(LucideIcons.stethoscope, size: 11.9, color: _blue),
                      const SizedBox(width: 5.1),
                      Flexible(
                        child: Text(
                          _doctor.specialty.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            color: _blue,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6.8),
                  Wrap(
                    alignment: WrapAlignment.center,
                    spacing: 6.8,
                    runSpacing: 6.8,
                    children: [
                      if (_doctor.address.isNotEmpty)
                        _headerChip(
                          icon: LucideIcons.mapPin,
                          iconColor: AppColors.slate400,
                          child: Text(
                            _doctor.address.tr,
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: AppColors.slate500,
                            ),
                          ),
                        ),
                      _headerChip(
                        icon: LucideIcons.map,
                        iconColor: const Color(0xFF059669),
                        background: const Color(0xFFECFDF5),
                        border: const Color(0xFFA7F3D0),
                        onTap: _openDirections,
                        child: Text(
                          'Get Directions'.tr,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF059669),
                          ),
                        ),
                      ),
                      _headerChip(
                        icon: LucideIcons.star,
                        iconColor: const Color(0xFFFBBF24),
                        onTap: () => setState(() => _tab = 2),
                        child: Text.rich(
                          TextSpan(
                            children: [
                              TextSpan(
                                text: _displayRating,
                                style: const TextStyle(
                                  color: Color(0xFFD97706),
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              TextSpan(text: ' ($_reviewCount)'),
                            ],
                          ),
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: AppColors.slate500,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10.2 + 6.8), // mb-3 + pt-2
                  // Tabs — `gap-8 border-b`, active `text-[#38b6ff]` + 3px bar
                  Container(
                    width: double.infinity,
                    alignment: Alignment.centerLeft,
                    decoration: const BoxDecoration(
                      border: Border(bottom: BorderSide(color: AppColors.slate100)),
                    ),
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          for (final (index, label) in const [
                            (0, 'Overview'),
                            (1, 'Clinical Info'),
                            (2, 'Patient Reviews'),
                          ]) ...[
                            if (index > 0) const SizedBox(width: 27.2),
                            InkWell(
                              onTap: () => setState(() => _tab = index),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    label.tr,
                                    style: TextStyle(
                                      fontSize: 10.2,
                                      fontWeight: FontWeight.w700,
                                      color: _tab == index ? _blue : AppColors.slate400,
                                    ),
                                  ),
                                  const SizedBox(height: 10.2 - 3), // pb-3
                                  Container(
                                    height: 3,
                                    width: label.length * 5.8,
                                    decoration: BoxDecoration(
                                      color: _tab == index ? _blue : Colors.transparent,
                                      borderRadius:
                                          const BorderRadius.vertical(top: Radius.circular(999)),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        // Photo — `p-1 bg-white rounded-2xl shadow-xl -mt-10 border`, image `w-20 h-20 rounded-full`
        Positioned(
          top: 68 - 34,
          left: 0,
          right: 0,
          child: Center(
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  padding: const EdgeInsets.all(3.4),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(13.6),
                    border: Border.all(color: AppColors.slate100),
                    boxShadow: AppColors.shadowElevated,
                  ),
                  child: SizedBox(
                    // measured on the web: the avatar renders at `w-24` (81.6px)
                    width: 81.6,
                    height: 81.6,
                    child: ClipOval(
                      child: DoctorPhoto(
                        doctor: _doctor,
                        width: 256,
                        placeholderBackground: const Color(0xFFE5E7EB),
                        placeholderColor: Colors.white,
                      ),
                    ),
                  ),
                ),
                // verified — `bg-emerald-500 p-1 rounded-xl border-4 border-white`
                Positioned(
                  right: -6.8,
                  bottom: -3.4,
                  child: Container(
                    padding: const EdgeInsets.all(3.4),
                    decoration: BoxDecoration(
                      color: _emerald500,
                      borderRadius: BorderRadius.circular(10.2),
                      border: Border.all(color: Colors.white, width: 4),
                      boxShadow: AppColors.shadowMedium,
                    ),
                    child: const Icon(LucideIcons.shield, size: 10.2, color: Colors.white),
                  ),
                ),
              ],
            ),
          ),
        ),
        // Close — `absolute top-4 right-4 bg-white/50 rounded-full p-2.5 border`
        Positioned(
          top: 13.6,
          right: 13.6,
          child: Material(
            color: Colors.white.withValues(alpha: 0.5),
            shape: CircleBorder(
              side: BorderSide(color: AppColors.slate200.withValues(alpha: 0.5)),
            ),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: () => Navigator.of(context).pop(),
              child: const Padding(
                padding: EdgeInsets.all(8.5),
                child: Icon(LucideIcons.x, size: 17, color: AppColors.slate600),
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// `px-2.5 py-1.5 rounded-lg border`, icon `w-3.5`.
  Widget _headerChip({
    required IconData icon,
    required Color iconColor,
    required Widget child,
    Color background = AppColors.slate50,
    Color border = AppColors.slate100,
    VoidCallback? onTap,
  }) {
    final chip = Container(
      padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 5.1),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(6.8),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 11.9, color: iconColor),
          const SizedBox(width: 5.1),
          Flexible(child: child),
        ],
      ),
    );
    return onTap == null ? chip : GestureDetector(onTap: onTap, child: chip);
  }

  /// `text-lg font-black text-slate-800` with a blue icon.
  Widget _sectionTitle(IconData icon, String text, {double iconSize = 17, Widget? trailing}) {
    return Row(
      children: [
        Icon(icon, size: iconSize, color: _blue),
        const SizedBox(width: 8.5),
        Expanded(
          child: Text(
            text.tr,
            style: WebType.heading(size: 15.3, color: AppColors.slate800),
          ),
        ),
        ?trailing,
      ],
    );
  }

  static BoxDecoration get _whiteCard => BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: AppColors.slate200.withValues(alpha: 0.6)),
        boxShadow: AppColors.shadowSoft,
      );

  // ----------------------------------------------------------- overview

  Widget _buildOverview() {
    final bio = (_detail['bio']?.toString().trim().isNotEmpty ?? false)
        ? _detail['bio'].toString().trim()
        : (_doctor.bio?.trim() ?? '');
    // The web's fallback sentence when a doctor wrote no bio.
    final narrative = bio.isNotEmpty
        ? bio
        : '{name} is a board-certified {specialty} with over {n} years of experience.'.trf({'name': _doctor.displayName, 'specialty': _doctor.specialty.tr, 'n': _doctor.experience});
    final emergency = _doctor.emergencyAvailableNow;
    final lastName = _doctor.baseName.split(' ').last;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // order-1: narrative, credentials, reviews
        _sectionTitle(LucideIcons.fileText, 'Professional Narrative'),
        const SizedBox(height: 13.6),
        Container(
          padding: const EdgeInsets.all(17), // p-5
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(13.6),
            border: Border.all(color: AppColors.slate200.withValues(alpha: 0.6)),
          ),
          child: Text(
            narrative.tr,
            style: const TextStyle(
              fontSize: 11.9,
              fontWeight: FontWeight.w500,
              height: 1.625,
              color: AppColors.slate600,
            ),
          ),
        ),
        const SizedBox(height: 27.2), // space-y-8

        _sectionTitle(LucideIcons.graduationCap, 'Academic Credentials', iconSize: 20.4),
        const SizedBox(height: 17),
        for (final (icon, color, label) in [
          (LucideIcons.checkCircle, const Color(0xFF3B82F6), 'Certified Medical Degree'),
          (
            LucideIcons.checkCircle,
            const Color(0xFF3B82F6),
            'Specialized Practice in {specialty}'.trf({'specialty': _doctor.specialty.tr}),
          ),
          (LucideIcons.shield, _emerald500, 'PMDC Verified Practitioner'),
          (LucideIcons.award, const Color(0xFFF59E0B), 'DocLink Certified Provider'),
        ])
          Container(
            margin: const EdgeInsets.only(bottom: 13.6), // gap-4
            padding: const EdgeInsets.all(13.6),
            decoration: _whiteCard,
            child: Row(
              children: [
                Icon(icon, size: 13.6, color: color),
                const SizedBox(width: 10.2),
                Expanded(
                  child: Text(
                    label.tr,
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w600,
                      color: AppColors.slate600,
                    ),
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 13.6),

        _sectionTitle(
          LucideIcons.messageSquare,
          'Patient Reviews',
          trailing: _reviews.isEmpty
              ? null
              : InkWell(
                  onTap: () => setState(() => _tab = 2),
                  child: Text(
                    'VIEW ALL'.tr,
                    style: TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.02,
                      color: _blue,
                    ),
                  ),
                ),
        ),
        const SizedBox(height: 20.4),
        if (_reviewsLoading)
          const Padding(
            padding: EdgeInsets.all(20.4),
            child: Center(child: CircularProgressIndicator(color: _blue, strokeWidth: 2)),
          )
        else if (_reviewsError != null)
          _reviewsErrorBox()
        else if (_reviews.isEmpty)
          _noReviewsBox()
        else
          for (final review in _reviews.take(4))
            Container(
              margin: const EdgeInsets.only(bottom: 13.6),
              padding: const EdgeInsets.all(13.6),
              decoration: _whiteCard,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _stars(review['rating'], size: 8.5, gap: 1.7),
                      const SizedBox(width: 10.2),
                      Expanded(
                        child: Text(
                          _reviewerName(review).toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                            color: AppColors.slate400,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10.2),
                  Text(
                    '"${review['comment']?.toString() ?? ''}"',
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      fontStyle: FontStyle.italic,
                      height: 1.625,
                      color: AppColors.slate600,
                    ),
                  ),
                ],
              ),
            ),
        const SizedBox(height: 27.2 - 13.6), // gap-8 between the two columns

        // order-2: stats and availability
        Row(
          children: [
            Expanded(
              child: _statTile(LucideIcons.briefcase, _blue, '${_doctor.experience}', 'Years'),
            ),
            const SizedBox(width: 6.8),
            Expanded(
              child: _statTile(LucideIcons.users, _emerald500, '$_patientsTreated', 'Patients'),
            ),
            const SizedBox(width: 6.8),
            Expanded(
              child: _statTile(
                LucideIcons.award,
                const Color(0xFFF59E0B),
                _displayRating,
                'Rating',
                suffix: '/5',
              ),
            ),
          ],
        ),
        const SizedBox(height: 13.6),
        // Availability — red when on emergency duty, sky otherwise
        Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: emergency ? const Color(0x80FEF2F2) : const Color(0x80F0F9FF),
            borderRadius: BorderRadius.circular(13.6),
            border: Border.all(
              color: emergency ? const Color(0xFFFECACA) : const Color(0xFFBAE6FD),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.all(13.6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 6.8,
                          height: 6.8,
                          decoration: BoxDecoration(
                            color: emergency ? const Color(0xFFEF4444) : _emerald500,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6.8),
                        Expanded(
                          child: Text(
                            emergency
                                ? 'AVAILABLE FOR EMERGENCY NOW'.tr
                                : 'CURRENTLY ACCEPTING PATIENTS',
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.9,
                              color: emergency ? const Color(0xFFDC2626) : const Color(0xFF059669),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5.1),
                    Text(
                      emergency
                          ? 'On emergency duty — accepting urgent bookings now'.tr
                          : 'Dr. {name} is available for priority consultations and online booking.'.trf({'name': lastName}),
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        height: 1.625,
                        color: AppColors.slate600,
                      ),
                    ),
                  ],
                ),
              ),
              if (emergency)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
                  decoration: const BoxDecoration(
                    color: Color(0x80FEE2E2), // red-100/50
                    border: Border(top: BorderSide(color: Color(0x80FECACA))),
                  ),
                  child: Row(
                    children: [
                      Icon(LucideIcons.alertCircle, size: 10.2, color: Color(0xFFEF4444)),
                      SizedBox(width: 5.1),
                      Expanded(
                        child: Text(
                          'URGENT BOOKING AVAILABLE — TAP BOOK BELOW'.tr,
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.45,
                            color: Color(0xFFEF4444),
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

  /// `p-3 bg-white border rounded-2xl shadow-sm text-center`.
  Widget _statTile(IconData icon, Color color, String value, String label, {String? suffix}) {
    return Container(
      padding: const EdgeInsets.all(10.2),
      decoration: _whiteCard,
      child: Column(
        children: [
          Icon(icon, size: 13.6, color: color),
          const SizedBox(height: 5.1),
          Text.rich(
            TextSpan(
              children: [
                TextSpan(text: value),
                if (suffix != null)
                  TextSpan(
                    text: suffix,
                    style: const TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w700,
                      color: AppColors.slate400,
                    ),
                  ),
              ],
            ),
            style: const TextStyle(
              fontSize: 13.6,
              fontWeight: FontWeight.w900,
              height: 1,
              color: AppColors.slate800,
            ),
          ),
          const SizedBox(height: 3.4),
          Text(
            label.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 8,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.8,
              color: AppColors.slate400,
            ),
          ),
        ],
      ),
    );
  }

  static String _reviewerName(Map<String, dynamic> review) {
    final patient = review['patientId'];
    for (final candidate in [
      review['patientName'],
      patient is Map ? patient['name'] : null,
      review['manualPatientName'],
    ]) {
      final s = candidate?.toString().trim() ?? '';
      if (s.isNotEmpty) return s;
    }
    return 'Anonymous Patient';
  }

  static Widget _stars(Object? rating, {required double size, required double gap, Color? on}) {
    final value = rating is num ? rating.round() : 0;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 1; i <= 5; i++) ...[
          if (i > 1) SizedBox(width: gap),
          Icon(
            Icons.star_rounded,
            size: size + 2,
            color: i <= value ? (on ?? const Color(0xFFFBBF24)) : const Color(0x33E2E8F0),
          ),
        ],
      ],
    );
  }

  /// `p-8 text-center rounded-3xl border border-dashed` — "No Patient Reviews Yet".
  Widget _noReviewsBox() {
    return Container(
      padding: const EdgeInsets.all(27.2),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: AppColors.slate200),
      ),
      child: Text(
        'NO PATIENT REVIEWS YET'.tr,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontSize: 10.2,
          fontWeight: FontWeight.w700,
          letterSpacing: 1.02,
          color: AppColors.slate400,
        ),
      ),
    );
  }

  Widget _reviewsErrorBox() {
    return Container(
      padding: const EdgeInsets.all(20.4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: AppColors.slate200),
      ),
      child: Column(
        children: [
          Text(
            _reviewsError!.message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 10.2,
              fontWeight: FontWeight.w600,
              color: AppColors.slate500,
            ),
          ),
          TextButton(onPressed: _loadReviews, child: Text('Try Again'.tr)),
        ],
      ),
    );
  }

  // ------------------------------------------------------ clinical info

  Widget _buildClinicalInfo() {
    final rawTimings = _detail['timings'];
    final timings = rawTimings is Map ? rawTimings : const {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // `bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm`
        _bigCard(
          icon: LucideIcons.landmark,
          iconColor: _emerald500,
          title: 'Primary Clinic Venue'.tr,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.all(10.2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFECFDF5),
                      borderRadius: BorderRadius.circular(13.6),
                    ),
                    child: const Icon(LucideIcons.mapPin, size: 20.4, color: _emerald500),
                  ),
                  const SizedBox(width: 13.6),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (_clinicName.isNotEmpty)
                          Text(
                            _clinicName.tr,
                            style: WebType.heading(
                              size: 15.3,
                              letterSpacing: -0.3825,
                              color: AppColors.slate900,
                            ).copyWith(
                              decoration: TextDecoration.underline,
                              decorationColor: _emerald500.withValues(alpha: 0.3),
                              decorationThickness: 4,
                            ),
                          ),
                        const SizedBox(height: 6.8),
                        if (_doctor.address.isNotEmpty)
                          Text(
                            _doctor.address.tr,
                            style: const TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w700,
                              color: AppColors.slate600,
                            ),
                          ),
                        const SizedBox(height: 3.4),
                        Text(
                          _doctor.city.tr.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                            color: AppColors.slate400,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 27.2), // space-y-8
              // `py-5 bg-emerald-500 rounded-2xl font-black tracking-[0.2em] text-[10px]`
              Material(
                color: _emerald500,
                borderRadius: BorderRadius.circular(13.6),
                elevation: 6,
                shadowColor: _emerald500.withValues(alpha: 0.4),
                child: InkWell(
                  borderRadius: BorderRadius.circular(13.6),
                  onTap: _openDirections,
                  child: Padding(
                    padding: EdgeInsets.symmetric(vertical: 17, horizontal: 10.2),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(LucideIcons.navigation, size: 17, color: Colors.white),
                        SizedBox(width: 13.6),
                        Flexible(
                          child: Text(
                            'ACCESS GPS DIRECTIONS'.tr,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.0,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 34), // gap-10
        _bigCard(
          icon: LucideIcons.clock,
          iconColor: _blue,
          title: 'Clinical Timing & Hours'.tr,
          child: Column(
            children: [
              for (final day in days)
                Builder(
                  builder: (context) {
                    final timing =
                        timings[day] ?? timings['${day[0].toUpperCase()}${day.substring(1)}'];
                    final blocks = _enabledBlocks(timing);
                    final open = blocks.isNotEmpty;
                    return Opacity(
                      opacity: open ? 1 : 0.6,
                      child: Container(
                        margin: const EdgeInsets.only(bottom: 10.2), // space-y-3
                        padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
                        decoration: BoxDecoration(
                          color: open ? AppColors.slate50 : const Color(0x80FEF2F2),
                          borderRadius: BorderRadius.circular(10.2),
                          border: Border.all(
                            color: open ? AppColors.slate100 : const Color(0xFFFEF2F2),
                            width: 2,
                          ),
                        ),
                        child: Row(
                          children: [
                            Text(
                              day.tr.toUpperCase(),
                              style: TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.9,
                                color: open ? AppColors.slate900 : const Color(0xFFEF4444),
                              ),
                            ),
                            const SizedBox(width: 10.2),
                            Expanded(
                              child: Text(
                                open
                                    ? blocks
                                        .map((b) => '${_formatTime(b.$1)} - ${_formatTime(b.$2)}')
                                        .join(' · ')
                                    : 'Closed',
                                textAlign: TextAlign.right,
                                style: TextStyle(
                                  fontSize: 10.2,
                                  fontWeight: FontWeight.w900,
                                  fontStyle: FontStyle.italic,
                                  color: open ? const Color(0xFF2563EB) : const Color(0xFFF87171),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
            ],
          ),
        ),
      ],
    );
  }

  /// `bg-white p-5 rounded-[2rem]`, title `text-xl font-black uppercase italic mb-8`.
  Widget _bigCard({
    required IconData icon,
    required Color iconColor,
    required String title,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(27.2),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(icon, size: 23.8, color: iconColor),
              const SizedBox(width: 13.6),
              Expanded(
                child: Text(
                  title.tr.toUpperCase(),
                  style: WebType.heading(size: 17, color: AppColors.slate900)
                      .copyWith(fontStyle: FontStyle.italic),
                ),
              ),
            ],
          ),
          const SizedBox(height: 27.2),
          child,
        ],
      ),
    );
  }

  // ------------------------------------------------------------ reviews

  Widget _buildReviews() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // "Patient Consensus" summary
        Container(
          padding: const EdgeInsets.all(17),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(27.2),
            border: Border.all(color: AppColors.slate100),
            boxShadow: AppColors.shadowSoft,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'PATIENT CONSENSUS'.tr,
                style: WebType.heading(size: 17, letterSpacing: 0.85, color: AppColors.slate900)
                    .copyWith(fontStyle: FontStyle.italic),
              ),
              const SizedBox(height: 3.4),
              Text(
                'BASED ON REAL PATIENT EXPERIENCES'.tr,
                style: TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.02,
                  color: AppColors.slate500,
                ),
              ),
              const SizedBox(height: 20.4), // gap-6
              // `bg-yellow-50 text-yellow-700 px-6 py-3 rounded-2xl border-yellow-100`
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 10.2),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEFCE8),
                  borderRadius: BorderRadius.circular(13.6),
                  border: Border.all(color: const Color(0xFFFEF9C3)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.star_rounded, size: 24, color: Color(0xFFA16207)),
                    const SizedBox(width: 13.6),
                    Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: _displayRating,
                            style: const TextStyle(fontSize: 20.4, fontWeight: FontWeight.w900),
                          ),
                          const TextSpan(
                            text: ' / 5.0',
                            style: TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w900,
                              color: Color(0x99A16207),
                            ),
                          ),
                        ],
                      ),
                      style: const TextStyle(color: Color(0xFFA16207), height: 1),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 27.2), // space-y-8
        if (_reviewsLoading)
          const Padding(
            padding: EdgeInsets.all(27.2),
            child: Center(child: CircularProgressIndicator(color: _blue, strokeWidth: 2)),
          )
        else if (_reviewsError != null)
          _reviewsErrorBox()
        else if (_reviews.isEmpty)
          _noReviewsBox()
        else
          for (final review in _reviews) _reviewCard(review),
      ],
    );
  }

  /// `bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm`.
  Widget _reviewCard(Map<String, dynamic> review) {
    final name = _reviewerName(review);
    final image = review['patientImage']?.toString() ?? '';
    final date = DateTime.tryParse(review['createdAt']?.toString() ?? '')?.toLocal();
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final dateText = date == null ? '' : '${months[date.month - 1].tr} ${date.day}, ${date.year}';

    return Container(
      margin: const EdgeInsets.only(bottom: 20.4), // gap-6
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // `w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200`
              Container(
                width: 40.8,
                height: 40.8,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [AppColors.slate100, AppColors.slate200],
                  ),
                  borderRadius: BorderRadius.circular(10.2),
                ),
                alignment: Alignment.center,
                child: image.startsWith('http')
                    ? Image.network(
                        image,
                        fit: BoxFit.cover,
                        width: 40.8,
                        height: 40.8,
                        errorBuilder: (_, _, _) => _initial(name),
                      )
                    : _initial(name),
              ),
              const SizedBox(width: 13.6),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: WebType.heading(
                        size: 13.6,
                        letterSpacing: -0.34,
                        color: AppColors.slate900,
                      ),
                    ),
                    Text(
                      dateText.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.0,
                        color: AppColors.slate400,
                      ),
                    ),
                  ],
                ),
              ),
              _stars(review['rating'], size: 11.9, gap: 3.4, on: const Color(0xFFFACC15)),
            ],
          ),
          const SizedBox(height: 20.4), // mb-6
          Text(
            '"${review['comment']?.toString() ?? ''}"',
            style: const TextStyle(
              fontSize: 11.9,
              fontWeight: FontWeight.w600,
              fontStyle: FontStyle.italic,
              height: 1.625,
              color: AppColors.slate600,
            ),
          ),
        ],
      ),
    );
  }

  static Widget _initial(String name) => Text(
        name.isEmpty ? 'P' : name[0].toUpperCase(),
        style: const TextStyle(
          fontSize: 17,
          fontWeight: FontWeight.w900,
          color: AppColors.slate600,
        ),
      );

  // ------------------------------------------------------------- footer

  /// `px-4 py-3 border-t bg-white/80`: fee on the left, chat + book on the right.
  Widget _buildFooter() {
    final emergency = _doctor.emergencyAvailableNow;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppColors.slate100)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Wrap(
              crossAxisAlignment: WrapCrossAlignment.end,
              spacing: 5.1,
              children: [
                Text(
                  '${_doctor.fees}',
                  style: const TextStyle(
                    fontSize: 15.3,
                    fontWeight: FontWeight.w900,
                    height: 1,
                    color: AppColors.slate800,
                  ),
                ),
                Text(
                  'PKR'.tr,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: AppColors.slate400,
                  ),
                ),
                const Text(
                  '/CONSULTATION FEE',
                  style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w700,
                    color: AppColors.slate300,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10.2),
          // Chat — icon only on a phone (`hidden sm:inline` label)
          Material(
            color: AppColors.slate100,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10.2),
              side: const BorderSide(color: AppColors.slate200),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(10.2),
              onTap: widget.onChat,
              child: Tooltip(
                message: 'Chat with Doctor'.tr,
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 10.2, vertical: 8.5),
                  child: Icon(LucideIcons.messageSquare, size: 11.9, color: AppColors.slate600),
                ),
              ),
            ),
          ),
          const SizedBox(width: 6.8),
          // Book — red gradient "Emergency" on duty, blue "Book Appointment" otherwise
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: emergency
                  ? const LinearGradient(colors: [Color(0xFFEF4444), Color(0xFFDC2626)])
                  : null,
              color: emergency ? null : _blue,
              borderRadius: BorderRadius.circular(10.2),
              boxShadow: [
                BoxShadow(
                  color: (emergency ? const Color(0xFFEF4444) : const Color(0xFF3B82F6))
                      .withValues(alpha: emergency ? 0.25 : 0.3),
                  blurRadius: 15,
                  offset: const Offset(0, 10),
                  spreadRadius: -3,
                ),
              ],
            ),
            child: Material(
              type: MaterialType.transparency,
              child: InkWell(
                borderRadius: BorderRadius.circular(10.2),
                onTap: emergency ? (widget.onBookUrgent ?? widget.onBook) : widget.onBook,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        emergency ? LucideIcons.alertCircle : LucideIcons.calendar,
                        size: 11.9,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 5.1),
                      Text(
                        (emergency ? 'Emergency' : 'Book Appointment').tr,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
