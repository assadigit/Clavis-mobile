# Spec — The UX & reliability round (four workstreams) — §126, mobile half

> Cross-platform twin (the owner's mandate, four reports, one round): the
> Clavis desktop repo's `docs/specs/ux-reliability-round.md` (its DECISIONS
> §71). The decision record in THIS repo: DECISIONS §126.

Status: **PROPOSED — the owner's four reports (2026-12-12) are the mandate;
this spec is the plan.** Four workstreams, four build sessions, four
lockstep release pairs: mobile v0.25.0–v0.28.0 / desktop v1.25.0–v1.28.0
(strings-only first, then engine rounds heaviest-last-shipped is NOT the
rule — order is by blast radius: writing → search → drag → backups).

## The owner's four reports (the mandate, condensed)

1. **The placeholder bug** — creating a new folder shows the placeholder
   "GitHub token"; "is it a weird mistake… you need to audit the ux
   writing of the app and desktop client software make sure they're
   standard and professional."
2. **Drag/drop reorder is jagged and rough** — "buggy, inaccurate and
   slow… I expect much better user experience for users who wants to
   change their order of folders by dragging."
3. **Search finds only names** — an item whose CONTENT contains "GITHUB"
   is not found; "it must search between all content of the vault… just
   like how obsidian search works… every bit of data and every word."
4. **Backups** — "must show the 3 recent ones, but have a button that
   shows all backups (up to 30 backups) + manual backup option."

