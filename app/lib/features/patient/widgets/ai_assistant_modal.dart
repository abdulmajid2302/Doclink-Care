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
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:record/record.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/permissions/permission_gate.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/patient_repository.dart';
import '../models/doctor_model.dart';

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
      doctors = const [];
  _Message.assistant(this.content, {this.quickReplies = const []})
    : isUser = false,
      image = null,
      analysis = null,
      doctors = const [];
  _Message.analysis(this.analysis, this.doctors)
    : isUser = false,
      image = null,
      quickReplies = const [],
      content = (analysis?['message'] ?? analysis?['explanation'] ?? '').toString();

  final bool isUser;
  final String content;
  final Uint8List? image;
  final Map<String, dynamic>? analysis;
  final List<DoctorModel> doctors;

  /// Short tap answers offered with a question (for patients who find
  /// typing hard).
  final List<String> quickReplies;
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
  final List<_Message> _messages = [_Message.assistant(_greeting)];

  String? _city;
  bool _showCityPrompt = false;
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

  bool get _canSubmit => _input.text.trim().isNotEmpty || _imageBytes != null;

  @override
  void initState() {
    super.initState();
    _input.addListener(() => setState(() {}));
    if (widget.initialQuery != null) _input.text = widget.initialQuery!;
    _restoreCity();
  }

  Future<void> _restoreCity() async {
    String? saved;
    try {
      saved = (await SharedPreferences.getInstance()).getString(_cityPrefKey);
    } catch (_) {}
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
        _toast('Location permission is needed to find your city.');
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
      _toast('Could not get your location. Please choose your city.');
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
        _toast('Please allow the microphone to speak to the assistant.');
        return;
      }
      final config = RecordConfig(encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc);
      final path = kIsWeb
          ? ''
          : '${Directory.systemTemp.path}/doclink_voice_${DateTime.now().millisecondsSinceEpoch}.m4a';
      await recorder.start(config, path: path);
    } catch (_) {
      _toast('Could not start the microphone. Please type instead.');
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
        _toast('Recording too short. Please speak again.');
        return;
      }
      final bytes = await XFile(path).readAsBytes();
      final text = await ref
          .read(patientRepositoryProvider)
          .transcribeVoice(bytes, fileName: kIsWeb ? 'voice.webm' : 'voice.m4a');
      if (!mounted) return;
      if (text.isEmpty) {
        _toast('Could not understand. Please speak again.');
        return;
      }
      final before = _input.text.trim();
      _input.text = before.isEmpty ? text : '$before $text';
      _input.selection = TextSelection.collapsed(offset: _input.text.length);
    } on ApiException catch (e) {
      _toast(e.message);
    } catch (_) {
      _toast('Could not understand. Please speak again.');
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
      _toast('Could not play the voice. Please try again.');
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
      _toast('Failed to process image');
    }
  }

  /// [filter]: `nearest`, `city` or `all` (the three buttons on the web).
  Future<void> _send([String filter = 'all', String? quickReply]) async {
    if (_loading || (quickReply == null && !_canSubmit)) return;
    final text = quickReply ?? _input.text.trim();
    final image = _imageBytes;
    final mime = _imageMime;
    final nearby = filter == 'nearest' || filter == 'city';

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
          _messages.add(_Message.assistant(question, quickReplies: replies.take(4).toList()));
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
      if (mounted) setState(() => _loading = false);
      _scrollToEnd();
    }
  }

  void _resetChat() {
    setState(() {
      _messages
        ..clear()
        ..add(_Message.assistant(_greeting));
      _hasRecommendations = false;
      _confirmReset = false;
      _imageBytes = null;
      _input.clear();
    });
  }

  // -------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);

    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.all(13.6), // p-4
      child: ConstrainedBox(
        // `max-w-2xl max-h-[90vh]`
        constraints: BoxConstraints(maxWidth: 571.2, maxHeight: size.height * 0.9),
        child: Stack(
          children: [
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(34), // rounded-[2.5rem]
                border: Border.all(color: AppColors.slate200),
                boxShadow: AppColors.shadowModal,
              ),
              clipBehavior: Clip.antiAlias,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _buildHeader(),
                  Flexible(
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
            if (_confirmReset) Positioned.fill(child: _buildResetConfirm()),
          ],
        ),
      ),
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
                  'AI HEALTH ASSISTANT',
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
                      Text(
                        (_city ?? 'Choose your city').toUpperCase(),
                        style: const TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.9,
                          color: Color(0xFF10B981),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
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
                      const Text(
                        'AI HEALTH ASSISTANT',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _blue),
                      ),
                      if (m.content.isNotEmpty) ...[
                        const SizedBox(width: 10),
                        _speakerButton(index, m.content, compact: true),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),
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
                    m.content,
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
                                reply,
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

  /// The "Expert Analysis" card.
  Widget _buildAnalysis(_Message m, int index) {
    final a = m.analysis!;
    String field(String key) => a[key]?.toString().trim() ?? '';
    List<String> list(String key) => [
      if (a[key] is List)
        for (final x in a[key] as List)
          if (x.toString().trim().isNotEmpty) x.toString().trim(),
    ];
    final possibleCause = field('possibleCause');
    final reliefSteps = list('reliefSteps');
    final warningSigns = list('warningSigns');

    final opening = field('message');
    final body = field('explanation');
    final doctorType = field('doctorType');
    final tip = field('recommendedAction');
    final risk = field('riskLevel');
    final disclaimer = field('disclaimer');
    final hasDoctors = m.doctors.isNotEmpty;

    // The web's rule: show the blue opening line only when it adds something.
    final openingIsUnique = opening.isNotEmpty && body.isNotEmpty && opening != body && !body.startsWith(opening);
    final showOpening =
        openingIsUnique && (hasDoctors || tip.isNotEmpty || doctorType.isNotEmpty || body.length > opening.length + 40);
    final mainText = body.isNotEmpty ? body : (showOpening ? '' : opening);

    return Container(
      padding: const EdgeInsets.all(20.4), // p-6
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(27.2), // rounded-[2rem]
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowModal,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(LucideIcons.shieldCheck, size: 13.6, color: _blue),
              const SizedBox(width: 6.8),
              const Expanded(
                child: Text(
                  'EXPERT ANALYSIS',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _blue),
                ),
              ),
              _speakerButton(index, _speechFor(m)),
              const SizedBox(width: 8),
              // `px-2.5 py-1 bg-slate-50 rounded-lg`
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
                decoration: BoxDecoration(color: AppColors.slate50, borderRadius: BorderRadius.circular(6.8)),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 5.1,
                      height: 5.1,
                      decoration: BoxDecoration(
                        color: risk.toLowerCase() == 'high' ? const Color(0xFFEF4444) : const Color(0xFF10B981),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5.1),
                    Text(
                      '${risk.isEmpty ? 'Normal' : risk} Risk'.toUpperCase(),
                      style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.slate500),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 13.6 + 6.8),
          if (showOpening) ...[
            Text(
              opening,
              style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: _blue),
            ),
            const SizedBox(height: 6.8),
          ],
          if (possibleCause.isNotEmpty) ...[
            Text(
              possibleCause,
              key: const Key('ai-possible-cause'),
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.3,
                color: AppColors.slate900,
              ),
            ),
            const SizedBox(height: 6),
          ],
          if (mainText.isNotEmpty)
            Text(
              mainText,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                height: 1.55,
                color: AppColors.slate800,
              ),
            ),
          if (reliefSteps.isNotEmpty) ...[
            const SizedBox(height: 18),
            Container(
              key: const Key('ai-relief-steps'),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFECFDF5),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFD1FAE5)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'WHAT YOU CAN DO NOW',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF047857)),
                  ),
                  for (var i = 0; i < reliefSteps.length; i++) ...[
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
                            reliefSteps[i],
                            style: const TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w600,
                              height: 1.45,
                              color: Color(0xFF064E3B),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
          if (warningSigns.isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              key: const Key('ai-warning-signs'),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFFECACA)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(LucideIcons.alertTriangle, size: 14, color: Color(0xFFB91C1C)),
                      SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          'GO TO A DOCTOR QUICKLY IF',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFFB91C1C)),
                        ),
                      ),
                    ],
                  ),
                  for (final sign in warningSigns) ...[
                    const SizedBox(height: 8),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          margin: const EdgeInsets.only(top: 7),
                          width: 6,
                          height: 6,
                          decoration: const BoxDecoration(color: Color(0xFFEF4444), shape: BoxShape.circle),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            sign,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              height: 1.45,
                              color: Color(0xFF7F1D1D),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
          if (doctorType.isNotEmpty) ...[
            const SizedBox(height: 20.4), // space-y-6
            Container(
              padding: const EdgeInsets.all(13.6),
              decoration: BoxDecoration(
                color: const Color(0x80EFF6FF), // blue-50/50
                borderRadius: BorderRadius.circular(13.6),
                border: Border.all(color: const Color(0xFFDBEAFE)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: _blue,
                      borderRadius: BorderRadius.circular(10.2),
                      boxShadow: AppColors.shadowMedium,
                    ),
                    child: const Icon(LucideIcons.stethoscope, size: 17, color: Colors.white),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'REQUIRED SPECIALIST',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.45,
                            color: AppColors.slate400,
                          ),
                        ),
                        Text(
                          doctorType.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.2975,
                            color: AppColors.slate800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (tip.isNotEmpty && reliefSteps.isEmpty) ...[
            const SizedBox(height: 20.4),
            Container(
              padding: const EdgeInsets.all(17),
              decoration: BoxDecoration(
                color: const Color(0x80ECFDF5), // emerald-50/50
                borderRadius: BorderRadius.circular(13.6),
                border: Border.all(color: const Color(0xFFD1FAE5)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'HEALTH TIP',
                    style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF059669)),
                  ),
                  const SizedBox(height: 6.8),
                  Text(
                    tip,
                    style: const TextStyle(
                      fontSize: 11.9,
                      fontWeight: FontWeight.w700,
                      fontStyle: FontStyle.italic,
                      height: 1.625,
                      color: Color(0xFF065F46),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (hasDoctors) ...[
            const SizedBox(height: 20.4),
            const Divider(height: 1, color: AppColors.slate100),
            const SizedBox(height: 13.6),
            const Row(
              children: [
                Icon(LucideIcons.stethoscope, size: 13.6, color: _blue),
                SizedBox(width: 6.8),
                Text(
                  'RECOMMENDED DOCTORS',
                  style: TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.51,
                    color: AppColors.slate800,
                  ),
                ),
              ],
            ),
            for (final doctor in m.doctors) ...[
              const SizedBox(height: 13.6),
              _buildDoctorCard(doctor, _reasonFor(a, doctor)),
            ],
          ] else if (doctorType.isNotEmpty) ...[
            const SizedBox(height: 20.4),
            const Divider(height: 1, color: AppColors.slate100),
            const SizedBox(height: 13.6),
            Container(
              padding: const EdgeInsets.all(13.6),
              decoration: BoxDecoration(
                color: const Color(0x80FFFBEB), // amber-50/50
                borderRadius: BorderRadius.circular(13.6),
                border: Border.all(color: const Color(0xFFFEF3C7)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(LucideIcons.info, size: 17, color: Color(0xFFF59E0B)),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'NO MATCHING DOCTORS FOUND NEARBY',
                          style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, color: Color(0xFFB45309)),
                        ),
                        const SizedBox(height: 1.7),
                        Text(
                          'Try searching Whole Pakistan or use the Doctors tab to find a $doctorType.',
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: Color(0xFFD97706)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (disclaimer.isNotEmpty) ...[
            const SizedBox(height: 20.4),
            const Divider(height: 1, color: AppColors.slate100),
            const SizedBox(height: 13.6),
            Text(
              'Note: $disclaimer',
              style: const TextStyle(
                fontSize: 9,
                fontStyle: FontStyle.italic,
                fontWeight: FontWeight.w500,
                color: AppColors.slate400,
              ),
            ),
          ],
        ],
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
                      doctor.name.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: WebType.heading(size: 10.2, letterSpacing: -0.255, color: AppColors.slate900),
                    ),
                    const SizedBox(height: 1.7),
                    Text(
                      doctor.specialty.toUpperCase(),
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
                              doctor.city.isEmpty ? 'Pakistan' : doctor.city,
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
                            '${doctor.experience} yrs',
                            style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.slate400),
                          ),
                        if (doctor.fees > 0)
                          Text(
                            'PKR ${doctor.fees}',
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
                reason,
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
              child: const Padding(
                padding: EdgeInsets.symmetric(vertical: 8.5),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(LucideIcons.calendar, size: 11.9, color: Colors.white),
                    SizedBox(width: 5.1),
                    Text(
                      'BOOK APPOINTMENT',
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
        child: const Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(width: 13.6, height: 13.6, child: CircularProgressIndicator(strokeWidth: 2, color: _blue)),
            SizedBox(width: 10.2),
            Text(
              'ANALYZING...',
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
                          decoration: const InputDecoration(
                            isDense: true,
                            filled: false,
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            contentPadding: EdgeInsets.symmetric(horizontal: 6.8, vertical: 8.5),
                            hintText: 'Type or tap the mic and speak…',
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
          // The web hides these once an analysis has been shown.
          if (!_hasRecommendations) ...[
            const SizedBox(height: 10.2), // mt-3
            _searchButton(
              icon: LucideIcons.navigation,
              label: 'Find Nearby Doctors',
              enabled: canSend,
              background: const Color(0xFFEFF6FF),
              foreground: _blue,
              border: const Color(0xFFBFDBFE),
              disabledBorder: AppColors.slate100,
              onTap: () => _send('nearest'),
            ),
            if (_city != null) ...[
              const SizedBox(height: 6.8),
              _searchButton(
                icon: LucideIcons.mapPin,
                label: 'Specialists in $_city',
                enabled: canSend,
                background: Colors.white,
                foreground: _blue,
                border: _blue.withValues(alpha: 0.3),
                onTap: () => _send('city'),
              ),
            ],
            const SizedBox(height: 6.8),
            _searchButton(
              icon: LucideIcons.globe,
              label: 'Whole Pakistan',
              enabled: canSend,
              background: AppColors.slate900,
              foreground: Colors.white,
              onTap: () => _send('all'),
            ),
          ],
        ],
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
        ? 'Listening… ${_recordSeconds}s · tap ■ to stop'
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

  /// `py-3 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm`.
  Widget _searchButton({
    required IconData icon,
    required String label,
    required bool enabled,
    required Color background,
    required Color foreground,
    Color? border,
    Color? disabledBorder,
    required VoidCallback onTap,
  }) {
    final fg = enabled ? foreground : AppColors.slate400;
    final side = enabled ? border : disabledBorder;
    return Material(
      color: enabled ? background : AppColors.slate50,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20.4),
        side: side == null ? BorderSide.none : BorderSide(color: side),
      ),
      elevation: 1,
      shadowColor: Colors.black26,
      child: InkWell(
        customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.4)),
        onTap: enabled ? onTap : null,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10.2, horizontal: 10.2),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 13.6, color: fg),
              const SizedBox(width: 6.8),
              Flexible(
                child: Text(
                  label.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: fg),
                ),
              ),
            ],
          ),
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
                                'CHOOSE YOUR CITY',
                                style: WebType.heading(size: 11.9, letterSpacing: -0.2975, color: AppColors.slate900),
                              ),
                              const SizedBox(height: 3.4),
                              const Text(
                                'Select your city so we can find nearby doctors accurately.',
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
                                  for (final city in _cities.keys) DropdownMenuItem(value: city, child: Text(city)),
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
                      label: _locating ? 'Locating...' : 'Use my location',
                      icon: LucideIcons.navigation,
                      background: _blue.withValues(alpha: 0.05),
                      foreground: _blue,
                      border: _blue.withValues(alpha: 0.3),
                      onTap: _locating ? null : _useMyLocation,
                    ),
                    const SizedBox(height: 8.5), // gap-2.5
                    _cityButton(
                      label: 'Confirm location',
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
                  label.toUpperCase(),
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
                          'RESTART SESSION?',
                          textAlign: TextAlign.center,
                          style: WebType.heading(size: 17, color: AppColors.slate900),
                        ),
                        const SizedBox(height: 6.8),
                        const Text(
                          'This will clear all messages.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: AppColors.slate500),
                        ),
                        const SizedBox(height: 20.4 + 6.8),
                        _resetButton('Clear Chat', const Color(0xFFEF4444), Colors.white, _resetChat),
                        const SizedBox(height: 10.2),
                        _resetButton(
                          'Cancel',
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
            label.toUpperCase(),
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, color: foreground),
          ),
        ),
      ),
    );
  }
}
