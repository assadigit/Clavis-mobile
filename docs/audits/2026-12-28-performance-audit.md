# Clavis Mobile — the v0.46.1 performance audit: plan, findings, and the fix package (DECISIONS §176)

**The owner's report** (2026-12-28, on the v0.46.1 device build — all nine §174
fixes shipped): "there is a lot of UI/UX bugs, But my priority is currently
working on performance. The performance, is still way way worse than an
acceptable level, there is visual/response/interactivity/sweeping between
pages LAG and Delay. I want you to create an audit plan to find possible
reasons for this performance problem, first plan and detect and investigate
then implement and fix. it's slow and delayed and very user unfriendly. THis
must be fixed."

**The method**: a full static architecture walk of the interaction pipeline
(every tap → dispatch → persist → state → render), the navigation pipeline
(the tab sweep), and the keystroke pipelines, at file:line on the tree at
948a21b — then graded-size measurements with the app's own production code
(`scripts/perf-bench.mjs` extended to the full per-mutation pipeline; the
sandbox CPU is ~5–10× the owner's phone, so the RATIOS and the JS-thread
BLOCKING STRUCTURE are the deliverable, exactly as §174 recorded).

**The verdict up front — the §174 answer ("the stack is fine; four specific
paths were not") was correct but INCOMPLETE.** The four §174 fixes made each
individual step as cheap as it can be; what they did not touch is that the
ARCHITECTURE runs too MANY of those steps, SYNCHRONOUSLY, inside every single
tap — and the tap cannot return until all of them finish. The §174
micro-benchmarks measured the steps in isolation; nobody had measured the
WHOLE CHAIN a real tap rides. This audit measures it. The stack (Expo 58 /
RN 0.88 / Hermes / New Architecture) is again confirmed NOT the problem: the
lists are virtualized (D29), the shadows are retired (§171 A1), the only
animation is the drag chip's natively-driven transforms, editor typing never
dispatches, and search keystrokes already ride the §174 Set join. What is
left is the pipeline itself.

## The interaction pipeline as it ships in v0.46.1

One star tap. One copy. One save. The JS thread runs this chain SYNCHRONOUSLY
before the tap handler returns — and on Android the touch response cannot
commit a frame until it does:

```
tap → session.dispatch (session.ts:414)
    → service.Dispatch (service.ts:533) — JSON.parse the payload
    → store verb (in-memory mutation)
    → saveLocked (store.ts:1051)
        ├─ first mutation of the day: backupLocked (store.ts:828)
        │    ├─ port.read(backups/index.json) — native read + decrypt
        │    └─ port.read(data file) + sealEnvelope AGAIN — a FULL
        │        read-decrypt of the whole vault + a FULL second seal
        └─ writeAtomicLocked (store.ts:742)
             ├─ marshalVault — JSON.stringify the ENTIRE vault
             ├─ sealEnvelope — AES-256-GCM + base64 over the ENTIRE vault
             ├─ writeSync — a SYNCHRONOUS native file write
             └─ 2–3 native renames (the park-and-swap, persistPort.ts:236)
    → [the tap handler is STILL BLOCKED — nothing has painted yet]
    → TabShell.refresh (TabShell.tsx:237) — getModel() #1
         ├─ store.State() → listBackups() — a NATIVE DIRECTORY LISTING
         ├─ redactState — a full walk, new UIItem objects for every entry
         └─ buildLibraryModel — full rows + chips + counts + indexes
    → LibraryHome's vaultVersion effect → reRead() — getModel() #2
         (the same three costs AGAIN)
    → every useMemos recompute; buildTreeRows runs TWICE (the tree +
         the expandable derivation); every row object is NEW, so every
         memoized row re-renders (the memo keys on row identity)
```

## The findings, measured at file:line

### F1 — the synchronous whole-vault seal inside every tap (the response-lag core) — CRITICAL

* `packages/app/src/core/session.ts:414-415` — dispatch is a synchronous call
  into the service; the store persists before it returns.
* `packages/core/src/store/store.ts:742-767` — `writeAtomicLocked`:
  marshal + seal + `writeSync` + renames, in the caller's frame.
* `packages/app/src/core/persistPort.ts:219-228` — the port's write IS the
  seal (`sealEnvelope` + `writeSync`).
* `packages/core/src/store/store.ts:1051-1078` — `saveLocked` adds the
  first-of-day backup: a full envelope READ + a second full SEAL of the whole
  vault (store.ts:828+), on top of the data write. The day's first mutation
  costs ~2× a normal one.
* §174's own floor — 38 ms/MB on this sandbox CPU, with the report's own
  "your phone is ~5–10× slower" — puts a 1–2 MB vault at **~200–800 ms of
  continuous JS-thread block per mutation, on every mutation**, before a
  single frame of feedback can paint. This is the "response and
  interactivity" lag. (The desktop pays the same cost by design, but on a
  desktop CPU and off the input path — the phone has neither luxury.)

