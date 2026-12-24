import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/portal_ui.dart';

/// One entry of the master-panel navigation (web: AdminNavbar NAV_ITEMS).
class NavItem {
  const NavItem(this.key, this.label, this.icon, this.accent);

  final String key;
  final String label;
  final IconData icon;
  final Color accent;

  String get path => '/master-panel/$key';
}

const List<NavItem> adminNavItems = [
  NavItem('dashboard', 'Dashboard', LucideIcons.layoutDashboard, Color(0xFF0F172A)),
  NavItem('doctors', 'Doctors', LucideIcons.stethoscope, PortalColors.blue),
  NavItem('patients', 'Patients', LucideIcons.users, PortalColors.green),
  NavItem('analytics', 'Analytics', LucideIcons.chartBar, Color(0xFF6366F1)),
  NavItem('broadcast', 'Broadcast', LucideIcons.megaphone, PortalColors.amber),
  NavItem('reviews', 'Reviews', LucideIcons.star, Color(0xFFF43F5E)),
  NavItem('security', 'Security', LucideIcons.shieldCheck, PortalColors.emerald),
];

/// Placeholder body for a master-panel section that is not ported yet.
Widget comingSoon(String title) => PortalNotice(
      icon: LucideIcons.clipboardList,
      title: title,
      message: 'This section is being prepared.',
    );

/// The success/error strip shown under the page header (web: the
/// `message` box on every master-panel page).
class AdminMessage extends StatelessWidget {
  const AdminMessage({super.key, required this.text, required this.error});

  final String text;
  final bool error;

  @override
  Widget build(BuildContext context) {
    final color = error ? PortalColors.red : PortalColors.green;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Row(
        children: [
          Icon(error ? LucideIcons.circleX : LucideIcons.circleCheck, size: 19, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text,
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: color)),
          ),
        ],
      ),
    );
  }
}

/// The master-panel chrome: sticky top bar, horizontal nav strip on wide
/// screens and a drawer on mobile (web: AdminNavbar).
class AdminShell extends ConsumerStatefulWidget {
  const AdminShell({super.key, required this.currentPage, required this.child});

  /// Which nav item is active (`dashboard`, `doctors`, ...).
  final String currentPage;
  final Widget child;

  @override
  ConsumerState<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends ConsumerState<AdminShell> {
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  Future<void> _logout() async {
    final session = ref.read(sessionProvider);
    final ok = await portalConfirm(
      context,
      title: 'Logout',
      message: 'Do you really want to logout, ${session.userName}?',
      confirmLabel: 'Logout',
      destructive: true,
    );
    if (!ok || !mounted) return;
    await ref.read(sessionProvider.notifier).logout();
  }

  void _go(String path) {
    if (GoRouterState.of(context).uri.path == path) return;
    context.go(path);
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final width = MediaQuery.sizeOf(context).width;
    final wide = width >= 900;

    return Scaffold(
      key: _scaffoldKey,
      drawer: wide ? null : _Drawer(sessionName: session.userName, currentPage: widget.currentPage, onLogout: _logout),
      backgroundColor: PortalColors.page,
      body: Column(
        children: [
          _TopBar(
            sessionName: session.userName,
            wide: wide,
            onMenu: () => _scaffoldKey.currentState?.openDrawer(),
            onLogout: _logout,
          ),
          if (wide) _NavStrip(currentPage: widget.currentPage, onGo: _go),
          Expanded(child: widget.child),
        ],
      ),
    );
  }
}

// ── Top bar ──────────────────────────────────────────────────────

class _TopBar extends StatelessWidget {
  const _TopBar({
    required this.sessionName,
    required this.wide,
    required this.onMenu,
    required this.onLogout,
  });

  final String sessionName;
  final bool wide;
  final VoidCallback onMenu;
  final VoidCallback onLogout;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.white,
      padding: EdgeInsets.symmetric(horizontal: wide ? 24 : 12, vertical: 10),
      child: Row(
        children: [
          if (!wide)
            IconButton(
              tooltip: 'Menu',
              onPressed: onMenu,
              icon: const Icon(LucideIcons.menu, size: 22, color: PortalColors.ink),
            ),
          const _LogoRow(),
          const Spacer(),
          if (wide && sessionName.isNotEmpty) ...[
            Container(
              width: 34,
              height: 34,
              alignment: Alignment.center,
              decoration: const BoxDecoration(
                gradient: LinearGradient(colors: [PortalColors.green, PortalColors.blue]),
                shape: BoxShape.circle,
              ),
              child: Text(
                sessionName.characters.first.toUpperCase(),
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 15),
              ),
            ),
            const SizedBox(width: 10),
            Text(
              sessionName,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: PortalColors.ink),
            ),
            const SizedBox(width: 16),
          ],
          _LogoutButton(onLogout: onLogout, withLabel: wide),
        ],
      ),
    );
  }
}

