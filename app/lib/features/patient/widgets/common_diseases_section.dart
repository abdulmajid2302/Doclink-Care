import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../data/common_disease_l10n.dart';
import '../data/common_diseases.dart';
import '../../../core/l10n/app_lang.dart';

/// "Common Diseases" — mirrors `CommonDiseases.jsx`: an uppercase title with a
/// See all / Show fewer toggle, an always-visible search, body-system chips,
/// one-tap popular searches, then either a swipe row (phones) or a picture
/// grid — twelve conditions first, every match once searching or expanded.
class CommonDiseasesSection extends StatefulWidget {
  const CommonDiseasesSection({super.key, required this.onFindDoctors});

  /// Called with the condition when the patient asks for doctors.
  final ValueChanged<CommonDisease> onFindDoctors;

  @override
  State<CommonDiseasesSection> createState() => _CommonDiseasesSectionState();
}

class _CommonDiseasesSectionState extends State<CommonDiseasesSection> {
  bool _showAll = false;
  String _query = '';
  String _system = 'All';

  /// Web `POPULAR_SEARCHES` — one-tap searches for the usual reasons people
  /// look things up. The web shows these words in English in every language,
  /// so the app does too.
  static const _popular = ['fever', 'cough', 'headache', 'blood pressure'];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final viewWidth = MediaQuery.sizeOf(context).width;
    final systems = ['All', ...{for (final d in kCommonDiseases) d.system}];
    final q = _query.trim().toLowerCase();
    final filtered = kCommonDiseases
        .where((d) => (_system == 'All' || d.system == _system) && d.matches(q))
        .toList();
    final isFiltering = q.isNotEmpty || _system != 'All';
    final visible =
        (isFiltering || _showAll) ? filtered : filtered.take(12).toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(0, 28, 0, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Title + subtitle + toggle — stacked on phones, a row from `sm`
          // up (web `sm:flex-row sm:items-end justify-between`).
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: viewWidth >= 640
                ? Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Expanded(child: _titleBlock(isDark)),
                      if (!isFiltering) ...[
                        const SizedBox(width: 12),
                        _seeAllButton(isDark),
                      ],
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _titleBlock(isDark),
                      if (!isFiltering) ...[
                        const SizedBox(height: 10.2),
                        _seeAllButton(isDark),
                      ],
                    ],
                  ),
          ),

          // Search — always visible, one keystroke from any answer
          // (web `max-w-xl`, `rounded-2xl`, focus border `#38b6ff`).
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 20.4, 16, 0),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 544),
              child: TextField(
                key: const Key('diseases-search-inline'),
                onChanged: (v) => setState(() => _query = v),
                style: TextStyle(
                  fontSize: 11.9,
                  color: isDark ? Colors.white : AppColors.slate900,
                ),
                decoration: InputDecoration(
                  isDense: true,
                  hintText:
                      'Search a disease or symptom (e.g. fever, cough)'.tr,
                  hintStyle: const TextStyle(
                    fontSize: 11.9,
                    color: AppColors.slate400,
                  ),
                  prefixIcon: const Icon(
                    LucideIcons.search,
                    size: 16,
                    color: AppColors.slate400,
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  filled: true,
                  fillColor: isDark ? AppColors.slate900 : Colors.white,
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide(
                      color:
                          isDark ? AppColors.slate700 : AppColors.slate200,
                    ),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: const BorderSide(color: AppColors.primary),
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10.2),

          // Body-system chips.
          SizedBox(
            height: 34,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                for (final s in systems)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: _chip(
                      label: _systemLabel(s),
                      active: _system == s,
                      activeColor:
                          isDark ? AppColors.primary : AppColors.slate900,
                      isDark: isDark,
                      onTap: () => setState(() => _system = s),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10.2),

          // POPULAR — the one-tap searches.
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Text(
                  'Popular'.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.0,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final s in _popular)
                        _chip(
                          label: s.tr,
                          active: _query.trim().toLowerCase() == s,
                          activeColor: AppColors.primary,
                          isDark: isDark,
                          popular: true,
                          onTap: () => setState(() {
                            _query = s;
                            _system = 'All';
                          }),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20.4),

          if (filtered.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 34),
              child: Center(
                child: Text(
                  'No condition matches. Try another word.'.tr,
                  style: const TextStyle(
                    fontSize: 11.9,
                    fontWeight: FontWeight.w700,
                    color: AppColors.slate400,
                  ),
                ),
              ),
            )
          else if (viewWidth < 640 && !_showAll && !isFiltering)
            // Phones: one swipe through every condition.
            _swipeRow(filtered)
          else
            _grid(viewWidth, visible),
        ],
      ),
    );
  }

  Widget _titleBlock(bool isDark) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text.rich(
            TextSpan(
              children: [
                TextSpan(text: bidiStart + 'Common '.trRaw.toUpperCase()),
                TextSpan(
                  text: 'Diseases'.trRaw.toUpperCase() + bidiEnd,
                  style: const TextStyle(color: AppColors.primary),
                ),
              ],
            ),
            style: WebType.heading(
              size: 25.5,
              letterSpacing: -1.275,
              color: isDark ? AppColors.slate100 : AppColors.slate900,
            ),
          ),
          const SizedBox(height: 6.8),
          Text(
            'Tap a condition to see its signs and find the right specialist.'.tr,
            style: TextStyle(
              fontSize: 11.9,
              color: isDark ? AppColors.slate400 : AppColors.slate500,
            ),
          ),
        ],
      );

  /// Web `See all {n}` / `Show fewer` pill — `bg-slate-900` (blue in dark),
  /// white `text-xs font-black uppercase tracking-widest`.
  Widget _seeAllButton(bool isDark) => TextButton(
        key: const Key('diseases-see-all'),
        onPressed: () => setState(() => _showAll = !_showAll),
        style: TextButton.styleFrom(
          backgroundColor: isDark ? AppColors.primary : AppColors.slate900,
          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 8.5),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(10.2),
          ),
        ),
        child: Text(
          (_showAll
                  ? 'Show fewer'.tr
                  : 'See all {n}'.trf({'n': kCommonDiseases.length}))
              .toUpperCase(),
          style: const TextStyle(
            color: Colors.white,
            fontSize: 10.2,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.0,
          ),
        ),
      );

  /// Phones: every condition in one horizontal swipe (web `sm:hidden` row).
  Widget _swipeRow(List<CommonDisease> list) {
    return SizedBox(
      height: 244,
      child: ListView.separated(
        key: const Key('diseases-scroller'),
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: list.length,
        separatorBuilder: (_, _) => const SizedBox(width: 12),
        itemBuilder: (_, i) => SizedBox(
          width: 163.2, // web `w-48`
          child: _DiseaseCard(
            disease: list[i],
            onFindDoctors: widget.onFindDoctors,
          ),
        ),
      ),
    );
  }

  /// Larger screens: the picture grid — twelve conditions first (two lines),
  /// every match while searching or expanded (web `grid-cols-2 sm:3 md:4
  /// lg:6`, breakpoints read from the viewport like the web's media queries).
  Widget _grid(double viewWidth, List<CommonDisease> visible) {
    final columns = viewWidth >= 1024
        ? 6
        : viewWidth >= 768
            ? 4
            : viewWidth >= 640
                ? 3
                : 2;
    final gap = viewWidth >= 768 ? 13.6 : 10.2;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: LayoutBuilder(
        builder: (context, c) {
          final cardW = (c.maxWidth - gap * (columns - 1)) / columns;
          return GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            padding: EdgeInsets.zero,
            itemCount: visible.length,
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: columns,
              crossAxisSpacing: gap,
              mainAxisSpacing: gap,
              // The 4:3 picture plus its text block beneath.
              mainAxisExtent: cardW * 0.75 + 120,
            ),
            itemBuilder: (_, i) => _DiseaseCard(
              disease: visible[i],
              onFindDoctors: widget.onFindDoctors,
            ),
          );
        },
      ),
    );
  }

  Widget _chip({
    required String label,
    required bool active,
    required Color activeColor,
    required bool isDark,
    required VoidCallback onTap,
    bool popular = false,
  }) {
    // Web chip: `px-4 py-2 rounded-full text-xs font-black` — the popular
    // row uses `px-3 py-1.5 text-[11px]` and an always-blue active state.
    return InkWell(
      borderRadius: BorderRadius.circular(999),
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.symmetric(
          horizontal: popular ? 10.2 : 13.6,
          vertical: popular ? 5.1 : 6.8,
        ),
        decoration: BoxDecoration(
          color: active
              ? activeColor
              : (isDark ? AppColors.slate900 : Colors.white),
          borderRadius: BorderRadius.circular(999),
          border: active
              ? null
              : Border.all(
                  color: isDark ? AppColors.slate700 : AppColors.slate200,
                ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: popular ? 11 : 10.2,
            fontWeight: FontWeight.w900,
            color: active ? Colors.white : AppColors.slate500,
          ),
        ),
      ),
    );
  }

  String _systemLabel(String system) {
    if (system == 'All') return 'All'.tr;
    for (final d in kCommonDiseases) {
      if (d.system == system) return d.localSystem;
    }
    return system;
  }
}

