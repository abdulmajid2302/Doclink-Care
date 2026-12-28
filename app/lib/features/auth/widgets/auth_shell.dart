import 'package:flutter/material.dart';
import 'package:app/shared/icons/lucide_icons.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../shared/widgets/language_switcher.dart';

/// Colours the web's auth pages use (Tailwind gray/blue scale).
class AuthColors {
  AuthColors._();
  static const Color page = Color(0xFFF8FAFC);
  static const Color ink = Color(0xFF0F172A);
  static const Color gray100 = Color(0xFFF3F4F6);
  static const Color gray400 = Color(0xFF9CA3AF);
  static const Color gray500 = Color(0xFF6B7280);
  static const Color gray700 = Color(0xFF374151);
  static const Color blue500 = Color(0xFF3B82F6);
  static const Color blue600 = Color(0xFF2563EB);
  static const Color brandBlue = Color(0xFF38B6FF);
  static const Color brandGreen = Color(0xFF7ED957);
  static const Color red500 = Color(0xFFEF4444);
}

/// The page frame shared by the web's sign-in and sign-up pages: a soft
/// `#f8fafc` background with two blurred colour blobs, and a centred frosted
/// card (`bg-white/80 p-8 rounded-[2.5rem]`) with the logo, a title and a
/// small uppercase subtitle.
///
/// Unlike the patient dashboard, these pages render in Inter on the web (they
/// are outside the `font-sans` wrapper), so the shell applies Inter.
class AuthShell extends StatelessWidget {
  const AuthShell({
    super.key,
    required this.title,
    required this.subtitle,
    required this.children,
    this.maxWidth = 450,
    this.secondBlob = const Color(0xFFF3E8FF), // purple-100
    this.headerGap = 34,
  });

  /// The heading, e.g. "Patient Login" with coloured spans.
  final InlineSpan title;
  final String subtitle;
  final List<Widget> children;
  final double maxWidth;
  final Color secondBlob;

  /// Space under the header (`mb-10` on login, `mb-8` on signup).
  final double headerGap;

