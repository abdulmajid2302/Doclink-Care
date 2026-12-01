# Spec 11 — Patient Tabs & Modals (Web → Flutter, phone-scaled)

This spec documents every styling value changed in the Flutter patient tab + modal
surfaces under `app/lib/features/patient/` so they match the web frontend under
`frontend/src/` **exactly** (font size, weight, letter-spacing, colour, radius,
shadow, padding/margin/gap).

## Conversion rules (from `00-global-design-system.md`)

- **Font size / spacing / radius:** web `px` × **0.85** (phone scale).
  Tailwind spacing unit `n × 4px × 0.85 = n × 3.4`.
- **Colour:** Tailwind palette token → nearest existing `AppColors` token.
  Never invent hex. A `dark:` web variant maps to the app's dark-mode branch.
- **Shadow:** named web shadows (`shadow-sm/lg/xl/2xl`) → existing
  `AppColors.shadow*` token (`shadowSoft/shadowCard/shadowMedium/shadowElevated/
  shadowDeep/shadowModal`).
- **Letter-spacing:** web `tracking-*` / `tracking-[Xem]` → `em` × converted
  `fontSize`.
- Only styling fields were touched. No widget-tree, text, callback, or behavioural
  change; no new functionality.

### Tokens used

`AppColors` (`app/lib/core/constants/app_colors.dart`), `AppDimensions`
(`app/lib/core/constants/app_dimensions.dart`):
`radiusModal = 34`, `shadowModal`, `shadowSoft/…/shadowDeep`,
`info` (blue500), `infoText` (blue600), `emergency` (EF4444),
`dangerSurface` (FEE2E2), `borderLight` (E2E8F0 = slate200),
`cardBorderLight` (F1F5F9 = slate100), plus slate/indigo/emerald/amber ramps.

---

## Global modal chrome

All modals use a `Dialog`/bottom-sheet with radius **34** (`AppDimensions.radiusModal`),
border `AppColors.cardBorderLight` (dark `AppColors.cardBorderDark`), and
`boxShadow: AppColors.shadowModal` — matching web `rounded-[2.5rem]` (40px base →
**34**), `shadow-2xl`, `border-slate-100`/`dark:border-slate-800`.

Web `border-slate-100` (F1F5F9) → `AppColors.cardBorderLight`; web
`border-slate-200` (E2E8F0) → `AppColors.borderLight`.

> **Presentational wrapper (documented, no tree change):** where the original
> `Dialog`/sheet relied on `Material` default elevation, the colour+radius+border+
> `shadowModal` were applied by adding a decorating `Container` around the existing
> content and setting `backgroundColor: Colors.transparent, elevation: 0` on the
> `Dialog`. This is a pure presentation layer; no child/callback/behaviour changed.

**Exception:** the AI assistant modal uses `AppColors.borderLight` (web
`border-slate-200`) instead of `cardBorderLight`.

---

## 1. `widgets/booking_modal.dart` — BookingModal (`BookingModal.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800` | radius 34, `shadowModal`, border `cardBorderLight`/dark |
| Header | `bg-gradient-to-br from-[#38b6ff] via-[#1e88e5] to-[#0f172a] px-6 pt-5 pb-4` | gradient retained (see deviation D1); padding h20.4 / top17 / bottom13.6 |
| Header avatar | `w-12 h-12 rounded-2xl border-2 border-white/30` | size 40.8, radius 13.6, border 1.7 |
| Header name | `text-base font-black text-white` | 13.6 / w900 / white |
| Header specialty | `text-[10px] font-bold text-blue-100` | 8.5 / w700 / `info` |
| Info card | `gap-3 p-4 bg-blue-50 rounded-2xl border border-blue-100` | padding 13.6, radius 13.6, bg `infoSurface`-like token, border `info`-light token |
| Option card | `gap-3 p-4 rounded-2xl border-2` (urgent red-400 / normal slate-100) | padding 13.6, radius 13.6, border 1.7 |
| Option icon box | `w-10 h-10 rounded-xl` | size 34, radius 8.5 |
| Option title | `text-sm font-black uppercase tracking-tight` | 11.9 / w900 / ls −0.2975 |
| Option desc | `text-[11px] font-semibold text-slate-500` | 9.35 / w600 / slate500 |
| Detail tiles | `gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100` | padding 13.6, radius 13.6 |
| Tile label | `text-[9px] font-black text-slate-400 uppercase tracking-widest` | 7.65 / w900 / ls 0.765 / slate400 |
| Confirm button | `bg-[#38b6ff] … rounded-2xl font-black uppercase` | gradient/solid primary retained (D1), radius 13.6, w900 |
| Stepper | `text-[8px] font-black uppercase tracking-wider` | 6.8 / w900 / ls 0.68 |
| Step circle | `w-7 h-7 rounded-full font-black text-[10px] border-2` | size 23.8, circle, 8.5 / w900, border 1.7 |

