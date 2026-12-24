import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';

/// What the patient confirmed in the pin picker.
class PinnedLocation {
  const PinnedLocation({
    required this.lat,
    required this.lng,
    required this.city,
    required this.address,
  });

  final double lat;
  final double lng;
  final String city;
  final String address;
}

/// Foodpanda / InDrive style location picker — the web's
/// `LocationPinPickerModal`, ported to Flutter with OpenStreetMap so it
/// works on every platform without an API key (the web build needs a
/// Google Maps key it does not ship).
///
/// Full-screen page: search an area, drop in with GPS, or drag the map —
/// the pin stays centered and the address updates as the map moves.
class LocationPinPickerPage extends StatefulWidget {
  const LocationPinPickerPage({
    super.key,
    this.initialLat,
    this.initialLng,
    this.initialCity = '',
  });

  final double? initialLat;
  final double? initialLng;
  final String initialCity;

  /// Opens the picker full-screen and returns the confirmed pin, or null
  /// when the patient backs out.
  static Future<PinnedLocation?> show(
    BuildContext context, {
    double? initialLat,
    double? initialLng,
    String initialCity = '',
  }) {
    return Navigator.of(context, rootNavigator: true).push<PinnedLocation>(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => LocationPinPickerPage(
          initialLat: initialLat,
          initialLng: initialLng,
          initialCity: initialCity,
        ),
      ),
    );
  }

  @override
  State<LocationPinPickerPage> createState() => _LocationPinPickerPageState();
}

class _LocationPinPickerPageState extends State<LocationPinPickerPage> {
  /// Same major-city list the profile and AI assistant use, so a pin in a
  /// known city resolves to the exact spelling the rest of the app filters on.
  static const Set<String> _majorCities = {
    'Karachi',
    'Lahore',
    'Islamabad',
    'Rawalpindi',
    'Faisalabad',
    'Multan',
    'Peshawar',
    'Quetta',
    'Hyderabad',
    'Sialkot',
    'Gujranwala',
    'Bahawalpur',
    'Sargodha',
    'Sukkur',
    'Larkana',
  };

  static const LatLng _defaultCenter = LatLng(24.8607, 67.0011); // Karachi

  final _mapController = MapController();
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  late LatLng _center;
  double _zoom = 13;
  String _address = '';
  String _city = '';
  bool _geocoding = false;
  bool _gpsLoading = false;
  bool _searching = false;
  Timer? _geoDebounce;
  Timer? _searchDebounce;

  /// Monotonic ids so a slow response never overwrites a newer one.
  int _geoSeq = 0;
  int _searchSeq = 0;
  List<Map<String, String>> _results = const [];

