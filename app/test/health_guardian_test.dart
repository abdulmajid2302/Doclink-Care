import 'package:app/core/l10n/app_lang.dart';
import 'package:app/shared/widgets/health_guardian.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// Doc — the Health Passport's guide character — and the words he says.
void main() {
  tearDown(() => AppLanguage.current.value = AppLang.en);

  Widget host(Widget child) => MaterialApp(
        home: Scaffold(body: Center(child: child)),
      );

  testWidgets('Doc paints in all four moods without an exception',
      (tester) async {
    for (final mood in GuardianMood.values) {
      await tester.pumpWidget(
        host(HealthGuardian(mood: mood, size: 76)),
      );
      // Let the idle bob run for a few frames.
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump(const Duration(milliseconds: 400));

      expect(find.byType(HealthGuardian), findsOneWidget, reason: '$mood');
      expect(tester.takeException(), isNull, reason: '$mood');
    }
  });

  testWidgets('Doc stands still when the bob is turned off', (tester) async {
    await tester.pumpWidget(
      host(const HealthGuardian(
        mood: GuardianMood.heart,
        size: 76,
        animate: false,
      )),
    );
    expect(find.byType(HealthGuardian), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  test('the guide speaks all three languages', () {
    const lines = [
      'Your health card — your doctor reads it at every visit.',
      "Let's fill in your basics — it takes about a minute.",
      "Add a report and I'll keep it organized for you.",
      'You decide who sees your records — approve or revoke any time.',
      'Every time a doctor opens your passport, I write it down here.',
      'Your passport is complete — nice work!',
      "Hi, I'm Doc — your passport guide",
    ];

    for (final line in lines) {
      // English is the key itself, so only Urdu and Sindhi can differ.
      for (final lang in [AppLang.ur, AppLang.sd]) {
        AppLanguage.current.value = lang;
        expect(line.trRaw, isNot(line),
            reason: '$lang has no translation for "$line"');
      }
    }
  });
}
