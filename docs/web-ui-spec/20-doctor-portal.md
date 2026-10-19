# DocLink — Doctor Portal UI mapping (web → Flutter app)

Scope: `app/lib/features/doctor/**` (home, appointments, patients, clinics, profile,
settings, `widgets/doctor_bottom_nav_bar.dart`), restyled to match the web frontend
exactly. Rules applied (see `00-global-design-system.md`):

- Inter; web `font-black` → `FontWeight.w900` (bundled 900 face = ExtraBold render).
- Phone root scale ×0.85 for **rem-based** Tailwind utilities; literal `text-[Npx]` unchanged.
- `letterSpacing = fontSize × em` of the tracking class.
- Colours/shadows from `AppColors`; radii/spacing from `AppDimensions` — no new hex.
- Widget tree, text content and callbacks unchanged — styling values only.

Conversion table used throughout: `text-xs`→10.2 · `text-sm`→11.9 · `text-base`→13.6 ·
`text-lg`→15.3 · `text-xl`→17 · `text-2xl`→20.4 · `text-3xl`→25.5 ·
`rounded-lg`→`radiusLg`(7) · `rounded-xl`→`radiusXl`(10) · `rounded-2xl`→`radiusXxl`(14) ·
`rounded-3xl`→`radiusCard`(20) · `rounded-[2rem]`→`radiusCardLg`(27) ·
`rounded-[2.5rem]`→`radiusModal`(34) · `rounded-full`→`radiusFull`(999) ·
`p-4`→13.6 · `px-4`→13.6 · `px-6`→20.4 · `p-6`→20.4 · `p-8`→27.2 · `py-3.5`→11.9 ·
`py-2.5`→8.5 · `gap-2`→6.8 · `gap-3`→10.2 · `gap-4`→13.6 · `gap-6`→20.4 · `space-y-8`→27.2.

Status/brand colour mapping: `blue-500`→`AppColors.info` · `blue-600`→`AppColors.infoText` ·
`blue-50`→`AppColors.primaryLight` · `green-500`→`AppColors.success` ·
`red-50`→`AppColors.dangerSurface` · `red-600`→`AppColors.red600` · `emerald-50/600`→
`AppColors.successSurface`/`successText` · `gray-900`→`AppColors.textPrimary` ·
`slate-100`→`AppColors.textDarkPrimary` (dark side).

Every change carries an inline `// Web: ...` comment in the Dart source.

---

## 1. `doctor_home_screen.dart`
Web: `components/doctor/DoctorDashboardLayout.jsx` (header/sidebar), `pages/doctor/DoctorHome.jsx`,
`components/doctor/DashboardStats.jsx`, `components/doctor/RecentAppointments.jsx`.