**The follow-up (2026-12-12, later — the mandate's amendment):** the
full-content scope is a SETTING, not a hardwired change — the owner's
words: "add a setting item for search, which user can on and off, in
off mode nothing gets redacted from search and it will full search."
The toggle's semantics are the owner's own: **OFF = nothing redacted
from search = the full content search, and the DEFAULT** (the original
mandate's intent); ON = today's §59 metadata-only index, for whoever
wants the old behavior back. W2 ships the engine AND the setting
together — the toggle is the shipped surface of the amendment, not a
later addition. Nothing about the round's other workstreams changes.

## The audit (this session, code-level — the facts the four workstreams ride)

- **W1's smoking gun:** `packages/app/src/strings.ts:188` —
  `editorFields.namePlaceholder: "GitHub token"` (desktop heritage: the
  desktop's item-editor placeholder, where items ARE credentials) renders
  in the SHARED name field of `EditorSheet.tsx:468` — for folders, groups
  AND items. The fa mirror `strings-fa.ts:158` «توکن GitHub». The
  desktop has the same shape: `frontend/src/lib/clavis/locales/en.ts:151`
  (item editor), `:214` "Acme API credentials" (group editor), `:269`
  "Name — e.g. GitHub token" (quick add); fa `locales/fa.ts:130/193/248`.
  The folder dialogs are already right ("Folder name" both apps).
- **W2's root:** `packages/core/src/search/search.ts` — `BuildEntries`
  indexes name/key/note/categoryName/tags/field-NAMES only; item VALUES,
  custom-field values and group documents are NEVER matched (the §59
  values-never-matched rule, verbatim in desktop SPEC §5.1: "Search never
  looks inside secret values"). The engine (prefix + fuzzy subsequence,
  AND across tokens, #tag/@folder) is sound; the INDEX is the gap.
- **W3's diagnosis (honest: it is an engine architecture limit, not a
  React limit):** `TreeList.tsx` runs a hand-rolled PanResponder +
  `measureInWindow` hit-test engine. Per touch-move: JS hit-test over a
  rects array (cheap), but the rects go STALE under autoscroll (async
  `measureRows` chases layout), `setDragState` re-renders every mounted
  row per hover-change, the drag arms after a 350 ms hold, autoscroll
  steps 56 dp every 180 ms (~311 dp/s — reads as choppy), and the dragged
  row stays in place (no preview/collapse — "am I even moving?").
  The desktop tree is dnd-kit (`tree-view.tsx`, PointerSensor distance 4,
  GapStrip targets) — standard, but no autoscroll during long drags and
  no drop animation.
- **W4's shape:** `SettingsScreen.tsx:447–460` renders ALL backups flat;
  the core keeps `DailyKeep = 10` (`store/model.ts:31`) + `PreKeepDays =
  30`; there is NO manual-backup verb anywhere (the desktop's
  `settings-view.tsx:267` is the same flat list in a maxHeight scroller;
  Go `store.go:567` the same retention).

## W1 — the UX-writing round (Session 1, strings-only, both apps, v0.25.0/v1.25.0)

**The fix for the placeholder bug:** per-target placeholders, keys added
(never reused blindly) in both languages:

| surface | key (new or changed) | en | fa |
| --- | --- | --- | --- |
| folder editor (name) | `editorFields.namePlaceholderFolder` | "Folder name" | «نام پوشه» |
| group editor (name) | `editorFields.namePlaceholderGroup` | "e.g. Acme API keys" | «مثلاً کلیدهای Acme API» |
| item editor (name) | `editorFields.namePlaceholder` (reworded) | "e.g. GitHub token" | «مثلاً توکن GitHub» |
| item editor (content) | `editorFields.valuePlaceholder` (reworded) | "e.g. postal code — or anything" | keep «مثال: کدپستی» |
| quick add (desktop) | `quickAdd.namePlaceholder` | keep "Name — e.g. GitHub token" | keep |

The empty-placeholder is never the mistake of the FIELD being generic —
it is one string serving three editors; the fix gives each editor its own.

**The full audit (both apps, both languages, sentence-level):** walk
EVERY table in `packages/app/src/strings.ts` + `strings-fa.ts` and
`frontend/src/lib/clavis/locales/en.ts` + `fa.ts` against this checklist
— same discipline as §125's glossary walk:

1. Placeholders: examples where examples help ("e.g. …"), plain field
   restatements where they don't ("Folder name"); never one string
   serving two editors; never a value-shaped secret in a name field.
2. Empty states: say WHY it's empty and WHAT happens next (the existing
   "No backups yet — one is made automatically each day you change
   something." is the house style to match everywhere).
3. Errors/toasts: one sentence, the recovery first, the cause second;
   never raw identifiers; sentence case.
4. Buttons/labels: verb-first, sentence case, no ellipsis abuse (only
   where a sheet follows).
5. No dev words in UI (categories→folders already settled §125; sweep
   for any leftover: wire names, schemaVersion, "vault data file").
6. fa parity: every reworded row mirrored; the fa table re-checked for
   the same defects (the §125 noneCategory lesson: the audit must walk
   the fa table too, not just diff it).

**Deliverable:** the glossary table (old → new, key, en, fa) rides the
Release notes as the owner's review surface — the §125 pattern verbatim.

**Guardrails (W1):** keys frozen where they exist; new keys added not
aliased; wire names/UI keys untouched; tests asserting old strings
updated in the same commit; six gates green; D52 ×5 bumped
v0.25.0/versionCode 27/buildNumber 27.

## W2 — full-content search + the scope setting (Session 2, both apps, v0.26.0/v1.26.0)

**The design (the §59 amendment, deliberate + the follow-up's toggle):**
the owner's Obsidian-style mandate wins for SEARCH ONLY; the redaction
envelope (state snapshots, masked previews, the clipboard verdicts) is
untouched. **The scope is a SETTING (the follow-up): "Redact content from
search" — default OFF (nothing redacted = the full search, the owner's
"off mode"); ON restores today's §59 metadata-only behavior.** The
setting is DEVICE-LOCAL (§105's locale/appearance precedent — a
privacy preference belongs to the device, never the vault; G3 holds),
en+fa, one row in the Settings' Search group (mobile: SettingsScreen's
toggles block; desktop: the Settings' toggles column, the showLast4
row's neighbor), storage in the app-local settings store (mobile: the
settingsData session store, the `showLast4` shape; desktop: Go's
settings on the state envelope, the `ShowLast4` shape) — and the
engine gates on it LIVE (an instant re-index on flip, no restart).

- **Mobile (in-process — no envelope to cross):** `BuildEntries` gains an
  optional `content` field per entry — the item's value + custom-field
  VALUES + group document text — built ONLY when the input is the store's
  full `VaultData` (the `UIVaultData` redacted path yields `""` — the
  parity harness unchanged). **With the toggle ON, the content field is
  simply not built** (the §59 index of today, byte-identical behavior).
  Content matches at tier 1 only (name exact/prefix keep tiers 3/2; a
  value hit ranks like a note hit). The index lives in memory only,
  never persisted, never rendered; a hit reveals the row (name), never
  the matched text.
- **Desktop (values must NOT cross to the webview — §59):** a new Go
  binding `ContentMatches(query string) []id` — the store's decrypted
  vault in Go runs the same tier-1 content match and returns MATCH IDS
  ONLY (no snippets). **With the toggle ON the frontend never calls
  ContentMatches** — the envelope isn't even crossed, metadata-only by
  construction. The frontend's instant engine stays the primary
  (metadata fields unchanged); per keystroke it merges the Go ids into
  the candidate pool. #tag/@folder filters stay frontend (metadata).
  Small-vault speed keeps the no-debounce contract (SPEC §5.1).
- **Both:** the toggle's row carries the explanation ("When on, secret
  values are skipped when searching" / fa mirror — one sentence, the
  recovery-why shape); the search-hint string under the box reflects
  the LIVE state ("Searches names, notes and content" when OFF / "Names,
  notes and tags only" when ON — / fa mirrors) so the scope is always
  visible; the "Nothing found. Press Enter to create…" flow untouched.
- **Tests:** content-hit cases (value, field value, group doc; masked
  item still found by value; fa content); ranking (name beats content);
  the toggle gates BOTH engines (mobile: ON → content field absent,
  behavior identical to today's; desktop: ON → ContentMatches never
  called); device-local persistence (a vault import/export carries no
  trace — G3 proof); the §59 parity tests re-run green (the envelope
  tests must stay green unchanged — they are the proof nothing else
  leaked).

## W3 — the drag/drop rework (Session 3, mobile-heavy + desktop polish, v0.27.0/v1.27.0)

**Mobile engine rework (TreeList.tsx + libraryTree.ts):**

1. **Content-relative hit-testing (the accuracy core):** measure each
   row ONCE as `offsetInList` (rect y − scrollY at measure); hit-test
   with `pageY − liveScrollY`. The async `measureInWindow` drift and the
   stale-rects-under-autoscroll class die together; re-measure only on
   row set change (expand/collapse, hover-expand) via `onLayout`, not
   setTimeout guesses.
2. **The preview:** while armed, the dragged row's content collapses to
   a 4 dp spacer (the chip is the row); on a successful drop the chip
   springs into the landing slot, then the model re-reads. The "is it
   even moving?" ambiguity is the #1 roughness report.
3. **Render scope:** `React.memo` the row components so a hover-change
   re-renders exactly two rows (old + new highlight), not every mounted
   row; the highlight/insert-line read the discrete hoverKey as today.
4. **Arming:** `DRAG_HOLD` 350 → 250 ms (the Android long-press beat);
   keep the 12 dp slop cancel.
5. **Autoscroll:** 56 dp/180 ms → ~20 dp per 60 ms frame (~333 dp/s but
   smooth 16 fps steps); recompute rects from content-offset math (item
   1 makes re-measure unnecessary mid-scroll).
6. **The verbs/refusals/hover-expand logic are all KEPT** — the
   planDrop/applyTreeOrder/freeze chain (§122) and the tri-zone rules
   (v0.20.0) are correct; the rework is the input/render pipeline
   around them, plus new tests: rect-derivation purity, stale-scroll
   regression, two-row re-render assertion.

**Desktop polish (dnd-kit stays — it is the right tool):** autoscroll
the tree container during drags (dnd-kit's measured droppables don't
scroll ancestors), GapStrip hit band ≥ 8 px with hover affordance, a
150 ms drop-settle animation, and the pointer activation distance audit
(4 px is standard; keep). Keyboard sensor already ships.

**Honest answer to the owner's "React limit or coding limit?":** the
roughness was a hand-rolled input pipeline (measure/rects/state), which
is a coding limit and fixable — React Native's PanResponder can drive a
smooth 60 fps drag when the per-move work is refs + native driver and the
rect math is scroll-relative. The rework makes that true.

## W4 — backups (Session 4, both apps, v0.28.0/v1.28.0)

- **The manual verb:** the store gains `BackupNow` — writes a `manual`
  kind backup (`clavis-data-YYYYMMDD-HHMMSS-manual`, the existing tsName
  shape + suffix), dispatched from the UI with a "Backup made." toast
  (fa mirror); mobile core store verb `backupNow` (the dispatch shape
  follows `restoreBackup`).
- **Retention cap 30 (the owner's "up to 30"):** `applyRetentionLocked`
  keeps newest 10 dailies + newest 20 manual (combined cap 30); the
  `pre-*` kinds keep their `PreKeepDays` rule untouched.
- **The UI (both apps):** the Backups section shows the **3 most
  recent**; a "Show all backups (N)" disclosure expands the full list
  (≤ 30) inline; a "Back up now" row sits above the list; restore
  per-row unchanged. fa mirrors for the three new strings.
- **Tests:** BackupNow creates + indexes + toasts; retention cap math;
  the 3-recent/expand UI states; the pre-* rules untouched.

## Session split (the plan the owner asked for)

| Session | Workstream | Mobile | Desktop |
| --- | --- | --- | --- |
| 1 | W1 UX-writing (strings-only) | v0.25.0 / vc 27 | v1.25.0 |
| 2 | W2 search + the scope setting | v0.26.0 / vc 28 | v1.26.0 |
| 3 | W3 drag/drop rework | v0.27.0 / vc 29 | v1.27.0 |
| 4 | W4 backups | v0.28.0 / vc 30 | v1.28.0 |

Each session: read the ledgers first (HANDOFF/BUILD_LOG last session,
DECISIONS §126 + this spec), the six gates + the desktop's CI green
before release, the §78/§41 release ritual per repo (the runner's
billing wall may still be up — the box-local recipe with the
**-Xmx1152m + org.gradle.parallel=false** lesson from BUILD_LOG S42 is
the mobile fallback), ledgers grafted, pushed (PAT env-only, never a
file — D48/§7). v0.25.0's notes carry the W1 glossary as the review
surface; each release carries its own device checklist.

## Guardrails (G1–G6, the round's law)

- **G1:** §59's redaction envelope is untouched by W2; search-only
  amendment, ids-not-snippets on the desktop, in-process-only on mobile.
  The scope setting (the follow-up) is the USER's live gate on the
  amendment: OFF (default) = nothing redacted = the full search; ON =
  today's §59 behavior — and the setting is device-local, never vault
  state (G3), so the envelope's on-the-wire shape never changes either
  way.
- **G2:** keys frozen where they exist; new keys added, never aliased;
  wire names (`categoryId`/`categories[]`) stay forever (§125 G5).
- **G3:** the vault format never changes in any workstream — no
  migration, no schemaVersion bump, byte-compat round-trips prove it.
- **G4:** the existing verb/refusal/freeze semantics (§122, v0.20.0
  tri-zone) are kept; W3 reworks the input pipeline, not the semantics.
- **G5:** every round ships both languages lockstep + the glossary
  review table; fa walked, not diffed.
- **G6:** the desktop's public-repo CI must be green before its release;
  the mobile's gates green twice at the flying tree before its flight.
