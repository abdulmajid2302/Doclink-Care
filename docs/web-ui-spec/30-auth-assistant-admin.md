# DocLink — Auth / Assistant / Admin UI mapping (web → Flutter app)

Scope: `app/lib/shared/widgets/{glass_card,custom_text_field,gradient_button}.dart`,
`app/lib/features/auth/**` (patient login/signup, doctor login/signup, forgot password),
`app/lib/features/assistant/**` (login, home) and `app/lib/features/admin/**` (login,
dashboard), restyled to match the web frontend exactly. Rules applied (see
`00-global-design-system.md`):

- Inter; web `font-black` → `FontWeight.w900`.
- Phone root scale ×0.85 for **rem-based** Tailwind utilities; literal `text-[Npx]`
  and explicit px values stay unscaled.
- Responsive prefixes: **base** value is used for phone
  (`text-xs sm:text-sm` → 10.2, `p-4 sm:p-6` → 13.6, `rounded-2xl sm:rounded-3xl` → 14).
- `letterSpacing = fontSize × em` of the tracking class.
- Colours/shadows from `AppColors`; radii/spacing from `AppDimensions` where a token
  exists. Inline shadows only where the web uses a literal `shadow-[...]` (derived
  from the web source, never invented).
- Widget tree, text content and callbacks unchanged — styling values only.

Conversion table used throughout: `text-xs`→10.2 · `text-sm`→11.9 · `text-base`→13.6 ·
`text-lg`→15.3 · `text-xl`→17 · `text-2xl`→20.4 · `text-3xl`→25.5 ·
`rounded-lg`→6.8 (token `radiusLg` 7) · `rounded-xl`→10.2 (token `radiusXl` 10) ·
`rounded-2xl`→13.6 (token `radiusXxl` 14) · `rounded-3xl`→20.4 (token `radiusCard` 20) ·
`rounded-[1.75rem]`→23.8 · `rounded-[2rem]`→27.2 (token `radiusCardLg` 27) ·
`rounded-[2.5rem]`→34 (token `radiusModal` 34) · `rounded-full`→`radiusFull`;
`p-4`→13.6 · `p-5`→17 · `p-6`→20.4 · `p-8`→27.2 · `py-3.5`→11.9 · `py-4`→13.6 ·
`py-5`→17 · `gap-1`→3.4 · `gap-2`→6.8 · `gap-3`→10.2 · `gap-4`→13.6 ·
`space-y-2`→6.8 · `space-y-4`→13.6 · `space-y-5`→17 · `space-y-6`→20.4 ·
`mb-6`→20.4 · `mb-8`→27.2 · `mt-8`→27.2 · `mt-10`→34.

`AppDimensions` radius tokens are the integer phone-scale equivalents of the Tailwind
px values (10/14/20/27/34); they are used wherever the web radius is one of these steps.

---

## 1. `shared/widgets/glass_card.dart`

| Element | Web class / CSS | Flutter value |
|---|---|---|
| Card padding | per-page `p-8` → `p-6` | `padding` field type `double?` → `EdgeInsets?`; default `EdgeInsets.all(AppDimensions.paddingXxl)` (auth pages pass `EdgeInsets.all(27.2)`) |
| Default background | `.glass-morphism` `rgba(255,255,255,.7)` / dark `rgba(15,23,42,.7)` | light `Colors.white@0.92` (was `@0.9`), dark `AppColors.cardDark` |
| Default border | web cards `border border-gray-100 dark:border-slate-800` | `Border.all(cardBorderLight / cardBorderDark)` (added) |
| Default shadow | Tailwind `shadow-lg` | `AppColors.shadowElevated` (was custom `black@0.05 blur 20 offset(0,4)`) |
| Page overrides | `shadow-[0_20px_50px_rgba(0,0,0,0.05)]`, `border-white/20`, `bg-white/80` … | new optional `boxShadow` / `borderColor` params (defaults keep `AppColors` tokens) |

## 2. `shared/widgets/custom_text_field.dart`

Defaults now equal the PatientLogin.jsx field recipe; every auth page overrides via
new optional params (`labelTextStyle`, `uppercase`, `radius`, `fillColor`, `inputStyle`,
`contentPadding`, `iconSize`, `borderColor`, `focusColor`).

