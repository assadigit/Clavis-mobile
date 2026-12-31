# Clavis Mobile: interface scale spec (Small / Normal / Large) + four Home/detail fixes

Repo: `assadigit/Clavis-mobile` · Written against v0.46.7 (main at `f434df8`) · 2026-12-30

The reference the owner attached: a WhatsApp-Desktop-style settings row —
"Interface size — makes everything in the main window larger or smaller" — with a
segmented control. Here it is three steps with words: **Small | Normal | Large**.

## 0. What the owner reported, checked against the live code first

Audit-first (the house rule). Every row below was verified at file:line on the
main tree this spec is written against:

| # | The report | What the code says today |
|---|---|---|
| A | One size only: big and readable, but few rows fit and long titles truncate | All sizes come from the single "Comfortable" set (`packages/tokens/src/tokens.ts` layout + type roles). No scale exists |
| B | "when user goes in an item, there is no back button on top corner" | `DetailShell` (EntryDetail.tsx:168–181) *renders* one: a 48dp box + `IcChevronLeft` 24dp, brand ink, 2.5 stroke — yet the owner's v0.46.7 device photo (fa, light) shows none at the corner. Two named suspects: (1) the §180 F-class device-only rendering of the Svg seat (this one carries an unusual extra prop, `strokeWidth={2.5}`; the star/copy icons on the same row do draw); (2) the glyph never mirrors for RTL, so even when drawn it points *into* the title instead of out to the edge. The next session must find the truth on the compiled bundle before changing anything |
| C | The sort/collapse controls at the top corner have no room — "make the length of search bar shorter, to fix their size" | LibraryHome.tsx:742–800: the search wrapper is `flex-1` (241dp at a 393 screen), sort + collapse are fixed 52dp squares after it |
| D | "you wasted a lot of space (per item row) for drag and drop icons, also they're not in sight (it's just plain white) so add them" | TreeList.tsx:450–479: every non-expandable row renders a reserved **blank** `<View className="w-touch" />` — a 48dp empty band before the tile; the `DragGrip` returns `null` unless Reorder mode is armed, and then draws a 22dp grip in the whisper ink (`ink-muted`) |
| E | "in about of clavis mobile, put the github button of project" | SettingsScreen.tsx:709–720: About = counts + version, no link anywhere |

## 1. Scope and decisions (owner approved)

- The **interface scale** lands on **both apps**: this repo and `assadigit/clavis`
  (the desktop's own spec lives there at `docs/specs/ui-scale.md`). Everything
  else in this document is **mobile only**.
- Mobile: today's v0.46.7 look **is the Large preset, kept exactly**. The new
  default is **Normal**, smaller. **Small** is smaller again but stays larger
  than the pre-redesign builds (v0.46.4 and earlier).
- No features added or removed. The scale changes sizes only. The vault format,
  the encryption, the masking rules, the no-INTERNET build and the one-mark
  rule are untouched.

## 2. The three presets (mobile, all dp)

| Token | Small | Normal (default) | Large (today) |
|---|---|---|---|
| row height | 58 | 64 | 72 |
| toolbar / search | 48 | 48 | 52 |
| primary button | 50 | 52 | 56 |
| secondary button | 48 | 48 | 52 |
| menu / settings row | 50 | 52 | 56 |
| bottom bar | 60 | 64 | 72 |
| icon tile | 36 | 40 | 44 |
| glyph | 18 | 20 | 22 |
| tab pill | 48 × 24 | 56 × 28 | 64 × 32 |
| touch floor | 48 | 48 | 48 |
| screen title | 20 | 22 | 24 |
| section title | 18 | 19 | 20 |
| row title | 16 | 16 | 17 |
| body / inputs / buttons | 14 | 15 | 16 |
| detail line | 13 | 14 | 14 |
| tab label | 13 | 13 | 13 |
| screen / card padding | 12 | 14 | 16 |

Rules that hold at **every** preset:

- No touch target under 48 (D28). No text under 13. Android font scaling stays
  enabled; text holders keep min-heights, never fixed heights.
- The shape radii do not scale (card 16 / control 14 / sheet 24) — they are the
  identity, not the density.
- **Small stays larger than the pre-redesign builds**: its density seats all
  exceed v0.46.4's (row 58 > 56, bottom bar 60 > 56, primary 50 > 48, touch
  48 > 44) and nothing renders below the 13 floor. Phase 3 adds the measured
  pin plus a side-by-side harness shot (the v0.46.4 rhythm vs Small) for the
  owner's own eyes.

