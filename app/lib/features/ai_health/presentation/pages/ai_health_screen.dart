import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';
import '../bloc/ai_health_bloc.dart';

/// AI health check with symptom form and recommendation results.
class AiHealthScreen extends StatefulWidget {
  const AiHealthScreen({super.key});

  @override
  State<AiHealthScreen> createState() => _AiHealthScreenState();
}

class _AiHealthScreenState extends State<AiHealthScreen> {
  final _descriptionController = TextEditingController();
  final _allergiesController = TextEditingController();
  final _medicationsController = TextEditingController();
  final _symptoms = <String>{
    'Fever',
    'Cough',
    'Headache',
    'Body Ache',
    'Fatigue',
    'Nausea',
  };
  final _selectedSymptoms = <String>{};
  String _days = '1-2 days';

  @override
  void dispose() {
    _descriptionController.dispose();
    _allergiesController.dispose();
    _medicationsController.dispose();
    super.dispose();
  }

  Color _severityColor(String risk) {
    final lower = risk.toLowerCase();
    if (lower.contains('severe')) return AppColors.errorRed;
    if (lower.contains('moderate')) return AppColors.warningAmber;
    return AppColors.successGreen;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.aiHealthAssistant)),
      body: BlocConsumer<AiHealthBloc, AiHealthState>(
        listener: (context, state) {},
        builder: (context, state) {
          if (state is AiHealthLoaded) {
            return _buildResults(context, state);
          }
          return _buildForm(context, state is AiHealthLoading);
        },
      ),
    );
  }

  Widget _buildForm(BuildContext context, bool loading) {
    return ListView(
      padding: const EdgeInsets.all(AppDimensions.lg),
      children: [
        Text(AppStrings.aiHealthSubtitle, style: Theme.of(context).textTheme.bodyLarge),
        const SizedBox(height: AppDimensions.lg),
        TextField(
          controller: _descriptionController,
          decoration: InputDecoration(labelText: AppStrings.howAreYouFeeling),
          maxLines: 3,
        ),
        const SizedBox(height: AppDimensions.lg),
        Text(AppStrings.selectSymptoms, style: Theme.of(context).textTheme.labelLarge),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _symptoms.map((symptom) {
            final selected = _selectedSymptoms.contains(symptom);
            return FilterChip(
              label: Text(symptom),
              selected: selected,
              onSelected: (value) {
                setState(() {
                  if (value) {
                    _selectedSymptoms.add(symptom);
                  } else {
                    _selectedSymptoms.remove(symptom);
                  }
                });
              },
            );
          }).toList(),
        ),
        const SizedBox(height: AppDimensions.lg),
        DropdownButtonFormField<String>(
          value: _days,
          decoration: InputDecoration(labelText: AppStrings.symptomDays),
          items: ['1-2 days', '3-5 days', 'More than a week']
              .map((d) => DropdownMenuItem(value: d, child: Text(d)))
              .toList(),
          onChanged: (v) => setState(() => _days = v ?? _days),
        ),
        TextField(
          controller: _allergiesController,
          decoration: InputDecoration(labelText: AppStrings.allergies),
        ),
        TextField(
          controller: _medicationsController,
          decoration: InputDecoration(labelText: AppStrings.currentMedications),
        ),
        const SizedBox(height: AppDimensions.xl),
        ElevatedButton(
          onPressed: loading
              ? null
              : () {
                  context.read<AiHealthBloc>().add(
                        SubmitAiHealthEvent(
                          description:
                              '${_descriptionController.text.trim()} ($_days)',
                          symptoms: _selectedSymptoms.toList(),
                          allergies: _allergiesController.text.trim(),
                          medications: _medicationsController.text.trim(),
                        ),
                      );
                },
          child: loading
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(AppStrings.submit),
        ),
      ],
    );
  }

  Widget _buildResults(BuildContext context, AiHealthLoaded state) {
    final result = state.result;
    return ListView(
      padding: const EdgeInsets.all(AppDimensions.lg),
      children: [
        Text(AppStrings.aiAnalysis, style: Theme.of(context).textTheme.displaySmall),
        Container(
          margin: const EdgeInsets.symmetric(vertical: AppDimensions.lg),
          padding: const EdgeInsets.all(AppDimensions.lg),
          decoration: BoxDecoration(
            color: _severityColor(result.riskLevel).withValues(alpha: 0.12),
            borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
          ),
          child: Text(
            '${result.riskLevel}: ${result.explanation}',
            style: TextStyle(color: _severityColor(result.riskLevel)),
          ),
        ),
        Text(AppStrings.topRecommendations, style: Theme.of(context).textTheme.displaySmall),
        Text(result.recommendedAction),
        const SizedBox(height: AppDimensions.lg),
        Text(AppStrings.recommendedSpecialists, style: Theme.of(context).textTheme.displaySmall),
        ...result.recommendedDoctors.map(
          (doctor) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: DoctorCard(
              doctor: doctor,
              onBook: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => BookingFlowScreen(doctor: doctor),
                ),
              ),
            ),
          ),
        ),
        ElevatedButton(
          onPressed: () => Navigator.of(context).push(
            MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
          ),
          child: Text(AppStrings.nearbyDoctors),
        ),
        Text(result.disclaimer, style: Theme.of(context).textTheme.bodyMedium),
      ],
    );
  }
}