  @override
  Widget build(BuildContext context) {
    final base = Theme.of(context);
    final theme = base.copyWith(
      textTheme: base.textTheme.apply(fontFamily: 'Inter'),
      primaryTextTheme: base.primaryTextTheme.apply(fontFamily: 'Inter'),
    );

    return Theme(
      data: theme,
      child: DefaultTextStyle.merge(
        style: const TextStyle(fontFamily: 'Inter'),
        child: Scaffold(
          backgroundColor: AuthColors.page,
          body: Stack(children: [
            Stack(
            children: [
              // `top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 blur-[100px] opacity-50`
              const _Blob(alignment: Alignment(-1.2, -1.2), color: Color(0xFFDBEAFE)),
              _Blob(alignment: const Alignment(1.2, 1.2), color: secondBlob),
              SafeArea(
                child: Center(
                  child: SingleChildScrollView(
                    // `p-4`; keeps the focused field above the keyboard
                    padding: const EdgeInsets.all(13.6),
                    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: maxWidth),
                      child: Container(
                        width: double.infinity,
                        padding: EdgeInsets.all(MediaQuery.sizeOf(context).width < 380 ? 20.0 : 27.2), // p-8
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.8),
                          borderRadius: BorderRadius.circular(34), // rounded-[2.5rem]
                          border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                          boxShadow: const [
                            BoxShadow(
                              color: Color(0x0D000000), // rgba(0,0,0,0.05)
                              blurRadius: 50,
                              offset: Offset(0, 20),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // Logo — `w-20 h-20 rounded-3xl bg-white shadow-lg mb-6`
                            Center(
                              child: Container(
                                width: 68,
                                height: 68,
                                margin: const EdgeInsets.only(bottom: 20.4),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(20.4),
                                  boxShadow: const [
                                    BoxShadow(
                                      color: Color(0x1A000000),
                                      blurRadius: 15,
                                      offset: Offset(0, 10),
                                      spreadRadius: -3,
                                    ),
                                    BoxShadow(
                                      color: Color(0x1A000000),
                                      blurRadius: 6,
                                      offset: Offset(0, 4),
                                      spreadRadius: -4,
                                    ),
                                  ],
                                ),
                                clipBehavior: Clip.antiAlias,
                                child: Padding(
                                  padding: const EdgeInsets.all(8.0),
                                  child: Image.asset(
                                    'assets/images/favicon.png',
                                    fit: BoxFit.contain,
                                    filterQuality: FilterQuality.high,
                                  ),
                                ),
                              ),
                            ),
                            // `text-3xl font-black tracking-tight mb-2`
                            Text.rich(
                              title,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontFamily: 'Inter',
                                fontSize: 25.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: -0.6375,
                                height: 1.2,
                                color: AuthColors.ink,
                              ),
                            ),
                            const SizedBox(height: 6.8),
                            // `text-[10px] font-bold uppercase tracking-widest text-gray-400`
                            Text(
                              subtitle.toUpperCase(),
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontFamily: 'Inter',
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1.0,
                                color: AuthColors.gray400,
                              ),
                            ),
                            SizedBox(height: headerGap),
                            ...children,
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
            // Language switcher (English / اردو / سنڌي), always on top.
            const SafeArea(child: Align(alignment: AlignmentDirectional.topEnd, child: Padding(padding: EdgeInsets.all(12), child: LanguageSwitcher()))),
          ]),
        ),
      ),
    );
  }
}

class _Blob extends StatelessWidget {
  const _Blob({required this.alignment, required this.color});

  final Alignment alignment;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    return IgnorePointer(
      child: Align(
        alignment: alignment,
        child: Container(
          width: size.width * 0.9,
          height: size.height * 0.5,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: RadialGradient(colors: [color.withValues(alpha: 0.5), color.withValues(alpha: 0)]),
          ),
        ),
      ),
    );
  }
}

/// A labelled input in the web's auth style: a leading icon inside a
/// `bg-gray-50/50 border-gray-100` field that turns blue when focused.
///
/// [compact] is the signup variant (`py-3 rounded-xl`, uppercase bold label,
/// 16px icon); the default is the login variant (`py-4 rounded-2xl`,
/// semibold label, 20px icon).
class AuthField extends StatelessWidget {
  const AuthField({
    super.key,
    required this.label,
    required this.controller,
    required this.icon,
    this.hint,
    this.compact = false,
    this.obscure = false,
    this.onToggleObscure,
    this.keyboardType,
    this.textInputAction,
    this.maxLength,
    this.errorText,
    this.labelTrailing,
    this.onChanged,
    this.onSubmitted,
    this.autofillHints,
    this.enabled = true,
  });

  final String label;
  final TextEditingController controller;
  final IconData icon;
  final String? hint;
  final bool compact;
  final bool obscure;

  /// When set, shows the eye button that reveals the password.
  final VoidCallback? onToggleObscure;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final int? maxLength;

  /// Inline error under the field (`text-[11px] text-red-500 font-bold`).
  final String? errorText;

  /// e.g. the "Forgot?" link on the right of the label.
  final Widget? labelTrailing;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final Iterable<String>? autofillHints;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(compact ? 10.2 : 13.6);
    final iconSize = compact ? 13.6 : 17.0;
    final hasError = errorText != null;