class _LogoRow extends StatelessWidget {
  const _LogoRow();

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [PortalColors.green, PortalColors.blue]),
            borderRadius: BorderRadius.circular(10),
          ),
          child: const Icon(LucideIcons.shield, color: Colors.white, size: 19),
        ),
        const SizedBox(width: 10),
        RichText(
          text: TextSpan(
            style: DefaultTextStyle.of(context).style,
            children: const [
              TextSpan(
                text: 'DocLink ',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: PortalColors.ink),
              ),
              WidgetSpan(
                child: _AdminBadge(),
                alignment: PlaceholderAlignment.middle,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _AdminBadge extends StatelessWidget {
  const _AdminBadge();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(left: 6),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: PortalColors.blue.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(99),
      ),
      child: const Text(
        'Admin',
        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: PortalColors.blue),
      ),
    );
  }
}

class _LogoutButton extends StatelessWidget {
  const _LogoutButton({required this.onLogout, required this.withLabel});

  final VoidCallback onLogout;
  final bool withLabel;

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: onLogout,
      style: TextButton.styleFrom(foregroundColor: PortalColors.red),
      icon: const Icon(LucideIcons.logOut, size: 17),
      label: withLabel
          ? Text('Logout'.tr,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5))
          : const SizedBox.shrink(),
    );
  }
}

// ── Horizontal nav strip (desktop) ───────────────────────────────

class _NavStrip extends StatelessWidget {
  const _NavStrip({required this.currentPage, required this.onGo});

  final String currentPage;
  final ValueChanged<String> onGo;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Row(
        children: [
          for (final item in adminNavItems)
            InkWell(
              onTap: () => onGo(item.path),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      width: 3,
                      color: item.key == currentPage ? item.accent : Colors.transparent,
                    ),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      item.icon,
                      size: 15,
                      color: item.key == currentPage ? item.accent : PortalColors.muted,
                    ),
                    const SizedBox(width: 7),
                    Text(
                      item.label.tr,
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: item.key == currentPage ? item.accent : PortalColors.body,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          const SizedBox(width: 16),
          const Expanded(
            child: ColoredBox(
              color: PortalColors.line,
              child: SizedBox(height: 1),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Mobile drawer ────────────────────────────────────────────────

class _Drawer extends StatelessWidget {
  const _Drawer({
    required this.sessionName,
    required this.currentPage,
    required this.onLogout,
  });

  final String sessionName;
  final String currentPage;
  final VoidCallback onLogout;

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(16, 40, 16, 16),
            decoration: const BoxDecoration(color: PortalColors.ink),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  _LogoRowWhite(),
                  Spacer(),
                  Icon(LucideIcons.shield, color: Colors.white70, size: 18),
                ]),
                SizedBox(height: 14),
                Text(
                  'Admin Panel',
                  style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w900),
                ),
              ],
            ),
          ),
          if (sessionName.isNotEmpty)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.fromLTRB(12, 12, 12, 4),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: PortalColors.line),
              ),
              child: Row(children: [
                Container(
                  width: 36,
                  height: 36,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(colors: [PortalColors.green, PortalColors.blue]),
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    sessionName.characters.first.toUpperCase(),
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        sessionName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14, color: PortalColors.ink),
                      ),
                      const Text(
                        'System Controller',
                        style: TextStyle(fontSize: 11.5, color: PortalColors.muted),
                      ),
                    ],
                  ),
                ),
              ]),
            ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              children: [
                for (final item in adminNavItems)
                  ListTile(
                    leading: Icon(item.icon, size: 18, color: item.key == currentPage ? Colors.white : PortalColors.body),
                    title: Text(
                      item.label.tr,
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                        color: item.key == currentPage ? Colors.white : PortalColors.ink,
                      ),
                    ),
                    selected: item.key == currentPage,
                    selectedColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    tileColor: item.key == currentPage ? item.accent : null,
                    onTap: () {
                      Navigator.pop(context);
                      context.go(item.path);
                    },
                  ),
              ],
            ),
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(LucideIcons.logOut, size: 18, color: PortalColors.red),
            title: const Text(
              'Sign Out',
              style: TextStyle(fontWeight: FontWeight.w900, color: PortalColors.red, fontSize: 14.5),
            ),
            onTap: onLogout,
          ),
          const SizedBox(height: 10),
        ],
      ),
    );
  }
}

class _LogoRowWhite extends StatelessWidget {
  const _LogoRowWhite();

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [PortalColors.green, PortalColors.blue]),
            borderRadius: BorderRadius.circular(9),
          ),
          child: const Icon(LucideIcons.shield, color: Colors.white, size: 17),
        ),
        const SizedBox(width: 9),
        const Text(
          'DocLink',
          style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 17),
        ),
      ],
    );
  }
}
