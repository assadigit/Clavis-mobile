# Clavis Mobile — 04 Roadmap: the phased parity program (Phase 2+)

**Built from:** `docs/03-PARITY-AUDIT.md` (Build Session 14, the audit of record).
**Governance:** every phase ends in a versioned device-gate release (§73); DECISIONS.md is
add-only; the D48 rule (unpushed work does not exist) applies at every session end.

## 0. Fixed constraints (every phase, non-negotiable)

1. **NO INTERNET permission** (D9) — aapt-verified per release.
2. **No OTA** (D50) — updates only via GitHub Release APKs (§62/§73).
3. **Same signing-cert lineage** — `keys/release.jks` (§73); apksigner-verified per release.
4. **Vault format identical to desktop** (D3) — `schemaVersion` stays 1; a schema break is a
   program failure. Every phase's new tests must round-trip against
   `tests/fixtures/desktop-v1.16.0-export.json` (D46).
5. **§78 build constraints** — `-Xmx768m`, single worker, `--no-daemon`,
   `-PreactNativeArchitectures=arm64-v8a`, Kotlin in-process, pre-warmed Metro cache
   outside the daemon, Kotlin daemons killed between rounds.
6. **No re-litigating non-goals** (SPEC §12.3: cloud sync, accounts, autofill, browser
   extension, wearables, multi-vault, vault format change).

## 1. Priority tiers

| Tier | Definition | Rows |
|---|---|---|
| **P0** | Breaks the core promise (3-tap copy, data integrity, vault compat) or is the mobile SPEC's own unmet Phase-1 promise | M-09, M-03 (with it), M-41, M-42, M-46, M-49, M-57*, M-20 (as the Trash's home) |
| **P1** | Owner-noticeable parity gaps — things the owner reaches for the desktop to do | M-29, M-32, M-33, M-14, M-06, M-05, M-04, M-40, M-43, M-50, M-52, M-24, M-23, M-25, M-56, M-16, M-17 |
| **P2** | Polish / consistency / robustness | M-34, M-37, M-38, M-02, M-07, M-22, M-45-resolution, M-87, M-64, M-12-haptic |
| **P3** | D58 Phase-2 board (study candidates; owner picks) | M-51/M-53 (zip), M-77 (FLAG_SECURE), M-88 (widget/tile), M-86, M-81, M-85, per-locale strings, C-13 desktop-side adoption |

*M-57 (Reset) is grouped with M-49/M-56 as one Settings-safety work item; it is P0 by
data-integrity adjacency (a clean exit beats a key-loss wipe) but ships with Phase 2
either way.

**Sequencing rule:** tier order first, then effort/dependency. Effort is S (≤ half a
session), M (one session), L (more than one session). No phase opens until the previous
phase's re-audit checkpoint (§4) is green.

## 2. The phases

Seventeen shipped versions (v0.1.0→v0.16.0) built the boot flows, the library, the read
surface, the basic write surface, and backup export; the icon language is unified (Phase 2.7). The program below closes the parity
matrix. Each phase is independently shippable and sized for 1–3 build sessions.

---

### Phase 0 — Ratify & Verify (no feature code)

**STATUS (Build Session 17, 2026-12-02 late): CLOSED except the numbers.** The
owner's answers were in (Q1–Q8, DECISIONS §95–§99); the D53 tool is BUILT
(§100, X-05 closed); the v0.11.1 device gate is CONFIRMED (§95); **the
on-device §11.4 security pass + the TalkBack golden-path run are DONE —
owner-verified ALL PASS (§105, recorded as the v0.12.0 release key)**. The
only remaining item before Phase 0 closes fully: the first real §3.5
numbers, taken at the v0.12.0 device gate with the shipped tool (§100 —
Phase 0 ships no release, per its own rule below).

**Purpose:** nothing blocks safe work in the toolchain (gates are green at 215/215), but
three verification debts and four documented contradictions stand between the project and
honest phase-gating. This phase clears them.

**Entry criteria:** owner approves this roadmap (open questions Q1–Q8 answered); the
v0.11.1 device gate is confirmed. **Both met 2026-12-02 (§95).**

**Work items:**
- ~~Owner confirms v0.11.1 on the POCO~~ — **DONE (§95): confirmed fixed, all
  surfaces hold.**
- ~~Build the D53 measurement tool~~ — **DONE (§100): `core/perf.ts` + 12-test
  guard; marks wired (app-entry, boot-visible, list-interactive); the
  quick-sheet marks name-reserved; Settings → Diagnostics card (instrumented
  builds only). Closes X-05.**
