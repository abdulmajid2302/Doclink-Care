import 'dart:async';
import 'dart:convert';
import 'dart:io' show Directory;
import 'dart:math' as math;

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart' show kIsWeb;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import 'package:app/shared/icons/lucide_icons.dart';
import 'package:record/record.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/auth/session.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/permissions/permission_gate.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/ai_chat_history.dart';
import '../data/patient_repository.dart';
import '../../../shared/widgets/legal_links.dart';
import '../models/doctor_model.dart';
import '../../../core/l10n/app_lang.dart';

/// The AI Health Assistant.
///
/// Mirrors `AIRecordModal.jsx`: a centred chat window that first asks for the
/// patient's city, then relays the backend's guidance — a clarifying question,
/// or an "Expert Analysis" card with the specialist to see, a health tip and
/// recommended doctors that can be booked directly.
///
/// The assistant guides patients to the right doctor; it does not diagnose,
/// and every piece of guidance shown here comes from the backend. When the
/// backend cannot be reached the patient is told so.
/// Sizes are the web's Tailwind values at 1rem = 13.6px.
class AIAssistantModal extends ConsumerStatefulWidget {
  final String? initialQuery;
  final List<DoctorModel> availableDoctors;
  final Function(String specialty)? onSpecialtySelected;
  final Function(DoctorModel doctor) onBookDoctor;

  const AIAssistantModal({
    super.key,
    this.initialQuery,
    this.availableDoctors = const [],
    this.onSpecialtySelected,
    required this.onBookDoctor,
  });

  /// Opens the assistant as the web does: centred over a dimmed backdrop.
  static Future<void> show(
    BuildContext context, {
    String? initialQuery,
    List<DoctorModel> availableDoctors = const [],
    required Function(DoctorModel doctor) onBookDoctor,
  }) {
    return showDialog<void>(
      context: context,
      barrierColor: const Color(0x990F172A), // bg-slate-900/60
      builder: (_) =>
          AIAssistantModal(initialQuery: initialQuery, availableDoctors: availableDoctors, onBookDoctor: onBookDoctor),
    );
  }

  @override
  ConsumerState<AIAssistantModal> createState() => _AIAssistantModalState();
}

class _Message {
  _Message.user(this.content, {this.image})
    : isUser = true,
      analysis = null,
      quickReplies = const [],
      questionNo = 0,
      doctors = const [];
  _Message.assistant(this.content, {this.quickReplies = const [], this.questionNo = 0})
    : isUser = false,
      image = null,
      analysis = null,
      doctors = const [];
  _Message.analysis(this.analysis, this.doctors)
    : isUser = false,
      image = null,
      quickReplies = const [],
      questionNo = 0,
      content = (analysis?['message'] ?? analysis?['explanation'] ?? '').toString();

  final bool isUser;
  final String content;
  final Uint8List? image;
  final Map<String, dynamic>? analysis;
  final List<DoctorModel> doctors;

  /// Short tap answers offered with a question (for patients who find
  /// typing hard).
  final List<String> quickReplies;

  /// Which history question this is ("Question 2"); 0 when not a question.
  final int questionNo;
}

class _AIAssistantModalState extends ConsumerState<AIAssistantModal> {
  static const Color _blue = AppColors.primary;
  static const String _greeting = 'Assalam-o-Alaikum! How can I help you today?';
  static const String _cityPrefKey = 'doclink_ai_city';

  /// Major cities with coordinates, for "Use my location".
  static const Map<String, (double, double)> _cities = {
    'Karachi': (24.8607, 67.0011),
    'Lahore': (31.5204, 74.3587),
    'Islamabad': (33.6844, 73.0479),
    'Rawalpindi': (33.5651, 73.0169),
    'Faisalabad': (31.4504, 73.1350),
    'Multan': (30.1575, 71.5249),
    'Peshawar': (34.0151, 71.5249),
    'Quetta': (30.1798, 66.9750),
    'Hyderabad': (25.3960, 68.3578),
    'Sialkot': (32.4945, 74.5229),
    'Gujranwala': (32.1877, 74.1945),
    'Bahawalpur': (29.3956, 71.6836),
    'Sargodha': (32.0836, 72.6711),
    'Sukkur': (27.7052, 68.8574),
    'Larkana': (27.5570, 68.2028),
  };

  final _input = TextEditingController();
  final _scroll = ScrollController();
  final List<_Message> _messages = [_Message.assistant(_greeting.tr)];

  // ── saved history ──
  // Kept encrypted on the device and namespaced by account, so a conversation
  // comes back when the same patient signs in again and stays invisible to
  // anyone else who uses this phone. A guest keeps nothing: there is no
  // account to key it against, exactly as on the web.
  final _history = AiChatHistory();
  String _sessionId = '';
  String _patientId = '';

  /// Set as soon as the patient speaks, so a slow restore can never replace
  /// a question they have already typed.
  bool _touched = false;

  String? _city;
  bool _showCityPrompt = false;

  /// First use: the patient must agree before anything is sent to the AI.
  static const String _consentKey = 'doclink_ai_consent_v1';
  bool _showConsent = false;
  String _promptCity = 'Karachi';
  bool _locating = false;

  bool _loading = false;
  bool _hasRecommendations = false;
  bool _confirmReset = false;
  Uint8List? _imageBytes;
  String? _imageMime;

  // Voice in (record → transcribe) and voice out (read answers aloud).
  AudioRecorder? _recorder;
  AudioPlayer? _player;
  bool _recording = false;
  bool _transcribing = false;
  int _recordSeconds = 0;
  Timer? _recordTimer;
  int? _speakingIndex;
  int? _loadingSpeechIndex;

  static const int _maxRecordSeconds = 60;
  static const String _autoReadKey = 'doclink_ai_autoread';

  /// Read every new answer aloud (for patients who find reading hard).
  bool _autoRead = false;

  /// Common problems the patient can tap instead of typing.
  static const List<(IconData, Color, String, String)> _starters = [
    (LucideIcons.thermometer, Color(0xFFEF4444), 'Bukhar · Fever', 'Mujhe bukhar hai'),
    (LucideIcons.brain, Color(0xFF8B5CF6), 'Sar dard · Headache', 'Mere sar mein dard hai'),
    (LucideIcons.activity, Color(0xFFF59E0B), 'Pait dard · Stomach', 'Mere pait mein dard hai'),
    (LucideIcons.wind, Color(0xFF0EA5E9), 'Khansi nazla · Cough', 'Mujhe khansi aur nazla hai'),
    (LucideIcons.baby, Color(0xFFEC4899), 'Bacha bemar · Child', 'Mera bacha bemar hai'),
    (LucideIcons.hand, Color(0xFF10B981), 'Jild · Skin', 'Meri jild par masla hai'),
  ];

  /// Age and sex of the signed-in patient, so the assistant asks less.
  Map<String, dynamic>? _patientContext() {
    final session = ref.read(sessionProvider);
    if (!session.isSignedIn) return null;
    final user = session.user;
    final dob = DateTime.tryParse(user['dateOfBirth']?.toString() ?? '');
    final age = dob == null ? null : (DateTime.now().difference(dob).inDays / 365.25).floor();
    final g = user['gender']?.toString().toLowerCase();
    final gender = (g == 'male' || g == 'female') ? g : null;
    if ((age == null || age <= 0) && gender == null) return null;
    return {if (age != null && age > 0) 'age': age, 'gender': ?gender};
  }

  Future<void> _toggleAutoRead() async {
    setState(() => _autoRead = !_autoRead);
    try {
      await (await SharedPreferences.getInstance()).setBool(_autoReadKey, _autoRead);
    } catch (_) {}
  }

