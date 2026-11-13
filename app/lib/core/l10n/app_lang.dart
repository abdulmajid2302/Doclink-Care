import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'strings_sd.dart';
import 'strings_ur.dart';

/// The app's three languages. Urdu and Sindhi are written right to left.
enum AppLang {
  en('English', 'EN'),
  ur('اردو', 'UR'),
  sd('سنڌي', 'SD');

  const AppLang(this.nativeName, this.code);

  /// The language's name written in itself (for the switcher).
  final String nativeName;
  final String code;

  bool get isRtl => this != AppLang.en;

  /// The value the backend expects in `preferredLanguage`.
  String get apiCode => name;
}

/// Current language for the whole app. Widgets rebuild when it changes
/// (the root listens), so `'Book'.tr` always reads the current language.
class AppLanguage {
  AppLanguage._();

  static const _prefKey = 'doclink_lang_preference'; // same key as the web
  static final ValueNotifier<AppLang> current = ValueNotifier(AppLang.en);

  static AppLang get lang => current.value;

  /// Loads the saved choice (call once at start-up).
  static Future<void> restore() async {
    try {
      final saved = (await SharedPreferences.getInstance()).getString(_prefKey);
      current.value = AppLang.values.firstWhere((l) => l.name == saved, orElse: () => AppLang.en);
    } catch (_) {}
  }

  static Future<void> set(AppLang lang) async {
    current.value = lang;
    try {
      await (await SharedPreferences.getInstance()).setString(_prefKey, lang.name);
    } catch (_) {}
  }

  /// [english] in the current language; English when no translation exists.
  /// Exact match first, then a case-insensitive one ("MORNING" = "Morning").
  static String translate(String english) {
    switch (current.value) {
      case AppLang.en:
        return english;
      case AppLang.ur:
        return urStrings[english] ?? _urLower[english.toLowerCase()] ?? english;
      case AppLang.sd:
        final lower = english.toLowerCase();
        return sdStrings[english] ??
            _sdLower[lower] ??
            urStrings[english] ??
            _urLower[lower] ??
            english;
    }
  }

  static final Map<String, String> _urLower = {for (final e in urStrings.entries) e.key.toLowerCase(): e.value};
  static final Map<String, String> _sdLower = {for (final e in sdStrings.entries) e.key.toLowerCase(): e.value};
}

/// Invisible Unicode marks that make a piece of Urdu / Sindhi read right to
/// left inside itself while the screen layout stays left to right
/// (numbers, punctuation and word order then come out correctly).
const String bidiOpen = '\u2067'; // RIGHT-TO-LEFT ISOLATE
const String bidiClose = '\u2069'; // POP DIRECTIONAL ISOLATE
final RegExp _rtlLetters = RegExp('[؀-ۿݐ-ݿ]');
final RegExp _bidiMarks = RegExp('[\u2066-\u2069]');

/// Wraps right-to-left text in isolate marks (not fragments that start or end
/// with a space: those are parts of a two-colour heading, see [bidiStart]).
String _isolate(String key, String text) {
  if (AppLanguage.lang == AppLang.en || !_rtlLetters.hasMatch(text)) return text;
  if (key != key.trim()) return text;
  return '$bidiOpen$text$bidiClose';
}

extension Tr on String {
  /// This English text in the app's current language.
  String get tr => _isolate(this, AppLanguage.translate(this));

  /// The translation without direction marks (for text sent to the server).
  String get trRaw => AppLanguage.translate(this);

  /// Like [tr], then fills `{name}` placeholders, e.g.
  /// `'Specialists in {city}'.trf({'city': city})`.
  String trf(Map<String, Object?> values) {
    var out = AppLanguage.translate(this);
    values.forEach((k, v) => out = out.replaceAll('{$k}', '${v ?? ''}'));
    return _isolate(this, out);
  }

  /// This text without any direction marks.
  String get withoutBidiMarks => replaceAll(_bidiMarks, '');
}

/// For a heading built from several coloured pieces: put [bidiStart] before
/// the first piece and [bidiEnd] after the last (and use [Tr.trRaw] for the
/// pieces) so the whole heading reads right to left in Urdu / Sindhi.
String get bidiStart => AppLanguage.lang == AppLang.en ? '' : bidiOpen;
String get bidiEnd => AppLanguage.lang == AppLang.en ? '' : bidiClose;
