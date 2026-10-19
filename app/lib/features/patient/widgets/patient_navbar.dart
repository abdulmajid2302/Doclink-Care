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
  Size get preferredSize => const Size.fromHeight(47.6); // web row `h-14` (phone)

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = Provider.of<AuthService>(context);

    // Web: `bg-white shadow-sm border-b border-slate-200`, inner `px-3`
    // (px-3 sm:px-8 lg:px-12 -> phone 10.2), row `h-14 gap-1.5`.
    return Container(
      height: preferredSize.height + MediaQuery.of(context).padding.top,
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top,
        left: 10.2,
        right: 10.2,
      ),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        border: Border(
          bottom: BorderSide(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate200,
            width: 1,
          ),
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Row(
        children: [
          // Brand Logo
          GestureDetector(
            onTap: () => onNavigateTab(0),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Web logo: `h-7 w-7 mr-1 rounded-lg shadow-sm` (phone).
                ClipRRect(
                  borderRadius: BorderRadius.circular(6.8),
                  child: Image.asset(
                    'assets/images/favicon.png',
                    width: 23.8,
                    height: 23.8,
                    fit: BoxFit.contain,
                  ),
                ),
                const SizedBox(width: 3.4),
                const Text.rich(
                  TextSpan(
                    style: TextStyle(
                      fontFamily: 'Inter',
                      // Web brand: `text-lg font-black tracking-tight` -> 15.3 / -0.3825.
                      fontSize: 15.3,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -0.3825,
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
              ],
            ),
          ),

          const Spacer(),

          // Language Selector Pill — web LanguageSelector (mobile):
          // `gap-1 px-2 py-1.5 bg-[#38b6ff]/5 border border-[#38b6ff]/20 rounded-xl shadow-sm`.
          _NavPill(
            onTap: onSelectLanguage,
            color: AppColors.primary,
            backgroundAlpha: 0.05,
            borderAlpha: 0.2,
            padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 5.1),
            gap: 3.4,
            leading: Container(
              // Web: `p-0.5 bg-[#38b6ff] rounded-md shadow-sm`, Globe `w-3`.
              padding: const EdgeInsets.all(1.7),
              decoration: BoxDecoration(
                color: AppColors.primary,
                borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
                boxShadow: AppColors.shadowSoft,
              ),
              child: const Icon(
                LucideIcons.globe,
                size: 10.2,
                color: Colors.white,
              ),
            ),
            label: currentLanguage == 'ur'
                ? 'اردو'
                : currentLanguage == 'sd'
                    ? 'سنڌي'
                    : 'EN',
          ),

          const SizedBox(width: 5.1), // web nav `gap-1.5` -> 5.1

          // Join as Doctor / Doctor Portal — web (logged-in, mobile):
          // `px-2 py-2 text-[9px] font-black border-2 border-[#7ed957]/20 rounded-xl gap-1`,
          // Stethoscope `w-3.5`, label `tracking-tighter`.
          _NavPill(
            onTap: () {
              if (authService.hasRole('doctor')) {
                context.go('/doctor');
              } else {
                context.go('/doctor/login');
              }
            },
            color: AppColors.secondary,
            backgroundAlpha: 0.05,
            borderAlpha: 0.2,
            borderWidth: 2,
            padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 6.8),
            gap: 3.4,
            leading: const Icon(
              LucideIcons.stethoscope,
              size: 11.9,
              color: AppColors.secondary,
            ),
            label: authService.hasRole('doctor') ? 'Doctor' : 'Join as Dr',
          ),

          const SizedBox(width: 5.1),

          // Hamburger Drawer Button — web: `p-2 text-gray-500 rounded-lg`, Menu `w-6`.
          GestureDetector(
            onTap: onOpenDrawer,
            child: Container(
              width: 34,
              height: 34,
              padding: const EdgeInsets.all(6.8),
              decoration: BoxDecoration(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              ),
              child: Icon(
                LucideIcons.menu,
                size: 20.4,
                color: isDark ? AppColors.slate400 : AppColors.slate500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Small bordered "pill" used for the navbar actions — mirrors the web's
/// soft-tinted, rounded-xl action chips (LanguageSelector + Join-as-Doctor).
class _NavPill extends StatelessWidget {
  final VoidCallback onTap;
  final Color color;
  final double backgroundAlpha;
  final double borderAlpha;
  final double borderWidth;
  final Widget leading;
  final String label;
  final EdgeInsets padding;
  final double gap;

  const _NavPill({
    required this.onTap,
    required this.color,
    required this.backgroundAlpha,
    required this.borderAlpha,
    this.borderWidth = 1,
    required this.leading,
    required this.label,
    this.padding = const EdgeInsets.symmetric(horizontal: 6.8, vertical: 6.8),
    this.gap = 3.4,
  });

  @override
  Widget build(BuildContext context) {
    final isLanguagePill = color == AppColors.primary;
    // Language label: `text-[10px] font-black tracking-widest` -> 10 / 1.0.
    // Doctor label: `text-[9px] font-black tracking-tighter` -> 9 / -0.45.
    final double fontSize = isLanguagePill ? 10 : 9;
    final double letterSpacing = isLanguagePill ? 1.0 : -0.45;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: padding,
        decoration: BoxDecoration(
          color: color.withValues(alpha: backgroundAlpha),
          // Both web pills are `rounded-xl` -> 10.2 on phone.
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
          border: Border.all(
            color: color.withValues(alpha: borderAlpha),
            width: borderWidth,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            leading,
            SizedBox(width: gap),
            Text(
              label,
              style: TextStyle(
                fontSize: fontSize,
                fontWeight: FontWeight.w900,
                color: color,
                letterSpacing: letterSpacing,
              ),
            ),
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