    OutlineInputBorder border(Color color, [double width = 1]) => OutlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: color, width: width),
    );

    final labelText = Text(
      compact ? label.toUpperCase() : label,
      style: TextStyle(
        fontFamily: 'Inter',
        fontSize: compact ? 10.2 : 11.9,
        fontWeight: compact ? FontWeight.w700 : FontWeight.w600,
        letterSpacing: compact ? 0.51 : 0,
        color: AuthColors.gray700,
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 3.4),
          child: labelTrailing == null
              ? labelText
              : Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [labelText, labelTrailing!]),
        ),
        SizedBox(height: compact ? 5.1 : 6.8), // space-y-1.5 / space-y-2
        TextField(
          controller: controller,
          enabled: enabled,
          obscureText: obscure,
          keyboardType: keyboardType,
          textInputAction: textInputAction,
          maxLength: maxLength,
          onChanged: onChanged,
          onSubmitted: onSubmitted,
          autofillHints: autofillHints,
          cursorColor: AuthColors.blue500,
          style: TextStyle(
            fontFamily: 'Inter',
            fontSize: 13.6,
            fontWeight: compact ? FontWeight.w500 : FontWeight.w400,
            color: compact ? AuthColors.ink : AuthColors.gray700,
          ),
          decoration: InputDecoration(
            isDense: true,
            counterText: '',
            hintText: hint,
            hintStyle: TextStyle(
              fontFamily: 'Inter',
              fontSize: 13.6,
              fontWeight: compact ? FontWeight.w500 : FontWeight.w400,
              color: AuthColors.gray400,
            ),
            filled: true,
            fillColor: const Color(0x80F9FAFB), // gray-50/50
            // `pl-12 pr-4 py-4` (login) / `pl-10 pr-4 py-3` (signup)
            contentPadding: EdgeInsets.fromLTRB(0, compact ? 10.2 : 13.6, 13.6, compact ? 10.2 : 13.6),
            prefixIcon: Padding(
              padding: EdgeInsets.only(left: 13.6, right: compact ? 6.8 : 10.2),
              child: Icon(icon, size: iconSize, color: AuthColors.gray400),
            ),
            prefixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
            suffixIcon: onToggleObscure == null
                ? null
                : IconButton(
                    onPressed: onToggleObscure,
                    splashRadius: 18,
                    padding: const EdgeInsets.only(right: 13.6),
                    constraints: const BoxConstraints(),
                    tooltip: obscure ? 'Show password' : 'Hide password',
                    icon: Icon(
                      obscure ? LucideIcons.eye : LucideIcons.eyeOff,
                      size: iconSize,
                      color: AuthColors.gray400,
                    ),
                  ),
            suffixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
            border: border(AuthColors.gray100),
            enabledBorder: border(hasError ? AuthColors.red500 : AuthColors.gray100),
            disabledBorder: border(AuthColors.gray100),
            // `focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10`
            focusedBorder: border(hasError ? AuthColors.red500 : AuthColors.blue500, 1.5),
          ),
        ),
        if (hasError)
          Padding(
            padding: const EdgeInsets.only(left: 3.4, top: 6.8),
            child: Text(
              errorText!,
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: AuthColors.red500,
              ),
            ),
          ),
      ],
    );
  }
}

/// The primary auth button: `bg-[#38b6ff] font-black rounded-2xl uppercase
/// tracking-widest text-xs` with a trailing arrow and a blue glow.
class AuthSubmitButton extends StatelessWidget {
  const AuthSubmitButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.verticalPadding = 13.6, // py-4
    this.color = AuthColors.brandBlue,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final double verticalPadding;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(13.6);
    return Opacity(
      opacity: loading ? 0.7 : 1, // disabled:opacity-70
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: radius,
          boxShadow: const [
            // shadow-xl shadow-blue-500/20
            BoxShadow(color: Color(0x333B82F6), blurRadius: 25, offset: Offset(0, 20), spreadRadius: -5),
          ],
        ),
        child: Material(
          color: color,
          borderRadius: radius,
          child: InkWell(
            borderRadius: radius,
            onTap: loading ? null : onPressed,
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: verticalPadding, horizontal: 13.6),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Flexible(
                    child: Text(
                      label.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: 'Inter',
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.02,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10.2), // gap-3
                  loading
                      ? const SizedBox(
                          width: 17,
                          height: 17,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(LucideIcons.arrowRight, size: 17, color: Colors.white),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// "Don't have an account? Create Account" — `text-gray-500 font-medium` with
/// a bold blue link.
class AuthFooterLink extends StatelessWidget {
  const AuthFooterLink({
    super.key,
    required this.prompt,
    required this.linkLabel,
    required this.onTap,
    this.fontSize = 13.6,
  });

  final String prompt;
  final String linkLabel;
  final VoidCallback onTap;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          '${prompt.tr} ',
          style: TextStyle(
            fontFamily: 'Inter',
            fontSize: fontSize,
            fontWeight: FontWeight.w500,
            color: AuthColors.gray500,
          ),
        ),
        InkWell(
          onTap: onTap,
          child: Text(
            linkLabel,
            style: TextStyle(
              fontFamily: 'Inter',
              fontSize: fontSize,
              fontWeight: FontWeight.w700,
              color: AuthColors.blue600,
            ),
          ),
        ),
      ],
    );
  }
}

/// Shows a message the way the web's toasts do for auth errors.
void showAuthMessage(BuildContext context, String message, {bool error = true}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(
          message,
          style: const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w700),
        ),
        backgroundColor: error ? AuthColors.red500 : const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
      ),
    );
}