  @override
  void initState() {
    super.initState();
    _city = widget.initialCity;
    final hasPin = widget.initialLat != null && widget.initialLng != null;
    _center = hasPin
        ? LatLng(widget.initialLat!, widget.initialLng!)
        : _defaultCenter;
    _zoom = hasPin ? 17 : 13;

    if (hasPin) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _reverseGeocode(_center);
      });
    } else {
      // No remembered pin yet — try GPS first, like the web does.
      WidgetsBinding.instance.addPostFrameCallback((_) => _useGps());
    }
  }

  @override
  void dispose() {
    _geoDebounce?.cancel();
    _searchDebounce?.cancel();
    _searchCtrl.dispose();
    _scrollCtrl.dispose();
    _mapController.dispose();
    super.dispose();
  }

  // ── Geocoding ────────────────────────────────────────────────

  Map<String, String> get _headers => kIsWeb
      ? const {}
      : const {'User-Agent': 'DocLink/1.0 (patient location picker)'};

  void _scheduleGeocode(LatLng pos) {
    _geoDebounce?.cancel();
    _geoDebounce = Timer(const Duration(milliseconds: 450), () {
      _reverseGeocode(pos);
    });
  }

  Future<void> _reverseGeocode(LatLng pos) async {
    final seq = ++_geoSeq;
    if (mounted) setState(() => _geocoding = true);
    try {
      final uri = Uri.parse(
        'https://nominatim.openstreetmap.org/reverse'
        '?format=jsonv2&zoom=18&addressdetails=1'
        '&lat=${pos.latitude}&lon=${pos.longitude}',
      );
      final res =
          await http.get(uri, headers: _headers).timeout(const Duration(seconds: 8));
      if (!mounted || seq != _geoSeq) return;
      if (res.statusCode != 200) return;
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      final addr = body['address'] as Map<String, dynamic>? ?? {};

      String pick(List<String> keys) {
        for (final k in keys) {
          final v = addr[k];
          if (v is String && v.isNotEmpty) return v;
        }
        return '';
      }

      final city = _canonicalCity(
        pick(['city', 'town', 'village', 'hamlet', 'municipality']),
      );
      final street = pick([
        'road',
        'neighbourhood',
        'suburb',
        'quarter',
        'pedestrian',
        'locality',
      ]);
      final state = pick(['state', 'region']);
      final parts = [
        if (street.isNotEmpty) street,
        if (city.isNotEmpty) city,
        if (state.isNotEmpty) state,
      ];
      setState(() {
        if (city.isNotEmpty) _city = city;
        _address = parts.isNotEmpty
            ? parts.join(', ')
            : '${pos.latitude.toStringAsFixed(5)}, ${pos.longitude.toStringAsFixed(5)}';
      });
    } catch (_) {
      // Offline or rate-limited: keep the coordinates as the address.
      if (!mounted || seq != _geoSeq) return;
      setState(() {
        _address =
            '${pos.latitude.toStringAsFixed(5)}, ${pos.longitude.toStringAsFixed(5)}';
      });
    } finally {
      if (mounted && seq == _geoSeq) setState(() => _geocoding = false);
    }
  }

  String _canonicalCity(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return '';
    for (final c in _majorCities) {
      if (c.toLowerCase() == trimmed.toLowerCase()) return c;
    }
    return trimmed;
  }

  // ── GPS ──────────────────────────────────────────────────────

  Future<void> _useGps() async {
    if (_gpsLoading) return;
    setState(() => _gpsLoading = true);
    try {
      var serviceOn = false;
      try {
        serviceOn = await Geolocator.isLocationServiceEnabled();
      } catch (_) {}
      if (!serviceOn) throw Exception('location service off');

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission != LocationPermission.whileInUse &&
          permission != LocationPermission.always) {
        throw Exception('permission denied');
      }

      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 6),
        ),
      );
      final target = LatLng(pos.latitude, pos.longitude);
      if (!mounted) return;
      setState(() {
        _center = target;
        _zoom = 17;
      });
      _mapController.move(target, 17);
      await _reverseGeocode(target);
      if (mounted && pos.accuracy.isFinite) {
        _toast('GPS locked (~${pos.accuracy.round()}m)');
      }
    } catch (_) {
      if (mounted) {
        _toast('Could not get GPS. Drag the map to place the pin.');
      }
    } finally {
      if (mounted) setState(() => _gpsLoading = false);
    }
  }

  void _toast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message, style: const TextStyle(fontWeight: FontWeight.w700)),
          backgroundColor: AppColors.slate800,
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  // ── Search ───────────────────────────────────────────────────

  void _onSearchChanged(String query) {
    _searchDebounce?.cancel();
    final q = query.trim();
    if (q.length < 3) {
      setState(() => _results = const []);
      return;
    }
    _searchDebounce = Timer(const Duration(milliseconds: 450), () => _search(q));
  }

  Future<void> _search(String query) async {
    final seq = ++_searchSeq;
    if (mounted) setState(() => _searching = true);
    try {
      final uri = Uri.parse(
        'https://nominatim.openstreetmap.org/search'
        '?format=jsonv2&limit=5&countrycodes=pk&q=${Uri.encodeQueryComponent(query)}',
      );
      final res =
          await http.get(uri, headers: _headers).timeout(const Duration(seconds: 8));
      if (!mounted || seq != _searchSeq) return;
      if (res.statusCode != 200) {
        setState(() => _results = const []);
        return;
      }
      final list = jsonDecode(res.body) as List<dynamic>;
      setState(() {
        _results = list
            .whereType<Map<String, dynamic>>()
            .map(
              (m) => {
                'label': (m['display_name'] ?? '').toString(),
                'lat': (m['lat'] ?? '').toString(),
                'lon': (m['lon'] ?? '').toString(),
              },
            )
            .where((m) => m['label']!.isNotEmpty && m['lat']!.isNotEmpty)
            .toList();
      });
    } catch (_) {
      if (mounted && seq == _searchSeq) setState(() => _results = const []);
    } finally {
      if (mounted && seq == _searchSeq) setState(() => _searching = false);
    }
  }

  void _pickResult(Map<String, String> result) {
    final lat = double.tryParse(result['lat'] ?? '');
    final lon = double.tryParse(result['lon'] ?? '');
    if (lat == null || lon == null) return;
    final target = LatLng(lat, lon);
    FocusScope.of(context).unfocus();
    setState(() {
      _center = target;
      _zoom = 17;
      _results = const [];
      _searchCtrl.text = result['label']!.split(',').first;
    });
    _mapController.move(target, 17);
    _reverseGeocode(target);
  }

  // ── Confirm ──────────────────────────────────────────────────

  void _confirm() {
    if (_geocoding) return;
    final city = _canonicalCity(_city) ==
            ''
        ? (widget.initialCity.isEmpty ? 'Karachi' : widget.initialCity)
        : _canonicalCity(_city);
    Navigator.of(context).pop(
      PinnedLocation(
        lat: _center.latitude,
        lng: _center.longitude,
        city: city,
        address: _address.isEmpty ? city : _address,
      ),
    );
  }

  // ── UI ───────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? AppColors.slate950 : Colors.white;
    final line = isDark ? AppColors.slate800 : AppColors.slate100;
    final ink = isDark ? Colors.white : AppColors.slate900;
    final muted = AppColors.slate400;

    return Scaffold(
      backgroundColor: bg,
      body: SafeArea(
        child: Column(
          children: [
            // Header
            Container(
              padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: line)),
                color: bg,
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'SET YOUR LOCATION'.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.6,
                            color: ink,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Move the map — the pin marks your exact spot'.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: muted),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    tooltip: 'Close'.tr,
                    icon: Icon(LucideIcons.x, size: 20, color: muted),
                  ),
                ],
              ),
            ),

            // Search + GPS
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
              child: Column(
                children: [
                  TextField(
                    controller: _searchCtrl,
                    onChanged: _onSearchChanged,
                    textInputAction: TextInputAction.search,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: ink,
                    ),
                    decoration: InputDecoration(
                      isDense: true,
                      hintText: 'Search area, street, or landmark...'.tr,
                      hintStyle: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: muted),
                      prefixIcon: Icon(LucideIcons.search, size: 17, color: muted),
                      suffixIcon: _searching
                          ? const Padding(
                              padding: EdgeInsets.all(12),
                              child: SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              ),
                            )
                          : (_searchCtrl.text.isNotEmpty
                              ? IconButton(
                                  icon: Icon(LucideIcons.x, size: 16, color: muted),
                                  onPressed: () {
                                    _searchCtrl.clear();
                                    setState(() => _results = const []);
                                  },
                                )
                              : null),
                      filled: true,
                      fillColor: isDark ? AppColors.slate900 : AppColors.slate50,
                      contentPadding: const EdgeInsets.symmetric(vertical: 12),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(color: line),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(color: line),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: AppColors.primary, width: 1.4),
                      ),
                    ),
                  ),
                  if (_results.isNotEmpty)
                    Container(
                      margin: const EdgeInsets.only(top: 6),
                      constraints: const BoxConstraints(maxHeight: 176),
                      decoration: BoxDecoration(
                        color: bg,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: line),
                        boxShadow: AppColors.shadowSoft,
                      ),
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        shrinkWrap: true,
                        itemCount: _results.length,
                        itemBuilder: (_, i) {
                          final r = _results[i];
                          return ListTile(
                            dense: true,
                            onTap: () => _pickResult(r),
                            leading: const Icon(
                              LucideIcons.mapPin,
                              size: 16,
                              color: AppColors.primary,
                            ),
                            title: Text(
                              r['label']!,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: ink,
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: _gpsLoading ? null : _useGps,
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.primary,
                        side: BorderSide(color: AppColors.primary.withValues(alpha: 0.3)),
                        backgroundColor: AppColors.primary.withValues(alpha: 0.08),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: _gpsLoading
                          ? const SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(LucideIcons.navigation, size: 15),
                      label: Text(
                        'USE MY CURRENT GPS'.tr,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Map + fixed center pin
            Expanded(
              child: Stack(
                children: [
                  FlutterMap(
                    mapController: _mapController,
                    options: MapOptions(
                      initialCenter: _center,
                      initialZoom: _zoom,
                      onPositionChanged: (pos, hasGesture) {
                        _center = pos.center;
                        _zoom = pos.zoom;
                        if (hasGesture) _scheduleGeocode(pos.center);
                      },
                      interactionOptions: const InteractionOptions(
                        flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
                      ),
                    ),
                    children: [
                      TileLayer(
                        urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.doclink.app',
                      ),
                    ],
                  ),
                  // Fixed center pin (Foodpanda style): the map moves
                  // beneath it, the pin never drifts.
                  const IgnorePointer(
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            LucideIcons.mapPin,
                            size: 44,
                            color: AppColors.primary,
                            shadows: [Shadow(color: Color(0x66000000), blurRadius: 8)],
                          ),
                          SizedBox(height: 2),
                          Icon(
                            Icons.arrow_drop_down,
                            size: 22,
                            color: AppColors.primary,
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (_geocoding)
                    Positioned(
                      top: 12,
                      left: 0,
                      right: 0,
                      child: Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: (isDark ? AppColors.slate900 : Colors.white)
                                .withValues(alpha: 0.95),
                            borderRadius: BorderRadius.circular(999),
                            boxShadow: AppColors.shadowSoft,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const SizedBox(
                                width: 12,
                                height: 12,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: AppColors.primary,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Updating address...'.tr,
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.6,
                                  color: AppColors.primary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),

            // Bottom confirm sheet
            Container(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              decoration: BoxDecoration(
                color: bg,
                border: Border(top: BorderSide(color: line)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.06),
                    blurRadius: 18,
                    offset: const Offset(0, -6),
                  ),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: const Color(0xFF7ED957).withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(
                          LucideIcons.circleCheck,
                          size: 20,
                          color: Color(0xFF4E9E2F),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _city.isEmpty
                                  ? 'PIN LOCATION'.tr
                                  : '$_city · ${'PIN LOCATION'.tr}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.8,
                                color: muted,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              _address.isEmpty
                                  ? 'Move the map to set your exact spot'.tr
                                  : _address,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                                color: ink,
                                height: 1.3,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _confirm,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        disabledBackgroundColor: AppColors.primary.withValues(alpha: 0.5),
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                        elevation: 0,
                      ),
                      child: Text(
                        'CONFIRM LOCATION'.tr,
                        style: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