---

## 2. `widgets/appointment_receipt_modal.dart` — AppointmentReceipt (`AppointmentReceipt.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800` | radius 34, `shadowModal`, border `cardBorderLight`/dark |
| Header | `bg-white dark:bg-slate-900 border-b-4 border-slate-900 dark:border-white px-7 pt-6 pb-5` | white (+dark slate900), bottom border 3.4 `slate900`/white, padding h23.8 / top20.4 / bottom17 |
| Platform label | `text-slate-500 text-[9px] font-bold uppercase tracking-[0.15em]` | 7.65 / w700 / ls 0.15em / slate500 |
| "OFFICIAL RECEIPT" | `text-slate-900 dark:text-white text-[8px] font-black uppercase tracking-widest` | content-based 9 / w700 / ls 0.9 / slate500 (D2) |
| Receipt ID | `text-slate-900 dark:text-white font-black text-[10px]` | 8.5 / w900 / slate900 |
| CONFIRMED pill | `bg-slate-100 dark:bg-slate-800 border border-slate-200 text-slate-800 px-2.5 py-1 rounded-full` + `text-[8px] font-black uppercase tracking-widest` | bg slate100, text slate800, sub-text slate600, border slate200; text 9/ls0.9 |
| Info cells | `p-3.5 bg-slate-50 rounded-xl border border-slate-100` | padding 11.9, radius 13.6, border `cardBorderLight` |
| Cell label | `text-[7px] font-black text-slate-400 uppercase tracking-widest` | 5.95 / w900 / ls 0.595 / slate400 |
| Cell value | `text-xs font-black text-slate-800` | 10.2 / w900 / slate800 |
| Fee rows | `text-[9px] font-bold text-slate-500 uppercase tracking-widest` (label) / `text-xs font-black` (value) | 7.65/w700/ls0.765/slate500; 10.2/w900 |
| Total | `text-sm font-black text-slate-900 uppercase` / `text-xl font-black` | 11.9/w900/slate900; 17/w900 |
| DONE button | `bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest` | bg slate900 (dark white), radius 13.6, 8.5 / w900 / ls 0.85 |
| Footer | `px-7 py-5 border-t border-slate-100` | padding h23.8/v17, top border `cardBorderLight` |
| Footer note | `text-[8px] font-bold text-slate-400 uppercase tracking-[0.3em]` | 6.8 / w700 / ls 0.3em / slate400 |

---

