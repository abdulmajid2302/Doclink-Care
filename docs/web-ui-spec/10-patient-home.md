# DocLink — Patient Home UI mapping (web → Flutter app)

Scope: `app/lib/features/patient/**` patient-home widgets, restyled to match the web
frontend exactly. Rules applied (see `00-global-design-system.md`):

- Inter; web `font-black` → `FontWeight.w900` (bundled 900 face = ExtraBold render).
- Phone root scale ×0.85 for **rem-based** Tailwind utilities; literal `text-[Npx]` unchanged.
- `letterSpacing = fontSize × em` of the tracking class.
- Colours/shadows from `AppColors`; radii/spacing from `AppDimensions` where a token exists.
- Widget tree, text content and callbacks unchanged — styling values only.

Conversion table used throughout: `text-xs`→10.2 · `text-sm`→11.9 · `text-base`→13.6 ·
`text-lg`→15.3 · `text-xl`→17 · `text-2xl`→20.4 · `text-3xl`→25.5 ·
`rounded-lg`→6.8 · `rounded-xl`→10.2 · `rounded-2xl`→13.6 · `rounded-3xl`→20.4 ·
`rounded-[1.5rem]`→20.4 · `rounded-[2rem]`→27.2 · `rounded-full`→999 ·
`p-2`→6.8 · `px-3/py-2`→10.2/6.8 · `p-4`→13.6 · `p-5`→17 · `p-6`→20.4 ·
`gap-1`→3.4 · `gap-2`→6.8 · `gap-3`→10.2 · `gap-4`→13.6 · `gap-5`→17 · `gap-6`→20.4.

---

## 1. `patient_mobile_tab_bar.dart`
Web: `components/patient/PatientMobileTabBar.jsx` + `.patient-bottom-tab-bar*` rules (`index.css:631-739`).

| Element | Web class / CSS | Flutter value |
|---|---|---|
| Bar container | `rgba(255,255,255,.96)`, border-top `rgba(226,232,240,.95)`, shadow `0 -10px 40px rgba(15,23,42,.06)`, padding `0.3rem 0.5rem` | `Colors.white@0.96`, `AppColors.slate200@0.95`, `slate900@0.06 blur 40 offset(0,-10)`, `EdgeInsets.fromLTRB(4.25, 2.55, 4.25, 2.55)` |
| Track (`.__track`) | padding `0.2rem`, radius `0.875rem`, bg `rgb(248,250,252)`, border slate-200, inset white | padding `1.7`, radius `11.9`, `AppColors.slate50`, `AppColors.slate200`, inset `white@0.7` |
| Inner (`.__inner`) | `gap .2rem`, `min-height 2.5rem` | `Row(spacing: 1.7)`, height `34` |
| Tab pill (`.__tab`) | radius `0.625rem`, padding `0.2rem 0.15rem`; active: white bg, border slate-100, `0 1px 3px rgba(15,23,42,.08), 0 4px 12px rgba(56,182,255,.08)` (amber second layer `rgba(245,158,11,.12)`) | radius `8.5`, padding `EdgeInsets.symmetric(h:1.275, v:1.7)`, active bg `Colors.white`, border `AppColors.slate100`, shadows `slate900@.08 blur3 off(0,1)` + `primary@.08 blur12 off(0,4)` |
| Icon (`.__icon`) | `width/height 1rem` | `size: 13.6` |
| Label (`.__label`) | `font-size .5rem; font-weight 900; letter-spacing .1em; uppercase` | `fontSize 6.8, w900, letterSpacing 0.68` |
| Inactive colour | `text-slate-400` | `AppColors.slate400` |
| Active colour | `#38b6ff` (amber tab: `#f59e0b`) | `AppColors.primary` / `AppColors.elite` |

## 2. `patient_navbar.dart`
Web: `components/patient/PatientNavbar.jsx` + `components/common/LanguageSelector.jsx`.