| Element | Web class | Flutter value |
|---|---|---|
| Label (default) | `text-sm font-semibold text-gray-700 dark:text-slate-300` | `11.9 / w600 / slate700` (`slate300` dark) — was `10 / w900 / +1.5` always uppercased |
| Label casing | sentence case on login, `uppercase` on signup/admin/assistant | `uppercase` flag (default `false`) |
| Label → input gap | `space-y-2` | `6.8` (was 6) |
| Input text | inherits `text-base`, `text-gray-700` | `13.6 / w400 / slate900` (was `14 / w500`) |
| Input fill | `bg-gray-50/50 dark:bg-slate-800/50` | `slate50@0.5` / `slate800@0.5` (was solid white) |
| Border idle | `border-gray-100 dark:border-slate-700` | `slate100` / `slate700` (was `borderLight`) |
| Border focus | `focus:border-blue-500` | `AppColors.info` width `1.6` (was `primary` width 2) |
| Input radius | `rounded-2xl` | `AppDimensions.radiusXxl` (14) (was 12) |
| Content padding | `py-4` | `EdgeInsets.symmetric(h:13.6, v:13.6)` (was 16/14) |
| Prefix icon | `h-5 w-5` | `17` (was 18) |

## 3. `shared/widgets/gradient_button.dart`

| Element | Web class | Flutter value |
|---|---|---|
| Radius | `rounded-2xl` | `AppDimensions.radiusXxl` (14) (was 16) |
| Default shadow | `shadow-xl shadow-blue-500/20` | Tailwind shadow-xl geometry tinted `AppColors.primary@0.2`: `(0,20) blur 25 spread −5` + `(0,8) blur 10 spread −6` (was `primary@0.3 blur 12 (0,4)`) |
| Label | `text-xs font-black uppercase tracking-widest` | `11.9 / w900 / +1.19` (was `12 / w900 / +1.5`), `uppercase` flag added |
| Horizontal padding | `px-6` | `20.4` (was 24) |
| Icon / gap | `h-5 w-5`, `gap-3` | `17`, `10.2` (was 18, 8) |
| New params | — | `borderRadius`, `boxShadow`, `uppercase`, `fontSize`, `fontWeight`, `letterSpacing`, `textColor`, `borderColor` — defaults = web primary CTA; pages pass solid gradients (`[c, c]`) where the web button is a flat colour |

## 4. `features/auth/patient_login_screen.dart`
Web: `pages/patient/PatientLogin.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-[#f8fafc] dark:bg-slate-950` (flat) | `color: backgroundLight / backgroundDark` (was a vertical gradient) |
| Card | `bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 dark:border-slate-800/50` | bg `white@0.8` / `cardDark@0.8`, padding `27.2`, radius `radiusModal` (34), shadow `black@0.05` (dark `@0.3`) blur 50 offset (0,20), border `white@0.2` (dark `slate800@0.5`) — was radius 14, padding 24, shadow `black@0.05 blur 20 (0,4)` |
| Logo | `w-20 h-20 rounded-3xl shadow-lg mb-6` | `DocLinkLogo(size: 68)` (was 56), gap `20.4` |
| Title | `text-3xl font-black tracking-tight` | `25.5 / w900 / −0.64` (was `24 / w900 / 0`) |
| Subtitle | `text-[10px] font-bold uppercase tracking-widest text-gray-400` | `10 / w700 / +1.0 / textMuted` (was `w900 / +1.5 / textSecondary`) |
| Heading → form | `mb-8` | `27.2` (was 32) |
| Field label | `text-sm font-semibold text-gray-700` (widget default) | `11.9 / w600 / slate700`, sentence case |
| Field input | `rounded-2xl bg-gray-50/50 border-gray-100 text-base` | radius `14`, fill `slate50@0.5`, border `slate100`, `13.6 / w400` |
| Field gap | `space-y-5` | `17` (was 16) |
| Eye icon | `h-5 w-5` | `17` (was 18) |
| Forgot link | `text-xs font-bold text-blue-600` | `10.2 / w700 / AppColors.infoText` (was `12 / w600 / primary`) |
| CTA | `bg-[#38b6ff] py-4 rounded-2xl shadow-xl shadow-blue-500/20 font-black uppercase tracking-widest text-xs` | height `40.8` (was 48), flat gradient `[primary, primary]`, `11.9 / w900 / +1.19`, radius `14`, shadow-xl tinted `primary@0.2` |
| Divider | `my-8`, label `text-[10px] font-black uppercase tracking-widest` | gaps `27.2`, label `10 / w900 / +1.0`, side padding `13.6` |
| Google button | Google outline pill large (`rounded-full`, h 40.8, `border`) | height `40.8`, `radiusFull`, border `slate200`, label `11.9 / w700 / 0` (was `12 / w900 / 1.5`), icon `17` |
| Footer | `mt-10 text-center`, `text-sm text-gray-500 font-medium` + `text-blue-600 font-bold` | gap `34`, `13.6 / w500 textSecondary` + `13.6 / w700 infoText` (was `13 / w700 primary`) |

