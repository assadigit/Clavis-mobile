# UI-scale round PROGRESS — the interface scale (Small/Normal/Large) + the four fixes

Spec: `docs/ui-scale/SPEC.md` (the owner's `clavis-ui-scale-spec.md`, saved verbatim).
Baseline: v0.47.0 (main at `0088826`), the M1 import round flown. This file is
the round's live record — every phase note, audit find, re-aimed pin and
measurement lands here.

## Phase 0 — the audit (before any change)

The spec's §0 table re-verified at file:line on the live tree (main at
`0088826`, 2026-12-31). The house rule: audit-first.

| # | The spec's row (spec line refs) | The live tree says | Drift |
|---|---|---|---|
| A | One size only — the single Comfortable set | `packages/tokens/src/tokens.ts` — `typography` roles (title 24 / section 20 / row 17 / body 16 / detail 14 / tab 13, lines ~383-387) + `layout` (touch 48 / row 72 / tile 44 / glyph 22 / toolbar 52 / primary 56 / menu 56 / bottomBar 72, lines ~406-425). No scale exists | none |
| B | The back chevron renders in code yet the owner's v0.46.7 photo shows none | `EntryDetail.tsx` — the `DetailShell` back Pressable (48dp `min-h-touch min-w-touch` box) with `IcChevronLeft` `h-6 w-6` brand ink + the unusual `strokeWidth={2.5}` prop, now at lines 169-181 | +3 lines only (the M1 round landed between the spec's writing and now) — no substantive drift |
| C | The search field stretches to the row's end; sort + collapse fixed squares after it | `LibraryHome.tsx:747` — `<View className="relative min-h-toolbar flex-1">` (flex-1, uncapped); the sort + collapse controls `h-toolbar w-toolbar` (the toolbar token = 52dp) follow it in the row | +5 lines — no substantive drift |
| D | The reserved blank band + the gated grip | `TreeList.tsx:481` — the blank `<View className="w-touch" />` on non-expandable rows; `DragGrip` (line 219) returns `null` when disabled (line 296), drawn only under `reorderMode`; when drawn it is `IcGripVertical` `h-glyph w-glyph` in `text-ink-muted` (the whisper) | +2 lines — no substantive drift |
| E | About = counts + version, no link | `SettingsScreen.tsx:710` — the About card: entries/groups/folders counts + `appName APP_VERSION`, nothing links out | exact |

