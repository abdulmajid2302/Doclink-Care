import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/greeting_helper.dart';
import '../../../../service_locator.dart';
import '../../data/models/doctor_model.dart';
import '../bloc/doctors_bloc.dart';
import 'doctor_detail_screen.dart';

/// Searchable doctor discovery screen wired to `/api/doctor/approved`.
class DoctorsListScreen extends StatefulWidget {
  const DoctorsListScreen({super.key});

  @override
  State<DoctorsListScreen> createState() => _DoctorsListScreenState();
}

class _DoctorsListScreenState extends State<DoctorsListScreen> {
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => getIt<DoctorsBloc>()..add(LoadDoctorsEvent()),
      child: Scaffold(
        appBar: AppBar(title: Text(AppStrings.doctors)),
        body: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              child: TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: AppStrings.searchDoctorsHint,
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: IconButton(
                    icon: const Icon(Icons.clear),
                    onPressed: () {
                      _searchController.clear();
                      context.read<DoctorsBloc>().add(LoadDoctorsEvent());
                    },
                  ),
                ),
                onSubmitted: (value) {
                  context.read<DoctorsBloc>().add(LoadDoctorsEvent(searchQuery: value.trim()));
                },
              ),
            ),
            Expanded(
              child: BlocBuilder<DoctorsBloc, DoctorsState>(
                builder: (context, state) {
                  if (state is DoctorsLoading) {
                    return const Center(child: CircularProgressIndicator());
                  }
                  if (state is DoctorsError) {
                    return Center(child: Text(state.message));
                  }
                  if (state is DoctorsLoaded) {
                    if (state.doctors.isEmpty) {
                      return Center(child: Text(AppStrings.noDoctorsFound));
                    }
                    return ListView.separated(
                      padding: const EdgeInsets.all(AppDimensions.lg),
                      itemCount: state.doctors.length,
                      separatorBuilder: (context, index) =>
                          const SizedBox(height: AppDimensions.md),
                      itemBuilder: (context, index) {
                        final doctor = state.doctors[index];
                        return _DoctorTile(doctor: doctor);
                      },
                    );
                  }
                  return const SizedBox.shrink();
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DoctorTile extends StatelessWidget {
  const _DoctorTile({required this.doctor});

  final DoctorModel doctor;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
          ),
        );
      },
      child: Container(
        padding: const EdgeInsets.all(AppDimensions.lg),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
          border: Border.all(color: AppColors.borderColor),
        ),
        child: Row(
          children: [
            CircleAvatar(
              radius: 28,
              backgroundImage: doctor.profileImage != null && doctor.profileImage!.isNotEmpty
                  ? CachedNetworkImageProvider(doctor.profileImage!)
                  : null,
              child: doctor.profileImage == null || doctor.profileImage!.isEmpty
                  ? Text(GreetingHelper.initialsFromName(doctor.name))
                  : null,
            ),
            const SizedBox(width: AppDimensions.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(doctor.name, style: Theme.of(context).textTheme.displaySmall),
                  Text(doctor.specialization, style: Theme.of(context).textTheme.bodyLarge),
                  Text(
                    '${doctor.city} • ${AppStrings.consultationFee}: ${doctor.consultationFee.toStringAsFixed(0)}',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
            Column(
              children: [
                Icon(Icons.star, color: AppColors.warningAmber, size: 18),
                Text(doctor.rating.toStringAsFixed(1)),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