| Element | Web class | Flutter value |
|---|---|---|
| Navbar shell | `bg-white shadow-sm border-b border-slate-200`, row `h-14`, container `px-3` | bg white, `AppColors.shadowSoft`, border `AppColors.slate200`, height `47.6`, horizontal padding `10.2` |
| Logo | `h-7 w-7 mr-1 rounded-lg shadow-sm` | `23.8×23.8`, gap `3.4`, radius `6.8` (was 34/12/8) |
| Brand text | `text-lg font-black tracking-tight` | `fontSize 15.3, w900, letterSpacing -0.3825` (was 20/-0.5) |
| Item gap | nav `gap-1.5` | `SizedBox(5.1)` (was 8) |
| Language pill | `gap-1 px-2 py-1.5 bg-[#38b6ff]/5 border-[#38b6ff]/20 rounded-xl shadow-sm`; globe box `p-0.5 rounded-md`, Globe `w-3`; label `text-[10px] font-black tracking-widest` | padding `h6.8 v5.1`, gap `3.4`, bg `primary@0.05`, border `primary@0.2`, radius `AppDimensions.radiusXl`(10.2), globe box `p1.7` radius 5.1 + `shadowSoft`, globe `10.2`, label `10 / w900 / +1.0` |
| Join-as-Doctor pill | `px-2 py-2 text-[9px] font-black border-2 border-[#7ed957]/20 rounded-xl gap-1`, Stethoscope `w-3.5`, label `tracking-tighter` | padding `h6.8 v6.8`, border `2` `secondary@0.2`, radius `10.2`, gap `3.4`, icon `11.9`, label `9 / w900 / -0.45` |
| Hamburger | `p-2 text-gray-500 rounded-lg`, Menu `w-6` | size `34`, padding `6.8`, radius `AppDimensions.radiusLg`(7), icon `20.4`, colour `AppColors.slate500` (web gray-500 has no token → nearest slate) |

### Drawer (`PatientDrawerMenu`, same file; web portal drawer in `PatientNavbar.jsx:484-638` + `.patient-mobile-drawer`)

| Element | Web class | Flutter value |
|---|---|---|
| Drawer | `.patient-mobile-drawer` — square corners, bg #fff | `shape: RoundedRectangleBorder()` (no radius), `elevation: 0` |
| Header | `p-6 border-b`, logo `w-8 rounded-lg`, brand `font-black tracking-tight` (inherits 1rem) | padding `20.4`, logo `27.2` radius `6.8`, brand `13.6 / w900 / -0.34` |
| User banner | `px-5 py-6` | `EdgeInsets.symmetric(h:17, v:20.4)` |
| Avatar | `w-14 h-14 rounded-2xl text-xl font-black shadow-lg shadow-blue-500/20` | `47.6`, radius `13.6`, text `17`, shadow-lg geom. with `primary@0.2` |
| Gap avatar↔text | `space-x-3` | `10.2` |
| User name | `text-lg font-black tracking-tight` | `15.3 / w900 / -0.3825` |
| Verified pill | `gap-1.5 px-2 py-1 rounded-lg`, icon `w-3`, label `text-[10px] font-black uppercase tracking-widest` | padding `h6.8 v3.4`, radius `6.8`, icon `10.2`, gap `5.1`, label `10 / w900 / +1.0` |
| List | `px-4 py-6` | `EdgeInsets.symmetric(h:13.6, v:20.4)` |
| Menu item | `px-4 py-3 rounded-xl font-bold text-sm`, icon `w-5` | title `11.9 / w700`, icon `17`, radius `10.2`, contentPadding `h13.6` |
| Logout | `py-4 bg-red-50 text-red-600 rounded-2xl font-bold`, icon `w-5` | fill `AppColors.red600@0.06` (token stand-in for red-50), text `red600 11.9 / w700`, radius `13.6`, padding `v13.6`, icon `17` |

## 3. `doctor_discovery_hero.dart`
Web: `DoctorDiscovery.jsx:399-460` (AI Disease Detector hero).