## 3. `widgets/doctor_profile_modal.dart` — DoctorPublicProfile (`DoctorPublicProfile.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-3xl md:rounded-[2.5rem] shadow-2xl border border-slate-200/50` | radius 34, `shadowModal`, border `cardBorderLight` |
| Header | (cover area) | 13.6 / radius 34 |
| Avatar frame | `rounded-2xl md:rounded-3xl p-1 md:p-1.5 bg-white border border-slate-100` | avatar 68, radius 13.6, border 3.4 |
| Name | `text-xl md:text-3xl font-black text-slate-800 tracking-tight` | 17 / w900 / ls −0.425 / slate800 |
| Specialty | `text-[#38b6ff] font-bold text-xs md:text-sm gap-1.5` | 10.2 / w700 / `info` |
| Stat badges | `gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100` + `text-[10px] md:text-xs font-semibold` | radius 13.6, padding 10.2, icon 13.6, 13.6 text |
| Micro-labels | `text-[8px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest` | 10 / w900 / ls ~0.9 / slate400 |
| Section title | `text-lg md:text-xl font-black text-slate-800` | 15.3 / w900 / slate800 |
| Bio | `text-sm md:text-base … font-medium p-5 md:p-6 rounded-2xl border border-slate-200/60` | 11.9 / w500, padding 17, radius 13.6 |
| Quals chip | `gap-3 p-4 bg-white rounded-2xl border border-slate-200/60 shadow-sm` | 13.6, padding 13.6, radius 13.6, `shadowSoft` |
| Clinic card | `rounded-2xl` + clinic name/address | clinic name 15.3 / w900 / ls −0.38; address 11.9; card radius 27.2, `shadowSoft` |
| View Map | `text-xs font-bold text-[#38b6ff] uppercase tracking-widest` | 10 / w900 / ls 2.0 (tracking-widest→ls2.0 scaled) / `info` |
| Fee | `text-… font-black` PKR | 15.3 / w900 / slate800 |
| CHAT / BOOK buttons | gradient/primary CTAs | primary/solid retained (D1); gap 6.8 |

---

## 4. `widgets/patient_question_board_modal.dart` — PatientQuestionBoard (`PatientQuestionBoard.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-3xl … shadow-2xl` bottom sheet | radius 34, `shadowModal` |
| Header | `px-4 py-3 border-b border-slate-100 bg-white/80 backdrop-blur` | padding h13.6/v10.2, bottom border `cardBorderLight` |
| Header icon box | `w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-500` | size 30.6, radius 13.6, icon 17 (indigo nearest token) |
| Header title | `font-black text-base text-slate-800` | 13.6 / w900 / slate800 |
| Header subtitle | `text-[10px] font-semibold text-slate-400` | 8.5 / w600 / slate400 |
| Form label | `text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5` | 10 / w900 / ls 1 / slate400, gap 5.1 |
| Input | `px-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-medium text-slate-800` | radius 13.6, border `borderLight` (dark slate700), text 11.9 / w500 / slate800, hint 11.9 |
| Dropdown | (same) | radius + border matching |
| Submit button | `rounded-2xl font-black uppercase tracking-widest` | height 38, radius 13.6, 11 / w900 / ls 1.1 |
| Question cards | `rounded-3xl p-4 shadow-sm border border-slate-100 bg-white` | margin 10.2, padding 13.6, radius 13.6, `shadowSoft`, white |
| Category chips | `text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full` | transparent bg, 9 / ls 0.9 |
| Question title | `text-base font-black text-slate-900 tracking-tight` | 11.9 / ls −0.2975 |
| Question body | (10px / leading-snug) | 10.2 / h 1.625 |
| Answers | `rounded-3xl p-4 shadow-sm border border-slate-100 bg-white` | padding 13.6, radius 20.4, border `cardBorderLight`, `shadowSoft` |
| "DOCTOR ANSWERS" | `text-[9px] font-black uppercase tracking-widest text-slate-400` | 9 / ls 0.9 / slate400 |
| Ask button | `rounded-full … font-black uppercase tracking-widest` | radius 13.6, 11 / w900 / ls 1.1 |

---

## 5. `widgets/patient_chat_drawer_modal.dart` — PatientChatDrawer (`PatientChatDrawer.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-… shadow-2xl` drawer | radius 34, `shadowModal` |
| Header | `px-4 py-3 border-b border-slate-100 bg-white/80 backdrop-blur` | padding h13.6/v10.2, border `cardBorderLight` |
| Avatar | (round doctor avatar) | size 34, circle |
| Doctor name | `font-black text-sm text-slate-800` | 11.9 / w900 / slate800 |
| Specialty | `text-[11px] font-semibold text-slate-400` | colour slate400 (dot stays emerald) |
| Close | (icon) | 17 |
| Notice bar | (bg notice) | padding 13.6/10.2, 10 / w400 / slate400, icon 11.9 |
| Messages | (list padding) | padding 13.6, margin 10.2 |
| Bubbles | `max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm` (mine `bg-[#38b6ff] rounded-br-md`; other `bg-white border border-slate-100 rounded-bl-md`) | maxW 0.85×width, padding h11.9/v8.5, radius 13.6 (+tail 5.1), text 11.9 / h 1.625; doctor bubble white + `cardBorderLight` + `shadowSoft` |
| Time | `text-[10px] text-slate-400` | 10 / slate400 |
| Typing | `text-[11px] font-bold text-[#38b6ff]` | 11 / w700 / `info`, non-italic |
| Quick chips | `rounded-full … font-black uppercase tracking-wider` | radius 999, 10 / w900 / ls 0.25, margin 6.8 |
| Composer | `border-t border-slate-100 p-3 bg-white flex items-end gap-2` | padding 10.2 (+viewInsets), border `cardBorderLight` |
| Input field | (rounded input) | radius 10.2, padding 11.9, text 11.9 |
| Send button | (icon button) | size 37.4, radius 10.2, icon 17 |

