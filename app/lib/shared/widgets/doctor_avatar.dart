import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';

/// Circular doctor profile avatar for dashboard headers and sidebars.
class DoctorAvatar extends StatelessWidget {
  const DoctorAvatar({
    super.key,
    this.doctor,
    this.size = 40,
    this.imageUrl,
  });

  final Map<String, dynamic>? doctor;
  final double size;
  final String? imageUrl;

  String? get _resolvedImageUrl {
    final raw = imageUrl ?? doctor?['profileImage']?.toString();
    if (raw == null || raw.isEmpty || raw.contains('dicebear')) return null;
    if (raw.startsWith('http')) return raw;
    return null;
  }

  String get _initial {
    final name = doctor?['name']?.toString().trim();
    if (name != null && name.isNotEmpty) {
      return name.replaceAll(RegExp(r'^(Dr\.|Dr)\s*', caseSensitive: false), '')[0].toUpperCase();
    }
    return 'D';
  }

  @override
  Widget build(BuildContext context) {
    final url = _resolvedImageUrl;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: AppColors.docLinkBlue.withValues(alpha: 0.1),
        border: Border.all(color: AppColors.white, width: 2),
        boxShadow: [
          BoxShadow(
            color: AppColors.navy.withValues(alpha: 0.08),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: url != null
          ? CachedNetworkImage(imageUrl: url, fit: BoxFit.cover)
          : Center(
              child: url == null && doctor == null
                  ? Image.asset(
                      AppConstants.docLinkLogoAsset,
                      width: size * 0.5,
                      height: size * 0.5,
                      errorBuilder: (_, __, ___) => _initialFallback(),
                    )
                  : _initialFallback(),
            ),
    );
  }

  Widget _initialFallback() {
    return Text(
      _initial,
      style: TextStyle(
        color: AppColors.docLinkBlue,
        fontWeight: FontWeight.w900,
        fontSize: size * 0.38,
      ),
    );
  }
}