## 3. Where the setting lives (mobile)

- Settings → the Appearance card: **"Interface size"** (fa: «اندازهٔ نمایش»)
  with a helper line — "Makes everything smaller or larger." /
  «همه‌چیز را کوچک‌تر یا بزرگ‌تر می‌کند.»
- A three-way segmented control, the **same shape and a11y as the Theme switch**
  (radiogroup + radio roles, selected state exposed).
- Applies instantly, like the theme.
- Stored like `core/theme.ts`: a new `core/uiScale.ts` holding
  `"small" | "normal" | "large"`, SecureStore item `clavis.mobile.uiScale`,
  parse-defended, never crashes, default `"normal"`. "Start from scratch"
  leaves it alone — verify the reset path the way `core/recentMarks.ts` did.
  It is a device preference, never vault data.

## 4. How it renders (mobile)

- `packages/tokens` grows `scales: { small, normal, large }` — one full record
  per column of the §2 table. The top-level tokens stay ≡ Large so every
  existing test pin holds.
- `tailwind.config.ts` derives the named size classes **per scale with
  suffixes** (`min-h-row-sm/-nm/-lg`, `text-row-sm/-nm/-lg`, `h-tile-sm/…`).
  All three variants are literals in the config, so NativeWind compiles all of
  them — nothing dynamic, nothing invented at runtime.
- Why not one rem knob (recorded so nobody re-walks the dead end):
  metro.config.js inlines rem→dp at build (`inlineRem: 16`) for every
  statically compiled class; a runtime rem only serves dynamically resolved
  styles. Sizes can only change through per-scale class variants.
- A `useUiScale()` context plus a tiny helper `sc("min-h-row")` returns the
  suffixed class for the current scale. The provider sits on the app root and
  on **every Modal root** — the §86 belt-and-braces rule the theme already
  follows.
- The sweep: every sized named-class seat moves to `sc()`. Measured on the
  live tree: **263 text-role + 278 h/w/min-h + 135 rounded seats**. Tailwind's
  own scale classes (p-4, gap-2, text-base…) that sit beside them get audited
  in Phase 3 — anything that visibly breaks the preset rhythm moves to a token.
- `lint:tokens` grows the rule: sized seats ride `sc()`; the `-sm/-nm/-lg`
  classes exist only in the tokens package and the config.

## 5. Fix B — the back button on every detail page

- One shared seat: `DetailShell`, all three kinds (item, group, document).
- Find why the owner's phone draws nothing there: compare with the seats that
  *do* draw on the same row (star, copy), check the compiled bundle, and if
  the interop drops anything on this seat (the `strokeWidth` prop is the
  unusual one), fall back to explicit `width`/`height`/`color` props — the
  §180 ask-1 precedent.
- The glyph **mirrors with layout direction**: chevron-left in English,
  chevron-right in Farsi (pointing at the start edge — "back" in RTL).
- The 48dp box and the `t.detail.back` label stay.
- Done when: the chevron is visible at the top corner in both themes and both
  languages on the phone.

## 6. Fix C — the toolbar

- The search field stops stretching to the row's end: it keeps `flex-1` but
  gains a max-width token `searchMax: 208`.
- The sort and collapse controls stay 52dp squares and **anchor the end edge**;
  the row's leftover becomes the gap between the field and the buttons — never
  trailing space after them.
- Measure at 360 and 393, English and Farsi: the buttons never shrink, never
  touch the field, never touch the screen edge.

## 7. Fix D — the drag handles

- The reserved band becomes functional, and the empty box dies: `DragGrip`
  drops its Reorder-mode gate and **draws on every row** (read-only still
  disables it). The blank `<View className="w-touch" />` on non-expandable
  rows is replaced by the grip; folder rows keep their chevron column, then
  the grip.