- Measure the §3.5 budgets on the POCO, 5× each, median + worst into BUILD_LOG (cold
  start ≤ 800 ms; boot→interactive per §100's reinterpretation while no lock
  ships — the unlock→list budget reactivates with Phase 8's lock). **Timing per
  §100: the tool ships inside Phase 1's v0.12.0 (instrumented §78 build —
  `EXPO_PUBLIC_CLAVIS_PERF=1` exported alongside `CLAVIS_PERF=1`); the numbers
  are taken at the v0.12.0 device gate and recorded in BUILD_LOG; a failed
  budget blocks Phase 2's open until fixed.**
- ~~Execute §11.4's on-device security checks that need no new UI: clipboard sensitivity
  preview, 60 s auto-clear, app-switcher mask, and the D59 mitmproxy zero-request proof
  (closes M-76's pending half)~~ — **DONE (§105): owner-verified ALL PASS on the
  current v0.11.1 install; the D59 proxy proof stays skipped (the static aapt proof
  stands, re-verified on the release artifact), so M-76's pending half stays pending
  by standing disposition.**
- ~~First TalkBack golden-path pass over unlock→search→copy→edit~~ — **DONE (§105):
  owner-run on the v0.11.1 install, labels sensible, focus top-to-bottom — the M-82
  baseline recorded (audit addendum §10).**
- ~~Owner decisions on the four contradictions~~ — **DONE: X-02 → always-visible
  editor (§96, 5.4-D1); X-03 → keep the two-step delete (§97, 5.7-D1); the lock
  → scheduled, both platforms (§98, Phase 8 below); X-04 tab shape → confirmed
  (§95).**
- Docs only otherwise; version stays 0.11.1 (no release) unless a fix falls out of the
  device report — then v0.11.2 under the full ritual. **No fix needed (§95).**

**Exit gates:** all five CI gates green (✓ at Session 15: typecheck, lint,
test:core **227/227**, tokens, contrast 30/30, version); the measurement tool
has its own unit test (✓ perf.test.ts, 12 cases); BUILD_LOG records budgets +
audit results (⚠ pending the v0.12.0 gate, §100); DECISIONS carries the four
owner answers (✓ §95–§98); HANDOFF states the verdicts (✓).

---

### Phase 1 — The Quick sheet (v0.12.0, versionCode 13)

**STATUS (Build Session 17, 2026-12-02 late): RELEASED.** The owner's
Phase-0 checklist answer came back **ALL PASS** (§105 — the §11.4 gate
owner-verified), so v0.12.0 is **tagged and published** (tag at `81f1678`;
GitHub Release live with `clavis-mobile-v0.12.0.apk`, §106) under the §3
ritual: the six gates re-ran green (247/247) and the §104 instrumented
artifact was re-verified (aapt/apksigner/md5) before release. The phase's
re-audit checkpoint (§4) has ONE open item: the owner's v0.12.0 device
report — the release-notes checklist (7 items) + the §3.5 numbers taken at
this device gate (§100: a failed budget blocks Phase 2). **Phase 2 does not
open until it is green** (roadmap §1's sequencing rule; §107).

**The flagship.** Desktop SPEC §3.3b/§5.2 ↔ mobile SPEC §3.3 (D10/D11); matrix rows
**M-09, M-10, M-03, M-71**, plus the M-12 haptic (X-08) and long-press row actions.

**Work items:**
- The sheet component: summoned from the Library header key button, opens over anything,
  first frame ≤ 350 ms (measured with the Phase 0 tool — **the v0.12.0 §78 build is
  INSTRUMENTED per §100: export `EXPO_PUBLIC_CLAVIS_PERF=1` alongside
  `CLAVIS_ENV=production`; the quick-sheet marks wire here; the owner reads the
  Diagnostics card for the §3.5 numbers**).
- Empty query = **Recent 10 + pinned/frequent top-up** via the core's `buildTopEntries`
  (already shipped, unused) — the last-used credential finally lands first.
- Rows: 28-pt-equivalent height, masked secrets, shared chip, folder glyph, group "Copy
  group"; touch map: tap = copy (items) / drill (folders, groups), chevron = drill,
  long-press = row actions (copy, pin, edit, delete), system back = pop one level.
- Drill-down stack with the path header; back lands on the row you left (M-11's
  palette half — folder drill-in comes alive here, closing the UI half of M-02).
- Copy feedback: in-row ✓ ~1.4 s, sheet auto-close 500 ms, **success haptic** (D11 —
  wires the existing VIBRATE permission), secret-note toast.
- Footer: an "Open Clavis"-equivalent affordance back to the Library.
- New tests: sheet ranking = Recent-first (pin `buildTopEntries` wiring), the source-scan
  guard extended to the sheet's scroller (§89 rule), haptic call verified.

**Owner device-gate checklist (v0.12.0):**
1. Header key button opens the sheet instantly (no visible lag on the POCO).
2. Empty sheet shows your recently-copied items first — copy something, reopen, it is #1.
3. Tap a row → ✓, haptic tick, sheet closes, paste works.
4. Tap a folder row → subfolders then groups/items; back returns to the same row.
5. Long-press a row → copy / pin / edit / delete all work; delete shows the Undo toast.
6. Secrets never appear in full in the sheet (mask + last-4 only).
7. Everything from v0.11.1 still holds (top alignment, theme, share, icons).

---

### Phase 2 — Data safety & movement (v0.13.0, versionCode 14)

**Rows: M-20 (tab bar), M-46 (Trash), M-49 (import), M-57 (Reset), M-56 (backups list),
M-25 (dirty-close guard).**

**STATUS (Build Session 21, 2026-12-03): CLOSED — all three sessions
built, v0.13.0 released.** The owner's v0.12.0 device report is in
(§110): items 1, 2, 5, 6, 7 confirmed pass; items 3–4 came back "not
sure" — carried into this phase's checklist below (items 8–9) for
re-confirmation; no failure described, so no §81.3 cycle. The §3.5
numbers were not taken; the owner's explicit "go next" opened the phase
with the measurement debt carried (§110) — the v0.13.0 build ships
instrumented and its checklist re-requests the numbers (item 10); a
failed budget at that gate reactivates §100's block ahead of Phase 3.
Session 1 (the bar + the Trash view) built in Build Session 19 (§112);
session 2 (the in-Settings import + the backups list + the §111 polish
pack) built in Build Session 20 (§113); session 3 — Start from scratch,
the dirty-close guard, and the release ritual — built in Build Session
21 (§114): the instrumented APK shipped as the v0.13.0 GitHub Release
with the 14-item checklist as its notes. The phase's §4 checkpoint
runs on the owner's v0.13.0 device report.

**Work items:**
- The bottom tab bar per SPEC §3.1: **Library / Trash / Settings** (Shared joins in
  Phase 3) — closes X-04's first half.
- **The tab-bar Quick-sheet affordance (§99, Q6):** a persistent key button in the
  bar summoning the sheet from ANY tab — the touch analog of the desktop's
  summon-from-anywhere hotkey; Phase 1's header button stays.
- Trash view: list soft-deleted entries (name, type, deleted-date), per-row **Restore**
  and **Delete forever**, **Empty trash**; exact strings (`Restored “{name}”.`,
  `Deleted “{name}” forever.`, `Trash emptied.`); wires `restoreEntry`/`purgeEntry`/
  `emptyTrash`.
- Settings → Data tools grows: **Import backup** (document picker → `importBackupPreview`
  → **Replace everything** confirmation with the pre-import-backup note, or **Merge** →
  full `Added/updated/skipped` summary) — import into a *live* vault, both modes.
- **Backups list** with per-backup Restore (sealed snapshots, `restoreBackup` by name).
- **Start from scratch** (reset) with keepSettings checkbox and the erase-everything
  confirmation; backups erased first (D§47 semantics).
- The **dirty-close guard** on EditorSheet ("Discard changes?" — Keep editing / Discard;
  the §8.2 string finally wired).
- **The owner polish pack (§111, rides sessions 2–3):** (a) the consolidated
  share affordance — ONE share button on items and groups opening Android's
  native share sheet (WhatsApp / Gmail / Bluetooth / Telegram offered by the
  OS); the separate Email / Messaging buttons retire; (b) **Share backup**
  through the same OS sheet — Save to Drive and Telegram Saved Messages
  arrive as native targets (**D9 intact: the OS sends, Clavis never holds
  the INTERNET permission**); (c) the stroke type-icon set in the brand blue
  (distinct glyphs: single item / group / document group / folder; the §88
  emoji still overrides) and the conventional Android copy glyph replacing
  COPY text buttons; (d) long-press row actions in the Library (the sheet's
  action card reused — copy / pin / edit / delete).
- New tests: import merge/replace summaries over fixtures; restore-by-name round-trip in
  the app-side core tests; trash list derivation; the guard's state machine.

**Owner device-gate checklist (v0.13.0):**
1. Delete an item, let the 8 s undo lapse, open Trash: it is there; Restore brings it
   back with its group memberships; Delete forever is final; Empty trash empties.
2. Export on desktop → Settings → Import → Merge on the phone: summary says
   Added/updated/skipped and nothing you added on the phone is lost.
3. Import → Replace everything shows the confirmation naming what is replaced; a
   pre-import backup appears in the backups list afterwards.
4. Restore an older backup from the list; the vault rolls back.
5. Start from scratch with keepSettings on: entries gone, Show-last-4 preference kept.
6. Cancel an edited item → "Discard changes?" appears; Discard loses the draft, Keep
   editing returns to it.
7. Tab bar: Library / Trash / Settings all reachable; back behavior is sane in each.
8. Quick sheet re-confirmed (uncertain at v0.12.0, §110): tap a row → ✓, haptic
   tick, sheet closes, paste works.
9. Folder drill re-confirmed (uncertain at v0.12.0): subfolders then groups/items;
   back returns to the same row.
10. The §3.5 numbers (the v0.12.0 debt, §110): Settings → Diagnostics — median
    + worst of 5 runs: cold start ≤ 800 ms; visible → list interactive ≤ 350 ms;
    quick sheet first frame ≤ 350 ms.
11. One share button on an item and on a group opens Android's own share menu
    (WhatsApp / Gmail / Bluetooth / Telegram there); the old separate Email /
    Messaging buttons are gone.
12. Share a backup through the same menu: Save to Drive and Telegram (Saved
    Messages) both receive the file.
13. COPY text buttons are now the familiar Android copy icon; group / item /
    folder rows show distinct blue stroke icons.
14. Long-press a row in the Library itself (not only in the sheet): copy / pin /
    edit / delete work there too.

---

### Phase 2.5 — The vault grows: custom fields & per-item visibility (BOTH platforms) (v0.14.0, versionCode 15; the desktop's lockstep pair is v1.17.0) — entered via its design session

**STATUS (Build Session 24, 2026-12-03 night): Phase 2.5 is IMPLEMENTED
and RELEASED — mobile v0.14.0 / versionCode 15, the lockstep pair with
the desktop's v1.17.0 (released and verified on its side; both releases
live before any fields-carrying vault crosses devices). The 1:1 core
port (model/normalize/envelope/copy/markdown/search, the desktop's own
tests mirrored — 339/339) + the app UI (EditorSheet's Custom fields
section + the three-way control, the row/detail/Quick-sheet/member
consumers, the guard's fields comparison) shipped; DECISIONS §117.
The v0.13.0 device report thread stays open (Phase 3's gate — items 8–9
re-confirmations + the §3.5 numbers); Phase 2.5's implementation was NOT
gated on it.**

**Scheduled by owner instruction 2026-12-03 (§111.6).** Two owner asks, both
cross-platform: (a) **custom fields** — "some items only have name and value,
key is not relevant… user can create custom fields based on it's needs" (the
postal-code case); (b) **per-item visibility** — "not all things must be
default secreted-out, it must have a checkbox which user can opt to show only
part of it in app or full. not all data are sensitive (do the same for clavis
desktop)."

**Both touch the vault data model — the desktop's format (D3).** Old desktop
readers strip unknown fields on re-save, so the desktop must learn any new
field before or lockstep with the mobile; whether the visibility preference
lives in the vault (syncs; schema work) or app-local (no schema change; no
sync) is open. Per-item visibility also revisits X-02's §96 resolution
(always-visible editor values).

**Process (AGENTS §3, the Phase-8 lock pattern): a cross-platform DESIGN
SESSION FIRST** — the threat model for new secret-bearing fields against the
D12 redaction envelope; the schema approach (additive fields vs a version
bump, and what either means for D3); migration and old-reader sequencing; the
editor UI for custom fields; the owner's questions in A/B/C/D form. The
desktop direction is recorded in the Clavis repo (its HANDOFF/DECISIONS,
2026-12-03); its implementation runs there under the desktop AGENTS.md. The
mobile implementation lands as its own slice AFTER the design session,
version-numbered then (later phases' version labels shift from there).

**No code before that session.**

---

### Phase 2.6 — The Library tree + drag-and-drop (BOTH platforms) (v0.15.0, versionCode 16; the desktop's lockstep pair is v1.18.0) — the owner's ask, answered Q1=A/Q2=A/Q3=C

**STATUS (Build Session 25, 2026-12-04): Phase 2.6 is IMPLEMENTED and
RELEASED — mobile v0.15.0 / versionCode 16, the lockstep pair with the
desktop's v1.18.0 (released first as the reference). The tree renders in
the Library (the chips retired), the drag-and-drop rides the existing
verbs with zero new dependencies (PanResponder + the row registry), and
the nested-folder creation gap closed ("New subfolder in …"); 355/355
tests, six gates green, DECISIONS §118. The owner's device checklist
rides the v0.15.0 Release notes.**

**Scheduled by owner instruction 2026-12-04.** "A tree like structure for
items and groups and folders … use can be able to open them in
tree-like" — the Library list becomes the tree (the chips retire), every
row drags (item → folder/group, group → folder, folder → folder, any →
the top-level strip), and the nested-folder creation gap closes ("New
subfolder here" from a folder's action card). Zero vault-format change
(the model already encodes the tree); the drag carries NO new dependency
(PanResponder + Animated + the row registry). Design docs: the audit
`docs/audits/2026-12-04-library-tree-drag-drop.md`, the spec
`docs/specs/library-tree-drag-drop.md`, DECISIONS §118; the desktop's
twin is its DECISIONS §61 (v1.18.0, released first as the reference).
Later phases relabel +1 from here (their content unchanged).

---

### Phase 2.7 — The icon language unified: the Lucide pack (BOTH platforms, one pack) (v0.16.0, versionCode 17; the desktop's lockstep pair is v1.19.0) — the polish line, the owner's verdict

**STATUS (Build Session 28, 2026-12-06): Phase 2.7 is IMPLEMENTED and
RELEASED — mobile v0.16.0 / versionCode 17, the lockstep pair with the
desktop's v1.19.0 (that repo needed zero code — fully Lucide since its
v1.11.0). The §111.3/§111.4 drawn-View families and every text
pseudo-glyph stand-in are retired; every mark renders the pack's
component through `ui/icons.tsx` (the seam); 356/356 tests, six gates
green on the full clone, DECISIONS §119. The owner's device checklist
(the icons) rides the v0.16.0 Release notes. Phase 3–8 relabel +1 from
here (their content unchanged).**

**Scheduled by owner verdict 2026-12-05** — "poorly designed hand-made
svg icons" — answered 2026-12-06 with the release order ("Release them
as new versions"): the marks become the desktop's own official pack
(Lucide; lucide-react-native 0.525.0 + react-native-svg 15.16.0, the
fifteen marks deep-imported per icon through the one cssInterop seam —
D26/D61 discipline, the brand pair as the stroke color in both themes),
one icon language across both clients. Zero vault-format change, zero
core change, zero new permissions — an app-UI-only polish release that
installs over v0.15.0.

---

### Phase 2.8 — Bilingual Farsi/English, BOTH platforms (v0.21.0, versionCode 23; the desktop's lockstep pair is v1.22.0) — the owner's ask, §120

**STATUS (Build Session 36, 2026-12-08): DESIGN SESSION COMPLETE — the
spec is `docs/specs/bilingual-fa-en.md` (DECISIONS §120). Implementation
not yet opened; the desktop goes first (its v1.22.0 literal-harvest +
fa/en + RTL + Vazirmatn is the reference), then the mobile port.**

The owner's mandate: bilingual farsi/english on BOTH platforms, the
Vazirmatn typeface for Farsi, switchable in Settings. One shared
dictionary in `packages/strings/src/locales/` (type-checked against the
en source of truth, vendored byte-verified into the desktop — no i18n
framework), RTL on both (I18nManager on mobile with the honest restart
notice; documentElement.dir + logical properties on desktop), language
per-device (SecureStore / localStorage, never the vault), Farsi digits
in chrome only. Core error strings never localize (§8.1); user content
never translates (dir="auto"). Exit gates: the dictionary-completeness
vitest pair, the D47 no-literal extension + the desktop grep gate, the
fa-mode smoke test, the six mobile gates + desktop CI, the glossary
riding both Release notes.

### Phase 2.9 — Multiple vaults, BOTH platforms (v0.22.0, versionCode 24; the desktop's lockstep pair is v1.23.0) — the owner's ask, §121

**STATUS (Build Session 38, 2026-12-08): DESIGN SESSION COMPLETE — the
spec is `docs/specs/multi-vault.md` (DECISIONS §121; the Obsidian model
audited against Obsidian's own help docs). Implementation not yet
opened — and it does NOT cut in line: the bilingual mobile v0.21.0 (in
flight, Phase 2.8) lands first, then this phase.**

The owner's mandate: many vaults in one setup of Clavis on BOTH
platforms, switchable in one tap from a dropdown (the Obsidian vault
switcher's feel), each vault independently back-up-able. One folder per
vault (data + backups + rotation inside — both apps already keep a
vault's whole life in one folder), a device-local registry
(vaults.json, never synced, never in SecureStore; last-opened reopens
on boot), per-vault keys on mobile (key loss/invalidation per vault),
a one-time byte-preserving migration of the existing vault into
vaults/<id> ("Main", renamable), no format change inside the vault file
(every existing vault and backup loads everywhere). Three open
questions at the spec's tail (switcher placement, names in-file vs
registry-only, desktop vaults-anywhere vs subfolders-only) — none
blocking; recommendations stand unless the owner overrides.

### Phase 3 — Shared items complete (v0.17.0, versionCode 18)

**Rows: M-40 (Shared tab), M-41/M-42 (§5.6 sheets), M-43 (scan/merge home).**

**Work items:**
- The **Shared** tab joins the bar (§3.1 complete): the shared-items list with chips.
- **Group-context editing**: editing an item from inside a group detail (member row →
  Edit) carries `groupContextId`; on save with ≥ 2 live memberships the three-choice
  sheet appears with the exact strings (`Update everywhere ({n} groups)` /
  `Only for this group` / `Cancel`); delete shows its variant — closes X-01.
- **Only for this group** = `splitItemForGroup` (new copy replaces the reference in that
  group only; stats reset); "editing within '{group}'" chip in the editor.
- The **scan/merge home** (5.10 UI, D8's Phase-2 half): the Shared tab's empty state runs
  `detectSharedDuplicates` (auto on mount + after mutations), cluster cards (name, copies,
  group names, `valueLast4`), the confirm modal, the merge, and the three exact refusal
  strings on staleness — closes §11.3 rows 5.10-D1/D2.
- New tests: the sheet's three-choice state machine; group-context plumbing; cluster-card
  derivation; refusal paths surfaced verbatim.

**Owner device-gate checklist (v0.17.0):**
1. Shared tab lists every shared item with the shared chip.
2. Edit a shared item from inside a group (≥2 groups) → the three buttons appear with
   exact wording; "Only for this group" leaves every other group untouched (verify by
   copying the other group).
3. Delete a shared item → "Delete everywhere ({n} groups)" + Cancel.
4. Duplicate the same token (padded differently) into two groups → the Shared tab offers
   the cluster; merge re-points both groups; the canonical value is untouched byte-exact.
5. A stale confirmation (edit one copy after the scan) refuses with "scan again", never
   silently resolves.
6. The scan's all-clear states the trimmed-match rule.

---

### Phase 4 — Groups & editors complete (v0.18.0, versionCode 19)

**Rows: M-29 (manage members), M-32/M-33 (document editing), M-24 (Duplicate + per-entry
copy actions), M-23 (Used-in), M-28 (member well parity).**

*(M-22 editor masking was a conditional item here; the owner resolved X-02 to
always-visible (§96, deviation 5.4-D1) — no masking work.)*

**Work items:**
- **Manage members** (the desktop manage-items modal, mobile-shaped): from a group
  detail — remove a member (×, remove-from-group only), reorder (up/down + drag), add
  existing items (search + multi-select + "Add N items"), create-new-here; copy-order
  footer. Wires `addItemsToGroup`/`removeItemFromGroup`/`reorderGroupItems`.
- **Document group editing**: "Edit document" opens the full-screen re-paste editor
  (byte-exact save, empty refused, live stats, dirty guard); `setGroupDocument` wired;
  **createGroupFromDoc** from the New sheet (paste a whole file → a document group).
- **Duplicate** action on item detail (`duplicateItem`, " (copy)" naming);
  **Copy group markdown** (`copyGroupMarkdown`) on group detail.
- **Used in** list on item detail (live groups containing the item; tap → jump).
- Member-well parity: shared-count badge on member cards; member tap → editor option.
- New tests: membership mutations round-trip; document save byte-exactness at the app
  seam; duplicate naming; used-in derivation.

**Owner device-gate checklist (v0.18.0):**
1. Remove a member from a group: the item survives as a standalone entry (All view).
2. Reorder members; "Copy all as markdown" respects the new order.
3. Add existing items to a group via search; create a new item inside the group.
4. Edit a document group's content on the phone; stats update; an empty save is refused;
   the desktop import of the same vault shows the identical document.
5. Paste a whole file into New → document group; copy it back out byte-exact.
6. Duplicate an item → "Name (copy)"; Used-in shows its groups and jumps on tap.

---

### Phase 5 — Findability polish (v0.19.0, versionCode 20)

**Rows: M-06 (tags filter), M-05 (Pinned view), M-04 (Recent view), M-17 (row pin
toggle), M-07 (tap-to-create), M-16 (shared count + tags in row meta).**

**Work items:**
- Tags: a tags filter surface (chips row derived from `allTags`, or a filter level) —
  the `#tag` syntax stops being the only path.
- Pinned and Recent views (tabs-bar-adjacent segments or chips; Recent = the core's
  recency comparator, 10 rows).
- Row actions: pin toggle on rows (long-press or a row action), shared link+count badge,
  tags in the row meta line *(the long-press action core moved up to Phase 2's
  polish pack per §111.5; the badge/meta polish stays here)*.
- "Nothing found. Tap Add to create '{query}'" becomes tappable → the editor opens with
  the name prefilled (desktop §5.1 Enter behavior).
- New tests: view derivations; prefill wiring; the pin toggle's dispatch.

**Owner device-gate checklist (v0.19.0):**
1. Filter by a tag from a list (no typing `#`); combine with a category chip.
2. Pinned view shows exactly the pinned entries; Recent shows the 10 last-used.
3. Pin/unpin straight from a row; the list re-ranks immediately.
4. Search for something absent → tap the hint → the editor opens with the name filled.

---

### Phase 6 — Rich text documents (v0.20.0, versionCode 21)

**Rows: M-34 (dual-mode editor + Copy formatted).** The engine (C-12) and the clipboard
HTML flavor (`modules/clipboard-html` `write(text, html, …)`) are already shipped — this
phase is UI only.

**Work items:**
- Plain/Rich switch above the document editors (Phase 4's surface); mode stored in the
  document itself (sentinel) — existing plain documents stay byte-identical.
- Rich mode: the toolbar (B/I/U/S, align, lists, the emoji pack via the existing
  `EmojiPicker` machinery or its dataset, undo/redo, clear formatting), sanitized
  canonical save, empty-plain-text refusal, live plain-text stats.
- Rich→plain asks "Remove formatting?" (exact §8.2 strings).
- **Copy formatted**: `text/html` + `text/plain` through the native module (the desktop
  v1.15.0 affordance); "Copy document" stays the privacy-guarded plain path.
- New tests: sanitize pins (reuse `richdoc.test.ts` rules at the UI seam), mode-switch
  round-trips, formatted-copy payload.

**Owner device-gate checklist (v0.20.0):**
1. Flip a plain document to rich; add bold + a list + an emoji; save; the desktop import
   renders the same formatting.
2. Copy formatted → paste into Gmail/Docs keeps the styling; Copy document stays plain.
3. Rich→plain asks "Remove formatting?" first.
4. An old plain document never changes on disk until you flip the switch (export and
   diff on the desktop if in doubt).

---

### Phase 7 — Files in, files out (v0.21.0, versionCode 22)

**Rows: M-50 (per-entry export), M-52 (.md/.txt import + conflicts), M-37 (paste →
group), M-87 (open link).**

**Work items:**
- Per-entry export from item/group details: Markdown / Text / fragment-JSON → OS share
  sheet, desktop filenames (`clavis-item|group-<safe>-YYYYMMDD-HHmm.md|.txt`).
- **Files import**: Settings → Data tools (multi-select document picker) →
  `importFilesPreview` → the conflict sheet (`Reuse existing` / `Keep both`, apply-all)
  → `importFilesApply` + summary. Closes §11.3 row 5.8-D2.
- **Paste → group**: the New sheet gains "Group from pasted text" (tolerant parse with
  live preview, `createGroupFromEnv`, exact refusal strings).
- Open-link affordance on revealed http(s) values (`openUrl`, scheme-validated).
- New tests: preview/apply round-trips with conflicts; the paste-preview parser wiring;
  export filename format.

**Owner device-gate checklist (v0.21.0):**
1. Export one item as .md and one group as .txt; import each on the desktop — byte-faithful.
2. Multi-select three .md files with one name conflict on the phone → Reuse/Keep both
   (with apply-all) resolves exactly as the desktop would.
3. Paste a `KEY=value` block → preview lists the parsed pairs → the group copies back
   out identically.
4. A revealed URL value shows the open-link affordance and opens the browser.

---

### Phase 8 — The lock, BOTH PLATFORMS (v0.22.0, versionCode 23) — SCHEDULED (§98)

**Rows: M-72 (the lock), plus the DESKTOP's first lock (new work in the Clavis
repo).** Scheduled by owner instruction 2026-12-02 (Q5: "create a lock for both
desktop and mobile") — promoted off the P3 board; §80's posture is formally
expired (§98).

**Work items (mobile):**
- **Design mini-session FIRST** (the P3-board rule): the threat model (what the
  lock adds over the keystore-wrapped envelope — the UX gate before unwrap,
  per §79's design and §93's recommendation), opt-in default off, unlock =
  biometric + device-passcode fallback, re-lock on background (D18),
  lock-clears-state semantics (SPEC §6.1), and the §3.5 budget re-activation
  (`unlock→list ≤ 350 ms` returns; the boot-visible mark moves to the lock
  screen, §100).
- The lock screen, the Settings toggle, and the session semantics — under the
  full ritual, vault format untouched (D3).

**Work items (desktop):** a matching lock for the Windows app — new desktop
work (its own audit/spec/DECISIONS entries under desktop AGENTS.md; direction
recorded in the desktop repo's docs/HANDOFF.md 2026-12-02). Same opt-in
posture; UX semantics aligned with the mobile design where the platforms
allow. Desktop sessions run under the desktop repo's own ritual.

**Owner device-gate checklist (v0.22.0): drafted at the design mini-session.**

---

### Phase 9+ — The P3 board (owner-selected, one candidate per release)

**Rows: M-51/M-53 (zip import/export), M-77 (FLAG_SECURE toggle), M-88 (widget /
quick-settings tile — T8 security design first), M-86 (`clavis://import`), M-81 (full
RTL), M-85 (tablet/keyboard polish), per-locale string chunks, C-13's desktop-side icon
adoption.**

Each candidate gets its own spec mini-session (threat model for the widget/tile per T8;
a zip format decision for import/export) before implementation. The scan/merge and
tab-shape work above already retires the two candidates the D58 board listed as
"committed".

## 3. The per-phase release ritual (identical for every phase)

1. **Exit gates, all green:** `typecheck` (4 workspaces) · `lint` · `test:core`
   (215 + the phase's new tests) · `lint:tokens` · `check:contrast` · `check:version`.
2. **Version bump, five places** (D52): root `package.json`, `packages/core/src/version.ts`,
   `packages/app/app.config.ts` (version + versionCode), the git tag — `check:version`
   enforces.
3. **Docs, four places:** CHANGELOG session entry · DECISIONS entry (one per structural
   choice) · BUILD_LOG session entry (build saga + aapt/apksigner results) · HANDOFF
   rewritten for the next session.
4. **APK under §78** (prebuild → the gradle tail → assembleRelease with the constraints;
   aapt-verify versionCode/versionName/VIBRATE-only/arm64-v8a; apksigner-verify the cert
   against v0.1.0's).
5. **GitHub Release published** (§73) with the APK and the owner checklist as the notes,
   following the v0.11.1 pattern.
6. **Push everything** (D48). The sandbox may reset at any time.

## 4. Between phases — the re-audit checkpoint (mandatory)

Before the next phase's first work item:
1. The owner's device report is in; every checklist item from the release notes is
   confirmed (or triaged — one variable per fix, §81.3).
2. The previous phase's matrix rows are re-marked in `03-PARITY-AUDIT.md` (a short
   addendum per phase: rows moved to SHIPPED, evidence links).
3. Any new contradiction found on-device is recorded (X- list), not silently fixed.
4. CI green on `main`; the tag matches the release.
5. The next phase's entry criteria are read out loud against the repo state — if any is
   unmet, the phase does not open.

## 5. Session-to-phase mapping (guidance, not law)

- Phase 0: one session (docs + tool + measurements + owner answers). **Executed
  as Build Session 15 (2026-12-02); the owner-side checks closed ALL PASS in
  Build Session 17 (§105); only the §3.5 numbers remain — recorded at the
  v0.12.0 device gate (§100).**
- Phase 1: two sessions (sheet + drill/feedback, then polish + release).
  **Executed as Build Sessions 16–17 (§102–§106): the sheet built, the
  artifact withheld, then released on the owner's ALL-PASS answer.**
- Phase 2: two to three sessions (tabs+trash; import+backups; reset+guard+release)
  — the owner polish pack (§111) rides sessions 2–3.
- Phase 2.5: one design session (spec + owner questions), then implementation
  sessions on both platforms; placement decided at the design session.
- Phase 3: two sessions (tab+context-editing; scan/merge + release).
- Phase 4: two to three sessions (manage members; documents; parity items + release).
- Phase 5: one session. Phase 6: two sessions. Phase 7: two sessions.
- Phase 8: one design session + one to two build sessions (mobile), plus the
  desktop sessions in the Clavis repo (§98).

If a device report forces a regression fix mid-phase, the fix ships as a patch release
(x.y.z+1) under the full ritual, and the phase re-runs its exit gates.

— End of 04-ROADMAP.md —
