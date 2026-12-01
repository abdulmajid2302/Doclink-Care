# DocLink — Global Design System (extracted from the web frontend)

Source of truth: `frontend/index.html`, `frontend/src/index.css`, `frontend/src/**`.

## 1. Font family

- `body { font-family: 'Inter', system-ui, -apple-system, sans-serif }` (`index.css:368`)
- Loaded in `index.html:38`: `Inter:wght@400;500;600;700;800` — **no 900**.
  Therefore Tailwind `font-black` (`font-weight: 900`) **renders as Inter ExtraBold (800)**
  because the browser clamps down to the nearest available weight.
- Urdu/Sindhi: `.urdu-text` / `.sindhi-text` use `Scheherazade New`, `Noto Naskh Arabic`,
  `Noto Sans Sindhi` (`index.css:9-36`).

**In the app** these families are bundled in `app/assets/fonts/` and registered in
`app/pubspec.yaml`; `AppTheme` sets `fontFamily: 'Inter'` + the same fallbacks.

## 2. Root scale — everything is ~15% smaller than the raw Tailwind value

```css
html { font-size: 90%; }            /* desktop */
@media (max-width: 640px)  { html { font-size: 85%; } }
@media (641px–1024px)      { html { font-size: 88%; } }
```

A phone is ≤640px, so **1rem = 13.6px**, not 16px. Tailwind's rem-based utilities
(`text-*`, `rounded-*`, `p-*`, `gap-*`, `mt-*`…) all scale by **0.85**.

