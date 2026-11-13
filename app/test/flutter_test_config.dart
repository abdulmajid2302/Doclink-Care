import 'dart:async';
import 'dart:io';

import 'package:app/core/l10n/app_lang.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

/// Normal runs: nothing changes.
///
/// Translation audit (`L10N_AUDIT=ur flutter test`): every test runs with the
/// app in that language and every on-screen text that still contains English
/// letters is written to `build/l10n_audit/<pid>.txt`. Assertions written for
/// English will fail in this mode; only the report matters.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  final audit = Platform.environment['L10N_AUDIT'];
  if (audit == null || audit.isEmpty) return testMain();

  final lang = AppLang.values.firstWhere((l) => l.name == audit, orElse: () => AppLang.ur);
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  final found = <String>{};
  final out = File('build/l10n_audit/$pid.txt')..createSync(recursive: true);

  setUp(() => AppLanguage.current.value = lang);
  binding.addPersistentFrameCallback((_) {
    final root = binding.rootElement;
    if (root == null) return;
    void visit(Element e) {
      final w = e.widget;
      String? text;
      if (w is Text) text = w.data ?? w.textSpan?.toPlainText();
      if (w is RichText) text = w.text.toPlainText();
      if (w is EditableText && w.controller.text.isEmpty) text = null;
      if (text != null && RegExp('[A-Za-z]{3,}').hasMatch(text) && found.add(text)) {
        out.writeAsStringSync('$text\n', mode: FileMode.append);
      }
      e.visitChildren(visit);
    }

    root.visitChildren(visit);
  });
  await testMain();
}
