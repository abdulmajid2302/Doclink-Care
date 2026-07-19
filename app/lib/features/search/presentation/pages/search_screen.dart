import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/doctor_filter.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../../shared/widgets/error_retry_view.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';

/// Find doctor screen with search and client-side filters.
class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _searchController = TextEditingController();
  String? _specialty;
  double? _minRating;
  int? _minExperience;
  double? _maxFee;

  @override
  void initState() {
    super.initState();
    context.read<DoctorsBloc>().add(LoadDoctorsEvent());
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  DoctorFilter get _filter => DoctorFilter(
        specialty: _specialty == 'All' ? null : _specialty,
        minRating: _minRating,
        minExperience: _minExperience,
        maxFee: _maxFee,
      );

  void _search() {
    context.read<DoctorsBloc>().add(
          LoadDoctorsEvent(
            searchQuery: _searchController.text.trim(),
            filter: _filter,
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(title: Text(AppStrings.findDoctor)),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(AppDimensions.lg),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: AppStrings.searchDoctorsHint,
                prefixIcon: const Icon(Icons.search),
                suffixIcon: IconButton(icon: const Icon(Icons.tune), onPressed: _search),
              ),
              onSubmitted: (_) => _search(),
            ),
          ),
          SizedBox(
            height: 44,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
              children: [
                _FilterChip(
                  label: AppStrings.filterSpecialty,
                  value: _specialty ?? 'All',
                  options: MedicalSpecialties.all,
                  onChanged: (v) {
                    setState(() => _specialty = v);
                    _search();
                  },
                ),
                _FilterChip(
                  label: AppStrings.filterRating,
                  value: _minRating == null ? AppStrings.allRatings : AppStrings.rating4Plus,
                  options: const [AppStrings.allRatings, AppStrings.rating4Plus, AppStrings.rating35Plus],
                  onChanged: (v) {
                    setState(() {
                      _minRating = v == AppStrings.rating4Plus
                          ? 4
                          : v == AppStrings.rating35Plus
                              ? 3.5
                              : null;
                    });
                    _search();
                  },
                ),
                _FilterChip(
                  label: AppStrings.filterFees,
                  value: _maxFee == null ? 'Any' : 'Rs ${_maxFee!.toInt()}',
                  options: const ['Any', '2000', '5000', '10000'],
                  onChanged: (v) {
                    setState(() => _maxFee = v == 'Any' ? null : double.tryParse(v));
                    _search();
                  },
                ),
              ],
            ),
          ),
          Expanded(
            child: BlocBuilder<DoctorsBloc, DoctorsState>(
              builder: (context, state) {
                if (state is DoctorsLoading) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (state is DoctorsError) {
                  return ErrorRetryView(message: state.message, onRetry: _search);
                }
                if (state is DoctorsLoaded) {
                  if (state.doctors.isEmpty) {
                    return Center(child: Text(AppStrings.noDoctorsFound));
                  }
                  return RefreshIndicator(
                    onRefresh: () async => _search(),
                    child: ListView.separated(
                      padding: const EdgeInsets.all(AppDimensions.lg),
                      itemCount: state.doctors.length,
                      separatorBuilder: (_, __) => const SizedBox(height: AppDimensions.md),
                      itemBuilder: (context, index) {
                        final doctor = state.doctors[index];
                        return DoctorCard(
                          doctor: doctor,
                          onBook: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => BookingFlowScreen(doctor: doctor),
                            ),
                          ),
                          onViewProfile: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                            ),
                          ),
                        );
                      },
                    ),
                  );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final String label;
  final String value;
  final List<String> options;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: AppDimensions.sm),
      child: ActionChip(
        label: Text('$label: $value'),
        onPressed: () async {
          final selected = await showModalBottomSheet<String>(
            context: context,
            builder: (context) => ListView(
              children: options
                  .map(
                    (option) => ListTile(
                      title: Text(option),
                      onTap: () => Navigator.pop(context, option),
                    ),
                  )
                  .toList(),
            ),
          );
          if (selected != null) onChanged(selected);
        },
      ),
    );
  }
}
