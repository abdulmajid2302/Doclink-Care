import 'dart:io' show Directory;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:image_picker/image_picker.dart';
import 'package:record/record.dart';

/// Shared voice-note recorder for both patient and doctor chat threads.
class ChatVoiceRecorder {
  AudioRecorder? _recorder;
  DateTime? _startedAt;
  bool isRecording = false;

  Future<bool> start() async {
    final rec = _recorder ??= AudioRecorder();
    if (!await rec.hasPermission()) return false;
    final config = RecordConfig(
      encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc,
    );
    final path = kIsWeb
        ? ''
        : '${Directory.systemTemp.path}/doclink_chat_voice_${DateTime.now().millisecondsSinceEpoch}.m4a';
    await rec.start(config, path: path);
    _startedAt = DateTime.now();
    isRecording = true;
    return true;
  }

  Future<({List<int> bytes, String filename, int durationMs})?> stop() async {
    isRecording = false;
    final path = await _recorder?.stop();
    if (path == null) return null;
    final durationMs = _startedAt == null
        ? 0
        : DateTime.now().difference(_startedAt!).inMilliseconds;
    final bytes = await XFile(path).readAsBytes();
    if (bytes.isEmpty) return null;
    return (
      bytes: bytes,
      filename: kIsWeb ? 'voice.webm' : 'voice.m4a',
      durationMs: durationMs,
    );
  }

  void dispose() {
    _recorder?.dispose();
  }
}