| Element | Web class / CSS | Flutter value |
|---|---|---|
| Header shell | `px-4` + `border-b border-gray-100` | `EdgeInsets.symmetric(h: 13.6, v: paddingLg)`; border `AppColors.cardBorderLight` / `cardBorderDark`, `AppColors.shadowSoft` |
| Logo box | `w-10 h-10 rounded-xl bg-white shadow-xl` | `34×34`, `AppDimensions.radiusXl`, `AppColors.shadowElevated`, `secondaryGradient`, glyph 22 (was 48/16) |
| Doctor name | `text-sm font-black text-[#0f172a]` | `fontSize 11.9, w900, AppColors.textPrimary` / `textDarkPrimary` (was 13/black87) |
| Specialization | `text-[9px] font-black uppercase tracking-widest text-gray-400` | `9, w900, letterSpacing 0.9, slate400` (arbitrary px kept) |
| PMDC chip | `text-[10px] font-black uppercase tracking-wide` | `10, w900, letterSpacing 0.25, AppColors.emerald`, padding `h6.8 v3.4`, `radiusLg` |
| Main scroll | `p-4 lg:p-10` → phone | `EdgeInsets.all(13.6)` |
| Emergency toggle | `rounded-xl border bg-red-50 text-red-600 border-red-100` | `radiusXl`, fill `AppColors.dangerSurface`, border `red600@0.3` (inactive: white/slate800 + card borders) |
| Toggle title | `text-sm font-black text-red-600` | `11.9, w900, AppColors.red600` (inactive `textPrimary`) |
| Toggle hint | `text-xs text-gray-400` | `10.2, slate500` / `textDarkSecondary` |
| Section micro-label | `text-[10px] font-black uppercase tracking-widest text-slate-400` | `10, w900, letterSpacing 1.0, slate400` (×3: Practice Hub / Quick actions / recent list) |
| "View All" | `text-sm font-bold text-[#38b6ff]` | `11.9, w700, AppColors.primary` |
| Header icon buttons | `p-2.5 rounded-xl bg-gray-50 text-gray-600` | `38×38`, `radiusXl`, fill `slate50` / `slate800`, glyph 20 `slate600` / `textDarkSecondary` |
| Stat card | `rounded-2xl p-6 shadow-sm border border-gray-100` | `radiusXxl`, `EdgeInsets.all(20.4)`, `shadowSoft`, border `cardBorderLight`/`cardBorderDark` |
| Stat icon chip | `p-3 rounded-xl shadow-lg` | `36×36`, `radiusXl`, tint `@0.1`, `shadowElevated`, glyph 18 |
| Stat value | `text-3xl font-bold text-gray-900 tracking-tight` | `25.5, w700, letterSpacing -0.64, textPrimary` / `textDarkPrimary` |
| Stat label | `text-sm font-semibold text-gray-500` | `11.9, w600, slate500 / textDarkSecondary, height 1.3` |
| Quick-action card | `rounded-2xl shadow border-slate-100` | `radiusXxl`, `EdgeInsets.all(13.6)`, `shadowCard`, border `cardBorder*` |
| Quick-action icon chip | `rounded-xl` | `radiusXl`, tint `@0.12`, glyph 18 |
| Quick-action title | `text-sm font-black text-slate-900` | `11.9, w900, textPrimary` |
| Quick-action subtitle | `text-xs text-slate-500` | `10.2, slate500 / textDarkSecondary` |
| Appointment date | `text-sm font-black tracking-tight` | `11.9, w900, letterSpacing -0.3, AppColors.primary` |
| Patient name | `text-sm font-black text-slate-800` | `11.9, w900, slate800 / textDarkPrimary` |
| Meta line | `text-[10px] font-black uppercase tracking-widest text-slate-400` | `10, w900, letterSpacing 1.0, slate400` |
| Status pill | `px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest` + 1px status border | `radiusFull`, `border: statusColor@0.2`, fill `statusColor@0.1`, `10 / w900 / +1.0` |

## 2. `doctor_appointments_screen.dart`
Web: `pages/doctor/DoctorAppointments.jsx` (+ `components/doctor/PrescriptionModal.jsx`).

