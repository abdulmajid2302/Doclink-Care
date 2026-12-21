import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/auth/session.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/theme/app_responsive.dart';

/// Desktop persistent sidebar — the Flutter twin of the web's fixed left
/// sidebar in `frontend/src/components/patient/PatientShell.jsx`
/// (`hidden lg:flex fixed inset-y-0 w-60`).
///
/// [PatientDashboard] shows it at >= 1024 px (the web's `lg` breakpoint) in
/// place of the top navbar and the bottom tab bar, which the web hides with
/// `lg:hidden` at the same width.
///
/// Every colour, radius, label and spacing below is transcribed from the web
/// component (Tailwind arbitrary values converted at the phone root size of
/// 13.6 px; [AppResponsive] re-scales text at wider breakpoints).
class PatientSidebar extends ConsumerWidget {
  final int currentIndex;
  final void Function(int) onNavigateTab;
  final VoidCallback onOpenAIModal;
  final VoidCallback onOpenEmergency;

  const PatientSidebar({
    super.key,
    required this.currentIndex,
    required this.onNavigateTab,
    required this.onOpenAIModal,
    required this.onOpenEmergency,
  });

  // ── Web palette (PatientShell.jsx) ─────────────────────────────────────
  static const _green = Color(0xFF7ED957); // bg-[#7ed957]
  static const _greenInk = Color(0xFF123008); // active nav text
  static const _blue = Color(0xFF38B6FF); // bg-[#38b6ff]
  static const _blueInk = Color(0xFF1A8FD4); // hover/links text-[#1a8fd4]
  static const _slate500 = Color(0xFF64748B); // text-slate-500
  static const _slate400 = Color(0xFF94A3B8); // text-slate-400
  static const _slate300 = Color(0xFFCBD5E1); // text-slate-300
  static const _slate600 = Color(0xFF475569); // text-slate-600
  static const _slate800 = Color(0xFF1E293B); // text-slate-800
  static const _slate200 = Color(0xFFE2E8F0); // border-slate-200
  static const _slate100 = Color(0xFFF1F5F9); // border-slate-100
  static const _slate50 = Color(0xFFF8FAFC); // bg-slate-50
  static const _red50 = Color(0xFFFEF2F2); // bg-red-50
  static const _red100 = Color(0xFFFEE2E2); // border-red-100
  static const _red400 = Color(0xFFF87171); // text-red-400
  static const _red500 = Color(0xFFEF4444); // bg-red-500
  static const _red600 = Color(0xFFDC2626); // text-red-600
  static const _amber = Color(0xFFF59E0B); // text-amber-500
  static const _promoGreen = Color(0xFF4E9E2F); // promo title
  static const _shadowGreen = Color(0xFF22C55E); // shadow-green-500/25
  static const _shadowBlue = Color(0xFF38B6FF); // shadow-blue-500/20

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final signedIn = session.isSignedIn;

    // Web `w-60` = 15rem, authored at the phone root (15 × 13.6 = 204) and
    // scaled to the desktop root, exactly like the web's own rem scaling.
    final width = AppResponsive.scaleOf(context, 204);

