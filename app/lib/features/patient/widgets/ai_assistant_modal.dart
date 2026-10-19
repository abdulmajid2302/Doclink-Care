import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../models/doctor_model.dart';

class AIAssistantModal extends StatefulWidget {
  final Function(String specialty) onSpecialtySelected;
  final Function(DoctorModel) onBookDoctor;
  final List<DoctorModel> availableDoctors;
  final String? initialQuery;

  const AIAssistantModal({
    super.key,
    required this.onSpecialtySelected,
    required this.onBookDoctor,
    required this.availableDoctors,
    this.initialQuery,
  });

  @override
  State<AIAssistantModal> createState() => _AIAssistantModalState();
}

class _AIAssistantModalState extends State<AIAssistantModal> {
  final TextEditingController _messageController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  final List<Map<String, dynamic>> _messages = [
    {
      'isAI': true,
      'text': 'Assalam-o-Alaikum! I am your DocLink AI Health Assistant. How are you feeling today? You can describe any symptoms or pick a quick topic below.',
    },
  ];

  final List<String> _quickSymptoms = [
    'Chest Pain & Palpitations',
    'Severe Headache & Fever',
    'Skin Rash & Itching',
    'Persistent Knee Joint Pain',
    'Child Cough & Flu',
  ];

  @override
  void initState() {
    super.initState();
    if (widget.initialQuery != null && widget.initialQuery!.trim().isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _sendMessage(widget.initialQuery!.trim());
        }
      });
    }
  }

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendMessage(String query) {
    if (query.trim().isEmpty) return;
    _messageController.clear();

    setState(() {
      _messages.add({
        'isAI': false,
        'text': query.trim(),
      });
    });

    _scrollToBottom();

    // AI Analysis simulation
    Future.delayed(const Duration(milliseconds: 600), () {
      if (!mounted) return;

      final lower = query.toLowerCase();
      String specialty = 'General Physician';
      String guidance = 'Based on your symptoms, we suggest starting with a general physician for baseline vitals and clinical examination.';

      if (lower.contains('heart') || lower.contains('chest') || lower.contains('palpitation') || lower.contains('pressure')) {
        specialty = 'Cardiologist';
        guidance = 'Your symptoms may indicate cardiovascular strain. We strongly recommend consulting a verified Cardiologist promptly.';
      } else if (lower.contains('skin') || lower.contains('rash') || lower.contains('acne') || lower.contains('itch')) {
        specialty = 'Dermatologist';
        guidance = 'Skin irritations and rashes should be evaluated by a Dermatologist for targeted topical and systemic therapy.';
      } else if (lower.contains('child') || lower.contains('kid') || lower.contains('baby') || lower.contains('infant')) {
        specialty = 'Pediatrician';
        guidance = 'For child wellness, nutrition, and pediatric cough or fever, consulting a specialized Pediatrician is optimal.';
      } else if (lower.contains('bone') || lower.contains('joint') || lower.contains('knee') || lower.contains('spine') || lower.contains('back')) {
        specialty = 'Orthopedic';
        guidance = 'Joint or musculoskeletal pain is best diagnosed by an Orthopedic specialist to check alignment and cartilage health.';
      } else if (lower.contains('headache') || lower.contains('migraine') || lower.contains('dizziness') || lower.contains('nerve')) {
        specialty = 'Neurologist';
        guidance = 'Neurological symptoms like frequent migraines, nerve tingling, or dizziness should be reviewed by a Neurologist.';
      }

      final matchedDocs = widget.availableDoctors.where((d) => d.specialty.toLowerCase() == specialty.toLowerCase()).toList();
      final recommendedDoc = matchedDocs.isNotEmpty ? matchedDocs.first : (widget.availableDoctors.isNotEmpty ? widget.availableDoctors.first : null);

      setState(() {
        _messages.add({
          'isAI': true,
          'text': guidance,
          'specialty': specialty,
          'recommendedDoctor': recommendedDoc,
        });
      });

      _scrollToBottom();
    });
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final screenHeight = MediaQuery.of(context).size.height;
    final screenWidth = MediaQuery.of(context).size.width;

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 560,
          maxHeight: screenHeight * 0.92,
        ),
        child: Container(
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
            border: Border.all(
              color: isDark ? AppColors.slate800 : AppColors.borderLight,
            ),
            boxShadow: AppColors.shadowModal,
          ),
          child: SafeArea(
            top: false,
            child: Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom,
              ),
              child: Column(
                children: [
                  // Drag Handle
                  Container(
                    width: 42,
                    height: 4,
                    margin: const EdgeInsets.only(top: 10, bottom: 6),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate700 : AppColors.slate300,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),

                  // Modal Header
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate950 : Colors.white,
                      border: Border(
                        bottom: BorderSide(
                          color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                        ),
                      ),
                    ),
                    child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.circular(13.6),
                      boxShadow: AppColors.shadowElevated,
                    ),
                    child: const Icon(LucideIcons.bot, size: 17, color: Colors.white),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'AI HEALTH ASSISTANT',
                          style: TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.34,
                          ),
                        ),
                        const Text(
                          'Smart Symptom Analyzer & Triage',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                            color: AppColors.emerald,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(LucideIcons.x, size: 17),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),

            // Chat Messages
            Expanded(
              child: ListView.builder(
                controller: _scrollController,
                padding: const EdgeInsets.all(17),
                itemCount: _messages.length,
                itemBuilder: (context, index) {
                  final msg = _messages[index];
                  final bool isAI = msg['isAI'] == true;
                  final String text = msg['text'] as String;
                  final DoctorModel? doc = msg['recommendedDoctor'] as DoctorModel?;

                  return Padding(
                    padding: const EdgeInsets.only(bottom: 27.2),
                    child: Column(
                      crossAxisAlignment: isAI ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(13.6),
                          constraints: BoxConstraints(maxWidth: screenWidth * 0.95),
                          decoration: BoxDecoration(
                            color: isAI
                                ? (isDark ? AppColors.slate900 : Colors.white)
                                : (isDark ? AppColors.slate800 : AppColors.slate100),
                            borderRadius: BorderRadius.only(
                              topLeft: const Radius.circular(20.4),
                              topRight: const Radius.circular(20.4),
                              bottomLeft: Radius.circular(isAI ? 3.4 : 20.4),
                              bottomRight: Radius.circular(isAI ? 20.4 : 3.4),
                            ),
                            border: isAI
                                ? Border.all(
                                    color: isDark ? AppColors.slate800 : AppColors.cardBorderLight,
                                  )
                                : null,
                            boxShadow: isAI ? AppColors.shadowDeep : null,
                          ),
                          child: Text(
                            text,
                            style: TextStyle(
                              fontSize: 11.9,
                              color: isAI
                                  ? (isDark ? Colors.white : AppColors.slate900)
                                  : (isDark ? AppColors.slate100 : AppColors.slate900),
                              height: isAI ? 1.625 : 1.4,
                            ),
                          ),
                        ),

                        // Doctor Recommendation Card embedded in message
                        if (doc != null) ...[
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.all(13.6),
                            constraints: const BoxConstraints(maxWidth: 360),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate900 : Colors.white,
                              borderRadius: BorderRadius.circular(20.4),
                              border: Border.all(
                                color: isDark ? AppColors.slate800 : AppColors.cardBorderLight,
                              ),
                              boxShadow: AppColors.shadowSoft,
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: AppColors.primary.withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(16),
                                  ),
                                  child: Center(
                                    child: Text(
                                      doc.name.split(' ').last[0].toUpperCase(),
                                      style: const TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w900,
                                        color: AppColors.primary,
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Dr. ${doc.name}',
                                        style: const TextStyle(
                                          fontSize: 10.2,
                                          fontWeight: FontWeight.w900,
                                          letterSpacing: -0.257,
                                        ),
                                      ),
                                      Text(
                                        doc.specialty,
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.primary,
                                        ),
                                      ),
                                      Text(
                                        'Fee: Rs. ${doc.fees}',
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                          color: AppColors.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                ElevatedButton(
                                  onPressed: () {
                                    Navigator.of(context).pop();
                                    widget.onBookDoctor(doc);
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.primary,
                                    foregroundColor: Colors.white,
                                    elevation: 0,
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                                  ),
                                  child: const Text('Book', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  );
                },
              ),
            ),

            // Quick Symptom Chips
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: _quickSymptoms.map((symptom) {
                    return Padding(
                      padding: const EdgeInsets.only(right: 6.8),
                      child: ActionChip(
                        label: Text(
                          symptom,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.25,
                          ),
                        ),
                        backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
                        onPressed: () => _sendMessage(symptom),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ),

            // Input Bar
            Container(
              padding: const EdgeInsets.all(13.6),
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(
                    color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                  ),
                ),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _messageController,
                      onSubmitted: _sendMessage,
                      decoration: InputDecoration(
                        hintText: 'Type your symptoms...',
                        hintStyle: const TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w700,
                          color: AppColors.slate500,
                        ),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 11.9, vertical: 8.5),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24.5),
                          borderSide: BorderSide(
                            color: isDark ? AppColors.slate700 : AppColors.slate200,
                            width: 2,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    width: 34,
                    height: 34,
                    decoration: const BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.all(Radius.circular(13.6)),
                    ),
                    child: IconButton(
                      icon: const Icon(LucideIcons.send, size: 17, color: Colors.white),
                      onPressed: () => _sendMessage(_messageController.text),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  ),
),
);
  }
}