| Element | Web class | Flutter value |
|---|---|---|
| Page heading (app bar) | `text-3xl font-black text-gray-900 tracking-tight` | `25.5, w900, letterSpacing -0.64` (was 14/w700) |
| Search header | `p-4` | `EdgeInsets.fromLTRB(13.6, 10.2, 13.6, 10.2)` |
| Search field | navbar input `bg-gray-50 rounded-xl text-sm border-none` | height `44`, `radiusXl`, fill `slate50`/`slate800`, text+hint `11.9`, hint `slate400`, icon 16 `AppColors.primary`, gap `10.2` |
| Status tabs container | `bg-gray-100 p-1 rounded-2xl` | unselected fill `slate100`/`slate800` |
| Status tab pill | `px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider` | padding `h17 v8.5`, `radiusXl`, `11 / w900 / 0.55`; selected white/`slate700` + `shadowSoft`, text `AppColors.primary` |
| Empty state icon | `w-16 h-16 text-slate-200` | `size 54.4`, `AppColors.slate200`, gap `13.6` |
| Empty state text | `font-black uppercase tracking-widest text-sm text-slate-400` | `11.9, w900, letterSpacing 1.19, slate400`/`slate600` |
| Status pill surfaces | `emerald-50/600`, `amber-50/600`, `blue-50/600`, `slate-50/500` | `successSurface/successText`, `warningSurface/warningText`, `infoSurface/infoText`, `slate50/slate500` |
| List card | `rounded-2xl border-gray-100 shadow` | `radiusXxl`, `EdgeInsets.fromLTRB(20.4, 13.6, 20.4, 13.6)`, border `cardBorder*`, `shadowCard` |
| Token chip | `rounded-lg text-[9px] font-black uppercase tracking-widest` | padding `h6.8 v3.4`, `radiusLg`, `9 / w900 / +0.9`, `secondary@0.1` fill + `@0.2` border |
| Patient name cell | `text-sm font-medium text-gray-900` | `11.9, w500, slate900` / white |
| Status pill | `px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest` | padding `h10.2 v3.4`, `radiusXl`, `10 / w900 / +1.0`, `statusSurface` fill+border |
| Meta cell | `text-xs text-gray-500` | `10.2, AppColors.slate500`, gap `5.1`, icon `13` |
| Date cell | `text-sm text-gray-900` | `11.9, w500, slate900`/`slate200` |
| Reason cell | `text-sm text-gray-500` | `11.9, slate500`/`slate300, height 1.35`, gap `13.6` |
| Row action buttons | `px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest` | padding `h10.2 v5.1`, `radiusXl`, `10 / w900 / +1.0`, gap `6.8` |
| Prescription sheet | `rounded-[2.5rem]` top corners | `AppDimensions.radiusModal`(34), body padding `EdgeInsets.fromLTRB(20.4, 16, 20.4, viewInsets+20.4)` |
| Sheet icon chip | `rounded-xl` | `AppColors.primaryLight`, `radiusXl`, glyph 18 |
| Sheet title | `text-lg font-black text-slate-800 tracking-tight` | `15.3, w900, letterSpacing -0.38, slate900` |
| Sheet subtitle | `text-sm text-slate-400` | `11.9, AppColors.slate400` |
| Field labels | `text-sm font-bold tracking-wide` | `11.9, w700, letterSpacing 0.3, slate700`/`white70`, gap `6` |
| Text fields | `bg-gray-50 dark:bg-slate-800 rounded-xl` | fill `slate50`/`slate800`, `radiusXl`, text+hint `11.9`, hint `slate400` |
| Sheet save button | `rounded-xl font-black uppercase tracking-wider px-6 py-3.5` | `radiusXl`, `13.6 / w900 / 0.68`, fill `AppColors.emerald` |

## 3. `doctor_patients_screen.dart`
Web: `pages/doctor/DoctorPatients.jsx` (+ `components/doctor/PatientDetailsModal.jsx`).

