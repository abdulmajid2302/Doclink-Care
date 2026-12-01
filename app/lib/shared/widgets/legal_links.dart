import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/config/env.dart';
import '../../core/constants/app_colors.dart';
import '../../core/l10n/app_lang.dart';

/// The legal pages live on the website; the app opens them in the browser.
class LegalLinks {
  LegalLinks._();

  static Uri get privacy => Uri.parse('${Env.webOrigin}/privacy-policy');
  static Uri get terms => Uri.parse('${Env.webOrigin}/terms-of-service');
  static Uri get help => Uri.parse('${Env.webOrigin}/help-center');
  static final Uri emergency = Uri.parse('tel:1122');

  static Future<void> open(Uri uri) async {
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      // Nothing to open the link with; the text stays readable.
    }
  }
}

/// "By continuing you agree to the Terms of Service and Privacy Policy."
/// with both names tappable. Shown wherever an account is created or used.
class LegalAgreementText extends StatefulWidget {
  const LegalAgreementText({super.key, this.fontSize = 11.5, this.textAlign = TextAlign.center});

  final double fontSize;
  final TextAlign textAlign;

  @override
  State<LegalAgreementText> createState() => _LegalAgreementTextState();
}

class _LegalAgreementTextState extends State<LegalAgreementText> {
  late final TapGestureRecognizer _terms = TapGestureRecognizer()..onTap = () => LegalLinks.open(LegalLinks.terms);
  late final TapGestureRecognizer _privacy = TapGestureRecognizer()..onTap = () => LegalLinks.open(LegalLinks.privacy);

  @override
  void dispose() {
    _terms.dispose();
    _privacy.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const link = TextStyle(color: Color(0xFF0369A1), fontWeight: FontWeight.w800);
    return Text.rich(
      key: const Key('legal-agreement'),
      TextSpan(
        style: TextStyle(fontSize: widget.fontSize, height: 1.5, color: AppColors.slate500),
        children: [
          TextSpan(text: '$bidiStart${'By continuing you agree to our'.trRaw} '),
          TextSpan(text: 'Terms of Service'.trRaw, style: link, recognizer: _terms),
          TextSpan(text: ' ${'and'.trRaw} '),
          TextSpan(text: 'Privacy Policy'.trRaw, style: link, recognizer: _privacy),
          // Urdu and Sindhi put the verb last: "... سے اتفاق کرتے ہیں".
          TextSpan(
            text: switch (AppLanguage.lang) {
              AppLang.ur => ' سے اتفاق کرتے ہیں۔$bidiEnd',
              AppLang.sd => ' سان متفق ٿيو ٿا.$bidiEnd',
              _ => '.$bidiEnd',
            },
          ),
        ],
      ),
      textAlign: widget.textAlign,
    );
  }
}

/// The closing block of the home screen: what DocLink is, the medical
/// disclaimer, the emergency number and the legal pages.
class AppFooter extends StatelessWidget {
  const AppFooter({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    Widget link(String label, Uri uri, {Key? key}) => InkWell(
          key: key,
          borderRadius: BorderRadius.circular(8),
          onTap: () => LegalLinks.open(uri),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
            child: Text(label.tr,
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: Color(0xFF0369A1))),
          ),
        );
    Widget point(IconData icon, String text) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(icon, size: 16, color: const Color(0xFF0369A1)),
            const SizedBox(width: 10),
            Expanded(
              child: Text(text.tr,
                  style: TextStyle(fontSize: 13, height: 1.4, color: isDark ? AppColors.slate300 : AppColors.slate600)),
            ),
          ]),
        );

    return Container(
      key: const Key('app-footer'),
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 12),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Why patients trust DocLink'.tr,
            style: TextStyle(
                fontSize: 15, fontWeight: FontWeight.w900, color: isDark ? AppColors.slate100 : AppColors.slate900)),
        const SizedBox(height: 12),
        point(LucideIcons.badgeCheck, 'Every doctor is checked against their PMDC registration before they appear here.'),
        point(LucideIcons.lock, 'Your health details are private. Doctors see them only when you book or chat.'),
        point(LucideIcons.bot, 'The AI helper gives general guidance. It is not a doctor and does not replace one.'),
        const SizedBox(height: 2),
        Material(
          color: const Color(0xFFFEF2F2),
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            key: const Key('footer-emergency'),
            borderRadius: BorderRadius.circular(14),
            onTap: () => LegalLinks.open(LegalLinks.emergency),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(children: [
                const Icon(LucideIcons.phoneCall, size: 18, color: Color(0xFFB91C1C)),
                const SizedBox(width: 10),
                Expanded(
                  child: Text('In an emergency, do not wait for the app. Call 1122 now.'.tr,
                      style: const TextStyle(
                          fontSize: 13, fontWeight: FontWeight.w800, height: 1.35, color: Color(0xFF991B1B))),
                ),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Wrap(alignment: WrapAlignment.center, children: [
          link('Privacy Policy', LegalLinks.privacy, key: const Key('footer-privacy')),
          link('Terms of Service', LegalLinks.terms, key: const Key('footer-terms')),
          link('Help Center', LegalLinks.help, key: const Key('footer-help')),
        ]),
        Center(
          child: Text('© ${DateTime.now().year} DocLink',
              style: const TextStyle(fontSize: 11.5, color: AppColors.slate400)),
        ),
      ]),
    );
  }
}