| Element | Web class | Flutter value |
|---|---|---|
| Hero card | `bg-[#0f172a] rounded-2xl p-4 shadow-xl border border-white/5` (base = phone) | radius `AppDimensions.radiusXxl`(13.6), padding `13.6`, `AppColors.shadowDeep`, border `white@0.05` w1 |
| Outer margin | main `px-4` + wrapper `px-2 mb-4 mt-2` | `EdgeInsets.fromLTRB(20.4, 13.6, 20.4, 13.6)` |
| Badge | `gap-2 bg-white/5 border-white/10 px-3 py-1.5 rounded-full`, Sparkles `12`, label `text-xs font-black uppercase tracking-widest` | padding `h10.2 v5.1`, gap `6.8`, radius full, bg `white@0.05`, border `white@0.1`, icon `12`, label `10.2 / w900 / +1.02` |
| Headline | `text-3xl font-black tracking-tight leading-snug` (base of `text-2xl sm:text-3xl md:text-5xl`) | `25.5 / w900 / -0.6375 / height 1.375` |
| Description | `text-slate-400 font-medium text-sm leading-relaxed` | `11.9 / w500 / AppColors.slate400 / height 1.625` |
| Symptom input bar | `bg-[#1e293b]/80 border-white/10 rounded-2xl p-2 gap-2 shadow-xl` (base `rounded-2xl sm:rounded-full`) | bg `slate800@0.8`, radius `13.6`, padding `6.8`, gap `6.8`, `AppColors.shadowDeep` |
| Placeholder span | `px-3 py-1.5 font-bold text-sm text-slate-400` | padding `h10.2 v5.1`, `11.9 / w700 / slate400` |
| Ask AI button | `bg-[#38b6ff] px-4 py-2.5 rounded-xl font-black text-[10px] tracking-widest shadow-lg shadow-[#38b6ff]/30` (base `rounded-xl sm:rounded-full`) | padding `h13.6 v8.5`, radius `10.2`, `10 / w900 / +1.0`, shadow-lg geometry tinted `primary@0.3` |
| Chat with Doctor button | `bg-[#7ed957] px-4 py-2 rounded-full font-black text-[10px] tracking-wider shadow-md shadow-[#7ed957]/20`, Stethoscope `13` | bg `AppColors.secondary`, padding `h13.6 v6.8`, radius full, `10 / w900 / +0.5`, shadow-md tinted `success@0.2`, icon `13` |
| Symptom chips (app-only) | global chip recipe `rounded-full text-xs tracking-wide font-black` | padding `h10.2 v5.1`, radius full, `10.2 / w900 / +0.255` |

## 4. `quick_help_cards.dart`
Web: `DoctorDiscovery.jsx:522-657` (Quick Help cards grid).

| Element | Web class | Flutter value |
|---|---|---|
| Grid | `px-4 grid gap-4 mb-10` (phone) | `EdgeInsets.fromLTRB(13.6, 0, 13.6, 34)`, row gaps `13.6` |
| Card shell | `rounded-2xl p-6 shadow-sm border border-slate-200 min-h-[200px]` | radius `13.6`, padding `20.4`, `AppColors.shadowSoft`, border `AppColors.slate200`, height `200` |
| Icon box | `w-12 h-12 bg-[c]/10 border border-[c]/20 rounded-2xl`, icon `22` | `40.8`, radius `13.6`, bg `@0.1`, border `@0.2`, icon `22` |
| Badge | `px-3 py-1 rounded-full bg-[c]/10 border border-[c]/20 font-black text-[9px] uppercase tracking-wider` | padding `h10.2 v3.4`, radius full, border `@0.2`, `9 / w900 / +0.45` |
| Title | `text-xl font-black uppercase tracking-tight` | `17 / w900 / -0.425` |
| Description | `text-slate-500 font-medium text-xs leading-relaxed`, `mt-2` | `10.2 / w500 / height 1.625`, gap `6.8` |
| Card button | `px-5 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-wider shadow-md shadow-[blue|green]-500/20 gap-1.5`, ArrowRight `12` | padding `h17 v8.5`, radius `10.2`, `10 / w900 / +0.5`, shadow-md geometry tinted `AppColors.info@0.2` (Ask Now) / `AppColors.success@0.2` (green buttons), gap `5.1`, icon `12` |
| Teleconsult watermark | `opacity-10` | `Opacity(0.1)` |
| Roadmap icon box | `w-8 h-8 rounded-xl bg-[#7ed957]/10`, ShieldCheck `18` | `27.2`, radius `10.2`, bg `secondary@0.1`, icon `18` |
| Roadmap step | circle `w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60`, icon `14`, `gap-1.5`; name `text-[8px] font-black tracking-wide slate-400`; num `text-[7px] font-bold slate-300` | `30.6`, `slate200@0.6`, icon `14`, gap `5.1`, name `8 / w900 / +0.2 / slate400`, num `7 / bold / slate300` |