## 5. `features/auth/patient_signup_screen.dart`
Web: `pages/patient/PatientSignup.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Card | same auth-card recipe (`p-8 md:p-10 rounded-[2.5rem] … border border-white/20 dark:border-slate-800/50`) | as §4 (bg `white@0.8`, radius `34`, padding `27.2`, themed border + shadow) |
| Logo | `w-20 h-20 … mb-6` | `DocLinkLogo(68)`, gap `20.4` |
| Title | `text-3xl font-black tracking-tight mb-2` | `25.5 / w900 / −0.64` (was 24) |
| Field labels | `text-xs font-bold uppercase tracking-wider text-gray-700` | `10.2 / w700 / +0.51 / slate700`, uppercased (was `10 / w900 / +1.5 / textSecondary`) |
| Field inputs | `pl-10 pr-4 py-3 rounded-xl border-gray-100 font-medium` | radius `radiusXl` (10), padding `h13.6 v10.2`, `13.6 / w500 / slate900`, icon `13.6` |
| Field gap | `space-y-4` | `13.6` (was 16) |
| Verification note | `text-[10px] text-blue-500 font-bold uppercase tracking-wider` | `10 / w700 / +0.5 / AppColors.info`, icon `12` `info`, gap `5.1` |
| Strength bar | `h-1.5 rounded-full gap-1.5` | height `5.1`, margins `2.55`, `radiusFull`, gap `6.8` |
| Strength label | `text-[10px] uppercase tracking-wider font-bold text-gray-400` | `10 / w700 / +0.5` |
| Eye / check icons | `h-4 w-4` scale | `16` (was 18) |
| CTA | `mt-4 bg-[#38b6ff] py-5 rounded-2xl shadow-2xl shadow-blue-500/20 font-black uppercase tracking-widest text-xs` | height `47.6` (was 48), flat `[primary, primary]`, radius `14`, shadow-2xl geometry tinted `primary@0.2` (`(0,25) blur 50 spread −12`), `11.9 / w900 / +1.19` |
| Footer | `mt-8 text-center text-sm`, `text-gray-500 font-medium` + `text-blue-600 font-bold` | gap `27.2`, `11.9 / w500` + `11.9 / w700 infoText` (was `13 / w700 primary`) |

## 6. `features/auth/doctor_login_screen.dart`
Web: `pages/doctor/DoctorLogin.jsx` (patient-login pattern with doctor tokens).

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-[#f8fafc] dark:bg-slate-950` (flat) | `color: backgroundLight / backgroundDark` |
| Card | `bg-white/80 dark:bg-slate-900/80 p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[…0.3] border border-white/20 dark:border-slate-800/50` | bg `white@0.8` / `cardDark@0.8`, padding `27.2`, radius `34`, themed shadow `black@0.05 / @0.3` blur 50 (0,20), border `white@0.2 / slate800@0.5` |
| Logo | `w-20 h-20 rounded-[2rem] … mb-6` | `DocLinkLogo(68)`, gap `20.4` (box chrome belongs to the logo widget, out of scope) |
| Title | `text-3xl font-black tracking-tight` | `25.5 / w900 / −0.64` (was 24) |
| Subtitle | `text-[10px] font-black text-[#38b6ff] uppercase tracking-[0.2em]` | `10 / w900 / +2.0 / AppColors.primary` (was `textSecondary / +1.5`) |
| Heading → form | `mb-6` | `27.2` → matches form container `mb-8` spacing used on web (was 32) |
| Field gap | `space-y-6` | `20.4` (was 16) |
| Eye icon | `h-5 w-5` | `17` (was 18) |
| Forgot link | `text-xs font-bold text-blue-600` | `10.2 / w700 / infoText` (was `12 / w600 / secondary`) |
| CTA | `bg-[#0f172a] py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-xs border border-white/10` | height `40.8`, flat `[slate900, slate900]`, `11.9 / w900 / +2.38`, radius `14`, border `white@0.1` (was green gradient) |
| Divider | `text-[10px] uppercase tracking-widest` | `10 / w900 / +1.0`, gaps `27.2` |
| Google button | Google outline pill | height `40.8`, `radiusFull`, border `slate200`, `11.9 / w700 / 0`, icon `17` |
| Footer | `mt-10`, gray-500 font-medium + blue-600 font-bold | gap `34`, `13.6 / w500` + `13.6 / w700 infoText` |

## 7. `features/auth/doctor_signup_screen.dart`
Web: `pages/doctor/DoctorSignup.jsx` (signup pattern).

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-[#f8fafc] dark:bg-slate-950` | flat `backgroundLight / backgroundDark` |
| Step card | `bg-white dark:bg-slate-900 rounded-xl shadow-md p-6 border border-transparent dark:border-slate-800` | radius `radiusXl` (10), padding `20.4`, `AppColors.shadowMedium`, border `transparent` (dark `slate800`) |
| Logo | header logo | `DocLinkLogo(68)`, gap `20.4` |
| Title | `text-2xl sm:text-4xl font-black tracking-tight` (phone base = `text-2xl`) | `20.4 / w900 / −0.51` (was 24) |
| Subtitle | `text-[#38b6ff] font-black uppercase tracking-[0.2em] text-[8px] sm:text-[10px]` (phone base = 8px) | `8 / w900 / +1.6 / AppColors.primary` (was `10 / +1.5 / secondary`) |
| Field labels | `text-sm font-medium text-gray-700` | `11.9 / w500 / slate700` |
| Field inputs | `px-4 py-3 rounded-lg border-gray-300 font-medium` | radius `radiusLg` (7), border `slate300`, padding `h13.6 v10.2`, `13.6 / w500 / slate900`, icon `13.6` |
| Field gap | `space-y-6` | `20.4` (was 16) |
| Eye icon | — | `16` (was 18) |
| CTA | `bg-[#0f172a] px-8 py-3.5 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] border border-white/10 shadow-xl shadow-blue-500/5` | height `35.8`, `10 / w900 / +2.0`, flat `[slate900, slate900]`, radius `14`, border `white@0.1`, shadow-xl geometry tinted `primary@0.05` |
| Footer | `mt-8 text-center`, gray-500 font-medium + link | gap `27.2`, `13.6 / w500` + `13.6 / w700` |

## 8. `features/auth/forgot_password_screen.dart`
Web: `pages/patient/ForgotPassword.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-[#f8fafc]` (flat) | `color: backgroundLight / backgroundDark` |
| Card | `bg-white dark:bg-[#0f172a] p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-black/50 border border-white/20 dark:border-blue-900/30` | bg `white` / `cardDark`, padding `27.2`, radius `34`, shadow `black@0.05` (dark `@0.5`) blur 50 (0,20), border `white@0.2` (dark: `cardBorderDark` — blue-900 has no `AppColors` token) |
| Icon box | `w-20 h-20 rounded-3xl shadow-lg mb-6` | `68×68`, radius `radiusCard` (20), gap `20.4` (was 56 / 16 / 16) |
| Title | `text-3xl font-bold text-gray-900 mb-2` | `25.5 / w700` (was `24 / w900`), gap `6.8` |
| Progress dots | `h-1.5 rounded-full`, active `w-8 bg-[#38b6ff]`, done `w-4 bg-green-500`, idle `w-4 bg-gray-200`, `gap-2` | height `5.1`, active `27.2` `primary`, done/idle `13.6` `success`/`slate200`, `radiusFull`, side margins `3.4` (was 8 / 32 / 4) |
| CTA (all steps) | `bg-[#38b6ff] font-bold py-4 rounded-2xl shadow-xl shadow-blue-500/20`, no uppercase | height `43.5`, `13.6 / w700 / +0`, `uppercase: false`, flat `[primary, primary]`, radius `14`, shadow-xl tinted `primary@0.2` |
| OTP boxes | `rounded-2xl border-gray-100`, text `text-2xl font-bold` | radius `14`, border `slate100`, `20.4 / w700`, side margins `3.4` |
| Resend link | `text-[#38b6ff] text-sm font-bold` | `11.9 / w700 / AppColors.primary` (was `12 / w600`) |
| Account card | `bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 border border-[#38b6ff]/20 p-8 rounded-3xl` | bg `primary@0.05`, border `primary@0.2`, padding `27.2`, radius `radiusCard` (20) (was 16 / 16 / 16) |
| Avatar | `w-20 h-20 bg-[#38b6ff]/10 rounded-full` | `68×68` circle, `primary@0.1`, icon `34` (was 48 r12) |
| "Account Found" | `text-xs font-black text-[#38b6ff] uppercase tracking-widest` | `10.2 / w900 / +1.02 / primary` (was `14 / w700`) |
| E-mail line | `text-sm font-medium text-gray-500` | `11.9 / w500 / slate500` (was `12 / w400 textSecondary`) |
| Try Again | `bg-gray-100 text-gray-600 font-bold py-4 rounded-2xl` | height `43.5`, bg `slate100`, fg `slate600`, `13.6 / w700`, radius `14` |
| Back to login | `mt-8`, `text-blue-600 font-bold` | gap `27.2`, `13.6 / w700 / infoText` (was `12 / w600 / primary`) |

## 9. `features/assistant/assistant_login_screen.dart`
Web: `pages/assistant/AssistantLogin.jsx` (always dark).

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-slate-950` (no light variant) | `AppColors.backgroundDark` flat — light gradient and the `isDark` local removed |
| Glow | `bg-[#7ed957]/5` radial | `secondary@0.05` (was `@0.08`) |
| Card | `bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-8 shadow-2xl` | bg `slate900@0.6`, border `slate800`, radius `radiusCardLg` (27), padding `27.2`, `AppColors.shadowModal` (= shadow-2xl geometry) |
| Logo box | `w-16 h-16 rounded-2xl … mb-4` | `DocLinkLogo(54.4)`, gap `13.6` (was 56 / 20) |
| Title | `text-2xl font-black tracking-tight text-white` + `text-[#38b6ff]` span | `20.4 / w900 / −0.51`; "Assistant" `white`, "Login" `primary` (was 22, green + theme text) |
| Subtitle | `text-xs text-slate-400 mt-1 uppercase tracking-widest font-black` | `10.2 / w900 / +1.02 / slate400`, gap `3.4` (was `10 / +1.5`) |
| Field label | `text-[10px] font-black text-slate-400 uppercase tracking-widest` | `10 / w900 / +1.0 / slate400`, uppercased |
| Field input | `pl-11 pr-4 py-3.5 bg-slate-950/60 border-slate-800 rounded-xl text-white placeholder-slate-600` | radius `radiusXl` (10), fill `slate950@0.6`, border `slate800`, focus `primary@0.5`, padding `h13.6 v11.9`, text `11.9 / white`, icon `16`, eye `16 / slate500` |
| Field gap | `space-y-4` | `13.6` (was 14) |
| CTA | `bg-[#38b6ff] py-3.5 rounded-xl text-xs uppercase tracking-widest font-black shadow-lg shadow-[#38b6ff]/10 mt-6` | height `37.4`, radius `radiusXl`, flat `[primary, primary]`, `11.9 / w900 / +1.19`, shadow-lg geometry tinted `primary@0.1`, gap `20.4` (was green gradient, height 48) |
| Patient portal card | `mt-6 w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-slate-800 bg-slate-900/40`, title `text-sm font-black text-white` | gap `20.4`, padding `17`, height `51` (`p-5` + `text-sm` line), border `2 slate800`, bg `slate900@0.4`, label `11.9 / w900 / white` (was `12 / w600 / green` button) |

## 10. `features/assistant/assistant_home_screen.dart`
Web: `pages/assistant/AssistantHome.jsx` (+ layout shell of `AssistantDashboardLayout.jsx`).

| Element | Web class | Flutter value |
|---|---|---|
| Header | `h-14 px-3 border-b border-gray-100` | padding `h10.2 v8`, bottom border `slate100` (dark `cardBorderDark`), `AppColors.shadowSoft` (was padding 16, drop shadow only) |
| Profile avatar | `w-9 h-9 rounded-xl` gradient box, icon `w-5 h-5` | `30.6`, `radiusXl`, icon `17` (was 44 / 12 / 20), gap `10.2` |
| Brand | `text-sm font-black` | `11.9 / w900` (was `16 / w800`) |
| Sub-label | `text-[8px] font-black uppercase tracking-widest text-gray-400` | `8 / w900 / +0.8 / textMuted` (was `12 / w400`) |
| Page padding | `p-4 sm:p-8` (phone base) | `13.6` (was 16) |
| Stat card | `bg-white rounded-[1.75rem] p-6 border border-gray-100 dark:border-slate-800 shadow-sm` | bg `white`/`cardDark`, radius `23.8`, padding `20.4`, border `slate100`/`slate800`, `AppColors.shadowSoft` (was radius 10, coloured glow) |
| Stat icon box | `w-12 h-12 rounded-2xl shadow-lg shadow-black/5`, fill `${color}18` | `40.8`, `radiusXxl`, `color@0.09` (= 0x18/255), shadow-lg geometry `black@0.05`, icon `17` |
| Stat value | `text-3xl font-black tabular-nums` | `25.5 / w900` (was 24); gap above `17` (`mb-5`) |
| Stat label | `text-sm font-bold text-gray-500 mt-1` | `11.9 / w700 / slate500`, gap `3.4` (was `11 / w400 / textSecondary`) |
| Section label | `text-[10px] font-black uppercase tracking-widest text-gray-400` | `10 / w900 / +1.0 / textMuted`, gap `10.2` |
| Quick action | `p-4 border border-gray-100 rounded-2xl gap-4`, list `space-y-2` | padding `13.6`, border `slate100`, radius `radiusXxl`, gap `13.6`, margin-bottom `6.8` |
| Action icon box | `w-11 h-11 rounded-xl`, fill `${color}15` | `37.4`, `radiusXl`, `color@0.082` (= 0x15/255), icon `17` |
| Action title | `font-black text-slate-800 text-sm` | `11.9 / w900 / slate800` (was `14 / w700`) |
| Action desc | `text-xs text-gray-400` | `10.2 / textMuted` (was `11 / textSecondary`), chevron `13.6` |
| Bottom nav | `min-h-[58px] gap-1`, icons `w-5 h-5`, label `text-[8px] font-black uppercase tracking-wide leading-none` | height `58` (was 60), icon `17`, gap `3.4`, label `8 / w900 / +0.2` (was `+1`), top border `slate100`, `shadowSoft` |

## 11. `features/admin/admin_login_screen.dart`
Web: `pages/admin/AdminLogin.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Page background | `bg-[#f8fafc] dark:bg-[#0f172a]` (flat) | `color: backgroundLight / backgroundDark` |
| Card | `bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-200/80 dark:shadow-black/20 border border-gray-100 dark:border-slate-800 p-8 md:p-10` | bg `white`/`cardDark`, radius `radiusModal` (34), padding `27.2`, shadow-2xl geometry tinted `slate200@0.8` (dark `black@0.2`), border `cardBorderLight`/`cardBorderDark` |
| Logo box | `p-3 bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-gray-100 mb-6` | `DocLinkLogo(47.6)` (was 56), gap `20.4` (box chrome belongs to the logo widget) |
| Title | `text-3xl font-black tracking-tighter` | `25.5 / w900 / −1.275` (was `22 / w900 / 0`) |
| Subtitle | `text-gray-400 font-bold text-xs uppercase tracking-[0.2em]` | `10.2 / w700 / +2.04 / textMuted` (was `10 / w900 / +1.5`) |
| Heading block | `text-center mb-8` | gap `27.2` (was 28) |
| Field label | `text-[11px] font-black text-gray-400 uppercase tracking-widest` | `11 / w900 / +1.1 / textMuted`, uppercased |
| Field input | `pl-12 pr-4 py-4 rounded-2xl bg-gray-50/50 border-gray-100 font-bold` | radius `radiusXxl`, fill `slate50@0.5`, border `slate100`, `13.6 / w700 / slate900`, icon `17`, eye `17` |
| Field gap | `space-y-6` | `20.4` (was 14/20) |
| CTA | `w-full py-4 bg-[#0f172a] text-white rounded-2xl font-black uppercase tracking-widest text-xs` | height `40.8`, flat `[slate900, slate900]`, radius `14`, `11.9 / w900 / +1.19`, no shadow (was green gradient, height 48) |

## 12. `features/admin/admin_dashboard_screen.dart`
Web: `pages/admin/AdminDashboard.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Page heading | `text-3xl font-black tracking-tight` (`sm:text-4xl`) shown in the AppBar | AppBar-scaled: `13.6 / w900 / −0.34` (was `12 / w900 / +1.5`); a literal 25.5 would overflow the 360 px toolbar beside two action buttons — documented adaptation |
| Page padding | `px-4 py-6 sm:py-8` (phone base) | `EdgeInsets.symmetric(h:13.6, v:20.4)` (was uniform 16) |
| Stat card | `bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/40 border border-gray-100` | padding `13.6`, radius `radiusXxl`, `AppColors.shadowElevated` (shadow-lg), border `slate100`, gap `10.2` (`gap-3` base) |
| Stat icon box | `p-2 sm:p-3` + icon `h-5 w-5`, `rounded-xl` | box `30.6`, radius `radiusXl`, icon `17` (was 36 / 10 / 18) |
| Stat value | `text-lg font-black` | `15.3 / w900` (was **24**); gap `6.8`, then `3.4` |
| Stat label | `text-[9px] font-black uppercase tracking-widest text-gray-400` | `9 / w900 / +0.9 / textMuted` (was `11 / w400 / textSecondary`) |
| Section label | `text-[10px] font-black uppercase tracking-widest text-gray-400` | `10 / w900 / +1.0 / textMuted` (was `+1.5 / textSecondary`), gap `10.2` |
| Quick tiles | `p-4 sm:p-5 rounded-2xl sm:rounded-3xl` + title `text-xs sm:text-sm font-black uppercase tracking-tighter` (phone base) | padding `13.6`, radius `radiusXxl`, title `10.2 / w900 / −0.51` (was `14 / w600 / 0`), margin-bottom `10.2`, icon box `37.4 / radiusXl / icon 17`, chevron `13.6`, `shadowSoft` + `slate100` border |
| Section gap | — | `20.4` (was 24) |
| Bottom nav | `min-h-[58px]`, icons `w-5 h-5`, label `text-[8px] font-black uppercase tracking-wide leading-none` | height `58` (was 60), icon `17`, gap `3.4`, label `8 / w900 / +0.2` (was `+1`), top border `slate100`, `shadowSoft` |

## 13. Web screens with no Flutter counterpart

| Web file | Status |
|---|---|
| `pages/role-Selection.jsx` | no role-selection screen exists in `app/lib` (glob returned nothing) — nothing to restyle |
| `pages/wellcomepage.jsx` | no welcome screen exists in `app/lib` — nothing to restyle |
| `pages/assistant/AssistantWalkIn.jsx` | no walk-in screen exists in `app/lib`; assistant home only links to it — nothing to restyle |

## 14. Documented deviations (styling intent kept, constraint noted)

| Element | Web | Why it differs |
|---|---|---|
| Auth card glass | `backdrop-blur-xl` | would require adding a `BackdropFilter` to the tree — widget tree is out of scope |
| Hover / active / focus-ring states | `hover:shadow-*`, `active:scale-95`, `focus:ring-4` | no hover/pressed states for static `BoxDecoration`; only base states mapped |
| Admin quick tiles colour | `bg-gradient-to-r from-[#38b6ff] to-[#3888ff]` etc. | the `from/to` hexes (`#3888ff`, `#68b548`, `#6366F1`, `#9333EA`) have no `AppColors` token and inventing hex is forbidden; the web's white-text recipe (`text-xs font-black uppercase tracking-tighter`) is matched instead on the existing white-tile structure |
| Tile / nav labels uppercase | `uppercase` | Flutter has no text-transform; applying it would change rendered text content (out of scope) — letter case left as authored |
| Admin AppBar heading | `text-3xl` (25.5) | scaled to `13.6` for the AppBar context so it cannot clip beside the two action buttons; tracking-tight ratio preserved |
| Forgot-password dark card border | `dark:border-blue-900/30` | no blue-900 token → nearest existing dark-border token `cardBorderDark` |
| OTP input | single field with `tracking-[0.5em]` | app uses six boxes (widget tree kept); box radius/typography matched |
| Dashed progress/avatar borders | — | n/a |

## 15. Verification

`flutter analyze lib` (in `app/`): **5 issues found — all pre-existing `info` notices
that must be left alone, zero errors, zero warnings introduced by this task**:

- `use_build_context_synchronously` ×4 — doctor/patient login + signup (line numbers
  shifted only because styling lines were added above them)
- `prefer_final_fields` ×1 — `forgot_password_screen.dart:24`

During the session two transient `error`s appeared in
`features/doctor/widgets/doctor_bottom_nav_bar.dart` and
`features/patient/patient_dashboard.dart` from a concurrent, out-of-scope work-stream
(files this task never touched); both were resolved by that stream and are absent from
the final run above.