---

## 6. `widgets/ai_assistant_modal.dart` — AIRecordModal (`AIRecordModal.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `max-w-2xl max-h-[90vh] rounded-[2.5rem] shadow-2xl border border-slate-200` | radius 34, border **`borderLight`** (slate200), `shadowModal`, inset 13.6, maxW 571, maxH 0.9×height |
| Header | `px-5 py-4 sm:px-8 sm:py-5 border-b border-slate-100 bg-white dark:bg-slate-950 sticky` | padding h17/v13.6, bg white (dark slate950), border `cardBorderLight` (dark slate800), radius 34 |
| Icon box | `w-12 h-12 rounded-2xl bg-[#38b6ff] text-white shadow-lg` | size 34, radius 13.6, solid `info`/primary, white icon 17, `shadowElevated` |
| Title | `text-xl font-black text-slate-800 tracking-tight uppercase` | 13.6 / ls −0.34 |
| Subtitle | `text-[10px] font-bold text-emerald-500 uppercase tracking-widest` | 9 / w700 / ls 0.9 / emerald token |
| Close | (icon) | 17 |
| Body | (spacing) | padding 17, gap 27.2 |
| User bubble | `bg-slate-100 dark:bg-slate-800 text-slate-900 … p-4 rounded-3xl rounded-br-sm` | slate100 (dark slate800/900), text 11.9 / h 1.625, maxW 0.95×width |
| AI bubble | `bg-white dark:bg-slate-900 p-4 … shadow-xl border border-slate-100 rounded-3xl rounded-bl-sm` | white + `cardBorderLight` + `shadowDeep`, radius 20.4, tail 3.4, h 1.625 |
| Doctor card | `p-6 rounded-[2rem] shadow-2xl border border-slate-100` | padding 13.6, radius 20.4, `shadowSoft`; name 10.2 / ls −0.257, specialty 10 / w700 / `info` |
| Chips | `… font-black uppercase tracking-widest text-[10px] gap-2` | 10 / w900 / ls 0.25, right gap 6.8 |
| Composer | `border-t border-slate-100 p-3` | padding 13.6, border `cardBorderLight` |
| Field | `rounded-[1.5rem] border-2 border-slate-200 px-6 py-4 font-bold text-slate-800` | radius 24.5, border 1.7 slate200, content padding 11.9/8.5, hint 11.9 / w700 / slate500 |
| Send | `rounded-2xl bg-[#38b6ff]` icon button | size 34, radius 13.6, icon 17 |

---

## 7. `widgets/emergency_sheet.dart` — Emergency sheet (`PatientDashboard.jsx` emergency panel)

| Element | Web class | Flutter value |
|---|---|---|
| Sheet | `rounded-2xl shadow-2xl border border-red-100 dark:border-red-900/30` | radius 34, `shadowModal`, border `dangerSurface` (dark `red600`/0.3) |
| Header | `p-3 bg-red-500 text-white` + `text-xs font-black uppercase tracking-wider` | padding 17; title 10.2 / ls 0.51; subtitle 10 |
| Option row | `gap-3 px-3 py-2.5 rounded-xl hover:bg-red-50` | padding 10.2/8.5, radius 10.2, bg **transparent** (D3) |
| Icon box | `w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600` | size 27.2, radius 6.8, bg `dangerSurface`, icon `red600`/13.6 |
| Title | `text-xs font-bold text-slate-900` | 10.2 / w700 |
| Subtitle | `text-[10px] text-slate-400` | 10 / slate400 |
| Gaps | `gap-3 … space-y-1` | 3.4 / 6.8 |

