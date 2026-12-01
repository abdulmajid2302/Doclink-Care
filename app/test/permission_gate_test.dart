import 'package:app/core/permissions/permission_gate.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

const _channel = MethodChannel('flutter.baseflow.com/permissions/methods');

/// Fakes the permission plugin: [status] is returned for checks, [granted]
/// decides what the system prompt answers.
void _fakePlugin({required int status, required bool granted, List<String>? calls}) {
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(_channel, (call) async {
    calls?.add(call.method);
    switch (call.method) {
      case 'checkPermissionStatus':
        return status;
      case 'requestPermissions':
        final ids = (call.arguments as List).cast<int>();
        return {for (final id in ids) id: granted ? 1 : 0};
      case 'openAppSettings':
        return true;
    }
    return null;
  });
}

Future<bool?> _run(WidgetTester tester, AppPermission kind, {required String tap}) async {
  bool? result;
  await tester.pumpWidget(MaterialApp(
    home: Scaffold(
      body: Builder(
        builder: (context) => ElevatedButton(
          onPressed: () async => result = await PermissionGate.ensure(context, kind),
          child: const Text('go'),
        ),
      ),
    ),
  ));
  await tester.tap(find.text('go'));
  await tester.pumpAndSettle();
  expect(find.byKey(Key('permission-sheet-${kind.name}')), findsOneWidget);
  await tester.tap(find.byKey(Key(tap)));
  await tester.pumpAndSettle();
  return result;
}

void main() {
  tearDown(() => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(_channel, null));

  testWidgets('explains first, then asks the system; Allow grants', (tester) async {
    final calls = <String>[];
    _fakePlugin(status: 0, granted: true, calls: calls);
    final ok = await _run(tester, AppPermission.microphone, tap: 'permission-allow');
    expect(find.text('Speak instead of typing'), findsNothing);
    expect(ok, isTrue);
    expect(calls, contains('requestPermissions'));
  });

  testWidgets('"Not now" never shows the system prompt', (tester) async {
    final calls = <String>[];
    _fakePlugin(status: 0, granted: true, calls: calls);
    final ok = await _run(tester, AppPermission.camera, tap: 'permission-not-now');
    expect(ok, isFalse);
    expect(calls, isNot(contains('requestPermissions')));
  });

  testWidgets('turned off for good: offers Settings instead', (tester) async {
    final calls = <String>[];
    _fakePlugin(status: 4, granted: false, calls: calls);
    final ok = await _run(tester, AppPermission.location, tap: 'permission-allow');
    expect(ok, isFalse);
    expect(calls, contains('openAppSettings'));
  });

  testWidgets('already allowed: no sheet at all', (tester) async {
    _fakePlugin(status: 1, granted: true);
    bool? result;
    await tester.pumpWidget(MaterialApp(
      home: Builder(
        builder: (context) => ElevatedButton(
          onPressed: () async => result = await PermissionGate.ensure(context, AppPermission.microphone),
          child: const Text('go'),
        ),
      ),
    ));
    await tester.tap(find.text('go'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('permission-sheet-microphone')), findsNothing);
    expect(result, isTrue);
  });
}
