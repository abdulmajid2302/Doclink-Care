import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../shared/widgets/verification_code_dialog.dart';
import 'session.dart';
import '../l10n/app_lang.dart';

/// Shows the "new device" step: the user enters the 6-digit code from their
/// email and the sign-in finishes. Returns true once signed in.
Future<bool> confirmNewDevice(BuildContext context, WidgetRef ref, DeviceChallenge challenge) {
  final session = ref.read(sessionProvider.notifier);
  return VerificationCodeDialog.show(
    context,
    title: 'Confirm it is you'.tr,
    message: '${challenge.message}\n\nThis keeps your account safe if someone else knows your password. '
        'You will only be asked once on this device.',
    confirmLabel: 'Sign in'.tr,
    onSubmit: (code) => session.verifyDevice(challenge, code),
    onResend: () => session.resendDeviceCode(challenge),
  );
}
