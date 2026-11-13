import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../data/common_diseases.dart';

/// "Common Diseases" on the patient home, right after Elite Specialists:
/// picture cards for the most common conditions; tapping one explains the
/// usual signs, when to see a doctor, and finds the right specialist.
class CommonDiseasesSection extends StatelessWidget {
  const CommonDiseasesSection({super.key, required this.onFindDoctors});

  /// Called with the condition when the patient asks for doctors.
  final ValueChanged<CommonDisease> onFindDoctors;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Padding(
      padding: const EdgeInsets.fromLTRB(0, 28, 0, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text.rich(
                        TextSpan(
                          children: const [
                            TextSpan(text: 'Common '),
                            TextSpan(
                              text: 'Diseases',
                              style: TextStyle(color: AppColors.primary),
                            ),
                          ],
                        ),
                        style: WebType.heading(
                          size: 22,
                          letterSpacing: -0.8,
                          color: isDark
                              ? AppColors.slate100
                              : AppColors.slate900,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Tap a condition to see its signs and the right specialist.',
                        style: TextStyle(
                          fontSize: 13,
                          color: isDark
                              ? AppColors.slate400
                              : AppColors.slate500,
                        ),
                      ),
                    ],
                  ),
                ),
                TextButton(
                  key: const Key('diseases-see-all'),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) =>
                          AllDiseasesScreen(onFindDoctors: onFindDoctors),
                    ),
                  ),
                  child: Text(
                    'See all ${kCommonDiseases.length}',
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          // Swipe sideways through every condition.
          SizedBox(
            height: 210,
            child: ListView.separated(
              key: const Key('diseases-scroller'),
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: kCommonDiseases.length,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) => SizedBox(
                width: 158,
                child: _DiseaseCard(
                  disease: kCommonDiseases[i],
                  onFindDoctors: onFindDoctors,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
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

class _DiseaseCard extends StatelessWidget {
  const _DiseaseCard({required this.disease, required this.onFindDoctors});

  final CommonDisease disease;
  final ValueChanged<CommonDisease> onFindDoctors;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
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
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      disease.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: isDark ? AppColors.slate100 : AppColors.slate900,
                      ),
                    ),
                    Text(
                      disease.urdu,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textDirection: TextDirection.rtl,
                      style: TextStyle(
                        fontSize: 12,
                        fontFamily: 'Noto Naskh Arabic',
                        color: isDark ? AppColors.slate400 : AppColors.slate500,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        disease.specialty,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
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

/// Signs, when to see a doctor, and the specialist for one condition.
Future<void> showDiseaseDetails(
  BuildContext context,
  CommonDisease d,
  ValueChanged<CommonDisease> onFindDoctors,
) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (sheet) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.82,
      maxChildSize: 0.95,
      builder: (_, scroll) => ListView(
        controller: scroll,
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
        children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.slate200,
                borderRadius: BorderRadius.circular(9),
              ),
            ),
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: AspectRatio(
              aspectRatio: 16 / 10,
              child: Image.asset(d.imageAsset, fit: BoxFit.cover),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            d.name,
            style: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w900,
              color: AppColors.slate900,
              letterSpacing: -0.5,
            ),
          ),
          Text(
            d.urdu,
            textDirection: TextDirection.rtl,
            style: const TextStyle(
              fontSize: 16,
              fontFamily: 'Noto Naskh Arabic',
              color: AppColors.slate500,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            d.system.toUpperCase(),
            style: const TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.3,
              color: AppColors.slate400,
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Common signs',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w900,
              color: AppColors.slate900,
            ),
          ),
          const SizedBox(height: 8),
          for (final s in d.symptoms)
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
                      s,
                      style: const TextStyle(
                        fontSize: 14,
                        color: AppColors.slate700,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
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
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'When to see a doctor',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF92400E),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        d.seeDoctor,
                        style: const TextStyle(
                          fontSize: 13.5,
                          color: Color(0xFF78350F),
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(
            height: 54,
            child: FilledButton.icon(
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
              icon: const Icon(LucideIcons.search, size: 18),
              label: Text(
                'Find a ${d.specialty} doctor',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'General information only, not a diagnosis. In an emergency call 1122.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 11.5, color: AppColors.slate400),
          ),
        ],
      ),
    ),
  );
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
      if (q.isEmpty) return true;
      return d.name.toLowerCase().contains(q) ||
          d.urdu.contains(_query.trim()) ||
          d.specialty.toLowerCase().contains(q) ||
          d.symptoms.any((s) => s.toLowerCase().contains(q));
    }).toList();
    return Scaffold(
      backgroundColor: AppColors.slate50,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Text(
          'Common diseases (${kCommonDiseases.length})',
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
                    hintText: 'Search a disease or symptom (e.g. fever, cough)',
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
                            label: Text(s),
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
                ? const Center(
                    child: Text(
                      'No condition matches. Try another word.',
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
