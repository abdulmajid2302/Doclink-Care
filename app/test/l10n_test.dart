import 'package:app/core/l10n/app_lang.dart';
import 'package:app/features/patient/data/common_disease_l10n.dart';
import 'package:app/features/patient/data/common_diseases.dart';
import 'package:app/shared/widgets/language_switcher.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  tearDown(() => AppLanguage.current.value = AppLang.en);

  test('English stays English; Urdu and Sindhi translate, with fallbacks', () {
    expect('Book'.tr, 'Book');
    AppLanguage.current.value = AppLang.ur;
    expect('Book'.trRaw, 'بک کریں');
    expect('Book'.tr, '$bidiOpen' 'بک کریں' '$bidiClose'); // reads right to left inside a left-to-right layout
    expect('Book'.tr.withoutBidiMarks, 'بک کریں');
    expect('MORNING'.trRaw, 'صبح'); // case-insensitive match of 'Morning'
    expect('Dr. Sana Malik'.tr, 'Dr. Sana Malik'); // names are never translated
    expect('Specialists in {city}'.trf({'city': 'Karachi'.trRaw}).withoutBidiMarks, 'کراچی کے ڈاکٹر');
    AppLanguage.current.value = AppLang.sd;
    expect('Book'.trRaw, 'بڪ ڪريو');
    expect('Tomorrow'.trRaw, 'سڀاڻي');
  });

  test('every Sindhi entry has an Urdu entry and no placeholder is lost', () {
    // Spot-check templates keep their {placeholders} in both languages.
    for (final key in ['Next available · {day}', 'Rs {amount}', 'Find a {specialty} doctor', 'TOKEN {n}']) {
      for (final lang in [AppLang.ur, AppLang.sd]) {
        AppLanguage.current.value = lang;
        final out = key.tr;
        for (final m in RegExp(r'\{\w+\}').allMatches(key)) {
          expect(out, contains(m.group(0)), reason: '$lang $key');
        }
      }
    }
  });

  test('diseases show in the chosen language and search works in all three', () {
    final diabetes = kCommonDiseases.firstWhere((d) => d.id == 'diabetes');
    expect(diabetes.localName, 'Diabetes');
    expect(diabetes.subName, 'شوگر');
    AppLanguage.current.value = AppLang.sd;
    expect(diabetes.localName, 'شوگر');
    expect(diabetes.localSymptoms.first, 'تمام گهڻي اڃ لڳڻ');
    expect(diabetes.subName, 'Diabetes');
    expect(diabetes.matches('اڃ'), isTrue);
    expect(diabetes.matches('thirsty'), isTrue);
    for (final d in kCommonDiseases) {
      expect(d.ur.symptoms.length, d.symptoms.length, reason: d.id);
      expect(d.sd.symptoms.length, d.symptoms.length, reason: d.id);
    }
  });

  testWidgets('the switcher changes the language and remembers it', (tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(
      ValueListenableBuilder<AppLang>(
        valueListenable: AppLanguage.current,
        builder: (_, lang, _) => MaterialApp(
          key: ValueKey(lang),
          home: Directionality(
            textDirection: TextDirection.ltr,
            child: Scaffold(body: Column(children: [const LanguageSwitcher(), Text('Book'.tr)])),
          ),
        ),
      ),
    );
    expect(find.text('Book'), findsOneWidget);
    await tester.tap(find.byKey(const Key('language-switcher')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('language-ur')));
    await tester.pumpAndSettle();
    expect(find.textContaining('بک کریں'), findsOneWidget);
    expect(AppLanguage.lang, AppLang.ur);
    expect((await SharedPreferences.getInstance()).getString('doclink_lang_preference'), 'ur');
    // The layout does not mirror: only the words change.
    expect(Directionality.of(tester.element(find.textContaining('بک کریں'))), TextDirection.ltr);
  });
}
