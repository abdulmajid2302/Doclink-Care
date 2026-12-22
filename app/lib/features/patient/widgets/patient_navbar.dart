import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_dimensions.dart';
import '../../../core/auth/session.dart';
import '../../../core/l10n/app_lang.dart';

class PatientNavbar extends ConsumerWidget implements PreferredSizeWidget {
  final VoidCallback onOpenDrawer;
  final VoidCallback onSelectLanguage;
  final String currentLanguage;
  final Function(int) onNavigateTab;

  const PatientNavbar({
    super.key,
    required this.onOpenDrawer,
    required this.onSelectLanguage,
    required this.currentLanguage,
    required this.onNavigateTab,
  });

  @override
  Size get preferredSize => const Size.fromHeight(47.6); // web: h-14

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = ref.watch(sessionProvider);

    return Container(
      height: preferredSize.height + MediaQuery.of(context).padding.top,
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top,
        left: 10.2, // web: px-3
        right: 10.2,
      ),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          bottom: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
            width: 1.0,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.25 : 0.03),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          // Brand — `h-7 w-7 mr-1 rounded-lg` logo + `text-lg font-black tracking-tight`
          InkWell(
            onTap: () => onNavigateTab(0),
            borderRadius: BorderRadius.circular(6.8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 23.8,
                  height: 23.8,
                  margin: const EdgeInsets.only(right: 3.4),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(6.8),
                    boxShadow: AppColors.shadowSoft,
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Image.asset('assets/images/logo.png', fit: BoxFit.cover),
                ),
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: 'Doc'.tr, style: TextStyle(color: Color(0xFF7ED957))),
                      TextSpan(text: 'Link'.tr, style: TextStyle(color: Color(0xFF38B6FF))),
                    ],
                  ),
                  style: TextStyle(
                    fontSize: 15.3,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.3825,
                    height: 1,
                  ),
                ),
              ],
            ),
          ),

          const Spacer(),

          // Language — `px-2 py-1.5 bg-[#38b6ff]/5 border-[#38b6ff]/20 rounded-xl`
          Material(
            color: AppColors.primary.withValues(alpha: isDark ? 0.10 : 0.05),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10.2),
              side: BorderSide(color: AppColors.primary.withValues(alpha: isDark ? 0.30 : 0.20)),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(10.2),
              onTap: onSelectLanguage,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 5.1),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(1.7),
                      decoration: BoxDecoration(
                        color: AppColors.primary,
                        borderRadius: BorderRadius.circular(5.1),
                      ),
                      child: const Icon(LucideIcons.globe, size: 10.2, color: Colors.white),
                    ),
                    const SizedBox(width: 3.4),
                    Text(
                      currentLanguage.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          const SizedBox(width: 3.4), // space-x-1

          if (authService.isSignedIn)
            // Signed in: the menu button that opens the drawer (`p-2`, `w-6 h-6`)
            InkWell(
              onTap: onOpenDrawer,
              borderRadius: BorderRadius.circular(6.8),
              child: Padding(
                padding: const EdgeInsets.all(6.8),
                child: Icon(
                  LucideIcons.menu,
                  size: 20.4,
                  color: isDark ? AppColors.slate300 : const Color(0xFF6B7280),
                ),
              ),
            )
          else
            const _JoinUsButton(),
        ],
      ),
    );
  }
}

/// Guest action — web: `Join Us` (`px-3 py-2 bg-[#38b6ff] rounded-xl font-bold`)
/// opening a menu with Sign In, Sign Up and Join as Doctor.
class _JoinUsButton extends StatelessWidget {
  const _JoinUsButton();

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<String>(
      tooltip: 'Join Us'.tr,
      offset: const Offset(0, 44),
      padding: EdgeInsets.zero,
      color: Colors.white,
      elevation: 12,
      constraints: const BoxConstraints.tightFor(width: 163.2), // w-48
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(13.6),
        side: const BorderSide(color: Color(0xFFF3F4F6)),
      ),
      onSelected: (route) => context.go(route),
      itemBuilder: (context) => [
        PopupMenuItem<String>(
          value: '/patient/login',
          height: 40,
          padding: const EdgeInsets.symmetric(horizontal: 17),
          child: _MenuEntry(
            icon: LucideIcons.logIn,
            label: 'Sign In'.tr,
            color: Color(0xFF334155),
          ),
        ),
        PopupMenuItem<String>(
          value: '/patient/signup',
          height: 40,
          padding: EdgeInsets.zero,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 10.2),
            decoration: BoxDecoration(
              color: AppColors.primary,
              borderRadius: BorderRadius.circular(10.2),
            ),
            child: _MenuEntry(icon: LucideIcons.user, label: 'Sign Up'.tr, color: Colors.white),
          ),
        ),
        const PopupMenuDivider(height: 13.6),
        PopupMenuItem<String>(
          value: '/doctor/login',
          height: 40,
          padding: const EdgeInsets.symmetric(horizontal: 17),
          child: _MenuEntry(
            icon: LucideIcons.stethoscope,
            label: 'Join as Doctor'.tr,
            color: Color(0xFF7ED957),
          ),
        ),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 6.8),
        decoration: BoxDecoration(
          color: AppColors.primary,
          borderRadius: BorderRadius.circular(10.2),
          boxShadow: const [
            // shadow-lg shadow-blue-200
            BoxShadow(color: Color(0xFFBFDBFE), blurRadius: 15, offset: Offset(0, 10), spreadRadius: -3),
          ],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(LucideIcons.user, size: 13.6, color: Colors.white),
            SizedBox(width: 6.8),
            Text(
              'Join Us'.tr,
              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: Colors.white),
            ),
            SizedBox(width: 6.8),
            Icon(LucideIcons.chevronDown, size: 10.2, color: Colors.white),
          ],
        ),
      ),
    );
  }
}