## 5. `elite_carousel.dart`
Web: `DoctorDiscovery.jsx:660-761` (Top Choice carousel).

| Element | Web class | Flutter value |
|---|---|---|
| Header padding | `mb-12 px-4` | `EdgeInsets.fromLTRB(13.6, 0, 13.6, 40.8)` |
| Icon tile | `w-16 h-16 rounded-[1.5rem] bg-amber-500 shadow-[0_20px_40px_-10px_rgba(245,158,11,0.4)]`, Star `28` | `54.4`, radius `AppDimensions.radiusCard`(20.4), `elite@0.4 blur40 spread-10 off(0,20)`, icon `28` |
| Tile ↔ text gap | `gap-6` | `20.4` |
| Sparkles badge | `-top-1 -right-1 w-6 h-6 bg-white rounded-full shadow-sm`, Sparkles `12` | `-3.4/-3.4`, `20.4`, radius full, `AppColors.shadowSoft`, icon `12` |
| Title | `text-3xl font-black tracking-tighter leading-none` | `25.5 / w900 / -1.275` |
| Subtitle | `text-[10px] font-black text-amber-500 uppercase tracking-[0.3em]`, dash `w-8 h-[2px] bg-amber-500/40`, `mt-2 gap-2` | `10 / w900 / +3.0`, dash `27.2×2 @ elite@0.4`, gaps `6.8` |
| Carousel | `flex gap-6 px-4`, card `w-[260px]` | list padding `13.6`, card margin-right `20.4`, width `260` |
| Card shell | `rounded-3xl border border-amber-100/80 p-6 shadow-sm bg-amber-50` | radius `20.4`, border `warningSurface@0.8` w1, padding `20.4`, `AppColors.shadowSoft`, bg `#FFFBEB` (pre-existing amber-50 literal) |
| Avatar | `w-24 h-24 rounded-full border-4 border-white/90 shadow-md` | `81.6`, border `4 white@0.9`, `AppColors.shadowMedium` |
| Card gaps | `gap-5` between blocks | avatar→badges `17`, name block `space-y-1`→`3.4` |
| Rating pill | `gap-1.5 px-3 py-1 bg-amber-100 rounded-full`, Star `12`, text `text-xs font-bold text-amber-700` | padding `h10.2 v3.4`, bg `AppColors.warningSurface`, icon `12`, `10.2 / w700 / warningText` |
| Urgent pill | `gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full border border-red-200` | padding `h10.2 v3.4`, bg `emergency@0.08`, text `AppColors.red600 10 / w700`, border `dangerSurface` (nearest tokens to red-50/red-200) |
| Name | `text-lg font-bold text-slate-900 tracking-tight leading-tight` | `15.3 / w700 / -0.3825` |
| Specialty | `text-[10px] font-bold text-amber-500 uppercase tracking-widest` | `10 / w700 / +1.0` |
| Footer | `pt-5 border-t border-amber-100/70` | `17`, border `warningSurface@0.7` |
| Fee label | `text-[9px] font-bold text-slate-400 uppercase tracking-widest` | `9 / w700 / +0.9` |
| Fee amount | `text-base font-black leading-none` | `13.6 / w900` |
| Book button | `px-5 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest bg-amber-500 shadow-lg shadow-amber-500/20` | padding `h17 v8.5`, radius `13.6`, `10 / w700 / +1.0`, shadow-lg tinted `elite@0.2` |
| Carousel height | content ≈234 | `245` (was 275) |

## 6. `web_doctor_card.dart` — the results doctor card
Web: `DoctorDiscovery.jsx:824-946` (RESULTS LIST grid card).