> **Arbitrary px values are NOT scaled** — `text-[11px]` is literally 11px,
> `tracking-widest` is `0.1em` (relative to the element's own font size).

Flutter has no root font-size, so the app must bake the phone value in.

## 3. Type scale (Tailwind class → raw px → **phone px**)

| Tailwind | raw | phone (×0.85) |
|---|---|---|
| `text-xs`   | 12 | **10.2** |
| `text-sm`   | 14 | **11.9** |
| `text-base` | 16 | **13.6** |
| `text-lg`   | 18 | **15.3** |
| `text-xl`   | 20 | **17.0** |
| `text-2xl`  | 24 | **20.4** |
| `text-3xl`  | 30 | **25.5** |
| `text-4xl`  | 36 | **30.6** |
| `text-[10px]` `text-[11px]` `text-[13px]` | — | **literal** (10 / 11 / 13) |

Measured usage across 141 files — this is what the app must match:

- `text-sm` 577× and `text-xs` 490× dominate for UI copy. `text-base` only 55× —
  the web is deliberately small and dense.
- Headings: `text-2xl` 80×, `text-3xl` 43×, `text-4xl` 24×.

## 4. Font weight (Tailwind → effective render)

| Tailwind | CSS | renders as (Inter 400–800) | usage |
|---|---|---|---|
| `font-normal`   | 400 | Regular | 1× |
| `font-medium`   | 500 | Medium | 224× |
| `font-semibold` | 600 | SemiBold | 79× |
| `font-bold`     | 700 | Bold | 589× |
| `font-extrabold`| 800 | ExtraBold | — |
| `font-black`    | 900 | **ExtraBold (800)** | **1089× — the signature weight** |

**Rule: any `font-black` in the web = `FontWeight.w900` in the app**
(the bundled pubspec maps weight 900 → the ExtraBold face, so it renders identically).

## 5. Letter-spacing

Tailwind values are `em`-relative → `letterSpacing = fontSize × em`.

| Tailwind | em | at 10px | at 12px | usage |
|---|---|---|---|---|
| `tracking-tighter` | −0.05em | −0.5 | −0.6 | 32× |
| `tracking-tight`   | −0.025em| −0.25| −0.3 | 177× |
| `tracking-normal`  | 0 | 0 | 0 | |
| `tracking-wide`    | +0.025em| +0.25| +0.3 | 747× |
| `tracking-wider`   | +0.05em | +0.5 | +0.6 | 113× |
| `tracking-widest`  | +0.1em  | **+1.0** | **+1.2** | **589×** |

Uppercase micro-labels pair `font-black` + `tracking-widest` + `uppercase`.

## 6. Border radius

Tailwind radii are **rem** → ×0.85 on phone. A few utilities are literal px and do not scale.

| Tailwind | raw | **phone** | usage |
|---|---|---|---|
| `rounded-sm`  | 4px  | **3.4**  | |
| `rounded-md`  | 6px  | **5.1**  | |
| `rounded-lg`  | 8px  | **6.8**  | 203× |
| `rounded-xl`  | 12px | **10.2** | **493× — most-used control radius** |
| `rounded-2xl` | 16px | **13.6** | 419× |
| `rounded-3xl` | 24px | **20.4** | 97× |
| `rounded-[1.5rem]` | 24px | **20.4** | 21× |
| `rounded-[2rem]`   | 32px | **27.2** | 61× (feature cards, big buttons) |
| `rounded-[2.5rem]` | 40px | **34.0** | 50× (**every modal/dialog**) |
| `rounded-full` | 9999 | **999** | 285× (pills, avatars) |

Responsive prefixes: use the **base** value for phone.
e.g. `rounded-2xl sm:rounded-[2rem]` → phone = 13.6.

Non-Tailwind utility classes (literal px, unscaled):
- `.healthcare-card` — `border-radius: 16px`, border `1px solid #e2e8f0`,
  shadow `0 1px 3px rgba(15,23,42,.04), 0 1px 2px rgba(15,23,42,.02)`
- `.healthcare-btn-primary` — `border-radius: 12px`, `font-weight: 700`, padding `10px 24px`,
  shadow `0 1px 3px rgba(56,182,255,.2)`

`AppDimensions` maps this scale: `radiusSm 3 / radiusMd 5 / radiusLg 7 / radiusXl 10 /
radiusXxl 14 / radiusCard 20 / radiusCardLg 27 / radiusModal 34 / radiusFull 999`,
with `radiusControl = 10` (buttons + inputs).

## 7. Shadows — Tailwind defaults, used as literal px (do NOT scale)

| Tailwind | value |
|---|---|
| `shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / .05)` |
| `shadow` (default, 859×) | `0 1px 3px 0 rgb(0 0 0 / .1), 0 1px 2px -1px rgb(0 0 0 / .1)` |
| `shadow-md` | `0 4px 6px -1px rgb(0 0 0/.1), 0 2px 4px -2px rgb(0 0 0/.1)` |
| `shadow-lg` | `0 10px 15px -3px rgb(0 0 0/.1), 0 4px 6px -4px rgb(0 0 0/.1)` |
| `shadow-xl` | `0 20px 25px -5px rgb(0 0 0/.1), 0 8px 10px -6px rgb(0 0 0/.1)` |
| `shadow-2xl` (modals) | `0 25px 50px -12px rgb(0 0 0 / .25)` |

`AppColors`: `shadowSoft` / `shadowCard` / `shadowMedium` / `shadowElevated` /
`shadowDeep` / `shadowModal` are exactly these.

## 8. Colours — `:root` (`index.css:43-66`), forced light regardless of OS

| token | value |
|---|---|
| `--bg-primary` | `#ffffff` |
| `--bg-secondary` | `#f8fafc` (body background) |
| `--bg-tertiary` | `#f1f5f9` |
| `--text-primary` | `#0f172a` |
| `--text-secondary` | `#475569` |
| `--text-tertiary` | `#94a3b8` |
| `--border-color` | `#e2e8f0` |
| `--border-light` | `#f1f5f9` |
| `--accent-primary` | `#38b6ff` |
| `--accent-hover` | `#2a9de6` |
| `--accent-light` | `#e6f5ff` |
| `--medical-blue-dark` | `#1a8fd4` |
| `--verified-green` | `#7ed957` |
| `--verified-green-light` | `#f2fce8` |
| `--emergency-red` | `#dc2626` (**not** `#ef4444`) |
| `--emergency-red-light` | `#fef2f2` |

Slate scale used directly in classes: 50 `#f8fafc`, 100 `#f1f5f9`, 200 `#e2e8f0`,
300 `#cbd5e1`, 400 `#94a3b8`, 500 `#64748b`, 600 `#475569`, 700 `#334155`,
800 `#1e293b`, 900 `#0f172a`, 950 `#020617`.

`AppColors` exposes all of these plus status surfaces.

## 9. Spacing — rem, ×0.85 on phone

| Tailwind | phone | | Tailwind | phone |
|---|---|---|---|---|
| `gap-1` | 3.4 | | `p-4`  | 13.6 |
| `gap-2` | 6.8 | | `p-5`  | 17.0 |
| `gap-3` | 10.2| | `p-6`  | 20.4 |
| `gap-4` | 13.6| | `p-8`  | 27.2 |
| `gap-6` | 20.4| | `py-3` | 10.2 |
| `px-4`  | 13.6| | `py-4` | 13.6 |
| `px-6`  | 20.4| | `py-2` | 6.8 |
| `mb-6`  | 20.4| | `mb-8` | 27.2 |

Most common: `gap-2`, `p-4`, `px-4`, `py-3`, `p-6`, `px-6`, `py-4`, `mb-6`.

## 10. Recurring layout recipes

- **Cards**: white / `slate-900` in dark, `border border-slate-100`, `rounded-[2rem]`
  (feature) or `rounded-2xl` (compact), `shadow` or `shadow-sm`, `p-6 md:p-8`.
- **Buttons (primary)**: `rounded-[2rem]`, `font-black uppercase tracking-widest`,
  `py-5 md:py-6`, gradient `from-[#38b6ff] to-[#0f172a]`, `shadow-2xl`.
- **Buttons (compact)**: `rounded-xl`, `font-black`, `px-5 py-3`, `shadow`.
- **Chips/pills**: `rounded-full`, `font-black`, `text-[10px]`/`text-xs`, `tracking-wide`.
- **Micro-labels**: `font-black uppercase text-[10px] tracking-widest text-slate-400`.
- **Modals**: `rounded-[2.5rem] shadow-2xl border border-slate-100`, `p-8`.
- **Section header**: `flex items-center gap-3` + `text-2xl font-black tracking-tight`.

## 11. Behaviour to mirror

- Forced light theme (`.dark` is neutralised to the same light tokens).
- Hover/press: cards `hover:-translate-y-1.5`, buttons `hover:scale-[1.02] active:scale-95`,
  `transition-all duration-300`.
- Scrollbars: 6px wide, thumb `#cbd5e1`, radius 10px.
- Animations: `slide-in-bottom/right`, `fade-in`, `scale-up`, `bounce-subtle`
  at `0.4–0.5s cubic-bezier(0.16, 1, 0.3, 1)`.

## 12. Instruction for screen-level passes

1. Read the web component **first**; quote the exact Tailwind classes you used.
2. Convert rem-based classes with the ×0.85 phone factor; leave literal `text-[Npx]` alone.
3. Use the `AppColors` / `AppDimensions` tokens — never new raw hex.
4. Keep the widget tree, text and behaviour identical; styling values only.
5. Log every mapping (web class → Flutter value) into this spec folder.