  bool get _canSubmit => _input.text.trim().isNotEmpty || _imageBytes != null;

  @override
  void initState() {
    super.initState();
    _input.addListener(() => setState(() {}));
    if (widget.initialQuery != null) _input.text = widget.initialQuery!;
    _restoreCity();
    _restoreHistory();
  }

  Future<void> _restoreCity() async {
    String? saved;
    var autoRead = false;
    try {
      final prefs = await SharedPreferences.getInstance();
      saved = prefs.getString(_cityPrefKey);
      autoRead = prefs.getBool(_autoReadKey) ?? false;
      if (mounted) _showConsent = !(prefs.getBool(_consentKey) ?? false);
    } catch (_) {}
    if (mounted) _autoRead = autoRead;
    if (!mounted) return;
    setState(() {
      if (saved != null && _cities.containsKey(saved)) {
        _city = saved;
        _promptCity = saved;
      } else {
        // First use: the web asks for the city before anything else.
        _showCityPrompt = true;
      }
    });
  }

  Future<void> _acceptConsent() async {
    setState(() => _showConsent = false);
    try {
      await (await SharedPreferences.getInstance()).setBool(_consentKey, true);
    } catch (_) {}
  }

  /// "Before you start": what the AI is, what is sent, and the emergency rule.
  Widget _buildConsent() {
    Widget point(IconData icon, String text) => Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(color: const Color(0xFFE0F2FE), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, size: 16, color: const Color(0xFF0369A1)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(text.tr, style: const TextStyle(fontSize: 14, height: 1.4, color: AppColors.slate700)),
          ),
        ],
      ),
    );
    return ColoredBox(
      key: const Key('ai-consent'),
      color: Colors.white,
      child: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(22, 26, 22, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Before you start'.tr,
                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: AppColors.slate900),
              ),
              const SizedBox(height: 6),
              Text('Please read this once.'.tr, style: const TextStyle(fontSize: 14, color: AppColors.slate500)),
              const SizedBox(height: 20),
              point(
                LucideIcons.bot,
                'This is an AI helper, not a doctor. It gives general guidance and cannot diagnose you.',
              ),
              point(
                LucideIcons.phoneCall,
                'In an emergency, do not use the chat. Call 1122 or go to the nearest hospital.',
              ),
              point(
                LucideIcons.send,
                'What you type, say or photograph here is sent to our AI service (OpenAI) to prepare the answer.',
              ),
              point(LucideIcons.userX, 'Do not share your name, phone number or ID card in the chat.'),
              point(LucideIcons.users, 'For a child under 13, a parent or guardian should use the app.'),
              const SizedBox(height: 4),
              const LegalAgreementText(textAlign: TextAlign.start),
              const SizedBox(height: 18),
              FilledButton(
                key: const Key('ai-consent-agree'),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF0369A1),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: _acceptConsent,
                child: Text(
                  'I understand and agree'.tr,
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                ),
              ),
              TextButton(
                key: const Key('ai-consent-decline'),
                onPressed: () => Navigator.of(context).pop(),
                child: Text('Not now'.tr, style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _confirmCity(String city) async {
    setState(() {
      _city = city;
      _promptCity = city;
      _showCityPrompt = false;
    });
    try {
      await (await SharedPreferences.getInstance()).setString(_cityPrefKey, city);
    } catch (_) {}
  }

  Future<void> _useMyLocation() async {
    if (!await PermissionGate.ensure(context, AppPermission.location)) return;
    if (!mounted) return;
    setState(() => _locating = true);
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        _toast('Location permission is needed to find your city.'.tr);
        return;
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(timeLimit: Duration(seconds: 12)),
      );
      String nearest = _promptCity;
      var best = double.infinity;
      _cities.forEach((name, coords) {
        final d = _distanceKm(pos.latitude, pos.longitude, coords.$1, coords.$2);
        if (d < best) {
          best = d;
          nearest = name;
        }
      });
      if (mounted) setState(() => _promptCity = nearest);
    } catch (_) {
      _toast('Could not get your location. Please choose your city.'.tr);
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  static double _distanceKm(double lat1, double lon1, double lat2, double lon2) {
    const r = 6371.0;
    final dLat = (lat2 - lat1) * math.pi / 180;
    final dLon = (lon2 - lon1) * math.pi / 180;
    final a =
        math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(lat1 * math.pi / 180) * math.cos(lat2 * math.pi / 180) * math.sin(dLon / 2) * math.sin(dLon / 2);
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
  }

  @override
  void dispose() {
    _recordTimer?.cancel();
    _recorder?.dispose();
    _player?.dispose();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  // ------------------------------------------------------------- voice in

  Future<void> _toggleRecording() async {
    if (_transcribing) return;
    if (_recording) return _stopRecording();

    if (!await PermissionGate.ensure(context, AppPermission.microphone)) return;
    final recorder = _recorder ??= AudioRecorder();
    try {
      if (!await recorder.hasPermission()) {
        _toast('Please allow the microphone to speak to the assistant.'.tr);
        return;
      }
      final config = RecordConfig(encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc);
      final path = kIsWeb
          ? ''
          : '${Directory.systemTemp.path}/doclink_voice_${DateTime.now().millisecondsSinceEpoch}.m4a';
      await recorder.start(config, path: path);
    } catch (_) {
      _toast('Could not start the microphone. Please type instead.'.tr);
      return;
    }
    if (!mounted) return;
    setState(() {
      _recording = true;
      _recordSeconds = 0;
    });
    _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => _recordSeconds++);
      if (_recordSeconds >= _maxRecordSeconds) _stopRecording();
    });
  }

  Future<void> _stopRecording() async {
    _recordTimer?.cancel();
    final seconds = _recordSeconds;
    setState(() {
      _recording = false;
      _transcribing = true;
    });
    try {
      final path = await _recorder?.stop();
      if (path == null || seconds < 1) {
        _toast('Recording too short. Please speak again.'.tr);
        return;
      }
      final bytes = await XFile(path).readAsBytes();
      final text = await ref
          .read(patientRepositoryProvider)
          .transcribeVoice(
            bytes,
            fileName: kIsWeb ? 'voice.webm' : 'voice.m4a',
            preferredLanguage: AppLanguage.lang.apiCode,
          );
      if (!mounted) return;
      if (text.isEmpty) {
        _toast('Could not understand. Please speak again.'.tr);
        return;
      }
      final before = _input.text.trim();
      _input.text = before.isEmpty ? text : '$before $text';
      _input.selection = TextSelection.collapsed(offset: _input.text.length);
    } on ApiException catch (e) {
      _toast(e.message);
    } catch (_) {
      _toast('Could not understand. Please speak again.'.tr);
    } finally {
      if (mounted) setState(() => _transcribing = false);
    }
  }

  // ------------------------------------------------------------ voice out

  Future<void> _speak(int index, String text) async {
    final clean = text.trim();
    if (clean.isEmpty) return;
    final player = _player ??= AudioPlayer();
    if (_speakingIndex == index) {
      await player.stop();
      if (mounted) setState(() => _speakingIndex = null);
      return;
    }
    setState(() => _loadingSpeechIndex = index);
    try {
      final bytes = await ref.read(patientRepositoryProvider).speak(clean);
      await player.stop();
      player.onPlayerComplete.first.then((_) {
        if (mounted && _speakingIndex == index) setState(() => _speakingIndex = null);
      });
      await player.play(
        kIsWeb
            ? UrlSource('data:audio/mpeg;base64,${base64Encode(bytes)}')
            : BytesSource(bytes, mimeType: 'audio/mpeg'),
      );
      if (mounted) setState(() => _speakingIndex = index);
    } on ApiException catch (e) {
      _toast(e.message);
    } catch (_) {
      _toast('Could not play the voice. Please try again.'.tr);
    } finally {
      if (mounted) setState(() => _loadingSpeechIndex = null);
    }
  }

  static String _speechFor(_Message m) {
    final a = m.analysis;
    if (a == null) return m.content;
    String f(String k) => a[k]?.toString().trim() ?? '';
    List<String> list(String k) => [
      if (a[k] is List)
        for (final x in a[k] as List)
          if (x.toString().trim().isNotEmpty) x.toString().trim(),
    ];
    final relief = list('reliefSteps');
    return [
      f('possibleCause'),
      f('explanation'),
      if (relief.isEmpty) f('recommendedAction'),
      ...relief,
      ...list('warningSigns'),
    ].where((t) => t.isNotEmpty).join('. ');
  }

  Widget _speakerButton(int index, String text, {bool compact = false}) {
    final speaking = _speakingIndex == index;
    final loading = _loadingSpeechIndex == index;
    return InkWell(
      key: Key('ai-speak-$index'),
      borderRadius: BorderRadius.circular(10),
      onTap: loading ? null : () => _speak(index, text),
      child: Tooltip(
        message: speaking ? 'Stop' : 'Listen',
        child: Container(
          padding: EdgeInsets.symmetric(horizontal: compact ? 7 : 10, vertical: 6),
          decoration: BoxDecoration(
            color: speaking ? const Color(0xFFFEF2F2) : const Color(0xFFEFF6FF),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (loading)
                const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2, color: _blue))
              else
                Icon(
                  speaking ? LucideIcons.volumeX : LucideIcons.volume2,
                  size: 15,
                  color: speaking ? const Color(0xFFDC2626) : _blue,
                ),
              if (!compact) const SizedBox(width: 5),
              if (!compact)
                Text(
                  speaking ? 'Stop' : 'Listen',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: speaking ? const Color(0xFFDC2626) : _blue,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  void _toast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message, style: const TextStyle(fontWeight: FontWeight.w700)),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _pickImage(ImageSource source) async {
    if (source == ImageSource.camera && !await PermissionGate.ensure(context, AppPermission.camera)) {
      return;
    }
    try {
      final file = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1280, // the web also sends at most 1280px
        maxHeight: 1280,
        imageQuality: 85,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      if (!mounted) return;
      setState(() {
        _imageBytes = bytes;
        _imageMime = file.mimeType ?? 'image/jpeg';
      });
    } on PlatformException {
      _toast('Failed to process image'.tr);
    }
  }

  /// [filter]: `nearest`, `city` or `all` (the three buttons on the web).
  Future<void> _send([String filter = 'all', String? quickReply]) async {
    if (_loading || (quickReply == null && !_canSubmit)) return;
    final text = quickReply ?? _input.text.trim();
    final image = _imageBytes;
    final mime = _imageMime;
    final nearby = filter == 'nearest' || filter == 'city';
    _touched = true;

    setState(() {
      _messages.add(_Message.user(text, image: image));
      if (quickReply == null) _input.clear();
      _loading = true;
    });
    _scrollToEnd();

    // Same history the web sends: every earlier turn with text.
    final history = <Map<String, String>>[
      for (final m in _messages)
        if (m.content.isNotEmpty) {'role': m.isUser ? 'user' : 'assistant', 'content': m.content},
    ];

    try {
      final data = await ref
          .read(patientRepositoryProvider)
          .getAIRecommendation(
            description: text,
            filterType: nearby ? 'nearby' : 'all',
            userCity: nearby ? _city : null,
            imageBase64: image == null ? null : base64Encode(image),
            imageMimeType: image == null ? null : mime,
            history: history,
            patientContext: _patientContext(),
            preferredLanguage: AppLanguage.lang.apiCode,
          );
      if (!mounted) return;

      String field(String key) => data[key]?.toString().trim() ?? '';

      setState(() {
        if (data['isClarificationNeeded'] == true) {
          final question = [
            field('followUpQuestion'),
            field('message'),
            field('explanation'),
          ].firstWhere((s) => s.isNotEmpty, orElse: () => 'Please provide more details so I can help you better.');
          final replies = <String>[
            if (data['quickReplies'] is List)
              for (final r in data['quickReplies'] as List)
                if (r.toString().trim().isNotEmpty) r.toString().trim(),
          ];
          _messages.add(
            _Message.assistant(
              question,
              quickReplies: replies.take(6).toList(),
              questionNo: data['questionsAsked'] is num ? (data['questionsAsked'] as num).toInt() : 0,
            ),
          );
          if (_autoRead) _speak(_messages.length - 1, question);
          _hasRecommendations = false;
        } else {
          final doctors = <DoctorModel>[
            if (data['recommendedDoctors'] is List)
              for (final item in data['recommendedDoctors'] as List)
                if (item is Map)
                  DoctorModel.fromJson({
                    ...Map<String, dynamic>.from(item),
                    if (item['consultationFee'] == null && item['fees'] == null)
                      'fees': item['displayFee'] ?? item['fee'],
                    if (item['city'] == null) 'city': item['displayCity'],
                  }),
          ];
          final content = field('message').isNotEmpty ? field('message') : field('explanation');
          if (content.isNotEmpty || doctors.isNotEmpty) {
            _messages.add(_Message.analysis(data, doctors));
            _hasRecommendations = true;
            if (_autoRead) _speak(_messages.length - 1, _speechFor(_messages.last));
          } else {
            final fallback = [field('recommendedAction'), field('disclaimer')].firstWhere(
              (s) => s.isNotEmpty,
              orElse: () => 'I need a bit more detail to help you — could you describe your symptoms further?',
            );
            _messages.add(_Message.assistant(fallback));
          }
        }
        _imageBytes = null;
        _imageMime = null;
      });
    } on ApiException catch (e) {
      // No offline substitute: say what went wrong, like the web's toast.
      _toast(e.message);
    } finally {
      // Save once the turn is over so the answer is part of the thread.
      unawaited(_persistChat());
      if (mounted) setState(() => _loading = false);
      _scrollToEnd();
    }
  }

  static String _newSessionId() =>
      'c${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}'
      '${DateTime.now().microsecond.toRadixString(36)}';

  /// The first thing the patient actually said, collapsed to one line — the
  /// same label the web puts on a saved chat in its list.
  static String _titleOf(List<AiChatMessage> text) {
    for (final m in text) {
      if (m.isUser && m.content.trim().isNotEmpty) {
        final flat = m.content.replaceAll(RegExp(r'\s+'), ' ').trim();
        return flat.length <= 70 ? flat : flat.substring(0, 70);
      }
    }
    return 'Chat';
  }

  /// Reopens the last conversation this patient had, once the encrypted store
  /// is readable. A guest is skipped, and so is any patient who has already
  /// started typing while the read was in flight.
  Future<void> _restoreHistory() async {
    final session = ref.read(sessionProvider);
    if (!session.isSignedIn || session.userId.isEmpty) return;
    _patientId = session.userId;
    final sessions = await _history.load(_patientId);
    if (!mounted || _touched || sessions.isEmpty) return;
    final last = sessions.first;
    if (last.messages.isEmpty) return;
    setState(() {
      _sessionId = last.id;
      _messages
        ..clear()
        ..addAll([
          for (final m in last.messages)
            m.isUser ? _Message.user(m.content) : _Message.assistant(m.content),
        ]);
    });
  }

  /// Writes the current thread into the encrypted store. The thread is read
  /// before the first `await`, so calling this immediately before starting a
  /// new session still captures everything that was said.
  Future<void> _persistChat() async {
    final patientId = _patientId;
    if (patientId.isEmpty) return; // guest: there is no account to key it on
    final text = <AiChatMessage>[
      for (final m in _messages)
        if (m.content.isNotEmpty)
          AiChatMessage(isUser: m.isUser, content: m.content),
    ];
    var spoken = false;
    for (final m in text) {
      if (m.isUser) {
        spoken = true;
        break;
      }
    }
    if (!spoken) return; // a greeting on its own is not a conversation
    if (_sessionId.isEmpty) _sessionId = _newSessionId();
    await _history.save(
      patientId,
      AiChatSession(
        id: _sessionId,
        title: _titleOf(text),
        updatedAt: DateTime.now(),
        messages: AiChatHistory.trimMessages(text),
      ),
    );
  }

  /// Opens the saved conversations. Only this account's own chats are listed —
  /// the store is namespaced by patient, so nothing else can appear here.
  Future<void> _showChatHistory() async {
    final patientId = _patientId;
    if (patientId.isEmpty) return;
    var sessions = await _history.load(patientId);
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, setSheetState) => SafeArea(
          child: SizedBox(
            height: MediaQuery.sizeOf(sheetContext).height * 0.62,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(20, 22, 20, 6),
                  child: Text(
                    'Your saved chats',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                ),
                Expanded(
                  child: sessions.isEmpty
                      ? const Center(
                          child: Text(
                            'No saved chats yet.',
                            style: TextStyle(fontSize: 14, color: Color(0xFF94A3B8)),
                          ),
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
                          itemCount: sessions.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 8),
                          itemBuilder: (sheetContext, i) {
                            final s = sessions[i];
                            return Row(
                              children: [
                                Expanded(
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(14),
                                    onTap: () {
                                      Navigator.of(sheetContext).pop();
                                      setState(() {
                                        _sessionId = s.id;
                                        _touched = true;
                                        _hasRecommendations = false;
                                        _messages
                                          ..clear()
                                          ..addAll([
                                            for (final m in s.messages)
                                              m.isUser
                                              ? _Message.user(m.content)
                                              : _Message.assistant(m.content),
                                          ]);
                                      });
                                    },
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 14,
                                        vertical: 13,
                                      ),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFF8FAFC),
                                        borderRadius: BorderRadius.circular(14),
                                        border: Border.all(color: const Color(0xFFE2E8F0)),
                                      ),
                                      child: Text(
                                        s.title,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w600,
                                          color: Color(0xFF0F172A),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                IconButton(
                                  tooltip: 'Delete this chat',
                                  icon: const Icon(
                                    LucideIcons.trash2,
                                    size: 17,
                                    color: Color(0xFF94A3B8),
                                  ),
                                  onPressed: () async {
                                    await _history.forget(patientId, s.id);
                                    if (!sheetContext.mounted) return;
                                    setSheetState(() {
                                      sessions = sessions.where((x) => x.id != s.id).toList();
                                    });
                                  },
                                ),
                              ],
                            );
                          },
                        ),
                ),
                if (sessions.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                    child: TextButton(
                      style: TextButton.styleFrom(
                        foregroundColor: const Color(0xFFEF4444),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: const BorderSide(color: Color(0xFFFECACA)),
                        ),
                      ),
                      onPressed: () async {
                        await _history.clearAll(patientId);
                        if (!sheetContext.mounted) return;
                        setSheetState(() => sessions = const []);
                      },
                      child: const Text(
                        'Clear all chats',
                        style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _resetChat() {
    // Keep what was said first: the thread stays in the saved list.
    unawaited(_persistChat());
    setState(() {
      _messages
        ..clear()
        ..add(_Message.assistant(_greeting.tr));
      _hasRecommendations = false;
      _confirmReset = false;
      _imageBytes = null;
      _input.clear();
    });
    _sessionId = _newSessionId();
    _touched = false;
  }

  // -------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    // Phones get the whole screen for the conversation; tablets a window.
    final phone = size.width < 600;

    final body = ConstrainedBox(
      constraints: phone ? const BoxConstraints() : BoxConstraints(maxWidth: 571.2, maxHeight: size.height * 0.9),
      child: Stack(
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(phone ? 0 : 34),
              border: phone ? null : Border.all(color: AppColors.slate200),
              boxShadow: phone ? null : AppColors.shadowModal,
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              mainAxisSize: phone ? MainAxisSize.max : MainAxisSize.min,
              children: [
                _buildHeader(),
                Flexible(
                  // On phones the conversation takes all the space so the input sits at the bottom.
                  fit: phone ? FlexFit.tight : FlexFit.loose,
                  child: SingleChildScrollView(
                    controller: _scroll,
                    // `p-5 pb-10`
                    padding: const EdgeInsets.fromLTRB(17, 17, 17, 34),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (var i = 0; i < _messages.length; i++) ...[
                          if (i > 0) const SizedBox(height: 27.2), // space-y-8
                          _buildMessage(_messages[i], i),
                        ],
                        if (_messages.length == 1 && !_loading) ...[const SizedBox(height: 20), _buildStarters()],
                        if (!_loading && _lastFollowUps.isNotEmpty) ...[const SizedBox(height: 16), _buildFollowUps()],
                        if (_loading) ...[const SizedBox(height: 27.2), _buildLoading()],
                      ],
                    ),
                  ),
                ),
                _buildFooter(),
              ],
            ),
          ),
          if (_showCityPrompt) Positioned.fill(child: _buildCityPrompt()),
          if (_showConsent) Positioned.fill(child: _buildConsent()),
          if (_confirmReset) Positioned.fill(child: _buildResetConfirm()),
        ],
      ),
    );
    if (phone) {
      return Dialog.fullscreen(
        backgroundColor: Colors.white,
        child: SafeArea(child: body),
      );
    }
    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.all(13.6),
      child: body,
    );
  }

  /// `px-5 py-4 border-b`: bot tile, title, city, then clear and close.
  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 13.6),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: AppColors.slate100)),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: _blue,
              borderRadius: BorderRadius.circular(13.6),
              boxShadow: AppColors.shadowMedium,
            ),
            child: const Icon(LucideIcons.bot, size: 17, color: Colors.white),
          ),
          const SizedBox(width: 10.2),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'AI HEALTH ASSISTANT'.tr,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: WebType.heading(size: 13.6, letterSpacing: -0.34, height: 1.25, color: AppColors.slate800),
                ),
                InkWell(
                  onTap: () => setState(() => _showCityPrompt = true),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 5.1,
                        height: 5.1,
                        decoration: const BoxDecoration(color: Color(0xFF10B981), shape: BoxShape.circle),
                      ),
                      const SizedBox(width: 6.8),
                      Flexible(
                        child: Text(
                          (_city ?? 'Choose your city').tr.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                            color: Color(0xFF10B981),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Material(
            color: _autoRead ? _blue : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
            child: InkWell(
              key: const Key('ai-autoread'),
              borderRadius: BorderRadius.circular(8),
              onTap: _toggleAutoRead,
              child: Tooltip(
                message: _autoRead ? 'Reading answers aloud: on' : 'Read answers aloud',
                child: Padding(
                  padding: const EdgeInsets.all(6.8),
                  child: Icon(LucideIcons.headphones, size: 17, color: _autoRead ? Colors.white : AppColors.slate500),
                ),
              ),
            ),
          ),
          const SizedBox(width: 2),
          _headerButton(
            LucideIcons.history,
            'Saved chats',
            _patientId.isEmpty ? null : () => unawaited(_showChatHistory()),
          ),
          const SizedBox(width: 2),
          _headerButton(
            LucideIcons.trash2,
            'Clear chat',
            _messages.length > 1 ? () => setState(() => _confirmReset = true) : null,
          ),
          const SizedBox(width: 6.8),
          _headerButton(LucideIcons.x, 'Close', () => Navigator.of(context).pop()),
        ],
      ),
    );
  }

  List<String> get _lastFollowUps {
    final a = _messages.last.analysis;
    if (a == null || a['followUps'] is! List) return const [];
    return [
      for (final x in a['followUps'] as List)
        if (x.toString().trim().isNotEmpty) x.toString().trim(),
    ].take(3).toList();
  }

  Widget _chip(String label, VoidCallback onTap, {Key? key}) => Material(
    color: const Color(0xFFF0F9FF),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: BorderSide(color: _blue.withValues(alpha: 0.45), width: 1.5),
    ),
    child: InkWell(
      key: key,
      customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Text(
          label.tr,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Color(0xFF0369A1)),
        ),
      ),
    ),
  );

  Widget _buildStarters() {
    return Column(
      key: const Key('ai-starters'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Tap a problem, or type / speak'.tr,
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.slate500),
        ),
        const SizedBox(height: 10),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 2.6,
          children: [
            for (final (icon, tint, label, text) in _starters)
              Material(
                color: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: const BorderSide(color: AppColors.slate200),
                ),
                child: InkWell(
                  key: Key('ai-starter-$text'),
                  customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  onTap: () => _send('all', text.trRaw),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Row(
                      children: [
                        Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: tint.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Icon(icon, size: 18, color: tint),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            label.tr,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              height: 1.25,
                              color: AppColors.slate800,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildFollowUps() {
    return Column(
      key: const Key('ai-followups'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'You can also ask'.tr,
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.slate500),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [for (final q in _lastFollowUps) _chip(q, () => _send('all', q), key: Key('ai-followup-$q'))],
        ),
      ],
    );
  }

  static Widget _headerButton(IconData icon, String tooltip, VoidCallback? onTap) {
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: onTap,
      child: Tooltip(
        message: tooltip,
        child: Padding(
          padding: const EdgeInsets.all(6.8),
          child: Icon(icon, size: 17, color: AppColors.slate500),
        ),
      ),
    );
  }

  Widget _buildMessage(_Message m, int index) {
    if (m.analysis != null) return _buildAnalysis(m, index);
    final isLast = index == _messages.length - 1;

    // `max-w-[95%] rounded-3xl p-4`; user: slate-100, right; assistant: white card, left
    final radius = BorderRadius.only(
      topLeft: const Radius.circular(20.4),
      topRight: const Radius.circular(20.4),
      bottomLeft: Radius.circular(m.isUser ? 20.4 : 1.7),
      bottomRight: Radius.circular(m.isUser ? 1.7 : 20.4),
    );

    return Align(
      alignment: m.isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: FractionallySizedBox(
        widthFactor: 0.95,
        alignment: m.isUser ? Alignment.centerRight : Alignment.centerLeft,
        child: Align(
          alignment: m.isUser ? Alignment.centerRight : Alignment.centerLeft,
          child: Container(
            padding: const EdgeInsets.all(13.6),
            decoration: BoxDecoration(
              color: m.isUser ? AppColors.slate100 : Colors.white,
              borderRadius: radius,
              border: m.isUser ? null : Border.all(color: AppColors.slate100),
              boxShadow: m.isUser ? null : AppColors.shadowElevated,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                if (!m.isUser) ...[
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(LucideIcons.sparkles, size: 13.6, color: _blue),
                      const SizedBox(width: 6.8),
                      Text(
                        'AI HEALTH ASSISTANT'.tr,
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _blue),
                      ),
                      if (m.content.isNotEmpty) ...[
                        const SizedBox(width: 10),
                        _speakerButton(index, m.content, compact: true),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (m.questionNo > 0) ...[
                    Container(
                      key: const Key('ai-question-no'),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFE0F2FE),
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: Text(
                        'QUESTION {n}'.trf({'n': m.questionNo}),
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF0369A1)),
                      ),
                    ),
                    const SizedBox(height: 6),
                  ],
                ],
                if (m.image != null) ...[
                  ClipRRect(
                    borderRadius: BorderRadius.circular(13.6),
                    child: Image.memory(m.image!, width: 163.2, height: 163.2, fit: BoxFit.cover),
                  ),
                  if (m.content.isNotEmpty) const SizedBox(height: 13.6),
                ],
                if (m.content.isNotEmpty)
                  Text(
                    m.content.tr,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      height: 1.55,
                      color: AppColors.slate900,
                    ),
                  ),
                if (!m.isUser && isLast && !_loading && m.quickReplies.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Wrap(
                    key: const Key('ai-quick-replies'),
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final reply in m.quickReplies)
                        Material(
                          color: const Color(0xFFF0F9FF),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                            side: BorderSide(color: _blue.withValues(alpha: 0.45), width: 1.5),
                          ),
                          child: InkWell(
                            key: Key('ai-reply-$reply'),
                            customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            onTap: () => _send('all', reply),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                              child: Text(
                                reply.tr,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF0369A1),
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// How soon to see a doctor → colour of the strip at the top of the answer.
  static const Map<String, (String, Color)> _urgencyStyle = {
    'home': ('Home care is fine for now', Color(0xFF059669)),
    'days': ('See a doctor in 2–3 days', Color(0xFFF59E0B)),
    'today': ('See a doctor today', Color(0xFFF97316)),
    'now': ('Go to hospital now — call 1122', Color(0xFFDC2626)),
  };
  static const Map<String, String> _likelihoodLabel = {
    'most_likely': 'Most likely',
    'possible': 'Possible',
    'less_likely': 'Less likely',
  };

  /// The AI's answer, in the order a patient needs it: how urgent, what it
  /// probably is, what to do now, when to worry, which doctor. Possible
  /// causes and the note for the doctor open on tap.
  Widget _buildAnalysis(_Message m, int index) {
    final a = m.analysis!;
    String field(String key) => a[key]?.toString().trim() ?? '';
    List<String> list(String key) => [
      if (a[key] is List)
        for (final x in a[key] as List)
          if (x.toString().trim().isNotEmpty) x.toString().trim(),
    ];
    final urgencyKey = field('urgency');
    final urgency = _urgencyStyle[urgencyKey];
    final cause = field('possibleCause');
    final body = field('explanation').isNotEmpty ? field('explanation') : field('message');
    final steps = list('reliefSteps');
    final warnings = list('warningSigns');
    final tip = field('recommendedAction');
    final doctorType = field('doctorType');
    final disclaimer = field('disclaimer');
    final summary = field('doctorSummary');
    final causes = [
      if (a['differentials'] is List)
        for (final d in a['differentials'] as List)
          if (d is Map && d['name'].toString().trim().isNotEmpty) d,
    ];
    final stripColor = urgency?.$2 ?? const Color(0xFF0369A1);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AppColors.slate200),
        boxShadow: AppColors.shadowSoft,
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        key: const Key('ai-answer'),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Urgency strip
          Container(
            key: const Key('ai-urgency'),
            color: stripColor,
            padding: const EdgeInsets.fromLTRB(16, 10, 10, 10),
            child: Row(
              children: [
                Icon(
                  urgencyKey == 'now' ? LucideIcons.alertTriangle : LucideIcons.checkCircle2,
                  size: 16,
                  color: Colors.white,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    urgency?.$1.tr ?? 'AI Health Assistant'.tr,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                ),
                _stripSpeaker(index, _speechFor(m)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // What it probably is
                if (cause.isNotEmpty)
                  Text(
                    cause,
                    key: const Key('ai-possible-cause'),
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                      height: 1.2,
                      color: AppColors.slate900,
                    ),
                  ),
                if (body.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(body, style: const TextStyle(fontSize: 15, height: 1.5, color: AppColors.slate600)),
                ],
                // What to do now
                if (steps.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  Column(
                    key: const Key('ai-relief-steps'),
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'What you can do now'.tr,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFF047857)),
                      ),
                      for (var i = 0; i < steps.length; i++) ...[
                        const SizedBox(height: 10),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 24,
                              height: 24,
                              alignment: Alignment.center,
                              decoration: const BoxDecoration(color: Color(0xFF059669), shape: BoxShape.circle),
                              child: Text(
                                '${i + 1}',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Colors.white),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                steps[i],
                                style: const TextStyle(fontSize: 15, height: 1.45, color: AppColors.slate800),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ] else if (tip.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(14)),
                    child: Text(tip, style: const TextStyle(fontSize: 15, height: 1.45, color: Color(0xFF065F46))),
                  ),
                ],
                // When to worry
                if (warnings.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Container(
                    key: const Key('ai-warning-signs'),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(14)),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(LucideIcons.alertTriangle, size: 15, color: Color(0xFFB91C1C)),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                'Go to a doctor quickly if'.tr,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w900,
                                  color: Color(0xFFB91C1C),
                                ),
                              ),
                            ),
                          ],
                        ),
                        for (final w in warnings) ...[
                          const SizedBox(height: 7),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                margin: const EdgeInsets.only(top: 7),
                                width: 6,
                                height: 6,
                                decoration: const BoxDecoration(color: Color(0xFFEF4444), shape: BoxShape.circle),
                              ),
                              const SizedBox(width: 9),
                              Expanded(
                                child: Text(
                                  w,
                                  style: const TextStyle(fontSize: 14, height: 1.45, color: Color(0xFF7F1D1D)),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
                // Which doctor
                if (m.doctors.isNotEmpty || doctorType.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      const Icon(LucideIcons.stethoscope, size: 16, color: Color(0xFF0369A1)),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          doctorType.isNotEmpty
                              ? 'Recommended: {type}'.trf({'type': doctorType.trRaw})
                              : 'Recommended doctors'.tr,
                          key: const Key('ai-recommended-type'),
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: AppColors.slate900),
                        ),
                      ),
                    ],
                  ),
                  if (m.doctors.isNotEmpty)
                    for (final doctor in m.doctors) ...[
                      const SizedBox(height: 10),
                      _buildDoctorCard(doctor, _reasonFor(a, doctor)),
                    ]
                  else ...[
                    const SizedBox(height: 8),
                    Text(
                      'Try searching Whole Pakistan or use the Doctors tab to find a {type}.'.trf({
                        'type': doctorType.trRaw,
                      }),
                      style: const TextStyle(fontSize: 13.5, height: 1.4, color: AppColors.slate500),
                    ),
                  ],
                ],
                // Details on tap
                if (causes.length > 1) ...[
                  const SizedBox(height: 16),
                  _detailsSection(
                    key: const Key('ai-differentials'),
                    title: 'Why we think this'.tr,
                    children: [
                      for (final c in causes) ...[
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: c['likelihood'] == 'most_likely'
                                    ? const Color(0xFF0369A1)
                                    : const Color(0xFFE0F2FE),
                                borderRadius: BorderRadius.circular(99),
                              ),
                              child: Text(
                                (_likelihoodLabel[c['likelihood']?.toString()] ?? 'Possible').tr,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  color: c['likelihood'] == 'most_likely' ? Colors.white : const Color(0xFF0369A1),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    c['name'].toString(),
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w900,
                                      color: AppColors.slate900,
                                    ),
                                  ),
                                  if ((c['why']?.toString() ?? '').isNotEmpty)
                                    Text(
                                      c['why'].toString(),
                                      style: const TextStyle(fontSize: 13, height: 1.4, color: AppColors.slate500),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                      ],
                    ],
                  ),
                ],
                if (summary.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  _detailsSection(
                    key: const Key('ai-doctor-summary'),
                    title: 'Summary for your doctor'.tr,
                    children: [
                      Text(
                        summary,
                        textDirection: TextDirection.ltr,
                        style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.slate800),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          FilledButton.icon(
                            key: const Key('ai-copy-summary'),
                            style: FilledButton.styleFrom(
                              backgroundColor: const Color(0xFF0369A1),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              visualDensity: VisualDensity.compact,
                            ),
                            onPressed: () async {
                              await Clipboard.setData(ClipboardData(text: summary));
                              if (!mounted) return;
                              ScaffoldMessenger.of(context)
                                ..hideCurrentSnackBar()
                                ..showSnackBar(
                                  SnackBar(content: Text('Copied'.tr), behavior: SnackBarBehavior.floating),
                                );
                            },
                            icon: const Icon(LucideIcons.clipboardCopy, size: 15),
                            label: Text('Copy'.tr, style: const TextStyle(fontWeight: FontWeight.w900)),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Show this to your doctor or paste it when booking.'.tr,
                              style: const TextStyle(fontSize: 11.5, color: AppColors.slate400),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
                if (disclaimer.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  Text(disclaimer, style: const TextStyle(fontSize: 11.5, height: 1.4, color: AppColors.slate400)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// A tap-to-open section (closed at first so the answer stays short).
  Widget _detailsSection({required Key key, required String title, required List<Widget> children}) {
    return Material(
      key: key,
      color: AppColors.slate50,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: AppColors.slate200),
      ),
      clipBehavior: Clip.antiAlias,
      child: Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          tilePadding: const EdgeInsets.symmetric(horizontal: 14),
          childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
          expandedCrossAxisAlignment: CrossAxisAlignment.start,
          title: Text(
            title,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: AppColors.slate800),
          ),
          children: children,
        ),
      ),
    );
  }

  /// Listen / Stop on the coloured strip.
  Widget _stripSpeaker(int index, String text) {
    final speaking = _speakingIndex == index;
    final loading = _loadingSpeechIndex == index;
    return Material(
      color: Colors.white.withValues(alpha: 0.2),
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        key: Key('ai-speak-$index'),
        borderRadius: BorderRadius.circular(10),
        onTap: loading ? null : () => _speak(index, text),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (loading)
                const SizedBox(
                  width: 13,
                  height: 13,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              else
                Icon(speaking ? LucideIcons.volumeX : LucideIcons.volume2, size: 14, color: Colors.white),
              const SizedBox(width: 5),
              Text(
                (speaking ? 'Stop' : 'Listen').tr,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Colors.white),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// The backend's reason for recommending this doctor, when it gave one.
  static String _reasonFor(Map<String, dynamic> analysis, DoctorModel doctor) {
    final list = analysis['recommendedDoctors'];
    if (list is! List) return '';
    for (final item in list) {
      if (item is Map && (item['id'] ?? item['_id'])?.toString() == doctor.id) {
        return item['reason']?.toString().trim() ?? '';
      }
    }
    return '';
  }

  /// `p-4 rounded-3xl border border-slate-100 shadow-sm`.
  Widget _buildDoctorCard(DoctorModel doctor, String reason) {
    return Container(
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 47.6,
                height: 47.6,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [AppColors.slate100, Color(0xFFEFF6FF)],
                  ),
                  borderRadius: BorderRadius.circular(13.6),
                  border: Border.all(color: _blue.withValues(alpha: 0.2), width: 2),
                ),
                child: DoctorPhoto(
                  doctor: doctor,
                  width: 112,
                  placeholderIconSize: 23.8,
                  placeholderColor: _blue.withValues(alpha: 0.4),
                ),
              ),
              const SizedBox(width: 10.2),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      doctor.name.tr.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: WebType.heading(size: 10.2, letterSpacing: -0.255, color: AppColors.slate900),
                    ),
                    const SizedBox(height: 1.7),
                    Text(
                      doctor.specialty.tr.toUpperCase(),
                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: _blue),
                    ),
                    const SizedBox(height: 3.4),
                    Wrap(
                      spacing: 6.8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(LucideIcons.mapPin, size: 8.5, color: AppColors.slate400),
                            const SizedBox(width: 1.7),
                            Text(
                              (doctor.city.isEmpty ? 'Pakistan' : doctor.city).tr,
                              style: const TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w700,
                                color: AppColors.slate400,
                              ),
                            ),
                          ],
                        ),
                        if (doctor.experience > 0)
                          Text(
                            '{n} yrs'.trf({'n': doctor.experience}),
                            style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.slate400),
                          ),
                        if (doctor.fees > 0)
                          Text(
                            'PKR {amount}'.trf({'amount': doctor.fees}),
                            style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF059669)),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (reason.isNotEmpty) ...[
            const SizedBox(height: 10.2),
            Container(
              padding: const EdgeInsets.all(10.2),
              decoration: BoxDecoration(
                color: const Color(0x99EFF6FF), // blue-50/60
                borderRadius: BorderRadius.circular(13.6),
                border: Border.all(color: const Color(0xFFDBEAFE)),
              ),
              child: Text(
                reason.tr,
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  fontStyle: FontStyle.italic,
                  height: 1.625,
                  color: Color(0xFF1D4ED8),
                ),
              ),
            ),
          ],
          const SizedBox(height: 13.6), // mt-4
          Material(
            color: _blue,
            borderRadius: BorderRadius.circular(13.6),
            elevation: 3,
            shadowColor: const Color(0xFFBFDBFE),
            child: InkWell(
              borderRadius: BorderRadius.circular(13.6),
              onTap: () {
                Navigator.of(context).pop();
                widget.onBookDoctor(doctor);
              },
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 8.5),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(LucideIcons.calendar, size: 11.9, color: Colors.white),
                    SizedBox(width: 5.1),
                    Text(
                      'BOOK APPOINTMENT'.tr,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                        color: Colors.white,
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

  Widget _buildLoading() {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        padding: const EdgeInsets.all(13.6),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(13.6),
          border: Border.all(color: AppColors.slate100),
          boxShadow: AppColors.shadowMedium,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(width: 13.6, height: 13.6, child: CircularProgressIndicator(strokeWidth: 2, color: _blue)),
            SizedBox(width: 10.2),
            Text(
              'ANALYZING...'.tr,
              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, color: _blue),
            ),
          ],
        ),
      ),
    );
  }

  /// `p-4 pt-5 border-t`: the input box, then the three search buttons.
  Widget _buildFooter() {
    final canSend = _canSubmit && !_loading;

    return Container(
      padding: const EdgeInsets.fromLTRB(13.6, 17, 13.6, 13.6),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppColors.slate100)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // `bg-slate-50 border-2 border-slate-200 rounded-[1.8rem] p-2.5`
          Container(
            padding: const EdgeInsets.all(8.5),
            decoration: BoxDecoration(
              color: AppColors.slate50,
              borderRadius: BorderRadius.circular(24.5),
              border: Border.all(color: AppColors.slate200, width: 2),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    if (_imageBytes != null) ...[
                      // attached photo — `w-12 h-12 rounded-2xl border-2 border-[#38b6ff]`
                      Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Container(
                            width: 40.8,
                            height: 40.8,
                            clipBehavior: Clip.antiAlias,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(13.6),
                              border: Border.all(color: _blue, width: 2),
                            ),
                            child: Image.memory(_imageBytes!, fit: BoxFit.cover),
                          ),
                          Positioned(
                            top: -6,
                            right: -6,
                            child: InkWell(
                              onTap: () => setState(() => _imageBytes = null),
                              child: Container(
                                padding: const EdgeInsets.all(2),
                                decoration: const BoxDecoration(color: Color(0xFFEF4444), shape: BoxShape.circle),
                                child: const Icon(LucideIcons.x, size: 10, color: Colors.white),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 6.8),
                    ],
                    Expanded(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 44, maxHeight: 140),
                        child: TextField(
                          controller: _input,
                          minLines: 1,
                          maxLines: 5,
                          textInputAction: TextInputAction.newline,
                          cursorColor: _blue,
                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.slate800),
                          decoration: InputDecoration(
                            isDense: true,
                            filled: false,
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            contentPadding: EdgeInsets.symmetric(horizontal: 6.8, vertical: 8.5),
                            hintText: 'Type or tap the mic and speak…'.tr,
                            hintStyle: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.slate400),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                Container(
                  margin: const EdgeInsets.only(top: 6.8), // gap-2
                  padding: const EdgeInsets.only(top: 6.8), // pt-2
                  decoration: BoxDecoration(
                    border: Border(top: BorderSide(color: AppColors.slate200.withValues(alpha: 0.7))),
                  ),
                  child: Row(
                    children: [
                      _toolButton(
                        LucideIcons.imagePlus,
                        'Upload image for AI analysis',
                        () => _pickImage(ImageSource.gallery),
                      ),
                      const SizedBox(width: 3.4),
                      _toolButton(
                        LucideIcons.camera,
                        'Take photo for AI analysis',
                        () => _pickImage(ImageSource.camera),
                      ),
                      const SizedBox(width: 3.4),
                      _micButton(),
                      const SizedBox(width: 6),
                      Expanded(child: _voiceStatus()),
                      // Send — `p-2.5 rounded-2xl`, blue when there is something to send
                      Material(
                        color: _canSubmit || _loading ? _blue : AppColors.slate200,
                        borderRadius: BorderRadius.circular(13.6),
                        elevation: _canSubmit || _loading ? 6 : 0,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(13.6),
                          onTap: canSend ? () => _send() : null,
                          child: Padding(
                            padding: const EdgeInsets.all(8.5),
                            child: _loading
                                ? const SizedBox(
                                    width: 17,
                                    height: 17,
                                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                  )
                                : Icon(
                                    LucideIcons.arrowRight,
                                    size: 17,
                                    color: _canSubmit ? Colors.white : AppColors.slate500,
                                  ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'AI guidance, not a diagnosis · Emergency: 1122'.tr,
            key: const Key('ai-standing-disclaimer'),
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11, color: AppColors.slate400),
          ),
          // Search scope: one compact row (hidden once there is an answer).
          if (!_hasRecommendations) ...[
            const SizedBox(height: 8),
            Row(
              key: const Key('ai-search-row'),
              children: [
                Expanded(
                  child: _scopeChip(
                    'ai-search-nearest',
                    LucideIcons.navigation,
                    'Nearby'.tr,
                    canSend,
                    () => _send('nearest'),
                  ),
                ),
                if (_city != null) ...[
                  const SizedBox(width: 6),
                  Expanded(
                    child: _scopeChip(
                      'ai-search-city',
                      LucideIcons.mapPin,
                      (_city ?? '').tr,
                      canSend,
                      () => _send('city'),
                    ),
                  ),
                ],
                const SizedBox(width: 6),
                Expanded(
                  child: _scopeChip(
                    'ai-search-all',
                    LucideIcons.globe,
                    'All Pakistan'.tr,
                    canSend,
                    () => _send('all'),
                    dark: true,
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _scopeChip(String key, IconData icon, String label, bool enabled, VoidCallback onTap, {bool dark = false}) {
    final bg = !enabled ? AppColors.slate50 : (dark ? AppColors.slate900 : const Color(0xFFF0F9FF));
    final fg = !enabled ? AppColors.slate400 : (dark ? Colors.white : const Color(0xFF0369A1));
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        key: Key(key),
        borderRadius: BorderRadius.circular(12),
        onTap: enabled ? onTap : null,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 14, color: fg),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: fg),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _micButton() {
    final active = _recording;
    return Material(
      color: active ? const Color(0xFFEF4444) : const Color(0xFFEFF6FF),
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        key: const Key('ai-mic'),
        borderRadius: BorderRadius.circular(12),
        onTap: _transcribing || _loading ? null : _toggleRecording,
        child: Tooltip(
          message: active ? 'Stop recording' : 'Speak instead of typing',
          child: Padding(
            padding: const EdgeInsets.all(8.5),
            child: _transcribing
                ? const SizedBox(width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2, color: _blue))
                : Icon(active ? LucideIcons.square : LucideIcons.mic, size: 17, color: active ? Colors.white : _blue),
          ),
        ),
      ),
    );
  }

  Widget _voiceStatus() {
    final text = _recording
        ? 'Listening… {s}s · tap ■ to stop'.trf({'s': _recordSeconds})
        : _transcribing
        ? 'Writing what you said…'
        : '';
    if (text.isEmpty) return const SizedBox.shrink();
    return Text(
      text,
      key: const Key('ai-voice-status'),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: _recording ? const Color(0xFFDC2626) : _blue),
    );
  }

  static Widget _toolButton(IconData icon, String tooltip, VoidCallback onTap) {
    return InkWell(
      borderRadius: BorderRadius.circular(10.2),
      onTap: onTap,
      child: Tooltip(
        message: tooltip,
        child: Padding(
          padding: const EdgeInsets.all(8.5),
          child: Icon(icon, size: 17, color: AppColors.slate500),
        ),
      ),
    );
  }

  /// "Choose your city" — shown over the window, top-aligned (`pt-16`).
  Widget _buildCityPrompt() {
    return ClipRRect(
      borderRadius: BorderRadius.circular(34),
      child: ColoredBox(
        color: const Color(0x660F172A), // bg-slate-900/40
        child: Align(
          alignment: Alignment.topCenter,
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(13.6, 27.2, 13.6, 13.6),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 380.8), // max-w-md
              child: Container(
                padding: const EdgeInsets.all(17), // p-5
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(23.8), // rounded-[1.75rem]
                  border: Border.all(color: AppColors.slate200),
                  boxShadow: AppColors.shadowModal,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 37.4,
                          height: 37.4,
                          decoration: BoxDecoration(color: _blue, borderRadius: BorderRadius.circular(13.6)),
                          child: const Icon(LucideIcons.mapPin, size: 17, color: Colors.white),
                        ),
                        const SizedBox(width: 10.2),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'CHOOSE YOUR CITY'.tr,
                                style: WebType.heading(size: 11.9, letterSpacing: -0.2975, color: AppColors.slate900),
                              ),
                              const SizedBox(height: 3.4),
                              Text(
                                'Select your city so we can find nearby doctors accurately.'.tr,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                  height: 1.375,
                                  color: AppColors.slate500,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 13.6), // space-y-4
                    // `pl-10 pr-10 py-3 rounded-lg border border-[#7ed957]/50`
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10.2),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(6.8),
                        border: Border.all(color: const Color(0x807ED957)),
                      ),
                      child: Row(
                        children: [
                          const Icon(LucideIcons.mapPin, size: 13.6, color: Color(0xFF9CA3AF)),
                          const SizedBox(width: 10.2),
                          Expanded(
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _promptCity,
                                isExpanded: true,
                                icon: const Icon(LucideIcons.chevronDown, size: 13.6, color: Color(0xFF9CA3AF)),
                                style: const TextStyle(
                                  fontSize: 13.6,
                                  fontWeight: FontWeight.w500,
                                  color: AppColors.slate900,
                                ),
                                items: [
                                  for (final city in _cities.keys) DropdownMenuItem(value: city, child: Text(city.tr)),
                                ],
                                onChanged: (v) {
                                  if (v != null) setState(() => _promptCity = v);
                                },
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 13.6),
                    // `py-3 rounded-xl border border-[#38b6ff]/30 bg-[#38b6ff]/5`
                    _cityButton(
                      label: _locating ? 'Locating...'.tr : 'Use my location'.tr,
                      icon: LucideIcons.navigation,
                      background: _blue.withValues(alpha: 0.05),
                      foreground: _blue,
                      border: _blue.withValues(alpha: 0.3),
                      onTap: _locating ? null : _useMyLocation,
                    ),
                    const SizedBox(height: 8.5), // gap-2.5
                    _cityButton(
                      label: 'Confirm location'.tr,
                      background: _blue,
                      foreground: Colors.white,
                      onTap: () => _confirmCity(_promptCity),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  static Widget _cityButton({
    required String label,
    IconData? icon,
    required Color background,
    required Color foreground,
    Color? border,
    required VoidCallback? onTap,
  }) {
    return Material(
      color: background,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10.2),
        side: border == null ? BorderSide.none : BorderSide(color: border),
      ),
      child: InkWell(
        customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10.2, horizontal: 13.6),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[Icon(icon, size: 13.6, color: foreground), const SizedBox(width: 6.8)],
              Flexible(
                child: Text(
                  label.tr.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: foreground),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// "Restart Session?" — `max-w-sm p-8 rounded-[2.5rem] text-center`.
  Widget _buildResetConfirm() {
    return ClipRRect(
      borderRadius: BorderRadius.circular(34),
      child: GestureDetector(
        onTap: () => setState(() => _confirmReset = false),
        child: ColoredBox(
          color: const Color(0x990F172A),
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20.4), // p-6
              child: GestureDetector(
                onTap: () {},
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 326.4), // max-w-sm
                  child: Container(
                    padding: const EdgeInsets.all(27.2),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(34),
                      border: Border.all(color: AppColors.slate200),
                      boxShadow: AppColors.shadowModal,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Center(
                          child: Container(
                            width: 68,
                            height: 68,
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF2F2),
                              borderRadius: BorderRadius.circular(27.2),
                            ),
                            child: const Icon(LucideIcons.trash2, size: 34, color: Color(0xFFEF4444)),
                          ),
                        ),
                        const SizedBox(height: 20.4), // space-y-6
                        Text(
                          'RESTART SESSION?'.tr,
                          textAlign: TextAlign.center,
                          style: WebType.heading(size: 17, color: AppColors.slate900),
                        ),
                        const SizedBox(height: 6.8),
                        Text(
                          'This will clear all messages.'.tr,
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: AppColors.slate500),
                        ),
                        const SizedBox(height: 20.4 + 6.8),
                        _resetButton('Clear Chat', const Color(0xFFEF4444), Colors.white, _resetChat),
                        const SizedBox(height: 10.2),
                        _resetButton(
                          'Cancel'.tr,
                          AppColors.slate100,
                          AppColors.slate500,
                          () => setState(() => _confirmReset = false),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// `py-4 rounded-2xl font-black uppercase text-xs`.
  static Widget _resetButton(String label, Color background, Color foreground, VoidCallback onTap) {
    return Material(
      color: background,
      borderRadius: BorderRadius.circular(13.6),
      child: InkWell(
        borderRadius: BorderRadius.circular(13.6),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 13.6),
          child: Text(
            label.tr.toUpperCase(),
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, color: foreground),
          ),
        ),
      ),
    );
  }
}
