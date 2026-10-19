import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

class PatientQuestionBoardModal extends StatefulWidget {
  const PatientQuestionBoardModal({super.key});

  static void show(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => const PatientQuestionBoardModal(),
    );
  }

  @override
  State<PatientQuestionBoardModal> createState() => _PatientQuestionBoardModalState();
}

class _PatientQuestionBoardModalState extends State<PatientQuestionBoardModal> {
  bool _isAskingNew = false;
  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _bodyController = TextEditingController();
  String _selectedCategory = 'General';
  bool _isUrgent = false;

  final List<String> _categories = [
    'General',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Neurology',
    'Orthopedics',
  ];

  final List<Map<String, dynamic>> _questions = [
    {
      'id': 'q-1',
      'title': 'Persistent dull chest ache after light exercise',
      'body': 'I am 34 years old, experiencing a tightness across the chest after climbing stairs. No past cardiac history.',
      'category': 'Cardiology',
      'isUrgent': true,
      'timeAgo': '1 hour ago',
      'status': 'Answered',
      'answers': [
        {
          'doctorName': 'Dr. Sarah Khan',
          'specialty': 'Cardiologist',
          'text': 'Exertional chest tightness requires an immediate baseline ECG and cardiac enzyme evaluation. Please avoid strenuous workouts and schedule an in-clinic consult promptly.',
          'time': '35 mins ago',
          'helpfulCount': 12,
        },
      ],
    },
    {
      'id': 'q-2',
      'title': 'Sudden red itchy patches on hands and forearms',
      'body': 'Started 2 days ago after gardening. Mild burning sensation. What topical application should I use?',
      'category': 'Dermatology',
      'isUrgent': false,
      'timeAgo': '4 hours ago',
      'status': 'Answered',
      'answers': [
        {
          'doctorName': 'Dr. Ahmad Raza',
          'specialty': 'Dermatologist',
          'text': 'This appears consistent with contact dermatitis. Avoid hot water, apply chilled calamine lotion, and avoid scratching. If blisters develop, seek clinical review.',
          'time': '2 hours ago',
          'helpfulCount': 8,
        },
      ],
    },
    {
      'id': 'q-3',
      'title': 'High grade fever in 3-year-old toddler for 24 hours',
      'body': 'Temperature around 102°F. Given paracetamol syrup, drops slightly then returns.',
      'category': 'Pediatrics',
      'isUrgent': true,
      'timeAgo': '6 hours ago',
      'status': 'Answered',
      'answers': [
        {
          'doctorName': 'Dr. Zainab Fatima',
          'specialty': 'Pediatrician',
          'text': 'Ensure hydration with oral fluids and lukewarm sponging. Monitor for lethargy or rash. If fever persists over 48 hours or fluid intake drops, consult emergency pediatrics.',
          'time': '5 hours ago',
          'helpfulCount': 19,
        },
      ],
    },
  ];

