import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../shared/widgets/announcement_banner.dart';
import '../../../shared/widgets/portal_ui.dart';
import 'doctor_ai_modal.dart';
import 'doctor_bottom_nav_bar.dart';
import '../../../core/l10n/app_lang.dart';

/// The frame every doctor screen shares: a white header (title + caption)
/// and, on the five main tabs, the bottom navigation.
///
/// Pass [tab] for a main tab; leave it null for a sub-page, which gets a
/// back arrow instead (falling back to [backTo] when there is nothing to pop).
class DoctorPage extends StatelessWidget {
  const DoctorPage({
    super.key,
    required this.title,
    required this.body,
    this.caption,
    this.tab,
    this.backTo = '/doctor/more',
    this.actions = const [],
    this.floatingActionButton,
    this.bottom,
  });

  final String title;
  final String? caption;
  final Widget body;
  final DoctorNavTab? tab;
  final String backTo;
  final List<Widget> actions;
  final Widget? floatingActionButton;

  /// Optional strip under the header (tabs, filters).
  final Widget? bottom;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PortalColors.page,
      body: Column(
        children: [
          Material(
            color: Colors.white,
            child: SafeArea(
              bottom: false,
              child: Container(
                decoration: const BoxDecoration(
                  border: Border(bottom: BorderSide(color: PortalColors.line)),
                ),
                child: Column(
                  children: [
                    SizedBox(
                      height: 60,
                      child: Row(
                        children: [
                          if (tab == null)
                            IconButton(
                              tooltip: 'Back'.tr,
                              icon: const Icon(LucideIcons.arrowLeft, size: 20, color: PortalColors.body),
                              onPressed: () => context.canPop() ? context.pop() : context.go(backTo),
                            )
                          else
                            const SizedBox(width: 18),
                          Expanded(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  title.tr.toUpperCase(),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 15.5,
                                    fontWeight: FontWeight.w900,
                                    color: PortalColors.ink,
                                    letterSpacing: -0.2,
                                  ),
                                ),
                                if (caption != null && caption!.isNotEmpty)
                                  Text(
                                    caption!,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: PortalColors.muted,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          ...actions,
                          const SizedBox(width: 6),
                        ],
                      ),
                    ),
                    ?bottom,
                  ],
                ),
              ),
            ),
          ),
          // Admin broadcasts (web layout renders the banner on every page).
          const AnnouncementBanner(role: 'doctors'),
          Expanded(child: body),
        ],
      ),
      // The Doctor AI launcher rides on every doctor screen (the web's
      // layout-level FAB), unless a screen brings its own action button.
      floatingActionButton: floatingActionButton ?? const DoctorAIFab(),
      bottomNavigationBar: tab == null ? null : DoctorBottomNavBar(activeTab: tab!),
    );
  }
}