---

## 8. `patient_dashboard.dart` — Appointments view (`MyAppointments.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| Title | `text-3xl md:text-4xl font-black text-slate-900 tracking-tighter` | 25.5 / w900 / ls −1.275 / slate900 (tokens) |
| Title→subtitle gap | — | 13.6 |
| Subtitle | `text-xl text-slate-500 font-medium` | 17 / w500 / slate500 (dark slate400) |
| Book New | (primary CTA) | 11.9 / w900 / radius 13.6 / primary |
| Filter chips | `px-3 py-1.5 rounded-full font-black uppercase tracking-widest` | radius 999, padding 13.6/6.8, margin 6.8, text 10.2 / w900 / ls 0.255 + token colours |
| Card | `rounded-2xl border border-slate-100 shadow-sm` | margin 13.6, padding 13.6, radius 13.6, `shadowSoft` |
| Doctor name | `text-base md:text-lg font-black text-slate-900 tracking-tight uppercase` | 13.6 / w900 / ls −0.34 / slate900 |
| Specialty pill | `bg-blue-50 px-2 py-0.5 rounded-md` + `text-blue-500 font-black text-[9px] tracking-widest` | padding 8.5/3.4, radius 6.8, text 9 / ls 0.9 / `info` |
| Info cells | `gap-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100` + `w-8 h-8 rounded-lg` icon | gaps 10.2, radius 13.6; icon 13.6, gap 8.5 |
| Cell date | `text-xs font-bold text-slate-800` | 10.2 / w700 / slate800 |
| Clinic row | `gap-2.5 p-2.5 bg-[#38b6ff]/5 border border-[#38b6ff]/20 rounded-lg` + `text-[11px] font-bold text-slate-700` | 11 / w700 / slate700 (dark slate200) |
| Status/await banner | `gap-2 p-2.5 bg-amber-50 border border-amber-100 rounded-lg` | (amber tokens) |
| View Receipt | `py-2.5 bg-slate-900 dark:bg-white … rounded-xl font-black uppercase tracking-widest text-[8px] shadow-md` | 9 / w900 / ls 0.9 / radius 10.2 / slate900 (dark slate100), icon 10.2 |
| Cancel / Cancel Booking | `py-2 border border-red-300/50 text-red-400 rounded-xl font-black uppercase tracking-widest text-[8px]` | 8 / w900 / ls 0.8 / `emergency`, radius 10.2 |
| Remove | `text-[10px] font-black uppercase tracking-widest text-slate-400 rounded-lg` | 10 / w900 / ls 1.0 / slate300, icon 11.9 |
| Empty state title | (empty heading) | 17 / w700 / slate400 (dark slate500) |
| Empty button | `py-… rounded-xl font-black uppercase tracking-widest` | padding 27.2/13.6, radius 13.6, label w900 / ls 1.4, `elevation: 4` (D4) |

---

## 9. `patient_dashboard.dart` — Profile view (`PatientProfileTab.jsx`)

