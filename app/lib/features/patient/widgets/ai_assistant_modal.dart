import 'dart:async';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../core/constants/app_colors.dart';
import '../../../services/patient_api_service.dart';
import '../models/doctor_model.dart';

class AIAssistantModal extends StatefulWidget {
  final Function(String specialty) onSpecialtySelected;
  final Function(DoctorModel) onBookDoctor;
  final List<DoctorModel> availableDoctors;
  final String? initialQuery;
  final String? initialCity;

  const AIAssistantModal({
    super.key,
    required this.onSpecialtySelected,
    required this.onBookDoctor,
    required this.availableDoctors,
    this.initialQuery,
    this.initialCity,
  });

  @override
  State<AIAssistantModal> createState() => _AIAssistantModalState();
}

class _AIAssistantModalState extends State<AIAssistantModal> {
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final FocusNode _focusNode = FocusNode();

  bool _isLoading = false;
  String _selectedCity = 'Whole Pakistan';
  bool _isRecording = false;
  int _recordingSeconds = 0;
  Timer? _recordingTimer;
  Timer? _speakingTimer;
  int? _speakingIndex;
  bool _isSpeaking = false;
  String? _attachedImageName;
  String? _attachedImageBase64;

  final List<Map<String, dynamic>> _messages = [
    {
      'role': 'assistant',
      'content': 'Assalam-o-Alaikum! I am your DocLink AI Health Assistant. How can I help you today? You can describe any symptoms, ask about a condition, or pick a quick topic below.',
      'analysis': null,
    },
  ];

  final List<String> _quickSymptoms = [
    'Chest Pain & Palpitations',
    'Severe Headache & Fever',
    'Skin Rash & Itching',
    'Persistent Knee Joint Pain',
    'Child Cough & Flu',
    'Stomach Pain & Acidity',
  ];

  static const List<String> _pakistanCities = [
    'Whole Pakistan',
    'Karachi',
    'Lahore',
    'Islamabad',
    'Rawalpindi',
    'Peshawar',
    'Multan',
    'Faisalabad',
    'Quetta',
    'Hyderabad',
    'Gujranwala',
    'Sialkot',
  ];