**Drift verdict: line-number drift only** (the M1 folder-import round, commits
75feb67→0088826, landed between the spec's writing and this session). Every
§0 finding holds on the live tree; the audit table is accurate.

The seven gates on the clean tree before any change: **typecheck ×4 · vitest
1123/1123 (77 files) · ESLint · lint:tokens clean · lint:jsx 45 files ·
contrast 66 AA + 5 · check:version v0.47.0/60** — all green.

## Phase 1 — the four fixes (one commit each)

Status: **DONE** — all four fixes committed, gates green, shots taken.

- [x] Fix B (§5) — the back chevron on every detail page.
      **The root cause is not the spec's suspect.** The spec's two named
      suspects were the `strokeWidth={2.5}` prop and an un-mirrored glyph.
      Both wrong: `withRtlFlip` (§120) already mirrors, and the stroke prop
      is innocent — the truth, traced end-to-end and probed against the
      installed react-native-css-interop 0.2.7: the wrapper's RTL branch
      passed its flip as a style **array** (`style={[{transform}, props.style]}`),
      and the interop's `assignToTarget` **pushes** the resolved className
      declarations into a style array instead of merging them into it, so
      `cleanup`'s `nativeStyleToProp` extraction (`"color" in target` — the
      `in` operator checks an array's indices) never fired: the lucide
      component's className never became its `color`/`size` props, its
      defaults took over (`color = "currentColor"`), `extractBrush` turned
      that into brush type 2, and the native `getCurrentColor()` chain
      resolves to 0 = **alpha 0 — invisible strokes**. The English LTR
      branch (no style prop) drew fine — v0.46.4's walk proved the LTR half
      ("the chevron's weight"); the web harness never showed any of it (the
      §178 F9 blind-spot class). **The fix is one mechanism line**: the
      flip now rides a plain **object** style (`{...StyleSheet.flatten(props.style), transform}`),
      which keeps the merge path — color/size extract as props, the
      transform stays for the Svg's flip. This heals every RTL chevron
      seat at once: the DetailShell back button (item/group/document), the
      tree's collapsed-folder disclosure, the settings drill-in rows, the
      editors' chevrons.
- [x] Fix C (§6) — the toolbar. The `searchMax: 208` token
      (`max-w-searchMax`, the app config's new maxWidth scale + the
      harness mirror); the field keeps `flex-1` under the cap (its
      geometry never jumps when the buttons hide under a live query); the
      row turns `justify-between` with sort+collapse riding one pair
      wrapper — the pair anchors the end edge, the leftover becomes the
      between-gap. **Two phantom-class finds from the round's own
      measurement driver (harness/measure-toolbar.mjs — live DOM, 360/393
      × en/fa × light/dark):** (1) `w-toolbar` never compiled (no
      `toolbar` entry in the WIDTH scale) — the sort/collapse controls
      rendered at content width ~24dp, not the 52dp squares the audit
      assumed; (2) `min-w-touch` never compiled (no `minWidth` scale at
      all) — the 14 touch-floor seats (the back button, the grips, the
      compact copy buttons…) rendered at content width, breaking D28's
      48dp floor on the width axis since the redesign. Both entries added
      (app config + harness mirror); both are pre-existing defects the
      phase's discipline caught, now pinned.
- [x] Fix D (§7) — the grips. `DragGrip` drops its reorder gate at both
      seats (readOnly alone disables), the ink rises from the whisper
      (`text-ink-muted`) to full `text-ink`, the blank `w-touch` band on
      non-expandable rows dies (the grip replaces it; folders keep
      chevron-then-grip), the Reorder mode retires whole (the state, the
      sort-sheet row, the Done button, the Back arm, the hideCopy thread,
      the `sortMenu.reorder` string en+fa — the locales parity intact).
      The drag behaviour itself (pan handlers, hold timer, chip preview,
      sort-override confirmation) untouched. Honest note: no test had
      ever pinned the reorder-mode UI (a redesign-round coverage gap) —
      this round's §11 pins close it.
- [x] Fix E (§8) — GitHub in About. The row is the settings family's own
      idiom (menu height, leading glyph seat) with the out-link affordance
      mark (`IcExternalLink` — a new lucide deep import) and the label
      "GitHub" / «گیت‌هاب»; the press opens
      `https://github.com/assadigit/clavis-mobile` through React Native's
      own `Linking`, a failed open caught. **The manifest arm verified:**
      a local production prebuild (`CLAVIS_ENV=production expo prebuild`)
      shows the merged manifest carries Expo's default `<queries>` https
      entry (VIEW + BROWSABLE + scheme=https) with INTERNET still
      `tools:node="remove"` — Android 11+ package visibility resolves the
      browser intent with no INTERNET permission; app.config.ts needed no
      change and gained none (pinned).
- [x] Gates ×7 green at every commit (1123 → 1138: +15 pins in
      `uiScaleFixes.test.ts`, one A1 pin re-aimed BY NAME in
      elevenAsksM1.test.ts with the supersession recorded) · 12 shots in
      `docs/ui-scale/shots/phase-1/` (en+fa × light+dark × library/detail/
      settings, fake data, all non-blank) · the harness gained
      `measure-toolbar.mjs` and an RTL-fidelity upgrade (react-native-web's
      I18nManager ships no `isRTL` — the stub now exposes a live getter
      reading the document direction, set for `?locale=fa`; fa captures
      finally mirror like the phone) — the DOM verifications: the fa back
      chevron 48×48, brand stroke `rgb(23,93,220)`, `matrix(-1,0,0,1,0,0)`
      (mirrored); 19 grips at 48×48 on every row; the toolbar field 208.0,
      the pair 52×52 anchored, mirrored in fa.

## Phase 2 — the scale foundation

Status: **DONE** — the tokens scales, the per-scale classes, the core
module, the provider + sc(), the Settings control; Large ≡ today proven
three ways.

- [x] `tokens.scales` — three full records (§2's table verbatim; the
      top-level tokens untouched). The §2 table's "toolbar / search" and
      "secondary button" rows ride ONE token today (the toolbar token) —
      the table's two rows agree at every preset (48/48/52), so one
      `toolbar` value serves both, recorded here.
- [x] The per-scale classes: the config's `perScale()` builders derive
      `text-{title,section,row,body,button,detail}-{sm,nm,lg}` (with the
      ≈1.4 line-heights and the family weights) + `min-h-{toolbar,cta,row,
      menu,bar}-*` + `h-{toolbar,cta,tile,glyph,pill,bar}-*` +
      `w-{toolbar,tile,glyph,pill}-*` — all literals, nothing dynamic.
      **The compile guarantee is the SAFELIST** (the app + harness configs
      both): sc() returns class strings at runtime, so Tailwind's content
      scanner never sees them — the safelist is what compiles every
      variant from birth (proven: verify-compiled shows all three
      variants of every family in the real Android bundle). The families
      that never scale: touch (48), tab (13), the radii, searchMax.
- [x] `core/uiScale.ts` — the SecureStore seam (theme.ts's shape:
      item `clavis.mobile.uiScale`, parse-defended load, never-crashing
      save, default "normal"; a keystore failure never blocks boot). The
      module also carries the render side: the `UiScaleContext`, the
      `useUiScale()` hook, the pure `scaleClasses()` rule and the
      `useSc()` helper the spec names. **The provider sits on the app
      root (App.tsx) — one provider.** The spec's §86 belt-and-braces arm
      ("on every Modal root") is satisfied by construction, not by
      duplication: a React context flows through an RN Modal's content
      (the Modal is a host component in the same React tree; only the
      NATIVE view hierarchy moves) — the theme needed per-modal carriers
      because its `dark:` variants resolve from a CLASS on the carrier, a
      NativeWind compilation concern sc() does not share (its class
      strings are complete). The reasoning is recorded in the module; the
      proof lands with Phase 3's sweep (the Modal-mounted sc() seats
      resolving at capture time in the matrix shots).
