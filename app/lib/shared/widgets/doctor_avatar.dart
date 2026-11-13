import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/config/env.dart';
import '../../features/patient/models/doctor_model.dart';

/// A doctor's profile photo, or the web's placeholder (a grey user icon) when
/// the doctor has none or it fails to load. Fills its parent; clip it there.
class DoctorPhoto extends StatelessWidget {
  const DoctorPhoto({
    super.key,
    required this.doctor,
    this.width = 256,
    this.placeholderIconSize = 32,
    this.placeholderColor = const Color(0xFFCBD5E1), // slate-300
    this.placeholderBackground,
  });

  final DoctorModel doctor;

  /// Requested pixel width (used for Cloudinary resizing).
  final int width;
  final double placeholderIconSize;
  final Color placeholderColor;
  final Color? placeholderBackground;

  @override
  Widget build(BuildContext context) {
    final url = doctor.profileImageUrl(Env.serverOrigin, width: width);
    final placeholder = ColoredBox(
      color: placeholderBackground ?? Colors.transparent,
      child: Center(
        child: Icon(LucideIcons.user, size: placeholderIconSize, color: placeholderColor),
      ),
    );
    if (url == null) return placeholder;
    return CachedNetworkImage(
      imageUrl: url,
      fit: BoxFit.cover,
      width: double.infinity,
      height: double.infinity,
      fadeInDuration: const Duration(milliseconds: 150),
      placeholder: (_, _) => placeholder,
      errorWidget: (_, _, _) => placeholder,
    );
  }
}