  @override
  void dispose() {
    _titleController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  void _submitQuestion() {
    if (_titleController.text.trim().isEmpty || _bodyController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a question title and details')),
      );
      return;
    }

    setState(() {
      _questions.insert(0, {
        'id': 'q-${DateTime.now().millisecondsSinceEpoch}',
        'title': _titleController.text.trim(),
        'body': _bodyController.text.trim(),
        'category': _selectedCategory,
        'isUrgent': _isUrgent,
        'timeAgo': 'Just now',
        'status': 'Pending Answers',
        'answers': [],
      });
      _titleController.clear();
      _bodyController.clear();
      _isAskingNew = false;
    });

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Your question is live. Verified doctors will respond shortly.'),
        backgroundColor: AppColors.emerald,
      ),
    );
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
                Container(
                  width: 30.6,
                  height: 30.6,
                  decoration: BoxDecoration(
                    color: AppColors.secondary.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(13.6),
                  ),
                  child: Icon(LucideIcons.messageSquare, color: AppColors.secondary, size: 17),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ASK ALL DOCTORS',
                        style: TextStyle(
                          fontSize: 13.6,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : AppColors.slate800,
                        ),
                      ),
                      Text(
                        'Multi-Expert Consultation • Identity Masked',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          color: AppColors.slate400,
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

          const Divider(height: 1),

          // Action Bar (Switch between Browse & Ask New)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 10.2),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    _isAskingNew ? 'Compose Your Question' : 'Recent Doctor Consultations (${_questions.length})',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: isDark ? AppColors.slate200 : AppColors.slate700,
                    ),
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: () => setState(() => _isAskingNew = !_isAskingNew),
                  icon: Icon(_isAskingNew ? LucideIcons.arrowLeft : LucideIcons.plus, size: 14),
                  label: Text(
                    _isAskingNew ? 'Browse Q&A' : 'Ask Question',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1.1),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _isAskingNew ? (isDark ? AppColors.slate700 : AppColors.slate200) : AppColors.primary,
                    foregroundColor: _isAskingNew ? (isDark ? Colors.white : AppColors.slate900) : Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
                  ),
                ),
              ],
            ),
          ),

          // Body Content
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(13.6, 0, 13.6, viewInsets + 10.2),
              child: _isAskingNew ? _buildAskForm(isDark) : _buildQuestionsList(isDark),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAskForm(bool isDark) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Privacy Banner
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: AppColors.primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
          ),
          child: const Row(
            children: [
              Icon(LucideIcons.shieldCheck, color: AppColors.primary, size: 20),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Your name is hidden. Doctors will only see your age, gender, and description.',
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF0284C7)),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 10.2),

        Text(
          'Question Title',
          style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: AppColors.slate400),
        ),
        const SizedBox(height: 5.1),
        TextField(
          controller: _titleController,
          style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w500, color: isDark ? AppColors.slate200 : AppColors.slate800),
          decoration: InputDecoration(
            hintText: 'e.g. Recurring migraine for 3 weeks',
            hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
            filled: true,
            fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(13.6),
              borderSide: BorderSide(color: isDark ? AppColors.slate700 : AppColors.borderLight),
            ),
          ),
        ),

        const SizedBox(height: 10.2),

        Text(
          'Clinical Details & Symptoms',
          style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: AppColors.slate400),
        ),
        const SizedBox(height: 5.1),
        TextField(
          controller: _bodyController,
          maxLines: 4,
          style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w500, color: isDark ? AppColors.slate200 : AppColors.slate800),
          decoration: InputDecoration(
            hintText: 'Describe your symptoms, how long you have had them, and anything you have tried...',
            hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
            filled: true,
            fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(13.6),
              borderSide: BorderSide(color: isDark ? AppColors.slate700 : AppColors.borderLight),
            ),
          ),
        ),

        const SizedBox(height: 10.2),

        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Category',
                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: AppColors.slate400),
                  ),
                  const SizedBox(height: 5.1),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate800 : AppColors.slate50,
                      borderRadius: BorderRadius.circular(13.6),
                      border: Border.all(color: isDark ? AppColors.slate700 : AppColors.borderLight),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<String>(
                        value: _selectedCategory,
                        isExpanded: true,
                        dropdownColor: isDark ? AppColors.slate800 : Colors.white,
                        items: _categories.map((c) => DropdownMenuItem(value: c, child: Text(c, style: const TextStyle(fontSize: 11.9)))).toList(),
                        onChanged: (val) {
                          if (val != null) setState(() => _selectedCategory = val);
                        },
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10.2),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Priority',
                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: AppColors.slate400),
                  ),
                  const SizedBox(height: 5.1),
                  InkWell(
                    onTap: () => setState(() => _isUrgent = !_isUrgent),
                    borderRadius: BorderRadius.circular(13.6),
                    child: Container(
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: _isUrgent ? AppColors.emergency.withValues(alpha: 0.15) : (isDark ? AppColors.slate800 : AppColors.slate50),
                        borderRadius: BorderRadius.circular(13.6),
                        border: Border.all(color: _isUrgent ? AppColors.emergency : (isDark ? AppColors.slate700 : AppColors.borderLight)),
                      ),
                      child: Row(
                        children: [
                          Icon(LucideIcons.alertCircle, size: 16, color: _isUrgent ? AppColors.emergency : AppColors.slate400),
                          const SizedBox(width: 8),
                          Text(
                            _isUrgent ? 'URGENT' : 'Standard',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: _isUrgent ? AppColors.emergency : (isDark ? Colors.white70 : AppColors.slate600),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        const SizedBox(height: 10.2),

        SizedBox(
          width: double.infinity,
          height: 38,
          child: ElevatedButton.icon(
            onPressed: _submitQuestion,
            icon: const Icon(LucideIcons.send, size: 16),
            label: const Text(
              'POST TO ALL DOCTORS',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1.1),
            ),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.secondary,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildQuestionsList(bool isDark) {
    return Column(
      children: _questions.map((q) {
        final List answers = q['answers'] as List;
        final bool isUrgent = q['isUrgent'] == true;

        return Container(
          margin: const EdgeInsets.only(bottom: 10.2),
          padding: const EdgeInsets.all(13.6),
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius: BorderRadius.circular(13.6),
            border: Border.all(
              color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: Colors.transparent,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      (q['category'] as String).toUpperCase(),
                      style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.9,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                  if (isUrgent) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'URGENT',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.9,
                          color: AppColors.emergency,
                        ),
                      ),
                    ),
                  ],
                  const Spacer(),
                  Text(
                    q['timeAgo'] as String,
                    style: const TextStyle(fontSize: 11, color: AppColors.slate400),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                q['title'] as String,
                style: TextStyle(
                  fontSize: 11.9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.2975,
                  color: isDark ? Colors.white : AppColors.slate800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                q['body'] as String,
                style: TextStyle(
                  fontSize: 10.2,
                  height: 1.625,
                  color: isDark ? AppColors.slate400 : AppColors.slate500,
                ),
              ),

              if (answers.isNotEmpty) ...[
                const SizedBox(height: 14),
                const Divider(height: 1),
                const SizedBox(height: 12),
                Text(
                  'DOCTOR ANSWERS (${answers.length})',
                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 8),
                ...answers.map((ans) {
                  return Container(
                    padding: const EdgeInsets.all(13.6),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.cardDark : Colors.white,
                      borderRadius: BorderRadius.circular(20.4),
                      border: Border.all(
                        color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                      ),
                      boxShadow: AppColors.shadowSoft,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(LucideIcons.stethoscope, size: 14, color: AppColors.secondary),
                            const SizedBox(width: 6),
                            Text(
                              ans['doctorName'],
                              style: TextStyle(
                                fontSize: 11.9,
                                fontWeight: FontWeight.w900,
                                color: isDark ? Colors.white : AppColors.slate800,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '• ${ans['specialty']}',
                              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: AppColors.slate400),
                            ),
                            const Spacer(),
                            Text(ans['time'], style: const TextStyle(fontSize: 10, color: AppColors.slate400)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          ans['text'],
                          style: TextStyle(
                            fontSize: 11.9,
                            height: 1.625,
                            color: isDark ? AppColors.slate200 : AppColors.slate700,
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ],
          ),
        );
      }).toList(),
    );
  }
}
