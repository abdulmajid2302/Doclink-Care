import 'package:flutter/material.dart';

/// Typography facts measured on the running web app (not only read from CSS).
///
/// The web's page root carries Tailwind's `font-sans`, whose default stack is
/// the platform system font, so both body text and headings render in Roboto
/// on an Android phone. Headings (`h1`–`h6`) are weight 900 (`font-black`).
class WebType {
  WebType._();

  /// The family Android resolves the web's heading stack to.
  static const String headingFamily = 'Roboto';

  /// A web heading (`h1`–`h6` with `font-black`).
  static TextStyle heading({
    required double size,
    Color? color,
    double? letterSpacing,
    double? height,
  }) {
    return TextStyle(
      fontFamily: headingFamily,
      fontSize: size,
      fontWeight: FontWeight.w900,
      letterSpacing: letterSpacing,
      height: height,
      color: color,
    );
  }
}