### F2 — the post-mutation pipeline: the model is built 2–3× per mutation and every row re-renders — CRITICAL

* `packages/app/src/core/session.ts:409` — `libraryView()` runs a FULL
  build on every CALL (no caching on the vault's version).
* `packages/core/src/store/store.ts:1100-1106` — `State()` calls
  `listBackups()` — a native directory listing — on every read.
* `packages/core/src/service/service.ts:499-503` — `GetState()` runs
  `redactState` — a full walk with a fresh `UIItem` per entry — on every call
  (the memoization at service.ts:466-475 covers only the JSON snapshot in
  dispatch RESPONSES, not `GetState` itself).
* `packages/app/src/ui/TabShell.tsx:237-240` — the shell's `refresh`
  re-reads the model, then `packages/app/src/ui/LibraryHome.tsx:253-276` —
  the `vaultVersion` effect re-reads it AGAIN. Two full pipeline
  invocations per mutation, three on a remount.
* `packages/app/src/core/libraryModel.ts:338+` — every build mints NEW row
  objects, so `EntryRow`'s memo (`packages/app/src/ui/EntryRow.tsx:95-107`)
  — added in §174 — can never hold across a mutation: all mounted rows
  re-render anyway. The §174 "only changed rows" claim held only for
  toast beats, not for mutations.

### F3 — tab switches unmount and remount whole screens (the "sweeping between pages" lag) — CRITICAL

* `packages/app/src/ui/TabShell.tsx:296-358` — the tab content is a
  conditional: switching tabs UNMOUNTS the previous screen and MOUNTS the
  next one, synchronously, with no transition and no state preservation.
  Returning to the Library re-runs the model build (the remount's
  `useState` initializer), rebuilds the tree, remounts the whole FlatList,
  re-runs every mount effect — and loses the scroll position and the
  detail stack. There is no navigation library (the app is hand-rolled),
  so this conditional IS the navigation.

### F4 — the locale context mints a fresh value object per App render — MINOR (corrected during the build)

* `packages/app/src/App.tsx:1033-1042` — the `LocaleContext` value is an
  inline object literal: every App-level re-render (a vault switch, the
  import notice, the files toast) invalidates the context for every
  `useLocale()` consumer. The audit's first pass also suspected the
  strings table (`appStringsFor`) of rebuilding per render — that half of
  the finding is WRONG and is corrected here: `appStringsFor`
  (`packages/app/src/strings.ts:1101`) returns the module-level constants
  `appStringsFa`/`appStringsEn`, so the `StringsContext` value is already
  identity-stable. Only the locale value object needed the memo. (App
  re-renders are rare — mutations never touch App state — so this is a
  correctness-of-context fix, not a primary lag source.)

### F5 — the tree is derived twice per model change — MINOR

* `packages/app/src/ui/LibraryHome.tsx:372-383` derives `expandableIds`
  by walking the FULLY-EXPANDED tree (`buildTreeRows(model, new Set(),
  sortMode)`), then `packages/app/src/ui/TreeList.tsx:558` builds the
  rendered rows over the same data again. Memoized, so keystrokes do not
  re-trigger it (typing never changes the model's identity); it rides each
  mutation once per consumer. Recorded; not this round's center.

### F6 — the FlatLists run on stock defaults — MINOR

* `packages/app/src/ui/TreeList.tsx:1161-1202`,
  `packages/app/src/ui/LibraryHome.tsx:842+` — no `windowSize` tuning; the
  default 21-view window keeps ~3 screens of rows mounted and re-rendering
  on the mutation path. Rows are variable-height (snippet second lines),
  so `getItemLayout` is not safe. Cheap, bounded win: a smaller window.

### F7 — the editor re-renders its whole 1570-line sheet per keystroke — RECORDED

* `packages/app/src/ui/EditorSheet.tsx:830-1212` — the controlled inputs
  hold their state at the sheet root, so every keystroke re-renders the
  entire editor tree. Typing is local (no dispatch — verified), so the
  cost is the sheet's own render weight. This is a scoping refactor
  (sub-component the input clusters); recorded as the follow-up candidate,
  not this round.

### F8 — verified NOT problems (this round's negative results)

Virtualization: every list is a FlatList (D29). Animations: only the drag
chip (`TreeList.tsx:1123-1158`), natively-driven transforms. Shadows:
retired (§171 A1). Hermes + New Architecture: on (Expo 58 / RN 0.88.1 —
`packages/app/package.json`). The emoji probe: mount-time only. Editor
typing: local state, no dispatch. Search keystrokes: the §174 Set join
holds. Startup marks: §100's instrumented lifecycle already exists
(`core/perf.ts`).

## The fix package (the plan, in dependency order)

**P0-1 (F1) — the interaction-first write.** The store splits the persist
step: the verb mutates in-memory state and bumps the version
SYNCHRONOUSLY (the UI is instantly correct — `GetState` sees the change),
while the marshal+seal+write+rename unit is QUEUED and COALESCED (one
pending flush; the queued flush always writes the LATEST state, so N rapid
mutations land as one write with identical final bytes). The scheduler is
INJECTED (`New`'s options; default = run immediately = today's behavior,
so the node-pure core and every existing test are unchanged); the app
injects `InteractionManager.runAfterInteractions` plus a bounded max-delay
backstop, whichever fires first. **Durability**: `flushPendingWrites()` is
a hard seam, called synchronously at every exit the app already owns —
session dispose (before the key zeroes), the background drop, the vault
switch, and BEFORE any backup reads the disk (a backup must capture the
post-flush state, never a stale file). A flush failure retries once, then
the store goes read-only with the write's error as the reason (the
existing readOnly surface shows it; the store's own boot philosophy —
"Never touch a newer file. Run read-only." — is the precedent). Honest
trade-off, recorded: the crash window between a mutation and its flush
(generations under a second, bounded by the backstop) is the ONLY
semantic delta vs. today — no data the user has SEEN is ever lost, only
the just-tapped mutation in a process kill inside the window. D32 (the
sealed format), D6 (AES-256-GCM + the wrapped key), and every byte the
port writes are untouched; only WHEN the work runs moves.

**P0-2 (F2) — one model per mutation, not three.** The session caches its
`LibraryModel` on (store version, searchRedact): `libraryView()` returns
the cached identity until the vault actually changes. The double
(shell + home) rebuild dies; the remount initializer hits the cache;
`listBackups()` and `redactState` each run once per mutation instead of
2–3×. No behavior change — the §174 favorites fix (the shell refresh)
keeps its semantics exactly (the version bump invalidates the cache).

**P0-3 (F3) — mount-once tabs (keep-alive).** The shell mounts each tab
the first time it is visited and KEEPS it mounted, hiding inactive ones
(`display: "none"`). The sweep becomes a hide/show — no model rebuild, no
list remount, no effect re-runs — and returning to the Library restores
its scroll and detail stack instead of resetting them. Back handling is
safe by construction: child subscriptions register before the shell's
(the React effect order), and RN delivers back events to the LAST
registered listener first — the shell's handler intercepts while another
tab is active, exactly as today.

**P0-4 (F4, corrected) — memoized locale context value.** The App
memoizes the `LocaleContext` value object; the strings table needed
nothing (module constants — see the corrected F4).

**P1-6 (F6) — windowed lists.** `windowSize` tuning on the tree, the flat
query list, and the Favorites/Recent lists (a bounded, reversible change;
rows stay exactly as they are).

**P2 (F5/F7) — recorded follow-ups**: the expandableIds second walk; the
editor keystroke scoping refactor.

## The measurement protocol (before/after, same trees)

`scripts/perf-bench.mjs` grows the pipeline battery: (a) the per-mutation
TAP-BLOCK time (dispatch return under the app-shaped scheduler: the sync
part only) vs. the DEFERRED FLUSH time, at 500 / 2,000 / 5,000 entries —
the v0.46.1 tree's single number (the whole chain, synchronous) is the
"before"; (b) the model-build count per star-tap cycle (3 → 1); (c) the
first-of-day mutation (the backup double-cost) isolated. Node's numbers
are RATIOS (the phone is 5–10× slower) — the deliverable is the tap-block
time dropping to ~the verb's own cost, with the seal moved off the tap's
frame entirely. The device checklist rides the release notes as ever.

## The verification plan

The full seven gates on every commit (typecheck ×4 · vitest — with a new
pin suite for every P0: the default-sync scheduler's byte-identical
behavior, the coalescing (N mutations → 1 write, latest bytes, version
accurate), the flush-before-backup/dispose/switch seams, the
double-failure read-only transition, the model cache's identity rules
(stable across reads, invalidated by a dispatch, by a searchRedact flip),
the keep-alive mount discipline, the memoized contexts · ESLint ·
lint:tokens · lint:jsx · check:contrast · check:version). The four fixed
invariants verified by diff: D3 byte-exact vault bytes (the round-trip
suites + a new deferred-write round-trip pin), D6 the seal unchanged, D7
the manifest untouched, D12 the redaction envelope untouched. **No
version stamp, no release** — the owner's lane order as ever.
