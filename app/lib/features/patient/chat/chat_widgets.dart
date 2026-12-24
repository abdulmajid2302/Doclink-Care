import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/config/env.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/chat_models.dart';
import '../models/doctor_model.dart';
import '../../../core/l10n/app_lang.dart';

/// Shared look for the chat pages (matches the web's slate/brand palette).
class ChatPalette {
  static const brandGreen = Color(0xFF7ED957);
  static const brandBlue = Color(0xFF38B6FF);
  static const ink = Color(0xFF0F172A); // slate-900
  static const body = Color(0xFF475569); // slate-600
  static const muted = Color(0xFF94A3B8); // slate-400
  static const line = Color(0xFFF1F5F9); // slate-100
  static const page = Color(0xFFF8FAFC); // slate-50
  static const danger = Color(0xFFEF4444);
}

/// The doctor's photo for a chat card, falling back to an icon.
class ChatDoctorAvatar extends StatelessWidget {
  const ChatDoctorAvatar({super.key, required this.doctor, this.size = 44});

  final ChatDoctor? doctor;
  final double size;

  @override
  Widget build(BuildContext context) {
    final d = doctor;
    final model = DoctorModel.fromJson({
      '_id': d?.id ?? '',
      'name': d?.name ?? '',
      'specialization': d?.specialization ?? '',
      'profileImage': d?.profileImage ?? '',
      'city': d?.city ?? '',
    });
    return ClipRRect(
      borderRadius: BorderRadius.circular(size * 0.32),
      child: SizedBox(
        width: size,
        height: size,
        child: DoctorPhoto(
          doctor: model,
          width: (size * 3).round(),
          placeholderIconSize: size * 0.45,
          placeholderBackground: const Color(0xFFF1F5F9),
        ),
      ),
    );
  }
}

/// White header bar with a back arrow, a title and a small green caption.
class ChatPageHeader extends StatelessWidget implements PreferredSizeWidget {
  const ChatPageHeader({
    super.key,
    required this.title,
    required this.caption,
    this.captionIcon = LucideIcons.shieldCheck,
    this.onBack,
    this.leading,
    this.actions = const [],
  });

  final String title;
  final String caption;
  final IconData captionIcon;
  final VoidCallback? onBack;
  final Widget? leading;
  final List<Widget> actions;

  @override
  Size get preferredSize => const Size.fromHeight(64);

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: ChatPalette.line)),
          ),
          child: Row(
            children: [
              IconButton(
                tooltip: 'Back'.tr,
                icon: const Icon(LucideIcons.arrowLeft, size: 20, color: ChatPalette.body),
                onPressed: onBack ?? () => Navigator.of(context).maybePop(),
              ),
              if (leading != null) ...[leading!, const SizedBox(width: 10)],
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        color: ChatPalette.ink,
                        letterSpacing: -0.3,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(captionIcon, size: 11, color: ChatPalette.brandGreen),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            caption.tr.toUpperCase(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.2,
                              color: ChatPalette.brandGreen,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              ...actions,
            ],
          ),
        ),
      ),
    );
  }
}

/// Centered message with an optional action (empty, error, guest states).
class ChatNotice extends StatelessWidget {
  const ChatNotice({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: ChatPalette.line,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Icon(icon, size: 28, color: ChatPalette.muted),
            ),
            const SizedBox(height: 16),
            Text(
              title.tr,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: ChatPalette.ink),
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: ChatPalette.body, height: 1.4),
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 18),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: ChatPalette.ink,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 14),
                ),
                onPressed: onAction,
                child: Text(
                  actionLabel!,
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Shown on a chat page when nobody is signed in as a patient.
class ChatSignInRequired extends ConsumerWidget {
  const ChatSignInRequired({super.key, required this.what});

  final String what;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ChatNotice(
      icon: LucideIcons.lock,
      title: 'Sign in required'.tr,
      message: 'Please sign in as a patient to {what}.'.trf({'what': what.tr}),
      actionLabel: 'Sign in'.tr,
      onAction: () => context.go('/patient/login'),
    );
  }
}