  @override
  void initState() {
    super.initState();
    if (widget.initialCity != null && widget.initialCity!.trim().isNotEmpty) {
      _selectedCity = widget.initialCity!.trim();
    }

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
    _recordingTimer?.cancel();
    _speakingTimer?.cancel();
    _textController.dispose();
    _scrollController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _toggleSpeak(int index, String text) {
    if (_isSpeaking && _speakingIndex == index) {
      _speakingTimer?.cancel();
      setState(() {
        _isSpeaking = false;
        _speakingIndex = null;
      });
      return;
    }

    _speakingTimer?.cancel();
    setState(() {
      _isSpeaking = true;
      _speakingIndex = index;
    });

    // Web-Parity speech synthesis visual feedback
    final wordCount = text.split(' ').length;
    final readingDurationSeconds = (wordCount * 0.35).clamp(3.0, 15.0).toInt();

    _speakingTimer = Timer(Duration(seconds: readingDurationSeconds), () {
      if (mounted) {
        setState(() {
          _isSpeaking = false;
          _speakingIndex = null;
        });
      }
    });
  }

  void _attachSymptomPhoto() {
    setState(() {
      _attachedImageName = 'symptom_photo.jpg';
      _attachedImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    });
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOutCubic,
        );
      }
    });
  }

  Future<void> _sendMessage(String query) async {
    final cleanQuery = query.trim();
    if (cleanQuery.isEmpty || _isLoading) return;

    final imageToSend = _attachedImageBase64;
    final imageName = _attachedImageName;

    _textController.clear();
    setState(() {
      _messages.add({
        'role': 'user',
        'content': cleanQuery,
        'image': imageName,
        'analysis': null,
      });
      _attachedImageBase64 = null;
      _attachedImageName = null;
      _isLoading = true;
    });

    _scrollToBottom();

    // Prepare multi-turn history for backend context
    final history = _messages
        .take(_messages.length - 1)
        .map((m) => {
              'role': m['role'] == 'user' ? 'user' : 'assistant',
              'content': (m['content'] ?? '').toString(),
            })
        .where((m) => m['content']!.isNotEmpty)
        .toList();

    try {
      final filterType = (_selectedCity == 'Whole Pakistan') ? 'all' : 'nearby';
      final userCity = (_selectedCity == 'Whole Pakistan') ? null : _selectedCity;

      final result = await PatientApiService.getAIRecommendation(
        description: cleanQuery,
        filterType: filterType,
        userCity: userCity,
        imageBase64: imageToSend,
        imageMimeType: imageToSend != null ? 'image/jpeg' : null,
        history: history,
        preferredLanguage: 'en',
      );

      if (!mounted) return;

      if (result != null) {
        final isClarification = result['isClarificationNeeded'] == true;
        if (isClarification) {
          final clarificationText = (result['followUpQuestion'] ??
                  result['message'] ??
                  result['explanation'] ??
                  'Could you please share a bit more detail about your symptoms?')
              .toString();

          setState(() {
            _messages.add({
              'role': 'assistant',
              'content': clarificationText,
              'analysis': null,
            });
            _isLoading = false;
          });
        } else {
          // Full clinical analysis
          final explanation = (result['explanation'] ?? result['message'] ?? 'Clinical analysis ready.').toString();

          // Resolve recommended doctors from backend or match from availableDoctors
          final List<DoctorModel> doctorsList = [];
          if (result['recommendedDoctors'] is List) {
            for (final item in result['recommendedDoctors']) {
              if (item is Map<String, dynamic>) {
                final docId = item['id']?.toString() ?? item['_id']?.toString();
                // Check if already in availableDoctors
                DoctorModel? match;
                if (docId != null && docId.isNotEmpty) {
                  try {
                    match = widget.availableDoctors.firstWhere((d) => d.id == docId);
                  } catch (_) {}
                }
                if (match != null) {
                  doctorsList.add(match);
                } else {
                  doctorsList.add(DoctorModel.fromJson(item));
                }
              }
            }
          }

          // Fallback doctors by specialization if list was empty
          if (doctorsList.isEmpty) {
            final spec = (result['doctorType'] ?? '').toString().toLowerCase();
            final matches = widget.availableDoctors.where((d) => d.specialty.toLowerCase().contains(spec) || spec.contains(d.specialty.toLowerCase())).toList();
            if (matches.isNotEmpty) {
              doctorsList.addAll(matches.take(2));
            } else if (widget.availableDoctors.isNotEmpty) {
              doctorsList.add(widget.availableDoctors.first);
            }
          }

          setState(() {
            _messages.add({
              'role': 'assistant',
              'content': explanation,
              'analysis': result,
              'recommendedDoctors': doctorsList,
            });
            _isLoading = false;
          });
        }
      } else {
        // Fallback: Client-side medical rule engine when server offline
        _runFallbackAnalysis(cleanQuery);
      }
    } catch (e) {
      debugPrint('[AIAssistantModal] AI call exception: $e');
      if (mounted) {
        _runFallbackAnalysis(cleanQuery);
      }
    }

    _scrollToBottom();
  }

  void _runFallbackAnalysis(String query) {
    final lower = query.toLowerCase();

    // Check vague queries for clarification
    if (lower == 'pain' || lower == 'fever' || lower == 'headache' || lower == 'cough' || lower == 'sick' || lower == 'problem') {
      setState(() {
        _messages.add({
          'role': 'assistant',
          'content': 'I am here to help you. Where exactly are you feeling this, and how long have you had it?',
          'analysis': null,
        });
        _isLoading = false;
      });
      return;
    }

    String doctorType = 'General Physician';
    String riskLevel = 'low';
    String explanation = 'Based on your symptoms, we suggest starting with a certified clinical evaluation to monitor your vitals and formulate an exact recovery plan.';
    String recommendedAction = 'Maintain optimal hydration, rest adequately in a well-ventilated room, and avoid unprescribed medications.';

    if (lower.contains('heart') || lower.contains('chest') || lower.contains('palpitation') || lower.contains('pressure')) {
      doctorType = 'Cardiologist';
      riskLevel = 'high';
      explanation = 'Chest discomfort, tightness, or heart palpitations warrant immediate clinical scrutiny to rule out acute cardiac strain or ischemia.';
      recommendedAction = 'Sit down in a semi-upright posture, avoid physical exertion, and seek urgent clinical attention immediately if pain radiates to the arm, neck, or jaw.';
    } else if (lower.contains('skin') || lower.contains('rash') || lower.contains('acne') || lower.contains('itch') || lower.contains('allergy')) {
      doctorType = 'Dermatologist';
      riskLevel = 'low';
      explanation = 'Skin lesions, active rashes, or dermal allergic reactions require targeted dermatological assessment to distinguish between contact dermatitis, eczema, and fungal infection.';
      recommendedAction = 'Keep the affected dermal area clean and dry. Avoid hot water, scratching, and harsh perfumed soaps.';
    } else if (lower.contains('child') || lower.contains('kid') || lower.contains('baby') || lower.contains('infant')) {
      doctorType = 'Pediatrician';
      riskLevel = 'medium';
      explanation = 'Pediatric fevers and childhood respiratory symptoms are best evaluated promptly by a specialized Pediatrician to safeguard developmental health.';
      recommendedAction = 'Ensure steady fluid intake, monitor body temperature frequently with a digital thermometer, and consult your pediatrician.';
    } else if (lower.contains('bone') || lower.contains('joint') || lower.contains('knee') || lower.contains('spine') || lower.contains('back')) {
      doctorType = 'Orthopedic';
      riskLevel = 'medium';
      explanation = 'Musculoskeletal and joint pain should be evaluated by an Orthopedic specialist to inspect ligament stability, cartilage condition, and bone alignment.';
      recommendedAction = 'Practice the R.I.C.E protocol (Rest, Ice, Compression, Elevation) and avoid sudden heavy lifting or high-impact strain.';
    } else if (lower.contains('headache') || lower.contains('migraine') || lower.contains('dizziness') || lower.contains('nerve')) {
      doctorType = 'Neurologist';
      riskLevel = 'medium';
      explanation = 'Persistent headaches, visual aura, or vertigo symptoms should be reviewed by a Neurologist to evaluate cranial circulation and neuro-vascular health.';
      recommendedAction = 'Rest in a quiet, dark room, hydrate well with electrolyte-balanced water, and limit screen exposure.';
    }

    final matched = widget.availableDoctors.where((d) => d.specialty.toLowerCase().contains(doctorType.toLowerCase())).toList();
    final docList = matched.isNotEmpty ? matched.take(2).toList() : (widget.availableDoctors.isNotEmpty ? [widget.availableDoctors.first] : <DoctorModel>[]);

    final analysis = {
      'isClarificationNeeded': false,
      'doctorType': doctorType,
      'riskLevel': riskLevel,
      'explanation': explanation,
      'recommendedAction': recommendedAction,
      'disclaimer': 'AI guidance only. Consult a real doctor on DocLink for clinical diagnosis.',
    };

    setState(() {
      _messages.add({
        'role': 'assistant',
        'content': explanation,
        'analysis': analysis,
        'recommendedDoctors': docList,
      });
      _isLoading = false;
    });
  }

  void _resetChat() {
    showDialog(
      context: context,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return Dialog(
          backgroundColor: Colors.transparent,
          insetPadding: const EdgeInsets.all(20),
          child: Container(
            width: double.infinity,
            constraints: const BoxConstraints(maxWidth: 380),
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF0F172A) : Colors.white,
              borderRadius: BorderRadius.circular(28),
              border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.25),
                  blurRadius: 24,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Red Trash Icon Orb (Web line 1229)
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(22),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFFEF4444).withValues(alpha: 0.15),
                        blurRadius: 10,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: const Center(
                    child: Icon(LucideIcons.trash2, size: 28, color: Color(0xFFEF4444)),
                  ),
                ),
                const SizedBox(height: 16),

                // Title
                Text(
                  'RESTART SESSION?',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
                  ),
                ),
                const SizedBox(height: 6),

                // Subtitle
                Text(
                  'This will clear all messages and reset the AI health consultation.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w500,
                    color: isDark ? AppColors.slate400 : AppColors.slate500,
                  ),
                ),
                const SizedBox(height: 20),

                // Action Buttons (Web lines 1232-1233)
                SizedBox(
                  width: double.infinity,
                  height: 44,
                  child: ElevatedButton(
                    onPressed: () {
                      Navigator.of(ctx).pop();
                      setState(() {
                        _messages.clear();
                        _messages.add({
                          'role': 'assistant',
                          'content': 'Assalam-o-Alaikum! I am your DocLink AI Health Assistant. How can I help you today? You can describe any symptoms, ask about a condition, or pick a quick topic below.',
                          'analysis': null,
                        });
                        _isSpeaking = false;
                        _speakingIndex = null;
                        _attachedImageBase64 = null;
                        _attachedImageName = null;
                      });
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFEF4444),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    child: const Text(
                      'CLEAR CHAT',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.5),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  height: 42,
                  child: TextButton(
                    onPressed: () => Navigator.of(ctx).pop(),
                    style: TextButton.styleFrom(
                      foregroundColor: isDark ? AppColors.slate400 : AppColors.slate600,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    child: const Text(
                      'Cancel',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showCityPicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF0F172A) : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: SafeArea(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 38,
                    height: 4,
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Select City for Doctor Recommendations',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 4),
                Text(
                  'AI will prioritize top clinical specialists near your selected area.',
                  style: TextStyle(fontSize: 11, color: isDark ? AppColors.slate400 : AppColors.slate500),
                ),
                const SizedBox(height: 14),
                Flexible(
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: _pakistanCities.length,
                    itemBuilder: (ctx, idx) {
                      final city = _pakistanCities[idx];
                      final isSelected = city == _selectedCity;
                      return ListTile(
                        dense: true,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        leading: Icon(
                          city == 'Whole Pakistan' ? LucideIcons.globe : LucideIcons.mapPin,
                          size: 16,
                          color: isSelected ? const Color(0xFF38B6FF) : AppColors.slate400,
                        ),
                        title: Text(
                          city,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                            color: isSelected ? const Color(0xFF38B6FF) : (isDark ? Colors.white : AppColors.slate800),
                          ),
                        ),
                        trailing: isSelected ? const Icon(LucideIcons.check, size: 16, color: Color(0xFF38B6FF)) : null,
                        onTap: () {
                          setState(() {
                            _selectedCity = city;
                          });
                          Navigator.of(ctx).pop();
                        },
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _toggleVoiceRecording() {
    if (_isRecording) {
      _recordingTimer?.cancel();
      setState(() {
        _isRecording = false;
      });
      if (_textController.text.trim().isNotEmpty) {
        _sendMessage(_textController.text.trim());
      }
    } else {
      setState(() {
        _isRecording = true;
        _recordingSeconds = 0;
      });
      _recordingTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
        if (!mounted) return;
        setState(() {
          _recordingSeconds++;
        });
        if (_recordingSeconds >= 10) {
          _toggleVoiceRecording();
        }
      });
      // Simulate listening and populating
      Future.delayed(const Duration(milliseconds: 1800), () {
        if (mounted && _isRecording) {
          _textController.text = 'I have persistent fever, body aches and severe cough for 3 days';
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final screenHeight = MediaQuery.of(context).size.height;

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 620,
          maxHeight: screenHeight * 0.94,
        ),
        child: Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF0B132B) : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.45 : 0.15),
                blurRadius: 28,
                offset: const Offset(0, -4),
              ),
            ],
          ),
          child: SafeArea(
            top: false,
            child: Column(
              children: [
                // 1. Drag Handle
                Container(
                  width: 44,
                  height: 4.5,
                  margin: const EdgeInsets.only(top: 10, bottom: 6),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                    borderRadius: BorderRadius.circular(3),
                  ),
                ),

                // 2. Modal Header (Parity with Web AIRecordModal)
                _buildHeader(isDark),

                // 3. Chat Message Stream
                Expanded(
                  child: ListView.builder(
                    controller: _scrollController,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    itemCount: _messages.length,
                    itemBuilder: (context, index) {
                      final msg = _messages[index];
                      final bool isUser = msg['role'] == 'user';
                      if (isUser) {
                        return _buildUserBubble(msg, isDark);
                      } else {
                        return _buildAssistantBubble(msg, index, isDark);
                      }
                    },
                  ),
                ),

                // 4. Loading State
                if (_isLoading) _buildLoadingBar(isDark),

                // 5. Quick Symptom Starter Chips
                _buildQuickChips(isDark),

                // 5b. Web-Parity Doctor Search Action Launchers (Web lines 1206-1220)
                _buildWebQuickActionButtons(isDark),

                // 6. Professional Bottom Input Area
                _buildInputBar(isDark),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(bool isDark) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          bottom: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
            width: 1.2,
          ),
        ),
      ),
      child: Row(
        children: [
          // Gradient AI Bot Orb
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF38B6FF), Color(0xFF38B6FF)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(14),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF38B6FF).withValues(alpha: 0.3),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: const Center(
              child: Icon(LucideIcons.bot, size: 20, color: Colors.white),
            ),
          ),
          const SizedBox(width: 12),

          // Title & Location Tag
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'AI HEALTH ASSISTANT',
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                  ),
                ),
                const SizedBox(height: 2),
                Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: Color(0xFF10B981),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    InkWell(
                      onTap: _showCityPicker,
                      borderRadius: BorderRadius.circular(6),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              _selectedCity,
                              style: const TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF38B6FF),
                              ),
                            ),
                            const SizedBox(width: 2),
                            const Icon(LucideIcons.chevronDown, size: 11, color: Color(0xFF38B6FF)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Reset Conversation Button
          IconButton(
            icon: Icon(LucideIcons.trash2, size: 18, color: isDark ? AppColors.slate400 : AppColors.slate500),
            tooltip: 'Clear Conversation',
            onPressed: _resetChat,
          ),

          // Close Button
          IconButton(
            icon: Icon(LucideIcons.x, size: 20, color: isDark ? Colors.white : AppColors.slate700),
            tooltip: 'Close',
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );
  }

  Widget _buildUserBubble(Map<String, dynamic> msg, bool isDark) {
    final content = (msg['content'] ?? '').toString();
    final image = msg['image'] as String?;

    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          ConstrainedBox(
            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF38B6FF), Color(0xFF38B6FF)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(18),
                  topRight: Radius.circular(18),
                  bottomLeft: Radius.circular(18),
                  bottomRight: Radius.circular(4),
                ),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF38B6FF).withValues(alpha: 0.25),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  if (image != null && image.isNotEmpty) ...[
                    Container(
                      margin: const EdgeInsets.only(bottom: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(LucideIcons.image, size: 11, color: Colors.white),
                          const SizedBox(width: 4),
                          Text(
                            image,
                            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Colors.white),
                          ),
                        ],
                      ),
                    ),
                  ],
                  Text(
                    content,
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                      height: 1.4,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAssistantBubble(Map<String, dynamic> msg, int index, bool isDark) {
    final analysis = msg['analysis'] as Map<String, dynamic>?;
    final content = (msg['content'] ?? '').toString();
    final List<DoctorModel> recommendedDocs = (msg['recommendedDoctors'] as List<DoctorModel>?) ?? [];

    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Assistant Badge Tag & Audio Listen Button
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 6),
            child: Row(
              children: [
                const Icon(LucideIcons.sparkles, size: 13, color: Color(0xFF38B6FF)),
                const SizedBox(width: 5),
                Text(
                  analysis != null ? 'EXPERT CLINICAL ANALYSIS' : 'AI HEALTH ASSISTANT',
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                    color: Color(0xFF38B6FF),
                  ),
                ),
                const Spacer(),
                if (content.isNotEmpty && analysis == null)
                  InkWell(
                    onTap: () => _toggleSpeak(index, content),
                    borderRadius: BorderRadius.circular(6),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                      child: Icon(
                        (_isSpeaking && _speakingIndex == index) ? LucideIcons.volumeX : LucideIcons.volume2,
                        size: 14,
                        color: (_isSpeaking && _speakingIndex == index) ? const Color(0xFFEF4444) : AppColors.slate400,
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // If structured analysis available -> Render Web-Parity Expert Card
          if (analysis != null) ...[
            _buildExpertAnalysisCard(analysis, recommendedDocs, isDark),
          ] else ...[
            // Regular conversational bubble
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF131D38) : const Color(0xFFF8FAFC),
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(4),
                  topRight: Radius.circular(18),
                  bottomLeft: Radius.circular(18),
                  bottomRight: Radius.circular(18),
                ),
                border: Border.all(
                  color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
                  width: 1.2,
                ),
              ),
              child: Text(
                content,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                  height: 1.5,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildExpertAnalysisCard(Map<String, dynamic> analysis, List<DoctorModel> doctors, bool isDark) {
    final riskLevel = (analysis['riskLevel'] ?? 'low').toString().toLowerCase();
    final doctorType = (analysis['doctorType'] ?? '').toString();
    final explanation = (analysis['explanation'] ?? analysis['message'] ?? '').toString();
    final recommendedAction = (analysis['recommendedAction'] ?? '').toString();
    final disclaimer = (analysis['disclaimer'] ?? 'AI guidance only. Always consult a licensed physician for definitive clinical diagnosis.').toString();

    // Risk badge styling
    Color riskBg;
    Color riskTextColor;
    String riskTitle;
    if (riskLevel == 'high') {
      riskBg = const Color(0xFFEF4444).withValues(alpha: 0.15);
      riskTextColor = const Color(0xFFEF4444);
      riskTitle = 'High Risk';
    } else if (riskLevel == 'medium') {
      riskBg = const Color(0xFFF59E0B).withValues(alpha: 0.15);
      riskTextColor = const Color(0xFFD97706);
      riskTitle = 'Medium Risk';
    } else {
      riskBg = const Color(0xFF10B981).withValues(alpha: 0.15);
      riskTextColor = const Color(0xFF059669);
      riskTitle = 'Normal Risk';
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF131D38) : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: isDark ? const Color(0xFF243256) : const Color(0xFFE2E8F0),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.25 : 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row with Shield, Audio Listen, and Risk Badge
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Row(
                children: [
                  Icon(LucideIcons.shieldCheck, size: 16, color: Color(0xFF38B6FF)),
                  SizedBox(width: 6),
                  Text(
                    'DocLink Clinical Assessment',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF38B6FF),
                    ),
                  ),
                ],
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Audio Listen Button (Web lines 962-969)
                  InkWell(
                    onTap: () => _toggleSpeak(-1, explanation),
                    borderRadius: BorderRadius.circular(8),
                    child: Container(
                      padding: const EdgeInsets.all(5),
                      decoration: BoxDecoration(
                        color: (_isSpeaking && _speakingIndex == -1)
                            ? const Color(0xFFFEF2F2)
                            : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF0F9FF)),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(
                        (_isSpeaking && _speakingIndex == -1) ? LucideIcons.volumeX : LucideIcons.volume2,
                        size: 13,
                        color: (_isSpeaking && _speakingIndex == -1) ? const Color(0xFFEF4444) : const Color(0xFF38B6FF),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
                    decoration: BoxDecoration(
                      color: riskBg,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 5,
                          height: 5,
                          decoration: BoxDecoration(color: riskTextColor, shape: BoxShape.circle),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          riskTitle,
                          style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w800,
                            color: riskTextColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Main Clinical Explanation
          Text(
            explanation,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
              color: isDark ? Colors.white : const Color(0xFF1E293B),
              height: 1.5,
            ),
          ),
          const SizedBox(height: 14),

          // Required Specialist Card
          if (doctorType.isNotEmpty) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF0F9FF),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isDark ? const Color(0xFF334155) : const Color(0xFFBAE6FD),
                  width: 1.2,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(LucideIcons.stethoscope, size: 16, color: Colors.white),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'REQUIRED SPECIALIST',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.5,
                            color: isDark ? AppColors.slate400 : const Color(0xFF38B6FF),
                          ),
                        ),
                        Text(
                          doctorType,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            color: isDark ? Colors.white : const Color(0xFF0F172A),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
          ],

          // Health Tip / Self-Care Card
          if (recommendedAction.isNotEmpty) ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF064E3B).withValues(alpha: 0.25) : const Color(0xFFECFDF5),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isDark ? const Color(0xFF047857) : const Color(0xFFA7F3D0),
                  width: 1.2,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(LucideIcons.sparkles, size: 13, color: Color(0xFF059669)),
                      SizedBox(width: 5),
                      Text(
                        'HEALTH TIP',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.4,
                          color: Color(0xFF059669),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    recommendedAction,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: isDark ? const Color(0xFFA7F3D0) : const Color(0xFF065F46),
                      height: 1.45,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          // Recommended Doctors Section
          if (doctors.isNotEmpty) ...[
            const Row(
              children: [
                Icon(LucideIcons.stethoscope, size: 14, color: Color(0xFF38B6FF)),
                SizedBox(width: 6),
                Text(
                  'RECOMMENDED DOCTORS',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                    color: Color(0xFF38B6FF),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Column(
              children: doctors.map((doc) => _buildDoctorRecommendationCard(doc, isDark)).toList(),
            ),
          ],

          // Disclaimer Note
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              'Note: $disclaimer',
              style: TextStyle(
                fontSize: 9.5,
                fontStyle: FontStyle.italic,
                color: isDark ? AppColors.slate400 : AppColors.slate500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDoctorRecommendationCard(DoctorModel doc, bool isDark) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
          width: 1.2,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              // Avatar
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF38B6FF), Color(0xFF38B6FF)],
                  ),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: (doc.profileImage != null && doc.profileImage!.isNotEmpty)
                      ? CachedNetworkImage(
                          imageUrl: doc.profileImage!,
                          fit: BoxFit.cover,
                          errorWidget: (context, url, error) => Center(
                            child: Text(
                              doc.initials,
                              style: const TextStyle(fontWeight: FontWeight.w900, color: Colors.white),
                            ),
                          ),
                        )
                      : Center(
                          child: Text(
                            doc.initials,
                            style: const TextStyle(fontWeight: FontWeight.w900, color: Colors.white),
                          ),
                        ),
                ),
              ),
              const SizedBox(width: 10),

              // Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      doc.name,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: isDark ? Colors.white : const Color(0xFF0F172A),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      doc.specialty,
                      style: const TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF38B6FF),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        const Icon(LucideIcons.mapPin, size: 10.5, color: AppColors.slate400),
                        const SizedBox(width: 3),
                        Text(
                          doc.city,
                          style: const TextStyle(fontSize: 9.5, color: AppColors.slate400, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'PKR ${doc.fees}',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF059669),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          // Clinical match reason quote box (Web lines 153-156)
          Container(
            margin: const EdgeInsets.only(top: 8, bottom: 2),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E3A8A).withValues(alpha: 0.25) : const Color(0xFFF0F9FF),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isDark ? const Color(0xFF1E3A8A) : const Color(0xFFBAE6FD),
                width: 1.1,
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(LucideIcons.sparkles, size: 11, color: Color(0xFF38B6FF)),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    'DocLink Clinical Match: Priority specialist for ${doc.specialty} with ${doc.experience} years clinical expertise in ${doc.city}.',
                    style: TextStyle(
                      fontSize: 10,
                      fontStyle: FontStyle.italic,
                      fontWeight: FontWeight.w600,
                      color: isDark ? const Color(0xFF93C5FD) : const Color(0xFF1E88E5),
                      height: 1.35,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Book Appointment Button
          SizedBox(
            width: double.infinity,
            height: 36,
            child: ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop();
                widget.onBookDoctor(doc);
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF38B6FF),
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(LucideIcons.calendar, size: 13, color: Colors.white),
                  SizedBox(width: 6),
                  Text(
                    'Book Appointment',
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLoadingBar(bool isDark) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF131D38) : const Color(0xFFF0F9FF),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF243256) : const Color(0xFFBAE6FD),
        ),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: 14,
            height: 14,
            child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF38B6FF)),
          ),
          SizedBox(width: 10),
          Text(
            'DocLink MediGenius is analyzing your symptoms...',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: Color(0xFF38B6FF),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickChips(bool isDark) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        child: Row(
          children: _quickSymptoms.map((symptom) {
            return Padding(
              padding: const EdgeInsets.only(right: 6),
              child: InkWell(
                onTap: () => _sendMessage(symptom),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF131D38) : const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isDark ? const Color(0xFF243256) : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(LucideIcons.sparkles, size: 11, color: Color(0xFF38B6FF)),
                      const SizedBox(width: 4),
                      Text(
                        symptom,
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : const Color(0xFF1E293B),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildWebQuickActionButtons(bool isDark) {
    final hasCity = _selectedCity != 'Whole Pakistan';
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      child: Row(
        children: [
          // 1. Find Nearby Doctors (Web line 1208)
          Expanded(
            child: InkWell(
              onTap: () {
                final query = _textController.text.trim().isNotEmpty
                    ? _textController.text.trim()
                    : 'Find certified doctors and specialists near my location';
                _sendMessage(query);
              },
              borderRadius: BorderRadius.circular(16),
              child: Container(
                height: 38,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF0C2442) : const Color(0xFFF0F9FF),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? const Color(0xFF1E3A8A) : const Color(0xFFBAE6FD),
                  ),
                ),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(LucideIcons.navigation, size: 12, color: Color(0xFF38B6FF)),
                    SizedBox(width: 4),
                    Flexible(
                      child: Text(
                        'FIND NEARBY',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.2,
                          color: Color(0xFF38B6FF),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(width: 6),

          // 2. Specialists in {City} (Web line 1212)
          if (hasCity) ...[
            Expanded(
              child: InkWell(
                onTap: () {
                  final query = _textController.text.trim().isNotEmpty
                      ? _textController.text.trim()
                      : 'Find top clinical specialists in $_selectedCity';
                  _sendMessage(query);
                },
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  height: 38,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF131D38) : Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: const Color(0xFF38B6FF).withValues(alpha: 0.4),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.04),
                        blurRadius: 4,
                        offset: const Offset(0, 1),
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(LucideIcons.mapPin, size: 12, color: Color(0xFF38B6FF)),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          'IN $_selectedCity'.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.2,
                            color: Color(0xFF38B6FF),
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
          ],

          // 3. Whole Pakistan (Web line 1216)
          Expanded(
            child: InkWell(
              onTap: () {
                setState(() {
                  _selectedCity = 'Whole Pakistan';
                });
                final query = _textController.text.trim().isNotEmpty
                    ? _textController.text.trim()
                    : 'Find top rated medical specialists across Whole Pakistan';
                _sendMessage(query);
              },
              borderRadius: BorderRadius.circular(16),
              child: Container(
                height: 38,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                decoration: BoxDecoration(
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.15),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(LucideIcons.globe, size: 12, color: isDark ? const Color(0xFF0F172A) : Colors.white),
                    const SizedBox(width: 4),
                    Flexible(
                      child: Text(
                        'WHOLE PAKISTAN',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.2,
                          color: isDark ? const Color(0xFF0F172A) : Colors.white,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInputBar(bool isDark) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
          ),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Attached image chip if present
          if (_attachedImageName != null) ...[
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFF38B6FF).withValues(alpha: 0.3)),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(LucideIcons.image, size: 12, color: Color(0xFF38B6FF)),
                        const SizedBox(width: 5),
                        Text(
                          _attachedImageName!,
                          style: const TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF38B6FF),
                          ),
                        ),
                        const SizedBox(width: 6),
                        InkWell(
                          onTap: () {
                            setState(() {
                              _attachedImageName = null;
                              _attachedImageBase64 = null;
                            });
                          },
                          child: const Icon(LucideIcons.x, size: 12, color: Color(0xFFEF4444)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (_isRecording)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: const BoxDecoration(
                      color: Color(0xFFEF4444),
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Listening... Speak now ($_recordingSeconds s)',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFFEF4444),
                    ),
                  ),
                  const Spacer(),
                  InkWell(
                    onTap: _toggleVoiceRecording,
                    child: const Text(
                      'Done',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: Color(0xFF38B6FF),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              // Symptom Photo attach button (Matching AIRecordModal.jsx)
              Padding(
                padding: const EdgeInsets.only(right: 6, bottom: 2),
                child: InkWell(
                  onTap: _attachedImageName != null
                      ? () => setState(() {
                            _attachedImageName = null;
                            _attachedImageBase64 = null;
                          })
                      : _attachSymptomPhoto,
                  borderRadius: BorderRadius.circular(16),
                  child: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: _attachedImageName != null
                          ? const Color(0xFF38B6FF).withValues(alpha: 0.15)
                          : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                      shape: BoxShape.circle,
                    ),
                    child: Center(
                      child: Icon(
                        _attachedImageName != null ? LucideIcons.check : LucideIcons.imagePlus,
                        size: 16,
                        color: _attachedImageName != null ? const Color(0xFF38B6FF) : AppColors.slate500,
                      ),
                    ),
                  ),
                ),
              ),

              // Text Area inside rounded pill
              Expanded(
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF131D38) : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: _isRecording
                          ? const Color(0xFFEF4444)
                          : (isDark ? const Color(0xFF243256) : const Color(0xFFE2E8F0)),
                      width: 1.2,
                    ),
                  ),
                  child: TextField(
                    controller: _textController,
                    focusNode: _focusNode,
                    minLines: 1,
                    maxLines: 4,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (val) => _sendMessage(val),
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: isDark ? Colors.white : const Color(0xFF0F172A),
                    ),
                    decoration: InputDecoration(
                      hintText: _isRecording ? 'Listening to your voice...' : 'How are you feeling? Ask AI...',
                      hintStyle: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: AppColors.slate400,
                      ),
                      border: InputBorder.none,
                      isDense: true,
                      contentPadding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),

              // Voice dictation mic button
              InkWell(
                onTap: _toggleVoiceRecording,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: _isRecording
                        ? const Color(0xFFEF4444)
                        : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Icon(
                      LucideIcons.mic,
                      size: 17,
                      color: _isRecording ? Colors.white : const Color(0xFF38B6FF),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),

              // Send Button
              InkWell(
                onTap: () => _sendMessage(_textController.text),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF38B6FF), Color(0xFF38B6FF)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF38B6FF).withValues(alpha: 0.3),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: const Center(
                    child: Icon(LucideIcons.arrowRight, size: 18, color: Colors.white),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
