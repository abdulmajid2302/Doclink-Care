import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:provider/provider.dart';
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
  Size get preferredSize => const Size.fromHeight(64);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authService = Provider.of<AuthService>(context);

    return Container(
      height: preferredSize.height + MediaQuery.of(context).padding.top,
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top,
        left: 16,
        right: 16,
      ),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF020617) : Colors.white,
        border: Border(
          bottom: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
            width: 1,
          ),
        ),
      ),
      child: Row(
        children: [
          // Brand Logo
          GestureDetector(
            onTap: () => onNavigateTab(0),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: Image.asset(
                    'assets/images/favicon.png',
                    width: 34,
                    height: 34,
                    fit: BoxFit.contain,
                  ),
                ),
                const SizedBox(width: 8),
                Text.rich(
                  TextSpan(
                    style: const TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 20,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -0.5,
                    ),
                    children: const [
                      TextSpan(
                        text: 'Doc',
                        style: TextStyle(color: Color(0xFF7ED957)),
                      ),
                      TextSpan(
                        text: 'Link',
                        style: TextStyle(color: Color(0xFF38B6FF)),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const Spacer(),

          // Language Selector Pill
          GestureDetector(
            onTap: onSelectLanguage,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: const Color(0xFF38B6FF).withValues(alpha: 0.25),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: const Icon(
                      LucideIcons.globe,
                      size: 11,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    currentLanguage == 'ur'
                        ? 'اردو'
                        : currentLanguage == 'sd'
                            ? 'سنڌي'
                            : 'EN',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF38B6FF),
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(width: 8),

          // Join as Doctor / Doctor Portal
          GestureDetector(
            onTap: () {
              if (authService.hasRole('doctor')) {
                context.go('/doctor');
              } else {
                context.go('/doctor/login');
              }
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xFF7ED957).withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: const Color(0xFF7ED957).withValues(alpha: 0.35),
                  width: 1.5,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    LucideIcons.stethoscope,
                    size: 13,
                    color: Color(0xFF7ED957),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    authService.hasRole('doctor') ? 'Doctor' : 'Join as Dr',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF7ED957),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(width: 8),

          // Hamburger Drawer Button
          GestureDetector(
            onTap: onOpenDrawer,
            child: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(
                LucideIcons.menu,
                size: 20,
                color: isDark ? const Color(0xFFF1F5F9) : const Color(0xFF334155),
              ),
            ),
          ),
        ],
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

    return Drawer(
      backgroundColor: isDark ? const Color(0xFF0F172A) : Colors.white,
      child: SafeArea(
        child: Column(
          children: [
            // Header with brand and close
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.asset(
                      'assets/images/favicon.png',
                      width: 32,
                      height: 32,
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text.rich(
                    TextSpan(
                      style: const TextStyle(
                        fontFamily: 'Inter',
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                      children: const [
                        TextSpan(
                          text: 'Doc',
                          style: TextStyle(color: Color(0xFF7ED957)),
                        ),
                        TextSpan(
                          text: 'Link',
                          style: TextStyle(color: Color(0xFF38B6FF)),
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

            // User Info Banner
            Container(
              padding: const EdgeInsets.all(20),
              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
              child: Row(
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF38B6FF).withValues(alpha: 0.3),
                          blurRadius: 10,
                        ),
                      ],
                    ),
                    child: Center(
                      child: Text(
                        authService.isLoggedIn && authService.userName.isNotEmpty
                            ? authService.userName[0].toUpperCase()
                            : 'P',
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          authService.isLoggedIn && authService.userName.isNotEmpty
                              ? authService.userName
                              : 'Patient / Guest',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: isDark ? Colors.white : const Color(0xFF0F172A),
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFF10B981).withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: const Color(0xFF10B981).withValues(alpha: 0.3),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: const [
                              Icon(
                                LucideIcons.shieldCheck,
                                size: 11,
                                color: Color(0xFF10B981),
                              ),
                              SizedBox(width: 4),
                              Text(
                                'VERIFIED ACCOUNT',
                                style: TextStyle(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.8,
                                  color: Color(0xFF10B981),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const Divider(height: 1),

            // Navigation Links
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
                    iconColor: const Color(0xFFF59E0B),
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
                    iconColor: const Color(0xFF38B6FF),
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenAIModal();
                    },
                  ),

                  // Emergency Quick Access
                  _buildDrawerItem(
                    icon: LucideIcons.alertTriangle,
                    label: 'Emergency (1122)',
                    iconColor: const Color(0xFFEF4444),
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
                    iconColor: const Color(0xFF7ED957),
                    onTap: () {
                      Navigator.of(context).pop();
                      context.go('/doctor/login');
                    },
                  ),
                ],
              ),
            ),

            // Bottom Auth Button (Login or Logout)
            Padding(
              padding: const EdgeInsets.all(16),
              child: authService.isLoggedIn
                  ? SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        icon: const Icon(LucideIcons.logOut, size: 16, color: Color(0xFFEF4444)),
                        label: const Text(
                          'LOGOUT',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                            color: Color(0xFFEF4444),
                          ),
                        ),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: Color(0xFFEF4444), width: 1.5),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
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
                        icon: const Icon(LucideIcons.logIn, size: 16, color: Colors.white),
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
                          backgroundColor: const Color(0xFF38B6FF),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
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
    return ListTile(
      leading: Icon(icon, size: 20, color: iconColor ?? const Color(0xFF38B6FF)),
      title: Text(
        label,
        style: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w700,
        ),
      ),
      trailing: const Icon(LucideIcons.chevronRight, size: 16, color: Color(0xFF94A3B8)),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      onTap: onTap,
    );
  }
}