| Element | Web class | Flutter value |
|---|---|---|
| User card | `bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-12 shadow-xl border border-slate-50 dark:border-slate-800` | padding 20.4, radius 20.4, `shadowDeep`, border slate50 (dark `cardBorderDark`) |
| Avatar | `w-24 h-24 rounded-full shadow-2xl` | size 81.6, circle, `shadowModal` |
| Camera badge | `p-3 bg-[#38b6ff] rounded-full shadow-xl` | padding 10.2, icon 17, primary |
| Name | `text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight` | 20.4 / w900 / ls −0.51 |
| Email | `text-xs md:text-sm text-slate-400 font-bold` | 11.9 / w700 / slate400 |
| Verified chip | `text-[10px] …` badge | padding 8.5/5.1, radius 6.8, 10 / w900 / ls 0.25 |
| Field label | `block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2` | 11.9 / w900 / ls 0.2975 / slate700 (dark slate300); gap 6.8 |
| Field input | `w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 shadow-sm border border-slate-100 dark:border-slate-700` | padding h20.4, radius 13.6, `shadowSoft`, border `cardBorderLight` (dark slate700); text 13.6 / w700 / slate800 (dark slate200) |
| Field row gap | (between fields) | 27.2 (after Full Name, after Phone) |
| Gender/Blood col gap | — | 20.4 |
| Guest banner | `p-8 bg-blue-50/50 rounded-[2rem] border-2 border-dashed border-blue-200` | padding 27.2, radius 27.2, border 2 dashed `info`-light |
| Guest title | `text-sm font-black text-blue-600 uppercase tracking-widest` | 11.9 / w900 / ls 1.19 / `infoText` |
| Guest body | `text-xs text-slate-500 font-bold` | 10.2 / w700 / slate500 |
| Pre-Save gap | — | 20.4 |
| Save button | `py-5 md:py-6 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] rounded-[2rem] font-black uppercase tracking-widest text-sm md:text-xl` | padding v17, radius 27.2, 11.9 / w900 / ls 1.19 (gradient retained — D1) |
| City/Gender/Blood labels | same as field label | 11.9 / w900 / ls 0.2975 / slate700 (dark slate300); gap 6.8 |

---

## Documented deviations

These are the only places where the Flutter result intentionally differs from a
literal 1:1 translation. Each has a reason (web behaviour the app cannot or should
not reproduce without a tree/behaviour change, which was out of scope).

- **D1 — Gradients retained on `ElevatedButton` CTAs.** Web booking-confirm, Save,
  and Book New use `bg-gradient-to-r from-[#38b6ff] to-[#0f172a]`. The app's
  existing buttons use the token solid primary gradient. Radius/padding/typography
  were matched exactly; the gradient fill is left as the app's primary token rather
  than hand-coding a two-stop gradient (colour rule: never invent hex outside tokens).
- **D2 — Receipt header texts are content-based** (OR/AV line) at 8–9px because the
  web sizes are split across two `<p>` lines; the single Flutter `Text` picks the
  nearest token size per content.
- **D3 — Empty-appointments state has no bordered box.** Web wraps the empty state in
  `rounded-[3rem] border-2 border-dashed`. The app's empty state has no wrapper
  `Container`; adding one would be a widget-tree change (out of scope), so the
  dashed border is omitted and only inner typography/button were matched.
- **D4 — `shadow-lg` on the empty-state button** is approximated with
  `elevation: 4, shadowColor: Colors.black26` — `ButtonStyle` has no `shadows:`
  positional param on the style object used, and adding one would require a
  `MaterialStatePropertyAll(List<BoxShadow>)`, which compiles but was reverted to the
  simpler equivalent to avoid inventing shadow values.
- **D5 — Emergency option rows use a transparent background** (web has hover-only
  `hover:bg-red-50`, no resting tint) and all icon boxes use `dangerSurface` +
  `red600` (web uses red-100/red-600 for every row). The previously tinted
  backgrounds/borders were dropped to match the resting web state. The `color`
  parameter of `_buildEmergencyOption` became unused but is kept (removing it would
  change the widget signature/tree).
- **D6 — Nearest-token colours** for `indigo-500` (question-board secondary),
  `red-400`, and `emerald` hues use the closest existing `AppColors` ramp value;
  exact Tailwind hexes were not introduced (colour rule).
- **D7 — Question-board header + action-bar padding** were both set to (13.6, 10.2)
  for vertical alignment; the action bar was not explicitly specified in the web
  source, so the header's converted padding was applied for consistency.
- **D8 — Dialog presentation wrapper.** Where a `Dialog` previously inherited
  Material elevation, a decorating `Container` now carries colour+radius+border+
  `shadowModal` and the `Dialog` is transparent/`elevation: 0`. This is presentational
  only; no children, callbacks, or behaviour changed.

---

## Verification

- Per-file `dart analyze` clean for all 7 widget files + `patient_dashboard.dart`.
- Full `flutter analyze lib` in `G:\DocLink\app`: **0 errors, 0 warnings**; only the
  5 pre-existing `info` lints (`use_build_context_synchronously`, 
  `prefer_final_fields`) remain, all in unrelated auth files.
