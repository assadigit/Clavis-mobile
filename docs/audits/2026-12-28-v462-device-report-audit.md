# Clavis Mobile — the v0.46.2 device report: the performance round II + the UI/UX queue (DECISIONS §178)

**The owner's report** (2026-12-28, on the released v0.46.2/vc54/bn54 — the §176
package shipped): "It's much better now, but not perfect snappy performance
either, it needs more work and optimization. For example Favorite/Unfavorite is
still delayed and lagging." Plus eight UI/UX reports (the round's second half).
The order: "a very sophisticated performance auditing and investigation to
further push the performance of the mobile app to ensure highest speed and
lowest latency and no delay. After this, go for the UI/UX fixes. If the context
of this session is full we can continue by planning and auditing on this one,
and actually do the fixes in the next session(s)."

**The method**: the same whole-pipeline walk as §176, this time chasing what
the v0.46.2 device STILL feels — with the §176 blind spot as the first
suspect: the bench runs the mem port, where `read()` is a map lookup; the
DEVICE port seals and opens AES-256-GCM envelopes. Every finding below is at
file:line on the tree at e5ce677.

## Part I — the performance findings (§178, continuing §176's F-numbers)

### F9 — `listBackups()` decrypts EVERY backup file on EVERY State() read — CRITICAL, the device-only half the mem bench could never see

* `store.ts:1065-1105` — the size probe: `size = this.port.read(...)` per
  backup name. On the sealed port (`persistPort.ts:229-233`) `read` IS
  `openEnvelope` — a full AES-256-GCM decrypt of a file that is a FULL SEALED
  COPY OF THE WHOLE VAULT.
* `store.ts:1230-1239` — `State()` calls `listBackups()` on every read; the
  service calls `State()` once per dispatch (`stateMap`, service.ts:514-525)
  and once per model build (`GetState`, service.ts:501-503).
* So ONE star tap = **2 × N full-vault decrypts** (N = the backups on disk;
  retention allows up to 10 daily + 20 manual = 30). At a 1–2 MB vault that is
  up to 60 envelope opens of 1–2 MB each per tap — easily 300 ms–1 s of
  continuous native crypto on a mid-range phone, on EVERY mutation.
  **This is the §176 measurement's blind side and the owner's "still delayed
  and lagging" core.** The §176 tap-block number (5.5 ms) was measured on the
  mem port, where this cost is zero by construction.
* The fix (P0-A): cache the `BackupInfo[]` listing in the store. The store is
  the ONLY writer of `backups/` (the vault folder is app-private), and every
  write site funnels through three locked methods — `backupLocked`
  (store.ts:934-974, the write), `applyRetentionLocked` (store.ts:976-1024, the
  removals + the index), `eraseBackupsLocked` (store.ts:2887-2905) — plus
  `writeBackupIndexLocked` (conservative). Invalidate at each; rebuild lazily.
  `State()` then lists from memory; the decrypts die entirely.

### F10 — the dispatch response's embedded `state` is computed per mutation and discarded by every production caller — HIGH

* `service.ts:556-565` — `done()` embeds `stateMap()`: a full
  `JSON.parse(JSON.stringify(GetState()))` of the whole envelope, per
  mutation, on the Go-parity response contract.
* Verified: NO production app code reads `r["state"]` (only the node-side
  tests do, through their own service instances — settingsData.test.ts:275+,
  settingsReset.test.ts). The app's 50 dispatch sites read only the extras
  (ok/copied/lineCount/…).
* The fix (P0-C): an additive `DispatchLight` — the same parse, the same
  verbs, no embedded state. The default `Dispatch` keeps the exact Go-parity
  contract (every existing caller and test unchanged); the app's session
  dispatch seam switches to the light form. The per-tap JSON round-trip dies.

### F11 — the post-mutation model rebuild runs synchronously in the tap handler — HIGH

* `TabShell.tsx:277-280` — `refresh()` calls `getModel()` eagerly inside the
  tap handler: a full `toLibraryView` walk on the star's own frame (the
  session cache collapses the 2–3× to 1, but the 1 still blocks the tap).
* The fix (P0-E): `startTransition` around the refresh's setStates with the
  model read moved into the updater — the press feedback paints in the tap's
  own frame; the model render lands a frame later, imperceptibly.

### F12 — the star flip waits for the whole model round trip — HIGH (the owner's named symptom)

* The flip paints only after dispatch → refresh → vaultVersion effect →
  reRead → the detail-stack heal (LibraryHome.tsx:256-280, 604-605). Even with
  F9–F11 fixed, that is one full React round trip after the tap returns.
* The fix (P0-D): the optimistic same-frame flip — after the verb succeeds
  (it is synchronous and cannot half-apply), patch the detail stack's top row
  locally; the refresh's heal then reconciles to the same value (idempotent).

### F13 — the search keystroke pipeline runs urgent — MEDIUM