/// True when the current session is a signed-in patient.
bool isPatientSession(WidgetRef ref) {
  final s = ref.watch(sessionProvider);
  return s.isSignedIn && s.role == UserRole.patient;
}

/// Absolute URL for an uploaded chat image.
String chatImageUrl(String path) {
  if (path.startsWith('http')) return path;
  final clean = path.replaceAll(r'\', '/').replaceFirst(RegExp(r'^/+'), '');
  return '${Env.serverOrigin}/$clean';
}

/// A doctor's structured reply in a chat: diagnosis, medications, advice,
/// follow-up (fields as the backend stores them).
class MedicalReplyCard extends StatelessWidget {
  const MedicalReplyCard({super.key, required this.reply, this.onDownload});

  final Map<String, dynamic> reply;

  /// When set, offers the web's "Download PDF" action for this reply.
  final VoidCallback? onDownload;

  @override
  Widget build(BuildContext context) {
    String s(Object? v) => (v ?? '').toString().trim();
    final meds = reply['medications'] is List ? (reply['medications'] as List).whereType<Map>().toList() : <Map>[];
    final rows = <(String, String)>[
      if (s(reply['diagnosis']).isNotEmpty) ('Diagnosis', s(reply['diagnosis'])),
      if (meds.isNotEmpty)
        (
          'Medications',
          meds
              .map((m) => [s(m['name']), s(m['dosage']), s(m['timing']), s(m['duration']), s(m['notes'])]
                  .where((p) => p.isNotEmpty)
                  .join(' · '))
              .where((line) => line.isNotEmpty)
              .map((line) => '• $line')
              .join('\n'),
        ),
      if (s(reply['advice']).isNotEmpty) ('Advice', s(reply['advice'])),
      if (s(reply['followUp']).isNotEmpty) ('Follow-up', s(reply['followUp'])),
    ];
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFF0FDF4),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFBBF7D0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(LucideIcons.clipboardPlus, size: 13, color: Color(0xFF15803D)),
              SizedBox(width: 5),
              Text('MEDICAL REPLY'.tr,
                  style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF15803D))),
            ],
          ),
          for (final (label, value) in rows) ...[
            const SizedBox(height: 6),
            Text(label.tr, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: ChatPalette.body)),
            Text(value, style: const TextStyle(fontSize: 13, color: ChatPalette.ink, height: 1.35)),
          ],
          if (onDownload != null) ...[
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: onDownload,
              style: OutlinedButton.styleFrom(
                foregroundColor: const Color(0xFF15803D),
                side: const BorderSide(color: Color(0xFFBBF7D0)),
                backgroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                visualDensity: VisualDensity.compact,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
              ),
              icon: const Icon(LucideIcons.fileText, size: 13),
              label: Text(
                'Download PDF'.tr,
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// WhatsApp-style status for a message I sent.
enum TickState { sending, waiting, failed, sent, delivered, read }

class MessageTicks extends StatelessWidget {
  const MessageTicks({super.key, required this.state, this.onDark = true});

  final TickState state;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final base = onDark ? Colors.white60 : ChatPalette.muted;
    final (IconData icon, Color color, String label) = switch (state) {
      TickState.sending => (LucideIcons.clock, base, 'Sending'),
      TickState.waiting => (LucideIcons.clock, base, 'Waiting for connection'),
      TickState.failed => (LucideIcons.circleAlert, ChatPalette.danger, 'Not sent'),
      TickState.sent => (LucideIcons.check, base, 'Sent'),
      TickState.delivered => (LucideIcons.checkCheck, base, 'Delivered'),
      TickState.read => (LucideIcons.checkCheck, const Color(0xFF53BDEB), 'Read'),
    };
    return Semantics(label: label, child: Icon(icon, size: 13, color: color));
  }
}

/// Tick state for a message that reached the server.
TickState serverTick(ChatMessage m, String myRole) {
  if (m.readByOther(myRole)) return TickState.read;
  if (m.deliveredAt != null) return TickState.delivered;
  return TickState.sent;
}