| Element | Web class | Flutter value |
|---|---|---|
| Card | `rounded-2xl border border-slate-200 p-4 ... bg-white` — **no shadow at rest** | radius `AppDimensions.radiusXxl`(13.6), border `AppColors.slate200`, padding `13.6`, `boxShadow: none` (was radius 24, slate-100 border, p-4=16, `shadowCard`) |
| Card margin | grid `gap-4` | `EdgeInsets.symmetric(h:13.6, v:6.8)` |
| Top row gap | `flex items-start gap-4` | avatar↔info `13.6` |
| Avatar | `w-20 h-20 rounded-2xl border-2 border-white/90 shadow-sm` | `68×68`, radius `13.6`, border `2 white@0.9`, `AppColors.shadowSoft` |
| Verified badge | `-bottom-1 -right-1 bg-[#38b6ff] p-1 rounded-lg border-2 border-white shadow-md`, ShieldCheck `12` | `-3.4/-3.4`, `p3.4`, radius `6.8`, border `2`, `AppColors.shadowMedium`, icon `12` |
| Pills row | `flex flex-wrap items-center gap-2 mb-2` | Wrap `6.8/6.8`, gap below `6.8` |
| AVAILABLE pill | `gap-1.5 px-2.5 py-1 bg-[#dcfce7] text-[#16a34a] rounded-lg text-[9px] font-black uppercase tracking-wider border border-[#86efac]`, dot `w-1.5 h-1.5 bg-[#22c55e]` | padding `h8.5 v3.4`, radius `6.8`, `9 / w900 / +0.45`, `successSurface`/`successText`/`success` dot `5.1`, border literal `#86EFAC` (kept) |
| EMERGENCY pill | `gap-1.5 px-2 py-0.5 bg-red-50 text-red-600 rounded-lg text-[9px] font-black tracking-wider border-red-200`, AlertCircle `10` | padding `h6.8 v1.7`, radius `6.8`, `9 / w900 / +0.45`, `dangerSurface` bg, `red600` text, border literal `#FCA5A5` (kept), icon `10` |
| Distance pill | `gap-1.5 px-2 py-0.5 bg-[#e6f5ff] text-[#38b6ff] rounded-lg text-[9px] font-black tracking-wider border-[#38b6ff]/20`, MapPin `10` | padding `h6.8 v1.7`, radius `6.8`, `9 / w900 / +0.45`, `primaryLight`/`primary`/`primary@0.2`, icon `10` |
| Rating | `flex items-center gap-1 text-amber-500 font-bold text-xs`, Star `12` | gap `3.4`, `10.2 / w700`, icon `12` |
| Name | `text-xl font-bold text-slate-900 tracking-tight leading-tight` | `17 / w700 / -0.425` (was 16/w900/-0.3) |
| Specialty | `text-xs font-semibold text-[#16a34a] uppercase tracking-wide`, `mb-2` | `10.2 / w600 / +0.255`, gap `6.8` |
| Stats | `flex items-center gap-3 text-slate-400 text-[10px] font-bold uppercase tracking-tight`, icons `text-slate-300`, dot `w-1 h-1 bg-slate-200` | gaps `3.4` (dot margins `5.1`), `10 / w700 / -0.25`, icons `slate300`, dot `3.4` `slate200` |
| Footer | `mt-3 pt-3 border-t border-slate-100` | `10.2` + `padding-top 10.2`, border `AppColors.cardBorderLight` (= slate-100) |
| Fee label | `text-[9px] font-bold text-slate-400 uppercase tracking-widest` | `9 / w700 / +0.9` |
| Fee amount | `text-xl font-black` | `17 / w900` |
| PKR | `text-[10px] font-bold text-slate-400 uppercase` | `10 / w700` |
| Map button | `w-11 h-11 bg-white/70 rounded-xl border border-slate-200`, MapPin `18` | `37.4`, radius `10.2`, bg `white@0.7`, border `slate200`, icon `18` |
| Book Now | `px-6 h-11 bg-[#38b6ff] font-black uppercase text-[10px] tracking-widest rounded-xl shadow-xl shadow-[#38b6ff]/20 gap-2`, ArrowRight `14` | height `37.4`, padding `h20.4`, `10 / w900 / +1.0`, radius `10.2`, shadow-xl geometry tinted `primary@0.2`, gap `6.8`, icon `14` |

## 7. `patient_dashboard.dart` — sticky header / search / chips / section headers only