| Element | Web class | Flutter value |
|---|---|---|
| Page heading (app bar) | `text-3xl font-black text-[#0f172a] tracking-tight` | `25.5, w900, letterSpacing -0.64` |
| Search bar | `pl-12 pr-4 py-4 bg-white border-2 border-slate-100 rounded-[1.5rem] text-sm font-bold text-slate-700 shadow-sm` | height `46`, `EdgeInsets.all(13.6)` shell, `radiusCard`, `Border.all(cardBorder/slate100, 2)`, `shadowSoft`, text `11.9/w700 slate700`, hint `11.9 slate400`, icon 20 `slate400` |
| List padding | `p-4` | `EdgeInsets.all(13.6)` |
| Empty icon | slate-300 icon in slate-50 circle | `size 48, AppColors.slate300`, gap `13.6` |
| Empty title | `text-xl font-black uppercase text-slate-900` | `17, w900, slate900` / `slate300` |
| Patient card | `rounded-[2.5rem] p-8 border-2 border-slate-50` | `AppDimensions.radiusModal`(34), `EdgeInsets.all(20.4)`, `Border.all(…, 2)` |
| Avatar | `w-16 h-16 rounded-2xl … text-xl font-black` | `54.4`, `radiusXxl`, fill `primary@0.12`, letter `17 / w900` |
| Patient name | `text-lg font-black` | `15.3, w900`, gap `6.8` |
| Blood-group chip | `rounded-full font-black text-[10px] tracking-wide` | `radiusFull`, `10 / w900`, padding `h6.8 v3.4`, `successSurface` |
| Meta line 1 | `text-xs font-bold text-slate-400` | `10.2, w700, AppColors.slate400`, gap `3.4` |
| Meta line 2 (condition) | `text-xs font-bold text-slate-500` | `10.2, w700, slate500` / `slate300` |
| Detail label | `text-xs text-slate-400` | `10.2, AppColors.slate400` |
| Detail value | `text-sm font-bold text-slate-900` | `11.9, w700, slate900` / white |
| Detail sheet icon chip | `rounded-2xl` | `AppColors.primaryLight`, `AppDimensions.radiusXxl` |
| Detail sheet title | `text-xl font-black tracking-tight` | `17, w900, letterSpacing -0.43, slate900` |
| Detail sheet subtitle | `text-sm text-slate-400` | `11.9, AppColors.slate400` |
| Vault button | `rounded-2xl font-black uppercase tracking-wider px-6 py-3.5` | `radiusXxl`, `13.6 / w900 / 0.68`, padding `v11.9`, fill `AppColors.primary` |