- The grip's ink goes from the whisper (`ink-muted`) to full `text-ink` at the
  glyph size — unmistakable on the phone.
- The Reorder mode retires (its whole purpose was handle visibility): the
  Sort-sheet "Reorder" row and the "Done" button go with it. Drag behaviour
  itself — the pan handlers, the floating chip preview, the sort-override
  confirmation — is untouched. `hideCopy` retires with the mode; the row Copy
  stays always.
- The grip keeps its button role and label for screen readers.

## 8. Fix E — GitHub in About

- The About card gains a **GitHub** row (menu height, an out-link affordance
  icon) that opens `https://github.com/assadigit/clavis-mobile`.
- React Native's `Linking` — no new dependency. The no-INTERNET permission
  stays: opening the browser needs no INTERNET permission, but Android 11+
  package visibility must resolve the intent — **verify the merged manifest
  carries the `https` `<queries>` entry** (Expo's prebuild default); if it
  does not, add it through `app.config.ts` (prebuild's own input, never the
  generated manifest).
- Strings in both languages; the row carries its accessibility label.

## 9. Strings and accessibility

- Every new word through `strings.ts` + `strings-fa.ts` (English and Farsi).
- The segmented control exposes radiogroup/radio + selected state (the Theme
  switch's pattern). Every new button has a role and a label. RTL mirrors.

## 10. Phases

Each phase: run all seven gates (`typecheck`, `test:core`, `lint`, `lint:tokens`,
`lint:jsx`, `check:contrast`, `check:version`), save screenshots with fake data
to `docs/ui-scale/shots/phase-N/` using the harness (started from `harness/`),
write the PROGRESS.md note, commit and push (main, staged by name).

1. **The four fixes** (§5–§8), one commit each.
2. **The scale foundation**: the tokens scales, the config's per-scale
   classes, `core/uiScale.ts`, `sc()` + the provider, the Settings control.
   Large ≡ today proven: the compiled bundle and the full suite green with
   zero visual change at Large.
3. **The sweep + the matrix**: every sized seat through `sc()`; the full
   matrix {360, 393} × {font 1, 1.3} × {en, fa} × {light, dark} ×
   {small, normal, large} with zero clipping; the floor pins; the
   Small-vs-v0.46.4 side-by-side; the PROGRESS close.

## 11. Test discipline

- Many pins pin exact class names: re-point each **by name**, keep its intent,
  record the supersession. Never delete or weaken a test.
- New tests: `uiScale` (parse/defend/default), `sc()` for all three scales,
  the floors per preset (no text under 13, no touch under 48), the
  Small-exceeds-v0.46.4 pin, the segmented control's a11y, the toolbar
  widths, the grip-always-on rule, the About row.

## 12. Done when

- [ ] The setting appears in Settings → Appearance; all three steps apply
      instantly and survive a restart.
- [ ] At every preset: no touch target under 48, no text under 13, zero
      clipping across the full matrix.
- [ ] Small's density seats exceed the v0.46.4 numbers (the pin).
- [ ] Large ≡ today — no visual delta (the shots prove it).
- [ ] The back chevron is visible on the phone at the top corner, both themes,
      both languages, mirroring in Farsi.
- [ ] The toolbar: field capped, buttons anchored, nothing crowded at 360/fa.
- [ ] Grips visible on every row; drag still works; the blank band is gone.
- [ ] About opens the GitHub page on the phone.
- [ ] All seven gates pass.

## 13. Do not

- Release, tag, or change the version — the owner's word only.
- Touch `scripts/**` or `.github/workflows/**` (the v0.46.7 lane's push trigger
  is armed).
- Add dependencies. Change the vault format, the encryption, the masking
  rules, the no-INTERNET manifest, the one-mark rule.

## 14. Defaults chosen by the spec writer (owner may override)

- Default preset = **Normal** (the owner's "make it smaller"; anyone who wants
  today's look picks Large).
- The §2 tables are the first pass, tuned in Phase 3 with side-by-side shots.
- `searchMax` 208; the sort/collapse buttons stay 52 squares.
- Grips always on; the Reorder mode retires.
- The About link points at the **clavis-mobile** repo.
- The Farsi label wording («اندازهٔ نمایش»).