| Element | Web class (`PatientDashboard.jsx` / `DoctorDiscovery.jsx`) | Flutter value |
|---|---|---|
| Header shell | un-scrolled: `bg-white border-slate-100 shadow-sm`; console `px-3 py-2 border-t border-slate-100/80` | bg white, border-top `slate100@0.8`, `AppColors.shadowSoft`, padding `EdgeInsets.symmetric(h:10.2, v:6.8)` |
| Search bar | `bg-white rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.05)] border border-slate-200 p-1` (base `rounded-xl sm:rounded-2xl md:rounded-full`) | height `34`, radius `AppDimensions.radiusXl`(10.2) (was `radiusFull`), bg white (was slate-100), border `slate200`, shadow `black@0.05 blur30 off(0,10)` (exact arbitrary web value) |
| Search icon | `w-4 h-4 text-[#38b6ff]`, inner `px-3` | `13.6`, side padding `10.2` |
| Input | `py-1.5 text-sm font-medium text-slate-700 placeholder:text-slate-300` | `11.9 / w500 / slate700`, contentPadding `v5.1`, hint `11.9 / slate300` |
| Search ↔ chips gap | `gap-2.5` | `8.5` |
| Chip row | `grid grid-cols-2 gap-2` → chip `gap-1.5 px-3 py-2 rounded-full border`, label `text-[9px] uppercase tracking-wide` | row gaps `6.8`, chip padding `h10.2 v6.8`, radius `999`, gap `5.1`, label `9 / +0.225` |
| Specialty chip | inactive `bg-white text-slate-500 border-slate-200 font-bold`; active `bg-slate-900 text-white border-slate-900 shadow-lg font-black` | inactive `white / slate500 / slate200 / w700`; active `slate900 / white / slate900 / AppColors.shadowElevated / w900`; chevron `10.2` |
| Near Me chip | inactive `bg-white text-slate-500 border-slate-200`; active `bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg shadow-blue-400/30`; icon `w-3.5` | inactive `white/slate500/slate200`; active `primary` + shadow-lg tinted `primary@0.3` (blue-400 has no token → nearest accent); icon `11.9` |
| Emergency chip | `px-4 py-2.5 rounded-full border text-[10px] font-black uppercase tracking-widest shadow-sm`; inactive `bg-white text-red-600 border-red-200`; active `bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/25` | padding `h13.6 v8.5`, radius `999`, `10 / w900 / +1.0`; inactive `white / red600 / dangerSurface border`; active `AppColors.emergency` + shadow-lg tinted `emergency@0.25`; icon `11.9` |
| Refresh chip | (no web counterpart) | restyled to chip shape: radius `999`, padding `h10.2 v6.8`, `9 / w900 / +0.225` |
| "AVAILABLE SPECIALISTS" | `text-2xl font-black text-slate-900 uppercase tracking-tighter` (base of `text-2xl sm:text-3xl md:text-4xl`) | `20.4 / w900 / -1.02` (was 13/1.5) |
| "CLINICAL SPECIALIST DIRECTORY" | subtitle `text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]`; heading as above | `9 / w900 / +2.7 / slate400`; heading `20.4 / w900 / -1.02` |
| "FEATURED SPECIALISTS (n)" | same micro-label recipe | `9 / w900 / +2.7 / slate400` (was 12/1.5) |

---

## Notes / documented approximations
- Tailwind `gray-*` (web navbar hamburger `text-gray-500`) and `blue-400` (chip shadow tint)
  have no `AppColors` token → nearest tokens `slate500` / `primary` used.
- `bg-red-50` / `border-red-200` on urgent chips → nearest tokens `emergency@0.08` /
  `dangerSurface` (#FEE2E2 = red-100); `text-red-600` → token `AppColors.red600` (#DC2626).
- Search-bar shadow `shadow-[0_10px_30px_rgba(0,0,0,0.05)]` is an arbitrary web value (not a
  Tailwind shadow token) → reproduced exactly with `Colors.black@0.05`.
- Web brand/nav "uppercase" transforms are CSS-only; app text strings were left untouched
  (per no-content-change rule), so labels like "All Specialties" keep their literal case.
- The hero robot image is `hidden lg:flex` on web (desktop-only) but kept in the app widget
  tree as-is — removing it would change structure.
- The app tab bar has no `__track` wrapper widget; the track's bg/border/radius were applied
  by converting the existing `SizedBox` into a `Container` (decoration only, same child).
- The web "greeting" row (`header-nav-collapse`) is `hidden lg:block` — desktop only, so it
  has no phone counterpart and was left out.