/// `flex items-center gap-3 font-bold text-sm`.
class _MenuEntry extends StatelessWidget {
  const _MenuEntry({required this.icon, required this.label, required this.color});

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 13.6, color: color),
        const SizedBox(width: 10.2),
        Text(
          label.tr,
          style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: color),
        ),
      ],
    );
  }
}

class PatientDrawerMenu extends ConsumerWidget {
  final Function(int) onNavigateTab;
  final VoidCallback onOpenAIModal;
  final VoidCallback onOpenEmergency;

  const PatientDrawerMenu({
    super.key,
    required this.onNavigateTab,
    required this.onOpenAIModal,
    required this.onOpenEmergency,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = ref.watch(sessionProvider);

    // Web `.patient-mobile-drawer`: full-height sheet, no corner radius,
    // width min(18rem, 88vw). Keep Flutter's drawer mechanics; square it off.
    return Drawer(
      backgroundColor: isDark ? AppColors.cardDark : Colors.white,
      elevation: 0,
      shape: const RoundedRectangleBorder(),
      child: SafeArea(
        child: Column(
          children: [
            // Header with brand and close — web `p-6 border-b`.
            Padding(
              padding: const EdgeInsets.all(20.4),
              child: Row(
                children: [
                  // Web `w-8 h-8 rounded-lg`.
                  ClipRRect(
                    borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
                    child: Image.asset(
                      // Web drawer header uses `logo.png` at `w-8 h-8`.
                      'assets/images/logo.png',
                      width: 27.2,
                      height: 27.2,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text.rich(
                    TextSpan(
                      style: TextStyle(
                        // Web drawer brand has no size class -> 1rem = 13.6, tracking-tight.
                        fontSize: 13.6,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.34,
                      ),
                      children: [
                        TextSpan(
                          text: 'Doc'.tr,
                          style: TextStyle(color: AppColors.secondary),
                        ),
                        TextSpan(
                          text: 'Link'.tr,
                          style: TextStyle(color: AppColors.primary),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  IconButton(
                    icon: const Icon(LucideIcons.x, size: 20),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),

            const Divider(height: 1),

            // User Info Banner — web `px-5 py-6 border-b bg-white`.
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 20.4),
              color: isDark ? AppColors.slate800 : AppColors.slate50,
              child: Row(
                children: [
                  // Web avatar `w-14 h-14 rounded-2xl bg-[#38b6ff] text-xl font-black shadow-lg shadow-blue-500/20`.
                  Container(
                    width: 47.6,
                    height: 47.6,
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.2),
                          blurRadius: 15,
                          spreadRadius: -3,
                          offset: const Offset(0, 10),
                        ),
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.2),
                          blurRadius: 6,
                          spreadRadius: -4,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Center(
                      child: Text(
                        authService.isSignedIn && authService.userName.isNotEmpty
                            ? authService.userName[0].toUpperCase()
                            : 'P',
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                  // Web `space-x-3` -> 10.2.
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Web name `text-lg font-black tracking-tight` -> 15.3 / -0.3825.
                        Text(
                          authService.isSignedIn && authService.userName.isNotEmpty
                              ? authService.userName
                              : 'Patient / Guest',
                          style: TextStyle(
                            fontSize: 15.3,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.3825,
                            color: isDark ? Colors.white : AppColors.slate900,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 6),
                        _StatusPill(
                          icon: LucideIcons.activity,
                          label: 'VERIFIED ACCOUNT'.tr,
                          color: AppColors.emerald,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const Divider(height: 1),

            // Navigation Links — web list `px-4 py-6 space-y-2`.
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 20.4),
                children: [
                  // Web order + captions: MAIN MENU · SMART ASSISTANT.
                  _sectionLabel('Main Menu'),
                  _buildDrawerItem(
                    icon: LucideIcons.home,
                    label: 'Home',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(0);
                    },
                  ),
                  _buildDrawerItem(
                    // Web uses the Search icon for "Our Doctors".
                    icon: LucideIcons.search,
                    label: 'Our Doctors',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(1);
                    },
                  ),
                  _buildDrawerItem(
                    icon: LucideIcons.star,
                    label: 'Top Rated',
                    iconColor: AppColors.elite,
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(2);
                    },
                  ),
                  _buildDrawerItem(
                    icon: LucideIcons.calendar,
                    label: 'My Appointments',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(3);
                    },
                  ),
                  // Health Journey — the web puts it in the sidebar's My
                  // Health group; the mobile drawer is the app's only way
                  // to reach it (the bottom bar has no journey tab).
                  _buildDrawerItem(
                    icon: LucideIcons.route,
                    label: 'Health Journey',
                    iconColor: AppColors.secondary,
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(6);
                    },
                  ),
                  _buildDrawerItem(
                    icon: LucideIcons.user,
                    label: 'My Profile',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(4);
                    },
                  ),

                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Divider(height: 1),
                  ),

                  _sectionLabel('Smart Assistant'),
                  // Web AI Help row — `bg-[#38b6ff]/5 text-[#38b6ff] border
                  // border-[#38b6ff]/10 font-black` with the Sparkles icon.
                  _buildDrawerItem(
                    icon: LucideIcons.sparkles,
                    label: 'AI Help Assistant',
                    iconColor: AppColors.primary,
                    textColor: AppColors.primary,
                    filled: true,
                    weight: FontWeight.w900,
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenAIModal();
                    },
                  ),

                  // Emergency Quick Access
                  _buildDrawerItem(
                    icon: LucideIcons.alertTriangle,
                    label: 'Emergency (1122)',
                    iconColor: AppColors.emergency,
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenEmergency();
                    },
                  ),

                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Divider(height: 1),
                  ),

                  // Doctor / Staff login — web: Landmark icon, green row,
                  // label "Join as Doctor".
                  _buildDrawerItem(
                    icon: LucideIcons.landmark,
                    label: 'Join as Doctor',
                    iconColor: AppColors.secondary,
                    onTap: () {
                      Navigator.of(context).pop();
                      context.go('/doctor/login');
                    },
                  ),
                ],
              ),
            ),

            // Bottom Auth Button (Login or Logout)
            // Web drawer logout: `py-4 bg-red-50 text-red-600 rounded-2xl font-bold`,
            // icon `w-5`.
            Padding(
              padding: const EdgeInsets.all(13.6),
              child: authService.isSignedIn
                  ? SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        icon: const Icon(LucideIcons.logOut,
                            size: 17, color: AppColors.red600),
                        label: Text(
                          'Logout'.tr,
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w700,
                            color: AppColors.red600,
                          ),
                        ),
                        style: OutlinedButton.styleFrom(
                          backgroundColor:
                              AppColors.red600.withValues(alpha: 0.06),
                          side: BorderSide.none,
                          padding: const EdgeInsets.symmetric(vertical: 13.6),
                          shape: RoundedRectangleBorder(
                            borderRadius:
                                BorderRadius.circular(AppDimensions.radiusXxl),
                          ),
                        ),
                        onPressed: () async {
                          await ref.read(sessionProvider.notifier).logout();
                          if (context.mounted) {
                            Navigator.of(context).pop();
                          }
                        },
                      ),
                    )
                  : SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        icon: const Icon(LucideIcons.logIn,
                            size: 16, color: Colors.white),
                        label: Text(
                          'SIGN IN / SIGN UP'.tr,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                            color: Colors.white,
                          ),
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                        ),
                        onPressed: () {
                          Navigator.of(context).pop();
                          context.go('/patient/login');
                        },
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDrawerItem({
    required IconData icon,
    required String label,
    Color? iconColor,
    Color? textColor,
    bool filled = false,
    FontWeight weight = FontWeight.w700,
    required VoidCallback onTap,
  }) {
    // Web drawer item: `px-4 py-3 rounded-xl font-bold text-sm`, icon `w-5`,
    // `text-gray-600` — the web rows carry no trailing chevron.
    // The filled state (`bg-[#38b6ff]/5 border-[#38b6ff]/10`) lives on the
    // ListTile's own tileColor + shape so its ink splash stays visible.
    return ListTile(
      leading: Icon(icon,
          size: 17, color: iconColor ?? const Color(0xFF4B5563)),
      title: Text(
        label.tr,
        style: TextStyle(
          fontSize: 11.9,
          fontWeight: weight,
          color: textColor,
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 13.6),
      tileColor: filled ? AppColors.primary.withValues(alpha: 0.05) : null,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        side: filled
            ? BorderSide(color: AppColors.primary.withValues(alpha: 0.10))
            : BorderSide.none,
      ),
      onTap: onTap,
    );
  }

  /// Web section caption: `text-[10px] font-black text-gray-400 uppercase
  /// tracking-widest px-4 mb-2`.
  Widget _sectionLabel(String label) => Padding(
        padding: const EdgeInsets.fromLTRB(13.6, 0, 13.6, 6.8),
        child: Text(
          label.tr.toUpperCase(),
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.0,
            color: Color(0xFF9CA3AF),
          ),
        ),
      );
}

/// Tiny uppercase status chip (e.g. "VERIFIED ACCOUNT").
class _StatusPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;

  const _StatusPill({
    required this.icon,
    required this.label,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    // Web verified pill: `gap-1.5 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100`,
    // icon `w-3`, label `text-[10px] font-black uppercase tracking-widest leading-none`.
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 3.4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        border: Border.all(color: color.withValues(alpha: 0.2)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 10.2, color: color),
          const SizedBox(width: 5.1),
          Text(
            label.tr,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.0,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}
