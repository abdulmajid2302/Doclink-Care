import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:provider/provider.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_dimensions.dart';
import '../../../services/auth_service.dart';

class PatientNavbar extends StatelessWidget implements PreferredSizeWidget {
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
  Size get preferredSize => const Size.fromHeight(56.0);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = Provider.of<AuthService>(context);

    return Container(
      height: preferredSize.height + MediaQuery.of(context).padding.top,
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top,
        left: 14.0,
        right: 14.0,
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
          // Brand Logo with refined squircle icon and high-contrast typography
          InkWell(
            onTap: () => onNavigateTab(0),
            borderRadius: BorderRadius.circular(12),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(9),
                      border: Border.all(
                        color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                        width: 1,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.12),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    padding: const EdgeInsets.all(4),
                    child: Image.asset(
                      'assets/images/favicon.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Doc',
                        style: TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.4,
                          color: AppColors.secondary,
                        ),
                      ),
                      Text(
                        'Link',
                        style: TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.4,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const Spacer(),

          // Language Selector Pill — static baby blue theme
          _NavPill(
            onTap: onSelectLanguage,
            color: AppColors.primary,
            backgroundColor: isDark
                ? AppColors.primary.withValues(alpha: 0.12)
                : AppColors.primary.withValues(alpha: 0.08),
            borderColor: AppColors.primary.withValues(alpha: 0.3),
            leading: const Icon(
              LucideIcons.globe,
              size: 13,
              color: AppColors.primary,
            ),
            trailing: const Icon(
              LucideIcons.chevronDown,
              size: 11,
              color: AppColors.primary,
            ),
            label: currentLanguage == 'ur'
                ? 'اردو'
                : currentLanguage == 'sd'
                    ? 'سنڌي'
                    : 'EN',
          ),

          const SizedBox(width: 8),

          // Join as Doctor / Doctor Portal Pill — static secondary green theme
          _NavPill(
            onTap: () {
              if (authService.hasRole('doctor')) {
                context.go('/doctor');
              } else {
                context.go('/doctor/login');
              }
            },
            color: AppColors.secondary,
            backgroundColor: isDark
                ? AppColors.secondary.withValues(alpha: 0.12)
                : AppColors.secondary.withValues(alpha: 0.08),
            borderColor: AppColors.secondary.withValues(alpha: 0.35),
            leading: const Icon(
              LucideIcons.stethoscope,
              size: 13,
              color: AppColors.secondary,
            ),
            label: authService.hasRole('doctor') ? 'Doctor' : 'Join as Dr',
          ),

          const SizedBox(width: 8),

          // Hamburger Drawer Button — modern rounded squircle
          InkWell(
            onTap: onOpenDrawer,
            borderRadius: BorderRadius.circular(10),
            child: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                  width: 1,
                ),
              ),
              child: Icon(
                LucideIcons.menu,
                size: 18,
                color: isDark ? AppColors.slate300 : AppColors.slate700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Refined bordered "pill" used for the navbar actions
class _NavPill extends StatelessWidget {
  final VoidCallback onTap;
  final Color color;
  final Color backgroundColor;
  final Color borderColor;
  final Widget leading;
  final Widget? trailing;
  final String label;

  const _NavPill({
    required this.onTap,
    required this.color,
    required this.backgroundColor,
    required this.borderColor,
    required this.leading,
    this.trailing,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        height: 34,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: borderColor,
            width: 1.1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            leading,
            const SizedBox(width: 5),
            Text(
              label,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: color,
                letterSpacing: 0.2,
              ),
            ),
            if (trailing != null) ...[
              const SizedBox(width: 4),
              trailing!,
            ],
          ],
        ),
      ),
    );
  }
}

class PatientDrawerMenu extends StatelessWidget {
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
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = Provider.of<AuthService>(context);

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
                      'assets/images/favicon.png',
                      width: 27.2,
                      height: 27.2,
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Text.rich(
                    TextSpan(
                      style: TextStyle(
                        fontFamily: 'Inter',
                        // Web drawer brand has no size class -> 1rem = 13.6, tracking-tight.
                        fontSize: 13.6,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.34,
                      ),
                      children: [
                        TextSpan(
                          text: 'Doc',
                          style: TextStyle(color: AppColors.secondary),
                        ),
                        TextSpan(
                          text: 'Link',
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
                        authService.isLoggedIn && authService.userName.isNotEmpty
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
                          authService.isLoggedIn && authService.userName.isNotEmpty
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
                        const _StatusPill(
                          icon: LucideIcons.shieldCheck,
                          label: 'VERIFIED ACCOUNT',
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
                  _buildDrawerItem(
                    icon: LucideIcons.home,
                    label: 'Home',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(0);
                    },
                  ),
                  _buildDrawerItem(
                    icon: LucideIcons.stethoscope,
                    label: 'Our Doctors',
                    onTap: () {
                      Navigator.of(context).pop();
                      onNavigateTab(1);
                    },
                  ),
                  _buildDrawerItem(
                    icon: LucideIcons.star,
                    label: 'Top Rated (Elite)',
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

                  // AI Help
                  _buildDrawerItem(
                    icon: LucideIcons.bot,
                    label: 'AI Health Assistant',
                    iconColor: AppColors.primary,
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

                  // Doctor / Staff login
                  _buildDrawerItem(
                    icon: LucideIcons.activity,
                    label: 'Doctor Portal',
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
              child: authService.isLoggedIn
                  ? SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        icon: const Icon(LucideIcons.logOut,
                            size: 17, color: AppColors.red600),
                        label: const Text(
                          'LOGOUT',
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
                          await authService.logout();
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
                        label: const Text(
                          'SIGN IN / SIGN UP',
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
    required VoidCallback onTap,
  }) {
    // Web drawer item: `px-4 py-3 rounded-xl font-bold text-sm`, icon `w-5`.
    return ListTile(
      leading: Icon(icon, size: 17, color: iconColor ?? AppColors.primary),
      title: Text(
        label,
        style: const TextStyle(
          fontSize: 11.9,
          fontWeight: FontWeight.w700,
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 13.6),
      trailing: const Icon(LucideIcons.chevronRight,
          size: 13.6, color: AppColors.slate400),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
      ),
      onTap: onTap,
    );
  }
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
            label,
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