## 4. `doctor_clinics_screen.dart`
Web: `pages/doctor/ManageClinics.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Page heading (app bar) | `text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight` | `25.5, w900, letterSpacing -0.64, textPrimary` / `textDarkPrimary` (was 12/1.5) |
| Page description | `text-slate-500 dark:text-slate-400 mt-2 font-medium` (base) | `13.6, w500, textSecondary` / `textDarkSecondary` (was 10/w700 green) |
| "Add Clinic" (app bar) | `px-8 py-3.5 bg-gradient-to-r from-[#38b6ff] to-blue-600 rounded-2xl font-black uppercase tracking-wider shadow-xl` | `radiusXxl`, `11.9 / w900 / 0.68`, fill `AppColors.primary`; app-bar padding kept compact (`h14 v8`) so the heading still fits |
| Search row | `p-4` | `EdgeInsets.all(13.6)` |
| Search input | `bg-gray-50 dark:bg-slate-800 border-none rounded-xl text-sm placeholder:text-gray-400` + `pl-11 pr-4 py-2.5` | `radiusXl`, `borderSide: none`, fill `slate50`/`slate800`, hint `11.9 slate400`, contentPadding `h13.6 v8.5` |
| List padding | `p-4` | `EdgeInsets.all(13.6)` |
| Empty icon | `w-16 h-16 text-slate-300 dark:text-slate-700 mb-4` | `size 54.4`, `slate300`/`slate700`, gap `13.6` |
| Empty title | `text-xl font-bold text-gray-900 dark:text-slate-100 mb-2` | `17, w700, textPrimary`/`textDarkPrimary`, gap `6.8` |
| Empty body | `text-slate-500 dark:text-slate-400` (base) | `13.6, textSecondary`/`textDarkSecondary` |
| Clinic card | `bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-6` (grid `gap-6`) | `radiusCard`(20), `shadowDeep`, `Border.all(…, 2)`, card gap `margin-bottom 20.4`, header `EdgeInsets.fromLTRB(20.4,20.4,20.4,0)`, body `EdgeInsets.fromLTRB(20.4,13.6,20.4,20.4)` |
| Card header band | *(no band on web)* | header surface set to `Colors.transparent` |
| Card icon chip | `w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20`, icon `w-6 h-6 text-blue-500` | `40.8` (padding `10.2`), `radiusXl`, fill `primaryLight` / `info@0.2`, glyph `20.4 AppColors.info` (was blue box + white glyph) |
| Clinic name | `font-black text-lg text-gray-900 dark:text-slate-100` | `15.3, w900, textPrimary`/`textDarkPrimary` (was 14) |
| City line | `text-sm text-slate-500 dark:text-slate-400` (plain text, no badge) | `11.9, w400, textSecondary`/`textDarkSecondary`, badge surface → `Colors.transparent` (was emerald pill @10/w800) |
| "Verified Facility" | `text-xs font-bold` | `10.2, w700, AppColors.primary` |
| Address row | `flex items-start gap-2 text-sm`; `MapPin w-4 h-4 text-slate-400`; `text-slate-600 dark:text-slate-400` | gap `6.8`, glyph `16 slate400`, text `11.9, w400, slate600`/`slate400`, row gap `10.2` (`space-y-3`) |
| Fee pill | `text-sm font-bold` (icon `text-green-500`) | `11.9, w700, AppColors.emerald`, inner gap `6.8` |
| Duration pill | `text-sm font-bold` | `11.9, w700, AppColors.primary`, pill gap `6.8` |
| Timings row | `flex items-center gap-2 text-sm text-slate-600 …`, `Clock text-blue-500` | surface `slate50`/`slate800`, `radiusXl`, padding `10.2`, gap `6.8`, glyph `15 AppColors.info`, text `11.9, w400, slate600`/`slate400`, gap above `13.6` (`pt-4`) |
| Edit button | `flex-1 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl font-bold` | fill `primaryLight`/`info@0.2`, fg `infoText`/`primary`, `radiusXl`, padding `h13.6 v8.5`, `13.6 / w700`, `side: none` (was an outlined primary button) |
| Delete button | `flex-1 px-4 py-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 … rounded-xl font-bold` | fill `dangerSurface`/`emergency@0.2`, glyph `AppColors.red600`, radius `16 → radiusXl`, gap `6.8` |
| Add/Edit sheet shell | `bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2` | top corners `radiusCard`(20), `AppColors.shadowModal` (was radius 32, no shadow) |
| Sheet header | `sticky top-0 p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white z-10` | `EdgeInsets.all(20.4)`, `LinearGradient([AppColors.info, AppColors.infoText])`, top corners `radiusCard` (was a 8 % blue tint with black text) |
| Header icon chip | `w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl` | padding `10.2`, `white@0.2`, `radiusXl`, glyph `20.4 white` |
| Sheet title | `text-2xl font-black uppercase tracking-tight` | `20.4, w900, letterSpacing -0.51, Colors.white` (was 16) |
| Sheet subtitle | `text-blue-100 text-sm font-bold mt-1` | `11.9, w700, AppColors.infoSurface` |
| Sheet close button | `p-2 bg-white/10 hover:bg-white/20 rounded-xl` | `white@0.1` fill, `radiusXl`, glyph 20 white |
| Sheet body | `p-8 space-y-8` | `EdgeInsets.all(27.2)`; block gaps `20.4` (`space-y-6`), section gaps `27.2`, footer `20.4` (`pt-6 border-t-2`) |
| Section heading | `text-lg font-black uppercase tracking-tight` | `15.3, w900, letterSpacing -0.38` (was 12/w800) |
| Field label | `text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide` | `11.9, w700, letterSpacing 0.6, slate700`/`slate300`, gap `6.8` |
| Input | `w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 border-transparent rounded-xl font-medium text-gray-900 dark:text-slate-100` | `radiusXl`, fill `slate50`/`slate800`, contentPadding `h13.6 v11.9`, text `13.6 / w500 / slate900`/`slate100`, placeholder `13.6 / w500 / slate400` (was 13/12 + slate100) |
| Duration / day chips | `text-sm font-bold` | label `11.9, w700` (was 12/w700 and 11/w800) |
| Start/End labels | `text-sm font-bold uppercase tracking-wide text-gray-700` | `11.9, w700, letterSpacing 0.6, slate700`/`slate300`, gap `6.8` |
| Time button | `px-4 py-3.5 bg-gray-50 dark:bg-slate-800 rounded-xl font-medium` | `radiusXl`, padding `h13.6 v11.9`, fill `slate50`/`slate800`, text `13.6 / w500 / slate900`/`slate100` |
| Save button | `flex-1 px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 rounded-xl font-black uppercase tracking-wider shadow-xl` | fill `AppColors.success`, padding `h20.4 v11.9`, `radiusXl`, `13.6 / w900 / 0.68` (was blue, radius 16, v16) |
| Delete-verification dialog | `rounded-[2rem] shadow-2xl border-2 border-slate-100` | `AppDimensions.radiusCardLg`(27) (was 24) |
| Dialog title | `text-xl font-black uppercase tracking-tight` | `17, w900, letterSpacing -0.43` (was 16) |
| Delete warning copy | `text-sm text-red-700 dark:text-red-400 font-medium` | `11.9, w500, dangerText`/`emergency`, gap `20.4` |
| Dialog label | `text-sm font-bold uppercase tracking-wide` | `labelStyle 11.9 / w700 / letterSpacing 0.6` |
| Dialog input | `px-4 py-3.5 bg-gray-50 dark:bg-slate-800 border-2 … rounded-xl font-bold` | `radiusXl`, fill `slate50`/`slate800`, contentPadding `h13.6 v11.9` (OTP `v13.6`) |
| Helper text | `text-[10px] text-slate-500 font-bold uppercase` | `10, w700, AppColors.slate500` (literal px), gap `6.8` |
| OTP input | `font-black text-3xl tracking-[1rem] text-center` | `25.5, w900, letterSpacing 13.6` (was 22 / 8) |
| Cancel button | `px-6 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 rounded-xl font-bold` | fill `slate100`/`slate800`, fg `slate700`/`slate300`, padding `h20.4 v11.9`, `radiusXl`, `13.6 / w700` |
| Verify & send OTP button | `px-6 py-3.5 bg-gradient-to-r from-red-500 to-red-600 rounded-xl font-black uppercase tracking-wider` | fill `AppColors.emergency`, padding `h20.4 v11.9`, `radiusXl`, `13.6 / w900 / 0.68` |
| Confirm delete button | `bg-gradient-to-r from-green-500 to-green-600 rounded-xl px-6 py-3.5 font-black uppercase tracking-wider` | fill `AppColors.success`, same geometry/type as above |

## 5. `doctor_profile_screen.dart`
Web: `pages/doctor/DoctorProfile.jsx` + `pages/doctor/ProfileSettings.jsx`
(+ `components/doctor/ProfessionalDetails.jsx`).

| Element | Web class | Flutter value |
|---|---|---|
| Profile heading | `text-2xl font-bold text-gray-900` | `20.4, w700` |
| Profile subtitle | `text-gray-500` (base) | `13.6, w400, AppColors.slate500` |
| Hero name | `text-3xl font-bold text-gray-900` | `25.5, w700, textPrimary` (was 30) |
| Specialty | `text-lg text-gray-600` | `15.3, w400, AppColors.slate600` |
| Verified badge | `px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-600` | padding `h10.2 v3.4`, `radiusLg`, `10.2 / w900 / 0.255`, `successSurface` + `successText` (was 11.9) |
| Emergency label | `text-sm font-black text-red-600` | `11.9, w900, AppColors.red600` |
| Emergency hint | `text-xs text-gray-400` | `10.2, slate500` / `textDarkSecondary`, gap `3.4` |
| Micro-labels | `text-[10px] font-black uppercase tracking-widest text-slate-400` | `10, w900, letterSpacing 1.0, slate400` |
| Inputs / selects | `bg-gray-50 rounded-xl` | fill `slate50`/`slate800`, `AppDimensions.radiusXl`, contentPadding `h13.6 v11.9`, text `11.9 / w500` (`font-medium`) |
| Clinical details card | `rounded-3xl` + `shadow-xl` + `p-8` (ProfessionalDetails) | `AppDimensions.radiusCard`(20), `AppColors.shadowDeep`, `EdgeInsets.all(27.2)` |
| Save button | `px-8 py-3.5 rounded-2xl font-black uppercase tracking-wider shadow-xl` | `radiusXxl`, padding `v11.9`, `13.6 / w900 / 0.68` |
| Quick-link icon chip | `rounded-xl bg-blue-50` (icon `text-blue-600`) | `radiusXl`, fill `AppColors.infoSurface`, glyph `AppColors.infoText` |
| Quick-link title | `text-sm font-bold` | `11.9, w700`; subtitle `10.2, slate400`, chevron 18 |
| Change-password / logout dialog | `rounded-[2.5rem]` | `AppDimensions.radiusModal`(34) |
| Dialog title | `text-lg font-black tracking-tight` | `15.3, w900, letterSpacing -0.38` |

## 6. `doctor_settings_screen.dart`
Web: `pages/doctor/DoctorSettings.jsx` (+ `DoctorDashboardLayout.jsx` sidebar logout).

| Element | Web class | Flutter value |
|---|---|---|
| Page heading (app bar) | `text-2xl font-bold text-gray-900` | `20.4, w700` (was 14/w900) |
| Body padding | `p-4` | `EdgeInsets.all(13.6)` |
| Settings row | `p-4 bg-gray-50 rounded-xl` | `padding 13.6`, `margin-bottom 6.8`, fill `slate50`/`slate800`, `radiusXl` |
| Row title | `font-bold text-gray-900` (base) | `13.6, w700, textPrimary`/`textDarkPrimary` (was 12/w600) |
| Row description | `text-sm text-gray-500` | `11.9, w500, AppColors.slate500`, gap `6.8`, chevron 16 `slate400` (was 10) |
| Logout button | `px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest bg-red-50 text-red-600` | padding `v10.2`, `radiusXxl`, `11.9 / w900 / 1.19`, fill `dangerSurface`, fg `AppColors.red600`, `side: none`, `elevation: 0` |
| Language sheet | `rounded-[2.5rem]` top corners | `AppDimensions.radiusModal`(34) |
| Sheet title | `text-lg font-black tracking-tight` | `15.3, w900, letterSpacing -0.38` |

## 7. `widgets/doctor_bottom_nav_bar.dart`
Web: `components/doctor/DoctorDashboardLayout.jsx` → `SidebarItem` (the phone bottom bar
carries the sidebar's item styling; the web shell itself has no bottom bar).

| Element | Web class | Flutter value |
|---|---|---|
| Bar edge | `border-b border-gray-100 dark:border-slate-800` (header) | top border `AppColors.cardBorderLight` / `cardBorderDark`, width 1 (was `black@0.06` / `white10`) |
| Active item surface | `bg-[#38b6ff] text-white rounded-2xl shadow-xl shadow-[#38b6ff]/20` | icon chip fill `AppColors.primary`, glyph+label `Colors.white`, `radiusXxl`(14), `boxShadow: AppColors.glowPrimary` (was a pale **green** `secondary@0.12` chip) |
| Inactive colour | `text-[#0f172a]/60 dark:text-slate-400` | glyph+label `AppColors.textPrimary@0.6` / `AppColors.slate400` (was `textMuted`) |
| Item label | `font-bold tracking-tight` | `fontSize 10.2, w700, letterSpacing -0.26` (was 9 / +0.8, active w900) |
| Icon | `w-5 h-5` | `size 20` |
| Press splash | `hover:bg-[#38b6ff]/10` (item hover) | `splashColor: AppColors.primary@0.1` (was `secondary@0.1`) |

---

## 8. Validation

- `flutter analyze lib` (in `app/`) → **0 errors**, only the 5 pre-existing `info`
  notices (`use_build_context_synchronously` ×4, `prefer_final_fields` ×1); none are in
  files touched by this pass.
- Out-of-scope compile fix: `patient_dashboard.dart` contained `style: BorderStyle.dash`
  (no such enum member — `undefined_enum_constant`, app would not build). The invalid
  declaration was removed so the analyzer is clean; no other patient code was changed.
- No new widgets, text strings, callbacks or navigation were added or removed; only
  `fontSize`, `fontWeight`, `letterSpacing`, colours, radii, shadows, padding/margins/gaps
  and border widths were changed (plus the `AppDimensions` import in the two files that
  were missing it).
