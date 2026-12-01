import 'package:app/features/patient/data/common_diseases.dart';
import 'package:app/features/patient/widgets/common_diseases_section.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('there are at least 30 common diseases, each with an image and a specialist', () {
    expect(kCommonDiseases.length, greaterThanOrEqualTo(30));
    expect(kCommonDiseases.map((d) => d.id).toSet().length, kCommonDiseases.length);
    for (final d in kCommonDiseases) {
      expect(d.imageAsset, startsWith('assets/images/disease_'));
      expect(d.specialty, isNotEmpty);
      expect(d.symptoms, isNotEmpty);
    }
  });

  testWidgets('tapping a disease explains it and finds the right doctors', (tester) async {
    tester.view.physicalSize = const Size(420, 1600);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    CommonDisease? picked;
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(body: SingleChildScrollView(child: CommonDiseasesSection(onFindDoctors: (d) => picked = d))),
    ));
    await tester.pump();

    expect(find.text('Diabetes'), findsOneWidget);
    expect(find.text('See all ${kCommonDiseases.length}'), findsOneWidget);

    await tester.tap(find.byKey(const Key('disease-diabetes')));
    await tester.pumpAndSettle();
    expect(find.text('Common signs'), findsOneWidget);
    expect(find.text('When to see a doctor'), findsOneWidget);

    await tester.ensureVisible(find.byKey(const Key('disease-find-doctors')));
    await tester.tap(find.byKey(const Key('disease-find-doctors')));
    await tester.pumpAndSettle();
    expect(picked?.id, 'diabetes');
    expect(picked?.specialty, 'Endocrinology');
  });

  testWidgets('see all lists every disease with search', (tester) async {
    tester.view.physicalSize = const Size(420, 1600);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(MaterialApp(home: AllDiseasesScreen(onFindDoctors: (_) {})));
    await tester.pump();
    await tester.enterText(find.byKey(const Key('diseases-search')), 'cough');
    await tester.pump();
    expect(find.text('Tuberculosis (TB)'), findsOneWidget);
    expect(find.text('Acne'), findsNothing);
  });
}