class _DiseaseCard extends StatelessWidget {
  const _DiseaseCard({required this.disease, required this.onFindDoctors});

  final CommonDisease disease;
  final ValueChanged<CommonDisease> onFindDoctors;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final symptoms = disease.localSymptoms;
    final extra = symptoms.length - 1;
    return Material(
      color: isDark ? AppColors.slate900 : Colors.white,
      borderRadius: BorderRadius.circular(20),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: Key('disease-${disease.id}'),
        onTap: () => showDiseaseDetails(context, disease, onFindDoctors),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: isDark ? AppColors.slate800 : AppColors.slate100,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Web `aspect-[4/3]` picture, `object-cover`.
              Expanded(
                child: Container(
                  color: const Color(0xFFF1F5F9),
                  child: Image.asset(
                    disease.imageAsset,
                    fit: BoxFit.cover,
                    semanticLabel: disease.name,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(10.2), // web `p-3`
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      disease.localName,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.9, // `text-sm`
                        fontWeight: FontWeight.w900,
                        height: 1.25,
                        color: isDark ? Colors.white : AppColors.slate900,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      disease.subName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textDirection: TextDirection.rtl,
                      style: const TextStyle(
                        fontSize: 10.2, // `text-xs`
                        fontFamily: 'Noto Naskh Arabic',
                        color: AppColors.slate500,
                      ),
                    ),
                    if (symptoms.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text.rich(
                        TextSpan(
                          children: [
                            TextSpan(
                              text: symptoms.first,
                              style:
                                  const TextStyle(color: AppColors.slate400),
                            ),
                            if (extra > 0)
                              TextSpan(
                                text: ' · {n} more'.trf({'n': extra}),
                                style:
                                    const TextStyle(color: AppColors.primary),
                              ),
                          ],
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11, // `text-[11px]`
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                    const SizedBox(height: 6.8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6.8,
                        vertical: 3.4,
                      ),
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0x4D0C4A6E) // sky-900/30
                            : const Color(0xFFF0F9FF), // sky-50
                        borderRadius: BorderRadius.circular(5.1),
                      ),
                      child: Text(
                        disease.specialty.tr,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10, // `text-[10px]`
                          fontWeight: FontWeight.w900,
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
      ),
    );
  }
}

/// Signs, when to see a doctor, and the specialist for one condition —
/// mirrors the web dialog: full-bleed picture with an X, then system, name,
/// usual signs, the amber "when to see a doctor" note and the blue
/// find-a-specialist button.
Future<void> showDiseaseDetails(
  BuildContext context,
  CommonDisease d,
  ValueChanged<CommonDisease> onFindDoctors,
) {
  final isDark = Theme.of(context).brightness == Brightness.dark;
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: isDark ? AppColors.slate900 : Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(27.2)),
    ),
    builder: (sheet) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.82,
      maxChildSize: 0.95,
      builder: (_, scroll) => ListView(
        controller: scroll,
        padding: EdgeInsets.zero,
        children: [
          Stack(
            children: [
              ClipRRect(
                borderRadius:
                    const BorderRadius.vertical(top: Radius.circular(27.2)),
                child: SizedBox(
                  height: 163.2, // web `h-48`
                  width: double.infinity,
                  child: Image.asset(d.imageAsset, fit: BoxFit.cover),
                ),
              ),
              Positioned(
                top: 10,
                right: 10,
                child: Material(
                  color: Colors.white.withValues(alpha: 0.9),
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => Navigator.pop(sheet),
                    child: const Padding(
                      padding: EdgeInsets.all(7),
                      child: Icon(
                        LucideIcons.x,
                        size: 17,
                        color: Color(0xFF334155),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20.4, 20.4, 20.4, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  d.localSystem.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10, // `text-[10px]`
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.0,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  d.localName,
                  style: TextStyle(
                    fontSize: 20.4, // `text-2xl`
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.51,
                    color: isDark ? Colors.white : AppColors.slate900,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  d.subName,
                  textDirection: TextDirection.rtl,
                  style: const TextStyle(
                    fontSize: 13.6, // `text-base`
                    fontFamily: 'Noto Naskh Arabic',
                    color: AppColors.slate500,
                  ),
                ),
                const SizedBox(height: 20.4),
                Text(
                  'Common signs'.tr,
                  style: TextStyle(
                    fontSize: 13.6, // `text-base`
                    fontWeight: FontWeight.w900,
                    color: isDark ? Colors.white : AppColors.slate900,
                  ),
                ),
                const SizedBox(height: 8),
                for (final s in d.localSymptoms)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      children: [
                        const Icon(
                          LucideIcons.circleCheck,
                          size: 16,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            s.tr,
                            style: TextStyle(
                              fontSize: 11.9, // `text-sm`
                              color: isDark
                                  ? AppColors.slate300
                                  : AppColors.slate700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(13.6), // `p-4`
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFFBEB),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFFDE68A)),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        LucideIcons.stethoscope,
                        size: 18,
                        color: Color(0xFFB45309),
                      ),
                      const SizedBox(width: 10.2),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'When to see a doctor'.tr,
                              style: const TextStyle(
                                fontSize: 11.9, // `text-sm`
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF92400E),
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              d.localSeeDoctor,
                              style: const TextStyle(
                                fontSize: 11.9, // `text-sm`
                                color: Color(0xFF78350F),
                                height: 1.6,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20.4),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: FilledButton(
                    key: const Key('disease-find-doctors'),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    onPressed: () {
                      Navigator.pop(sheet);
                      onFindDoctors(d);
                    },
                    child: Text(
                      'Find a {specialty} doctor'
                          .trf({'specialty': d.specialty.tr})
                          .toUpperCase(),
                      style: const TextStyle(
                        fontSize: 11.9, // `text-sm`
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Center(
                  child: Text(
                    'General information only, not a diagnosis. In an emergency call 1122.'
                        .tr,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 10.2, // `text-xs`
                      color: AppColors.slate400,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

/// Two-column grid of disease picture cards.
class DiseaseGrid extends StatelessWidget {
  const DiseaseGrid({
    super.key,
    required this.diseases,
    required this.onFindDoctors,
    this.shrinkWrap = true,
  });

  final List<CommonDisease> diseases;
  final ValueChanged<CommonDisease> onFindDoctors;
  final bool shrinkWrap;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final columns = c.maxWidth >= 900 ? 4 : (c.maxWidth >= 560 ? 3 : 2);
        return GridView.builder(
          shrinkWrap: shrinkWrap,
          physics: shrinkWrap ? const NeverScrollableScrollPhysics() : null,
          padding: EdgeInsets.zero,
          itemCount: diseases.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 0.92,
          ),
          itemBuilder: (_, i) =>
              _DiseaseCard(disease: diseases[i], onFindDoctors: onFindDoctors),
        );
      },
    );
  }
}

/// Every condition, searchable and filterable by body system.
class AllDiseasesScreen extends StatefulWidget {
  const AllDiseasesScreen({super.key, required this.onFindDoctors});

  final ValueChanged<CommonDisease> onFindDoctors;

  @override
  State<AllDiseasesScreen> createState() => _AllDiseasesScreenState();
}

class _AllDiseasesScreenState extends State<AllDiseasesScreen> {
  String _query = '';
  String _system = 'All';

  @override
  Widget build(BuildContext context) {
    final systems = [
      'All',
      ...{for (final d in kCommonDiseases) d.system},
    ];
    final q = _query.trim().toLowerCase();
    final list = kCommonDiseases.where((d) {
      if (_system != 'All' && d.system != _system) return false;
      return d.matches(q);
    }).toList();
    return Scaffold(
      backgroundColor: AppColors.slate50,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Text(
          'Common diseases ({n})'.trf({'n': kCommonDiseases.length}),
          style: const TextStyle(
            fontWeight: FontWeight.w900,
            fontSize: 17,
            color: AppColors.slate900,
          ),
        ),
      ),
      body: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: Column(
              children: [
                TextField(
                  key: const Key('diseases-search'),
                  onChanged: (v) => setState(() => _query = v),
                  decoration: InputDecoration(
                    hintText: 'Search a disease or symptom (e.g. fever, cough)'.tr,
                    prefixIcon: const Icon(LucideIcons.search, size: 18),
                    isDense: true,
                    filled: true,
                    fillColor: AppColors.slate50,
                    contentPadding: const EdgeInsets.symmetric(vertical: 12),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      for (final s in systems)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(s.tr),
                            selected: _system == s,
                            showCheckmark: false,
                            selectedColor: AppColors.slate900,
                            labelStyle: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 12,
                              color: _system == s
                                  ? Colors.white
                                  : AppColors.slate600,
                            ),
                            onSelected: (_) => setState(() => _system = s),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: list.isEmpty
                ? Center(
                    child: Text(
                      'No condition matches. Try another word.'.tr,
                      style: TextStyle(color: AppColors.slate500),
                    ),
                  )
                : SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                    child: DiseaseGrid(
                      diseases: list,
                      onFindDoctors: (d) {
                        Navigator.of(context).pop();
                        widget.onFindDoctors(d);
                      },
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
