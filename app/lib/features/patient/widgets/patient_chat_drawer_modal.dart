import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../models/doctor_model.dart';

class PatientChatModal extends StatefulWidget {
  final DoctorModel? doctor;
  final List<DoctorModel> availableDoctors;

  const PatientChatModal({
    super.key,
    this.doctor,
    required this.availableDoctors,
  });

  static void show(BuildContext context, {DoctorModel? doctor, required List<DoctorModel> availableDoctors}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => PatientChatModal(
        doctor: doctor,
        availableDoctors: availableDoctors,
      ),
    );
  }

  @override
  State<PatientChatModal> createState() => _PatientChatModalState();
}

class _PatientChatModalState extends State<PatientChatModal> {
  late DoctorModel _activeDoctor;
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  bool _isDoctorTyping = false;

  final List<Map<String, dynamic>> _messages = [];

  @override
  void initState() {
    super.initState();
    _activeDoctor = widget.doctor ??
        (widget.availableDoctors.isNotEmpty
            ? widget.availableDoctors.first
            : DoctorModel.sampleDoctors.first);

    // Initial conversation greeting from doctor
    _messages.add({
      'isDoctor': true,
      'text': 'Hello! I am Dr. ${_activeDoctor.name}. How can I assist you with your health today?',
      'time': 'Just now',
    });
  }

  @override
  void dispose() {
    _textController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendMessage([String? quickText]) {
    final text = quickText ?? _textController.text.trim();
    if (text.isEmpty) return;
    _textController.clear();

    setState(() {
      _messages.add({
        'isDoctor': false,
        'text': text,
        'time': 'Just now',
      });
      _isDoctorTyping = true;
    });

    _scrollToBottom();

    // Doctor response simulation
    Future.delayed(const Duration(milliseconds: 1000), () {
      if (!mounted) return;
      setState(() {
        _isDoctorTyping = false;
        _messages.add({
          'isDoctor': true,
          'text': 'Thank you for explaining your symptoms. I have noted this down. If this is persistent, I recommend scheduling an in-clinic visit or telemedicine slot so we can review vitals.',
          'time': 'Just now',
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
    final viewInsets = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      height: MediaQuery.of(context).size.height * 0.88,
      margin: EdgeInsets.only(top: MediaQuery.of(context).padding.top + 20),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(34)),
        boxShadow: AppColors.shadowModal,
      ),
      child: Column(
        children: [
          // Drag handle
          Container(
            width: 44,
            height: 4,
            margin: const EdgeInsets.only(top: 12, bottom: 8),
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate700 : AppColors.slate300,
              borderRadius: BorderRadius.circular(2),
            ),
          ),

          // Header
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
            child: Row(
              children: [
                // Doctor Avatar
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: AppColors.primary.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Text(
                      _activeDoctor.initials,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Dr. ${_activeDoctor.name}',
                        style: TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : AppColors.slate800,
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.emerald,
                            ),
                          ),
                          const SizedBox(width: 5),
                          Text(
                            '${_activeDoctor.specialty} • Active Now',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppColors.slate400,
                            ),
                          ),
                        ],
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

          // Identity Masked Notice
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
            color: isDark ? AppColors.slate800 : AppColors.slate100,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(LucideIcons.lock, size: 11.9, color: AppColors.slate500),
                const SizedBox(width: 6),
                const Text(
                  'End-to-End Encrypted Consultation • Identity Masked',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w400,
                    color: AppColors.slate400,
                  ),
                ),
              ],
            ),
          ),

          // Messages List
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              padding: const EdgeInsets.all(13.6),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final msg = _messages[index];
                final isDoctor = msg['isDoctor'] == true;

                return Align(
                  alignment: isDoctor ? Alignment.centerLeft : Alignment.centerRight,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10.2),
                    constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.85),
                    padding: const EdgeInsets.symmetric(horizontal: 11.9, vertical: 8.5),
                    decoration: BoxDecoration(
                      color: isDoctor
                          ? (isDark ? AppColors.slate800 : Colors.white)
                          : AppColors.primary,
                      borderRadius: BorderRadius.only(
                        topLeft: const Radius.circular(13.6),
                        topRight: const Radius.circular(13.6),
                        bottomLeft: Radius.circular(isDoctor ? 5.1 : 13.6),
                        bottomRight: Radius.circular(isDoctor ? 13.6 : 5.1),
                      ),
                      border: isDoctor
                          ? Border.all(
                              color: isDark ? AppColors.slate700 : AppColors.cardBorderLight,
                            )
                          : null,
                      boxShadow: AppColors.shadowSoft,
                    ),
                    child: Column(
                      crossAxisAlignment: isDoctor ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                      children: [
                        Text(
                          msg['text'],
                          style: TextStyle(
                            fontSize: 11.9,
                            height: 1.625,
                            color: isDoctor
                                ? (isDark ? AppColors.slate100 : AppColors.slate800)
                                : Colors.white,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          msg['time'],
                          style: TextStyle(
                            fontSize: 10,
                            color: isDoctor
                                ? AppColors.slate400
                                : Colors.white70,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),

          if (_isDoctorTyping)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
              child: Row(
                children: [
                  const SizedBox(
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.primary),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    'Dr. ${_activeDoctor.name} is typing...',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: AppColors.primary,
                    ),
                  ),
                ],
              ),
            ),

          // Quick Topic Chips
          Container(
            height: 38,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                _buildQuickChip('Need prescription refill'),
                _buildQuickChip('Review lab test report'),
                _buildQuickChip('Book follow-up appointment'),
                _buildQuickChip('Medication side-effects'),
              ],
            ),
          ),

          const SizedBox(height: 6.8),

          // Message Input Bar
          Container(
            padding: EdgeInsets.fromLTRB(10.2, 10.2, 10.2, viewInsets + 10.2),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              border: Border(
                top: BorderSide(
                  color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                ),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Container(
                    height: 46,
                    padding: const EdgeInsets.symmetric(horizontal: 11.9),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate800 : AppColors.slate50,
                      borderRadius: BorderRadius.circular(10.2),
                      border: Border.all(
                        color: isDark ? AppColors.slate700 : AppColors.slate200,
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _textController,
                            onSubmitted: (_) => _sendMessage(),
                            style: TextStyle(
                              fontSize: 11.9,
                              color: isDark ? Colors.white : AppColors.slate900,
                            ),
                            decoration: const InputDecoration(
                              hintText: 'Type your message...',
                              hintStyle: TextStyle(fontSize: 11.9, color: AppColors.slate400),
                              border: InputBorder.none,
                              isDense: true,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 6.8),
                InkWell(
                  onTap: () => _sendMessage(),
                  borderRadius: BorderRadius.circular(10.2),
                  child: Container(
                    width: 37.4,
                    height: 37.4,
                    decoration: const BoxDecoration(
                      borderRadius: BorderRadius.all(Radius.circular(10.2)),
                      color: AppColors.primary,
                    ),
                    child: const Icon(LucideIcons.send, color: Colors.white, size: 17),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickChip(String label) {
    return GestureDetector(
      onTap: () => _sendMessage(label),
      child: Container(
        margin: const EdgeInsets.only(right: 6.8),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.primary.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
        ),
        child: Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.25,
            color: AppColors.primary,
          ),
        ),
      ),
    );
  }
}
