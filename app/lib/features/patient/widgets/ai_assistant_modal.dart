import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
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

    return Dialog(
      backgroundColor: isDark ? const Color(0xFF0F172A) : Colors.white,
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 500, maxHeight: 680),
        child: Column(
          children: [
            // Modal Header
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
                border: Border(
                  bottom: BorderSide(
                    color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                  ),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF).withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(LucideIcons.bot, size: 22, color: Color(0xFF38B6FF)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Text(
                          'AI HEALTH ASSISTANT',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                          ),
                        ),
                        Text(
                          'Smart Symptom Analyzer & Triage',
                          style: TextStyle(
                            fontSize: 11,
                            color: Color(0xFF94A3B8),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(LucideIcons.x, size: 20),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),

            // Chat Messages
            Expanded(
              child: ListView.builder(
                controller: _scrollController,
                padding: const EdgeInsets.all(16),
                itemCount: _messages.length,
                itemBuilder: (context, index) {
                  final msg = _messages[index];
                  final bool isAI = msg['isAI'] == true;
                  final String text = msg['text'] as String;
                  final DoctorModel? doc = msg['recommendedDoctor'] as DoctorModel?;

                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Column(
                      crossAxisAlignment: isAI ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(14),
                          constraints: const BoxConstraints(maxWidth: 360),
                          decoration: BoxDecoration(
                            color: isAI
                                ? (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9))
                                : const Color(0xFF38B6FF),
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Text(
                            text,
                            style: TextStyle(
                              fontSize: 13,
                              color: isAI
                                  ? (isDark ? Colors.white : const Color(0xFF0F172A))
                                  : Colors.white,
                              height: 1.4,
                            ),
                          ),
                        ),

                        // Doctor Recommendation Card embedded in message
                        if (doc != null) ...[
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.all(12),
                            constraints: const BoxConstraints(maxWidth: 360),
                            decoration: BoxDecoration(
                              color: isDark ? const Color(0xFF1E293B) : Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: const Color(0xFF38B6FF).withValues(alpha: 0.4),
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                                  blurRadius: 8,
                                ),
                              ],
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF38B6FF).withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Center(
                                    child: Text(
                                      doc.name.split(' ').last[0].toUpperCase(),
                                      style: const TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFF38B6FF),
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
                                          fontSize: 13,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                      Text(
                                        doc.specialty,
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                          color: Color(0xFF16A34A),
                                        ),
                                      ),
                                      Text(
                                        'Fee: Rs. ${doc.fees}',
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                          color: Color(0xFF38B6FF),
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
                                    backgroundColor: const Color(0xFF38B6FF),
                                    foregroundColor: Colors.white,
                                    elevation: 0,
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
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
                      padding: const EdgeInsets.only(right: 8),
                      child: ActionChip(
                        label: Text(symptom, style: const TextStyle(fontSize: 11)),
                        backgroundColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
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
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(
                    color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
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
                        hintStyle: const TextStyle(fontSize: 13),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: BorderSide(
                            color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    width: 44,
                    height: 44,
                    decoration: const BoxDecoration(
                      color: Color(0xFF38B6FF),
                      shape: BoxShape.circle,
                    ),
                    child: IconButton(
                      icon: const Icon(LucideIcons.send, size: 18, color: Colors.white),
                      onPressed: () => _sendMessage(_messageController.text),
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
}