    return Container(
      width: width,
      decoration: const BoxDecoration(
        color: Colors.white, // aside:bg-white (no dark variant on the web)
        border: Border(right: BorderSide(color: _slate200)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _brand(context),
          if (signedIn) _quickActions(context),
          Expanded(child: _nav(context, signedIn)),
          _footer(context, ref, signedIn),
        ],
      ),
    );
  }

  // ── Brand ──────────────────────────────────────────────────────────────
  // `flex items-center gap-2.5 px-4 pt-5 pb-4`
  Widget _brand(BuildContext context) {
    return InkWell(
      onTap: () => onNavigateTab(0),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(13.6, 20.4, 13.6, 13.6),
        child: Row(
          children: [
            // `w-9 h-9 rounded-xl object-cover shadow-sm`
            Container(
              width: 30.6,
              height: 30.6,
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(10.2),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.05),
                    blurRadius: 4,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Image.asset('assets/images/logo.png', fit: BoxFit.cover),
            ),
            const SizedBox(width: 8.5),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                // `text-xl font-black tracking-tight` — Doc green / Link blue
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: 'Doc'.tr,
                        style: const TextStyle(color: _green),
                      ),
                      TextSpan(
                        text: 'Link'.tr,
                        style: const TextStyle(color: _blue),
                      ),
                    ],
                  ),
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.425,
                    height: 1.1,
                  ),
                ),
                const SizedBox(height: 3.4), // mt-1
                // `text-[8px] font-black uppercase tracking-[0.18em] slate-400`
                Text(
                  'Patient Workspace'.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.44,
                    height: 1.2,
                    color: _slate400,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // ── Quick actions (logged-in only) ─────────────────────────────────────
  // `px-3 pb-3 space-y-2`
  Widget _quickActions(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(10.2, 0, 10.2, 10.2),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Book appointment — `bg-[#7ed957] text-white … rounded-xl
          // shadow-lg shadow-green-500/25 active:scale-95`
          Material(
            color: Colors.transparent,
            child: InkWell(
              borderRadius: BorderRadius.circular(10.2),
              onTap: () => onNavigateTab(1),
              child: Ink(
                decoration: BoxDecoration(
                  color: _green,
                  borderRadius: BorderRadius.circular(10.2),
                  boxShadow: [
                    BoxShadow(
                      color: _shadowGreen.withValues(alpha: 0.25),
                      blurRadius: 15,
                      spreadRadius: -3,
                      offset: const Offset(0, 10),
                    ),
                    BoxShadow(
                      color: _shadowGreen.withValues(alpha: 0.25),
                      blurRadius: 6,
                      spreadRadius: -4,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8.5),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        LucideIcons.calendarPlus,
                        size: 16,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 6.8), // gap-2
                      Text(
                        'Book appointment'.tr.toUpperCase(),
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          height: 1.2,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 6.8),
          _nextVisitCard(context),
        ],
      ),
    );
  }

  // Next visit card — `rounded-xl border border-slate-200 bg-slate-50/70 p-3`
  Widget _nextVisitCard(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: () => onNavigateTab(3),
        child: Ink(
          decoration: BoxDecoration(
            color: _slate50.withValues(alpha: 0.7),
            borderRadius: BorderRadius.circular(10.2),
            border: Border.all(color: _slate200),
          ),
          padding: const EdgeInsets.all(10.2),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(LucideIcons.clock, size: 12, color: _blueInk),
                  const SizedBox(width: 5.1),
                  Expanded(
                    child: Text(
                      'Next visit'.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.44,
                        height: 1.2,
                        color: _slate400,
                      ),
                    ),
                  ),
                  const Icon(
                    LucideIcons.chevronRight,
                    size: 12,
                    color: _slate300,
                  ),
                ],
              ),
              const SizedBox(height: 5.1), // mb-1.5
              // The web's /patient/summary endpoint does not exist, so the web
              // always renders this same fallback state — mirror it exactly.
              Text(
                'No visit booked'.tr,
                style: const TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w900,
                  height: 1.3,
                  color: _slate600,
                ),
              ),
              const SizedBox(height: 1.7), // mt-0.5
              Text(
                '${'Find a doctor'.tr} →',
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  height: 1.3,
                  color: _blueInk,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ── Navigation ─────────────────────────────────────────────────────────
  // `flex-1 overflow-y-auto px-3 pb-3 space-y-5`
  Widget _nav(BuildContext context, bool signedIn) {
    final sections = _sections(signedIn);

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(10.2, 0, 10.2, 10.2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < sections.length; i++) ...[
            if (i > 0) const SizedBox(height: 17), // space-y-5
            // `text-[9px] font-black slate-400 uppercase tracking-[0.18em]
            //  px-3 mb-2`
            Padding(
              padding: const EdgeInsets.fromLTRB(10.2, 0, 10.2, 6.8),
              child: Text(
                sections[i].label.tr.toUpperCase(),
                style: const TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.62,
                  height: 1.2,
                  color: _slate400,
                ),
              ),
            ),
            for (var j = 0; j < sections[i].items.length; j++) ...[
              if (j > 0) const SizedBox(height: 3.4), // space-y-1
              _navItem(context, sections[i].items[j]),
            ],
          ],
          if (!signedIn) ...[
            const SizedBox(height: 13.6), // mt-4
            _guestPromo(context),
          ],
        ],
      ),
    );
  }

  List<_Section> _sections(bool signedIn) => [
        _Section('Discover', [
          _NavItem(view: 0, label: 'Home', icon: LucideIcons.home),
          _NavItem(view: 1, label: 'Find Doctors', icon: LucideIcons.search),
          _NavItem(
            view: 2,
            label: 'Elite Doctors',
            icon: LucideIcons.star,
            iconColor: _amber,
          ),
          // Web `action: 'diseases'` — goes home (scroll-to-section has no
          // Flutter equivalent); never marked active, exactly like the web.
          _NavItem(
            action: _NavAction.home,
            label: 'Common Diseases',
            icon: LucideIcons.stethoscope,
          ),
        ]),
        if (signedIn)
          _Section('My Health', [
            _NavItem(
              view: 3,
              label: 'Appointments',
              icon: LucideIcons.calendar,
            ),
            _NavItem(
              view: 5,
              label: 'Health Passport',
              icon: LucideIcons.heartPulse,
              iconColor: _green,
            ),
            // "Health Journey" is intentionally not built yet — the app has
            // no journey view, and the brief was to not make new dashboard
            // pages.
          ]),
        _Section('Consult', [
          _NavItem(
            action: _NavAction.ai,
            label: 'Ask AI',
            icon: LucideIcons.bot,
            iconColor: _blue,
          ),
          _NavItem(
            action: _NavAction.aiHistory,
            label: 'AI History',
            icon: LucideIcons.history,
            iconColor: _green,
          ),
          if (signedIn)
            _NavItem(
              route: '/patient/chat',
              label: 'Doctor Chat',
              icon: LucideIcons.messageSquare,
            ),
          if (signedIn)
            _NavItem(
              route: '/patient/ask',
              label: 'Ask Doctors',
              icon: LucideIcons.sparkles,
              iconColor: _green,
            ),
        ]),
        if (signedIn)
          _Section('Account', [
            _NavItem(view: 4, label: 'Profile', icon: LucideIcons.user),
          ]),
      ];

  // Nav item — `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
  // text-[11px] font-black uppercase tracking-widest`; active gets
  // `bg-[#7ed957] text-[#123008] shadow-lg shadow-green-500/25` plus the
  // white dot at the end when it has no badge.
  Widget _navItem(BuildContext context, _NavItem item) {
    final active = item.view != null && item.view == currentIndex;
    final ink = active ? _greenInk : _slate500;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: () => _go(context, item),
        child: Ink(
          decoration: BoxDecoration(
            color: active ? _green : Colors.transparent,
            borderRadius: BorderRadius.circular(10.2),
            boxShadow: active
                ? [
                    BoxShadow(
                      color: _shadowGreen.withValues(alpha: 0.25),
                      blurRadius: 15,
                      spreadRadius: -3,
                      offset: const Offset(0, 10),
                    ),
                    BoxShadow(
                      color: _shadowGreen.withValues(alpha: 0.25),
                      blurRadius: 6,
                      spreadRadius: -4,
                      offset: const Offset(0, 4),
                    ),
                  ]
                : const [],
          ),
          padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 8.5),
          child: Row(
            children: [
              Icon(
                item.icon,
                size: 16,
                color: active ? _greenInk : (item.iconColor ?? _slate500),
              ),
              const SizedBox(width: 10.2), // gap-3
              Expanded(
                child: Text(
                  item.label.tr.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.1,
                    height: 1.2,
                    color: ink,
                  ),
                ),
              ),
              if (active)
                // `w-1.5 h-1.5 rounded-full bg-white ml-auto`
                Container(
                  width: 5.1,
                  height: 5.1,
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  void _go(BuildContext context, _NavItem item) {
    switch (item.action) {
      case _NavAction.ai:
      case _NavAction.aiHistory:
        onOpenAIModal();
        return;
      case _NavAction.home:
        onNavigateTab(0);
        return;
      case _NavAction.none:
        break;
    }
    if (item.route != null) {
      context.go(item.route!);
      return;
    }
    if (item.view != null) onNavigateTab(item.view!);
  }

  // Guest promo — `rounded-2xl border border-[#7ed957]/30 bg-[#7ed957]/10
  // p-3.5` with a title and three check lines.
  Widget _guestPromo(BuildContext context) {
    const lines = [
      'AI triage & instant guidance',
      'Personal medical data passport',
      'Chat with verified doctors',
    ];
    return Container(
      decoration: BoxDecoration(
        color: _green.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _green.withValues(alpha: 0.30)),
      ),
      padding: const EdgeInsets.all(11.9),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Your health in one place'.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.62,
              height: 1.3,
              color: _promoGreen,
            ),
          ),
          const SizedBox(height: 6.8), // mt-2
          for (var i = 0; i < lines.length; i++) ...[
            if (i > 0) const SizedBox(height: 5.1), // space-y-1.5
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(
                  LucideIcons.circleCheck,
                  size: 12,
                  color: _green,
                ),
                const SizedBox(width: 5.1), // gap-1.5
                Expanded(
                  child: Text(
                    lines[i].tr,
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      height: 1.35,
                      color: _slate600,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  // ── Footer ─────────────────────────────────────────────────────────────
  // `border-t border-slate-100 p-3 space-y-2`
  Widget _footer(BuildContext context, WidgetRef ref, bool signedIn) {
    return Container(
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: _slate100)),
      ),
      padding: const EdgeInsets.all(10.2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _emergencyRow(context),
          const SizedBox(height: 6.8), // space-y-2
          if (signedIn) ...[
            _accountRow(context, ref),
            const SizedBox(height: 6.8),
            _logoutRow(context, ref),
          ] else ...[
            _guestButton(
              context,
              label: 'Sign Up',
              onTap: () => context.go('/patient/signup'),
              background: _blue,
              foreground: Colors.white,
              shadow: _shadowBlue,
            ),
            const SizedBox(height: 6.8),
            _guestButton(
              context,
              label: 'Sign In',
              icon: LucideIcons.logIn,
              onTap: () => context.go('/patient/login'),
              border: _slate200,
              foreground: _slate600,
            ),
            const SizedBox(height: 6.8),
            _guestButton(
              context,
              label: 'Join as Doctor',
              icon: LucideIcons.stethoscope,
              onTap: () => context.go('/doctor/login'),
              border: _green.withValues(alpha: 0.30),
              borderWidth: 2,
              foreground: _green,
            ),
          ],
        ],
      ),
    );
  }

  // Emergency — `flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-red-50
  // border border-red-100` with a red icon block.
  Widget _emergencyRow(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: onOpenEmergency,
        child: Ink(
          decoration: BoxDecoration(
            color: _red50,
            borderRadius: BorderRadius.circular(10.2),
            border: Border.all(color: _red100),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 8.5),
          child: Row(
            children: [
              Container(
                width: 27.2,
                height: 27.2,
                decoration: BoxDecoration(
                  color: _red500,
                  borderRadius: BorderRadius.circular(8),
                  boxShadow: [
                    BoxShadow(
                      color: _red500.withValues(alpha: 0.25),
                      blurRadius: 4,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Center(
                  child: Icon(LucideIcons.phone, size: 14, color: Colors.white),
                ),
              ),
              const SizedBox(width: 8.5), // gap-2.5
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Emergency?'.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.44,
                        height: 1.2,
                        color: _red400,
                      ),
                    ),
                    Text(
                      'Call Rescue 1122'.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        height: 1.3,
                        color: _red600,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // Account row — avatar with green check badge, name, VERIFIED ACCOUNT.
  Widget _accountRow(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final name = session.userName.isNotEmpty ? session.userName : 'Patient'.tr;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: () => onNavigateTab(4),
        child: Ink(
          padding: const EdgeInsets.all(8.5),
          child: Row(
            children: [
              SizedBox(
                width: 30.6,
                height: 30.6,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    // `w-9 h-9 rounded-full bg-[#38b6ff]/10 text-[#38b6ff]
                    //  border-2 border-white shadow`
                    Container(
                      width: 30.6,
                      height: 30.6,
                      decoration: BoxDecoration(
                        color: _blue.withValues(alpha: 0.10),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 2),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.08),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(
                          LucideIcons.user,
                          size: 14,
                          color: _blue,
                        ),
                      ),
                    ),
                    // Green verified badge — `-bottom-0.5 -right-0.5`.
                    Positioned(
                      right: -2,
                      bottom: -2,
                      child: Container(
                        width: 11.9,
                        height: 11.9,
                        decoration: BoxDecoration(
                          color: _green,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        child: Center(
                          child: Text(
                            '✓',
                            style: TextStyle(
                              fontSize: 7,
                              height: 1,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8.5), // gap-2.5
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        height: 1.25,
                        color: _slate800,
                      ),
                    ),
                    Text(
                      'VERIFIED ACCOUNT'.tr.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8,
                        height: 1.3,
                        color: _green,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // Logout — a labeled red row (`border-red-100 bg-red-50/70 text-red-600`).
  Widget _logoutRow(BuildContext context, WidgetRef ref) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: () async {
          await ref.read(sessionProvider.notifier).logout();
        },
        child: Ink(
          decoration: BoxDecoration(
            color: _red50.withValues(alpha: 0.7),
            borderRadius: BorderRadius.circular(10.2),
            border: Border.all(color: _red100),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 6.8),
          child: Row(
            children: [
              Container(
                width: 27.2,
                height: 27.2,
                decoration: BoxDecoration(
                  color: _red500,
                  borderRadius: BorderRadius.circular(8),
                  boxShadow: [
                    BoxShadow(
                      color: _red500.withValues(alpha: 0.25),
                      blurRadius: 4,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Center(
                  child: Icon(
                    LucideIcons.logOut,
                    size: 14,
                    color: Colors.white,
                  ),
                ),
              ),
              const SizedBox(width: 8.5), // gap-2.5
              Expanded(
                child: Text(
                  'Logout'.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.0,
                    height: 1.2,
                    color: _red600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // Guest action buttons — `w-full py-2.5 text-[11px] font-black uppercase
  // tracking-widest rounded-xl`.
  Widget _guestButton(
    BuildContext context, {
    required String label,
    required VoidCallback onTap,
    IconData? icon,
    Color? background,
    Color? border,
    double borderWidth = 1,
    required Color foreground,
    Color? shadow,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10.2),
        onTap: onTap,
        child: Ink(
          decoration: BoxDecoration(
            color: background ?? Colors.transparent,
            borderRadius: BorderRadius.circular(10.2),
            border: border != null
                ? Border.all(color: border, width: borderWidth)
                : null,
            boxShadow: shadow != null
                ? [
                    BoxShadow(
                      color: shadow.withValues(alpha: 0.20),
                      blurRadius: 15,
                      spreadRadius: -3,
                      offset: const Offset(0, 10),
                    ),
                    BoxShadow(
                      color: shadow.withValues(alpha: 0.20),
                      blurRadius: 6,
                      spreadRadius: -4,
                      offset: const Offset(0, 4),
                    ),
                  ]
                : const [],
          ),
          padding: const EdgeInsets.symmetric(vertical: 8.5),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 14, color: foreground),
                const SizedBox(width: 5.1), // gap-1.5
              ],
              Text(
                label.tr.toUpperCase(),
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  height: 1.2,
                  color: foreground,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Section {
  const _Section(this.label, this.items);
  final String label;
  final List<_NavItem> items;
}

enum _NavAction { none, ai, aiHistory, home }

class _NavItem {
  const _NavItem({
    this.view,
    this.route,
    this.action = _NavAction.none,
    required this.label,
    required this.icon,
    this.iconColor,
  });

  final int? view;
  final String? route;
  final _NavAction action;
  final String label;
  final IconData icon;
  final Color? iconColor;
}
