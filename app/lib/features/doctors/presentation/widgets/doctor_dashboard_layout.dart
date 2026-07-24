import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../shared/widgets/doctor_avatar.dart';

/// Doctor dashboard layout with sidebar navigation matching doclink.life
class DoctorDashboardLayout extends StatefulWidget {
  const DoctorDashboardLayout({
    super.key,
    required this.activePage,
    required this.onNavigate,
    required this.child,
    this.doctor,
    this.onLogout,
  });

  final String activePage;
  final void Function(String) onNavigate;
  final Widget child;
  final Map<String, dynamic>? doctor;
  final VoidCallback? onLogout;

  @override
  State<DoctorDashboardLayout> createState() => _DoctorDashboardLayoutState();
}

class _DoctorDashboardLayoutState extends State<DoctorDashboardLayout> {
  bool _isSidebarOpen = false;

  void _toggleSidebar() => setState(() => _isSidebarOpen = !_isSidebarOpen);

  void _navigateTo(String page) {
    widget.onNavigate(page);
    if (mounted) setState(() => _isSidebarOpen = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bgSecondary,
      body: Row(
        children: [
          // Desktop sidebar
          if (MediaQuery.sizeOf(context).width >= 1024)
            _buildSidebar(context),
          // Mobile sidebar drawer
          if (MediaQuery.sizeOf(context).width < 1024)
            _buildMobileDrawer(context),
          // Main content
          Expanded(
            child: Column(
              children: [
                _buildTopBar(context),
                Expanded(child: widget.child),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSidebar(BuildContext context) {
    return Container(
      width: 288,
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        border: Border(
          right: BorderSide(color: AppColors.borderColor, width: 1),
        ),
      ),
      child: Column(
        children: [
          _buildSidebarHeader(),
          Expanded(child: _buildSidebarMenu(context)),
          _buildSidebarFooter(context),
        ],
      ),
    );
  }

  Widget _buildMobileDrawer(BuildContext context) {
    return _isSidebarOpen
        ? Container(
            width: 288,
            decoration: BoxDecoration(
              color: AppColors.bgPrimary,
              border: Border(
                right: BorderSide(color: AppColors.borderColor, width: 1),
              ),
            ),
            child: Column(
              children: [
                _buildSidebarHeader(),
                Expanded(child: _buildSidebarMenu(context)),
                _buildSidebarFooter(context),
              ],
            ),
          )
        : const SizedBox.shrink();
  }

  Widget _buildSidebarHeader() {
    return Padding(
      padding: const EdgeInsets.all(AppDimensions.xl),
      child: InkWell(
        onTap: () => _navigateTo('dashboard'),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: AppColors.bgPrimary,
                borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
                border: Border.all(color: AppColors.borderColor),
              ),
              child: Center(
                child: Text(
                  'DL',
                  style: TextStyle(
                    color: AppColors.docLinkBlue,
                    fontWeight: FontWeight.w900,
                    fontSize: 16,
                  ),
                ),
              ),
            ),
            const SizedBox(width: AppDimensions.sm),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                RichText(
                  text: TextSpan(
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w900,
                          fontSize: 20,
                        ),
                    children: const [
                      TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                      TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
                    ],
                  ),
                ),
                Text(
                  AppStrings.medicalPortal,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: AppColors.docLinkBlue,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.5,
                      ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSidebarMenu(BuildContext context) {
    final menuItems = [
      _MenuItem(icon: Icons.dashboard_outlined, label: 'Dashboard', page: 'dashboard'),
      _MenuItem(icon: Icons.calendar_month_outlined, label: 'Appointments', page: 'appointments'),
      _MenuItem(icon: Icons.people_outline, label: 'Patients', page: 'patients'),
      _MenuItem(icon: Icons.business_outlined, label: 'Clinics', page: 'clinics'),
      _MenuItem(icon: Icons.description_outlined, label: 'Clinic Desk', page: 'clinicDesk'),
      _MenuItem(icon: Icons.star_outline, label: 'Reviews', page: 'reviews'),
      _MenuItem(icon: Icons.person_outline, label: 'Profile', page: 'profile'),
      _MenuItem(icon: Icons.settings_outlined, label: 'Settings', page: 'settings'),
    ];

    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg, vertical: AppDimensions.md),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppDimensions.sm, vertical: AppDimensions.sm),
          child: Text(
            'Main Menu',
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.5,
                ),
          ),
        ),
        const SizedBox(height: AppDimensions.sm),
        ...menuItems.map((item) => _SidebarMenuItem(
              icon: item.icon,
              label: item.label,
              isActive: widget.activePage == item.page,
              onTap: () => _navigateTo(item.page),
            )),
        const SizedBox(height: AppDimensions.lg),
        _SidebarMenuItem(
          icon: Icons.auto_awesome_outlined,
          label: 'Doctor AI',
          isActive: false,
          onTap: () {},
          accentColor: AppColors.docLinkBlue,
        ),
        const SizedBox(height: AppDimensions.sm),
        _SidebarMenuItem(
          icon: Icons.favorite_border,
          label: 'Patient Dashboard',
          isActive: false,
          onTap: () {},
          accentColor: AppColors.docLinkGreen,
        ),
      ],
    );
  }

  Widget _buildSidebarFooter(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(AppDimensions.lg),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(AppDimensions.md),
            decoration: BoxDecoration(
              color: AppColors.bgSecondary,
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              border: Border.all(color: AppColors.borderColor),
            ),
            child: Row(
              children: [
                DoctorAvatar(
                  doctor: widget.doctor,
                  size: 40,
                ),
                const SizedBox(width: AppDimensions.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Dr. ${widget.doctor?['name']?.toString().split(' ')[0] ?? 'Doctor'}',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.w900,
                            ),
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        widget.doctor?['specialization']?.toString() ?? 'Specialist',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                              color: AppColors.textSecondary,
                              fontWeight: FontWeight.w900,
                            ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppDimensions.lg),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: widget.onLogout,
              icon: const Icon(Icons.logout, size: 16),
              label: Text(AppStrings.logout),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.errorRed.withValues(alpha: 0.1),
                foregroundColor: AppColors.errorRed,
                padding: const EdgeInsets.symmetric(vertical: AppDimensions.md),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar(BuildContext context) {
    return Container(
      height: 80,
      decoration: BoxDecoration(
        color: AppColors.bgPrimary.withValues(alpha: 0.8),
        border: Border(
          bottom: BorderSide(color: AppColors.borderColor, width: 1),
        ),
      ),
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
      child: Row(
        children: [
          if (MediaQuery.sizeOf(context).width < 1024)
            IconButton(
              onPressed: _toggleSidebar,
              icon: const Icon(Icons.menu),
            ),
          const Spacer(),
          Row(
            children: [
              IconButton(
                onPressed: () {},
                icon: const Icon(Icons.notifications_outlined),
              ),
              IconButton(
                onPressed: () {},
                icon: const Icon(Icons.search),
              ),
              DoctorAvatar(
                doctor: widget.doctor,
                size: 36,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MenuItem {
  final IconData icon;
  final String label;
  final String page;

  _MenuItem({required this.icon, required this.label, required this.page});
}

class _SidebarMenuItem extends StatelessWidget {
  const _SidebarMenuItem({
    required this.icon,
    required this.label,
    required this.isActive,
    required this.onTap,
    this.accentColor,
  });

  final IconData icon;
  final String label;
  final bool isActive;
  final VoidCallback onTap;
  final Color? accentColor;

  @override
  Widget build(BuildContext context) {
    final activeColor = accentColor ?? AppColors.docLinkBlue;
    final textColor = isActive ? AppColors.white : AppColors.textSecondary;
    final bgColor = isActive ? activeColor : Colors.transparent;

    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.xs),
      child: Material(
        color: bgColor,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
          child: Container(
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.md,
              vertical: AppDimensions.lg,
            ),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              border: isActive
                  ? null
                  : Border.all(color: Colors.transparent),
            ),
            child: Row(
              children: [
                Icon(
                  icon,
                  color: isActive ? AppColors.white : activeColor,
                  size: 20,
                ),
                const SizedBox(width: AppDimensions.md),
                Text(
                  label,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: textColor,
                        fontWeight: FontWeight.w700,
                      ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