- [x] The Settings → Appearance "Interface size" control — the helper
      line + the three-way segmented control in the Theme switch's own
      shape and a11y (radiogroup + radio + selected state; the same row
      classes), applying instantly like the theme (the provider
      re-renders the sc() seats; no restart). Words in both languages:
      "Interface size" / «اندازهٔ نمایش» (the spec's own Farsi wording),
      the helper "Makes everything smaller or larger." / «همه‌چیز را
      کوچک‌تر یا بزرگ‌تر می‌کند.», Small/Normal/Large / کوچک/معمولی/بزرگ.
- [x] Large ≡ today proven THREE ways: (1) the compiled Android bundle —
      every `-lg` variant compiles byte-equal to its base class
      (verify-compiled: text-title-lg fontSize 24/lineHeight 34/weight
      600 ≡ text-title; min-h-row-lg 72 ≡ min-h-row; h-tile-lg 44 ≡
      h-tile; w-pill-lg 64 ≡ w-pill; the -sm/-nm variants carry §2's
      table values); (2) the full suite green with the top-level tokens
      untouched (every existing pin holds); (3) pixel-identical shots —
      the `?scale=large` library captures are MD5-IDENTICAL to the
      phase-1 baselines, en and fa.
- [x] Gates ×7 green (1138 → 1155: +17 pins in `uiScale.test.ts` — the
      module seam, sc() for all three scales, the Large equivalence seat
      by seat, the floors per preset, the Small-exceeds-v0.46.4 pin, the
      reset-path posture, the Settings control's a11y + words, the
      provider-on-the-root pin) · 7 shots in
      `docs/ui-scale/shots/phase-2/` (the control at all three scales,
      dark, fa; the Large equivalence baselines) · the harness gained the
      `?scale=` provider param.

## Phase 3 — the sweep + the matrix

Status: **DONE** — 522 seats swept, the full matrix zero-clip, Large ≡
today proven pixel-identical after the sweep, the lint rule armed.

- [x] **The sweep**: every sized named-class seat rides `sc()` — the AST
      codemod (the TypeScript compiler API; the workspace's own scripts
      folder, never the repo's) wrapped **366 seats** (the text roles,
      the heights/widths/tile/glyph/pill families) across 33 files with
      the `useSc()` hook + import in every enclosing component (lowercase
      arrow callbacks climb to their component's scope — a hook inside a
      nested callback would be invalid). **The Tailwind-own-scale audit
      (§4's own ask)**: the 16dp padding family (p-4/px-4/py-4/pt/pr/pb-4
      — 129 seats) moved to the scaled `screen` family (`p-screen` etc.,
      every axis derived from one entry per preset) and the raw
      `text-base` seats (12) moved to the body role — another 156 seats
      through the second codemod pass. NOT swept (the recorded judgment):
      the tighter 12dp inner family (p-3/px-3), the 24dp dialog frame
      (px-6), the gaps — constants at every preset like the radii. The
      TypeGlyph variable-form seats (the `const cls` build) and the
      lint-found house `INPUT_CLASS` constants (EditorSheet/LoginSheet)
      swept by hand; SharedSheets' local ternary rides sc directly.
- [x] **The lint rule** (`lint:tokens`, tools/check-tokens.mjs): sized
      seats ride `sc()` — the sc()/scaleClasses() calls are stripped with
      balanced parens over the whole comment-stripped file text, then any
      scaled family in the remainder fails the gate; the `-sm/-nm/-lg`
      suffixed classes may never appear in app source (the config's
      vocabulary). The two module constants consumed only via sc() carry
      the `ui-scale: consumed via sc()` marker (the seats are sc-wrapped
      — the strip covers them). The gate caught three real unswept seats
      (the INPUT_CLASS pair + the SharedSheets ternary) — all swept.
- [x] **The full matrix** (harness/clip-audit-scale.mjs, the
      redesign's clip measure): {360, 393} × {font 1, 1.3} × {en, fa} ×
      {light, dark} × {small, normal, large} × 9 stages = **432 runs,
      ALL CLIP-CLEAN** — after the matrix's two real finds were fixed:
      (1) the half-row action labels (the detail pages' Edit | Share row
      and the Export disclosure — at fa × font 1.3 × large the Farsi
      words overflowed the flex-1 halves): the labels now
      truncate-shrink (`numberOfLines={1}` + the `shrink` class); (2)
      the DETAIL HEADER's Edit action (the last header action in RTL
      escaped the start edge): the button shrinks with its truncating
      label (the title already flex-1-truncates; the fixed touch boxes
      keep their floor). Both pinned.
- [x] **The floors per preset** (Phase 2's pins hold): no text under 13,
      no touch under 48 at every preset — plus **Small-exceeds-v0.46.4**
      (row 58 > 56, bottom bar 60 > 56, primary 50 > 48, touch 48 > 44,
      and Small is a real step under Normal) and the §2 table verbatim.
- [x] **The side-by-side shot** (the spec's §2 ask): the harness's new
      `scalesample` stage renders the v0.46.4 pre-redesign rhythm (row
      56 · touch 44 · primary 48 · body 16) beside the Small preset
      (row 58 · touch 48 · primary 50 · body 14) —
      `docs/ui-scale/shots/phase-3/phase3-side-by-side-{light,fa,dark}.png`,
      the owner's own eyes instrument.
- [x] **Large ≡ today after the whole sweep**: the `?scale=large`
      library captures remain **MD5-IDENTICAL to the phase-1 baselines**
      (en and fa) — every one of the 522 swept seats resolves to today's
      exact classes at Large.
- [x] **The toolbar at every preset** (measure-toolbar.mjs --uiscale):
      field 208.0 / pair 48×48 (small, normal) and 52×52 (large) /
      anchored + mirrored / gaps 8-57 — clean at 360 and 393, en and fa.
- [x] Gates ×7 green at every phase commit (1155 → 1157: +2 pins — the
      matrix finds + the sweep discipline) · 20 shots in
      `docs/ui-scale/shots/phase-3/` (the three scales × library/
      settings/detail/editor/doceditor, fa × the three scales, dark, the
      side-by-side pair) · 26 pins re-aimed BY NAME through the sweep
      (elevenAsksM2 ×3, m3Accessibility, ux174, ux178Queue ×3,
      uxRound14 ×3, uxRound16 ×2, m1SemanticTokens ×5, m2Spacing ×5,
      pickerSheet, uiScaleFixes/uiScale — every supersession recorded
      where it landed).

## Session notes

- 2026-12-31 (session 1): repo cloned, the §0 audit re-verified (the table
  above), the spec saved to `docs/ui-scale/SPEC.md`, this PROGRESS opened.
  The seven gates green on the untouched tree.
- 2026-12-31 (session 1, Phase 1): the four fixes landed, one commit each
  (`fix(ui-scale §5, Fix B…)` → `fix(ui-scale §8, Fix E…)`). The honest
  boundary this phase: the device halves of Fix B/D (the chevron's and the
  grips' phone rendering) and Fix E's actual browser open ride the owner's
  walk — the harness proves the DOM truth (48×48 boxes, brand strokes, the
  mirrored transform, 19 grips, the toolbar numbers) and the interop
  mechanism was probed against the real library code; the phone is still
  the last mile (the §178 F9 class, honestly recorded).
- The phase's two extra finds (pre-existing defects, not in the spec):
  the `w-toolbar` and `min-w-touch` phantom classes — both now real, both
  pinned; the audit table's row C called the controls "fixed 52dp
  squares" which they never actually were (they were ~24dp wide since the
  redesign).
- 2026-12-31 (session 1, Phases 2-3, the CLOSE): the scale foundation +
  the full sweep landed — every phase committed, gated (typecheck ×4 ·
  vitest 1157/1157 · ESLint · lint:tokens (now carrying the ui-scale
  rule) · lint:jsx 45 files · contrast 66 AA + 5 · check:version
  0.47.0/60), shot, and pushed. The round's §12 checklist: the setting
  appears in Settings → Appearance (the harness proves the radiogroup +
  the three choices); all three steps apply instantly (the provider
  re-renders the sc() seats — the harness library row measures 58 at
  Small) and survive a restart (the SecureStore item, pinned
  round-trip); the floors hold at every preset (pinned); Small exceeds
  the v0.46.4 seats (pinned + the side-by-side shot); Large ≡ today
  (compiled bundle byte-equal + MD5-identical shots after the whole
  sweep); the back chevron/grips/toolbar/GitHub fixes (Phase 1); all
  seven gates pass. **The honest boundary — what still needs the phone:**
  the device's rendering of the RTL chevron (the interop fix is proven
  at the mechanism + harness level, but the §178 F9 class is honest —
  the phone is the last mile), the grips' real-drag feel at the new
  always-on posture, the actual browser open of the GitHub row, the
  sc()-resolved classes under the device's NativeWind runtime (the
  safelist compiled them into the real Android bundle — verified — but
  the runtime resolution rides the owner's walk), and the keyboard-open
  editor at each preset (the harness has no keyboard).