* `LibraryHome.tsx:360-367` — every keystroke synchronously re-runs
  filterAndRank + matchInfoForRows + the row re-render wave.
* The fix (P1-F): `useDeferredValue(query)` — the input echoes in the
  keystroke's own frame; the walk renders at lower priority.

### F14 — carried follow-ups (unchanged from §176)

The per-row identity across model rebuilds (bounded by windowSize 9), the
expandableIds second walk (F5), the editor keystroke scoping (F7), the
hidden-panel re-render (bounded) — all stay queued on their own rounds.

### The negative results (re-verified)

Virtualization, shadows, animation drivers, Hermes/New Arch — unchanged from
§176's F8. The editor typing path never dispatches. The §176 write queue stays
as shipped; this round touches no byte the port writes.

## Part II — the UI/UX reports, diagnosed

* **U1 (rich text B/I/U)**: `RichDocEditor.toggleFlag` (RichDocEditor.tsx:559)
  applies a flag only when `caret.end > caret.start`. On Android, tapping a
  toolbar Pressable blurs the TextInput and the selection reports COLLAPSED
  (or the last selection is lost) — the tap lands in the typing-flags branch:
  nothing visible changes. Lists/aligns work because they act on the whole
  block, no selection needed (the exact asymmetry the owner reports). Fix:
  remember the LAST non-collapsed selection in a ref (bounds-checked against
  the live block text) and let the flag toggles fall back to it when the
  caret is collapsed or null.
* **U2 (the ✕ + the highlighter)**: the toolbar's trailing ✕ is Clear
  formatting (RichDocEditor.tsx:591-605) — the glyph reads as "close". Fix:
  a lucide Eraser glyph (the affordance says what it does), keep the a11y
  label. The highlighter: a new run flag `h`, rendered on a soft amber well,
  serialized as `<mark>` (the phone's own vocabulary extension; the desktop's
  sanitizer keeplist does not carry `mark` — the desktop unwraps it on its
  next save, text intact — the recorded interop caveat, the CustomField.icon
  precedent; the phone's own round-trip is pinned byte-exact).
* **U3 (aligns stacked)**: the align trio collapses into ONE button (the
  current align's glyph) opening an inline stack of the three full-size
  aligns — 3 cells → 1, the stack at the 44dp floors.
* **U4 (the icon grid imbalance)**: the lucide picker is 6-across with 16
  food icons → rows of 6/6/4 (IconPickerLevel.tsx:33, icon-pack.ts:177). Fix:
  8-across (the emoji picker's own density) + each category's list grown and
  curated to land on balanced rows.
* **U5 (emoji flash-then-vanish)**: the picker mounts unfiltered (the flash),
  then the §174 tofu probe's verdict empties the grid on the owner's machine
  — empirically misjudged even through the four gates. §174's own rule
  decides: "a rare tofu box is a minor cosmetic defect; an empty picker is
  the whole feature gone." Fix: the probe's FILTER retires on the phone (the
  pure module + its pins stay for the desktop's parity); the picker renders
  the full dataset. (The 1,915-line measuring pass dies with it — the
  picker's open gets faster too.)
* **U6 (trash Delete forever)**: the row's button is bare text (no border,
  no surface — TrashView.tsx:205-214) beside Restore's bordered box — and it
  reads dead on the device. Fix: the danger surface (the filled red button
  the owner asks for) + a bordered hit target at the D28 floors; the verb
  path is reproduced in the harness first (the core verb is sound —
  PurgeEntry store.ts:2011-2028 — so the device half rides the release
  checklist if the harness is clean).
* **U7 (clear trash confirm)**: Empty trash fires immediately
  (TrashView.tsx:100-103, the §5.7 "no confirmation" letter) — but the vault
  loses EVERY soft-deleted entry forever. Fix: the house ConfirmDialog (the
  Clear-recent precedent, A3 §172) — the modal asks, the verb runs after.
* **U8 (edit affordance)**: items edit via a header "Edit" + a PENCIL beside
  the value (EntryDetail.tsx:1044-1057); documents via a header "Edit" + a
  full-width "Edit document" button (1520-1531). One rule: the header Edit
  everywhere (already uniform) + the SAME full-width labeled button under
  the content card on items and documents; the pencil retires; groups keep
  the header Edit (no text body). No behavior changes — the same flows.

## The fix order (the owner's priority)

1. P0-A the backups-listing cache → P0-B the service GetState memo → P0-C the
   light dispatch → P0-D the optimistic star → P0-E the transition refresh →
   P1-F the deferred query. Gates green per commit; the bench extended with
   the backup-read COUNT per tap (the honest device metric: each read is one
   envelope open on the phone).
2. U1–U8 in order, each with its pins; the round's remainder rides the
   HANDOFF if the context fills (the owner's explicit permission).

**No stamp, no release without the owner's order** — the standing rule.
