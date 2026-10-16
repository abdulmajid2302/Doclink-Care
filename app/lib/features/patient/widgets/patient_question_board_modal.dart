import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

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
        backgroundColor: Color(0xFF10B981),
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
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        boxShadow: const [
          BoxShadow(color: Colors.black26, blurRadius: 20, offset: Offset(0, -4)),
        ],
      ),
      child: Column(
        children: [
          // Drag handle
          Container(
            width: 44,
            height: 4,
            margin: const EdgeInsets.only(top: 12, bottom: 8),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
              borderRadius: BorderRadius.circular(2),
            ),
          ),

          // Header
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: const Color(0xFF7ED957).withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(LucideIcons.messageSquare, color: Color(0xFF7ED957), size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ASK ALL DOCTORS',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        'Multi-Expert Consultation • Identity Masked',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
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

          const Divider(height: 1),

          // Action Bar (Switch between Browse & Ask New)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    _isAskingNew ? 'Compose Your Question' : 'Recent Doctor Consultations (${_questions.length})',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: isDark ? const Color(0xFFE2E8F0) : const Color(0xFF334155),
                    ),
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: () => setState(() => _isAskingNew = !_isAskingNew),
                  icon: Icon(_isAskingNew ? LucideIcons.arrowLeft : LucideIcons.plus, size: 14),
                  label: Text(
                    _isAskingNew ? 'Browse Q&A' : 'Ask Question',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _isAskingNew ? (isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)) : const Color(0xFF38B6FF),
                    foregroundColor: _isAskingNew ? (isDark ? Colors.white : const Color(0xFF0F172A)) : Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ],
            ),
          ),

          // Body Content
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(20, 0, 20, viewInsets + 24),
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
            color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFF38B6FF).withValues(alpha: 0.2)),
          ),
          child: const Row(
            children: [
              Icon(LucideIcons.shieldCheck, color: Color(0xFF38B6FF), size: 20),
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

        const SizedBox(height: 16),

        Text(
          'Question Title',
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: isDark ? Colors.white70 : const Color(0xFF475569)),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: _titleController,
          style: TextStyle(fontSize: 14, color: isDark ? Colors.white : const Color(0xFF0F172A)),
          decoration: InputDecoration(
            hintText: 'e.g. Recurring migraine for 3 weeks',
            hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
            filled: true,
            fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
          ),
        ),

        const SizedBox(height: 14),

        Text(
          'Clinical Details & Symptoms',
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: isDark ? Colors.white70 : const Color(0xFF475569)),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: _bodyController,
          maxLines: 4,
          style: TextStyle(fontSize: 14, color: isDark ? Colors.white : const Color(0xFF0F172A)),
          decoration: InputDecoration(
            hintText: 'Describe your symptoms, how long you have had them, and anything you have tried...',
            hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
            filled: true,
            fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
          ),
        ),

        const SizedBox(height: 14),

        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Category',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: isDark ? Colors.white70 : const Color(0xFF475569)),
                  ),
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<String>(
                        value: _selectedCategory,
                        isExpanded: true,
                        dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                        items: _categories.map((c) => DropdownMenuItem(value: c, child: Text(c, style: const TextStyle(fontSize: 13)))).toList(),
                        onChanged: (val) {
                          if (val != null) setState(() => _selectedCategory = val);
                        },
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Priority',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: isDark ? Colors.white70 : const Color(0xFF475569)),
                  ),
                  const SizedBox(height: 6),
                  InkWell(
                    onTap: () => setState(() => _isUrgent = !_isUrgent),
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: _isUrgent ? const Color(0xFFEF4444).withValues(alpha: 0.15) : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC)),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _isUrgent ? const Color(0xFFEF4444) : Colors.transparent),
                      ),
                      child: Row(
                        children: [
                          Icon(LucideIcons.alertCircle, size: 16, color: _isUrgent ? const Color(0xFFEF4444) : const Color(0xFF94A3B8)),
                          const SizedBox(width: 8),
                          Text(
                            _isUrgent ? 'URGENT' : 'Standard',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: _isUrgent ? const Color(0xFFEF4444) : (isDark ? Colors.white70 : const Color(0xFF475569)),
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

        const SizedBox(height: 22),

        SizedBox(
          width: double.infinity,
          height: 48,
          child: ElevatedButton.icon(
            onPressed: _submitQuestion,
            icon: const Icon(LucideIcons.send, size: 16),
            label: const Text('POST TO ALL DOCTORS', style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.5)),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF7ED957),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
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
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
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
                      color: const Color(0xFF38B6FF).withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      (q['category'] as String).toUpperCase(),
                      style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF38B6FF)),
                    ),
                  ),
                  if (isUrgent) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444).withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'URGENT',
                        style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFFEF4444)),
                      ),
                    ),
                  ],
                  const Spacer(),
                  Text(
                    q['timeAgo'] as String,
                    style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                q['title'] as String,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w900,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                q['body'] as String,
                style: TextStyle(
                  fontSize: 12,
                  height: 1.4,
                  color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                ),
              ),

              if (answers.isNotEmpty) ...[
                const SizedBox(height: 14),
                const Divider(height: 1),
                const SizedBox(height: 12),
                Text(
                  'DOCTOR ANSWERS (${answers.length})',
                  style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF7ED957)),
                ),
                const SizedBox(height: 8),
                ...answers.map((ans) {
                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF0F172A) : Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: const Color(0xFF7ED957).withValues(alpha: 0.25),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(LucideIcons.stethoscope, size: 14, color: Color(0xFF7ED957)),
                            const SizedBox(width: 6),
                            Text(
                              ans['doctorName'],
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: isDark ? Colors.white : const Color(0xFF0F172A),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '• ${ans['specialty']}',
                              style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
                            ),
                            const Spacer(),
                            Text(ans['time'], style: const TextStyle(fontSize: 10, color: Color(0xFF94A3B8))),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          ans['text'],
                          style: TextStyle(
                            fontSize: 12,
                            height: 1.45,
                            color: isDark ? const Color(0xFFE2E8F0) : const Color(0xFF334155),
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
