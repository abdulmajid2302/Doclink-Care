import '../../../core/l10n/app_lang.dart';
import 'common_diseases.dart';

/// A disease's texts in the app's current language (English, Urdu, Sindhi).
extension CommonDiseaseL10n on CommonDisease {
  DiseaseText? get _text => switch (AppLanguage.lang) {
        AppLang.ur => ur,
        AppLang.sd => sd,
        AppLang.en => null,
      };

  String get localName => _text?.name ?? name;
  String get localSystem => _text?.system ?? system;
  List<String> get localSymptoms => _text?.symptoms ?? symptoms;
  String get localSeeDoctor => _text?.seeDoctor ?? seeDoctor;

  /// The small second line under the name: the Urdu name for English
  /// readers, the English name for Urdu / Sindhi readers.
  String get subName => AppLanguage.lang == AppLang.en ? urdu : name;

  /// True when [query] matches this disease in any of the three languages.
  bool matches(String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return true;
    final all = [name, urdu, specialty, ...symptoms, ur.name, sd.name, ...ur.symptoms, ...sd.symptoms];
    return all.any((s) => s.toLowerCase().contains(q));
  }
}
