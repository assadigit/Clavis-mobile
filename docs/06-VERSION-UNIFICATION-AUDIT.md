# Clavis Mobile — 06 Parity Re-Audit: Desktop v1.28.0 vs Mobile v0.28.0 — the version-unification condition

**Audit session:** Build Session 49 (the W5 opener, 2026-12-14). No app code was
changed. Audit-only, per the owner's mandate: *"IF Clavis mobile and Clavis Pc
are 1:1 in features and settings, like they are the same thing but for different
platforms, we need to make their version number the same… only do this if the
mobile version really has all the features and options of desktop client."*

| | |
|---|---|
| **Reference (audited against)** | Desktop Clavis, main `7a46ba23dd`, tag `v1.28.0` at `76afa56` (re-cloned read-only, public bare-https; `internal/service/service.go`, `app.go`, `app_exports.go`, `app_update.go`, `app_vaults.go`, `internal/store/**`, `frontend/src/components/clavis/**`, `docs/specs/multi-vault.md`, `docs/SPEC.md`) |
| **Audited system** | Clavis Mobile `v0.28.0` (versionCode 30), main `7c9bd192`, code commit `91d72cbd`; the §126 round closed (W1–W4 all flown, both twins) |
| **Method** | Two aligned read-only inventories (desktop + mobile), every axis cross-compared, every claimed gap re-verified by direct grep/Read at this session's trees — nothing claimed from memory or from the subagents' reports alone (SPEC §0 honesty rule). |
| **Companions** | `docs/03-PARITY-AUDIT.md` (the Session-14 baseline — this re-audit's deltas ride it) · DECISIONS §127 (the mandate + verdict record) |

## 0. The verdict

**The condition is NOT met. Mobile v0.28.0 is not yet 1:1 with desktop v1.28.0
in user-reachable features.** The engines are near-twins — the mobile core is
the TypeScript port of the desktop's Go store, and the two dispatch surfaces
differ by exactly one verb each way (§1) — but the mobile UI wires only 30 of
its 43 service verbs, leaving **13 desktop features engine-present on mobile
with no screen to reach them** (§2), plus one capability class that is
desktop-only by implementation (rich-text document editing, §3) and desktop's
own two vice-versa gaps (§4). Version unification (mobile 0.29.0 → 0.31.x
stair-stepping to match desktop 1.x, or a fresh shared 33.x series) must wait
until the §5 gap list is closed in both directions. The stair-step to v1.29.0
is the recommended landing (§6).

## 1. The verb surfaces (the engines are near-twins)

Both dispatch registries enumerate **43 verbs**. The sets differ by exactly
one verb each way:

- **Desktop-only verb:** `contentMatches` (service.go:770 — the §71 W2
  full-content search; desktop runs the content match Go-side over the
  decrypted vault and returns ids only). Mobile's equivalent is in-process:
  BuildEntries gains an optional `content` field in
  `packages/core/src/search/search.ts` — same feature, different seam. **Not
  a gap; an implementation difference.**
- **Mobile-only verb:** `applyTreeOrder` (service.ts:801 — the §122 custom-
  order freeze before a drag under a finding sort). Desktop's tree is also
  rank-based (`manualItemCmp`/`manualGroupCmp` at tree.ts:91–131), but the
  desktop UI only exposes drag-reordering in the manual sort view (the
  picker's Custom mode), so it needs no freeze verb; mobile added the
  freeze because it lets drags land under finding sorts via the Custom-
  override modal. **Mobile is the richer one here; not a gap.**
- Desktop additionally exposes the 5 vault verbs through `Clavis.Dispatch`
  (app.go:127–142) which mobile wires directly into its vaults controller —
  same feature, both sides present.
- Desktop's Wails bindings outside the service (`GetState`, window
  management, hotkey registration, updater, file dialogs, `ExportSave`)
  are platform shell (§4), not parity surface.

The "40-action surface" figure in HANDOFF.md:5 and DECISIONS §126 W4
undercounts: the 01-ANALYSIS baseline lists 39, and the three tree-round verbs
(`moveCategory` §118, `moveEntry` + `applyTreeOrder` §122) were added after
the count was frozen; `backupNow` is the **43rd** case, not the 40th. Verified
`grep -c 'case "' service.ts` = 43. (A doc-truth fix, not a code change.)

## 2. The 13 engine-orphaned verbs (desktop-reachable, mobile-unreachable)

Every verb below exists in the mobile core — implemented, tested, byte-
compatible with the desktop's semantics — but **zero UI dispatch sites**
(verified by grep of `packages/app/src`, this session):

| # | Mobile verb | Desktop user surface | Mobile status |
|---|---|---|---|
| 1 | `detectSharedDuplicates` (service.ts:1057; core `store/shared.ts:182`) | Shared view — `shared-duplicates.tsx:120 SharedHome`, auto-scan, cluster cards, merge modal | **MISSING UI** — the W5 candidate (a); roadmap M-40/M-43 |
| 2 | `mergeSharedDuplicates` (service.ts:1082; shared.ts:375) | the merge confirmation modal | **MISSING UI** — rides (a) |
| 3 | `importFilesPreview` (service.ts:971) | Settings → Import Markdown / TXT (import-flows.tsx:172, conflict dialog :248) | **MISSING UI** — M-52; engine parses .md/.txt exactly as desktop |
| 4 | `importFilesApply` (service.ts:975) | per-file / apply-to-all reuse/keepBoth | **MISSING UI** — rides (3) |
| 5 | `duplicateItem` (service.ts:597) | item editor menu "Duplicate" (item-editor.tsx:685) | **MISSING UI** |
| 6 | `splitItemForGroup` (service.ts:576) | edit-everywhere sheet's split choice (shared-modals.tsx) | **MISSING UI** — X-01/M-41/M-42 dormant strings |
| 7 | `createGroupFromEnv` (service.ts:619) | group editor paste box (group-editor.tsx:375) | **MISSING UI** |
| -mobile7b | `createGroupFromDoc` (service.ts:636) | group editor doc-paste mode | **MISSING UI** |
| 8 | `copyGroupMarkdown` (service.ts:894) | "Copy all as markdown" (service.go:714 backend write) | **MISSING UI** — strings dormant |
| 9 | `openUrl` (service.ts:867) | open http(s) link in browser (service.go:685) | **MISSING UI** — the OS hook is injected (D9/D50: no INTERNET in prod) |
| 10 | `renameCategory` (service.ts:774) | folder rename dialog (sidebar.tsx:172) | **MISSING UI** — a folder created with a bad name cannot be renamed on mobile |
| 11 | `deleteCategory` (service.ts:860) | folder delete (sidebar.tsx:179) | **MISSING UI** — likewise undeletable |
| 12 | `clearRecoveredNotice` (service.ts:1093) | recovery banner dismiss (service.go:936) | **MISSING UI** — banner+verb exist; the dismiss affordance is absent |

(13 rows if the two group-paste creates count separately; 12 verbs distinct
otherwise. The count rides the same total either way: mobile wires 30 of 43.)

Also engine-only, weaker-class: per-entry/group **file export** to
Markdown/Text/JSON-fragment (`ExportItemMarkdown`/`ExportItemText`/
`ExportGroupMarkdown`/`ExportGroupText`/fragment export, store/import.ts:36–206)
has no mobile surface — mobile's "Share backup" covers whole-vault export via
the OS share sheet, but the desktop's per-entry `ExportSave(item-md/item-txt/
item-json)` menu (item-editor.tsx:692–697) has no mobile equivalent. The
desktop's "Export all as Markdown" folder export (app_exports.go:87) is
documented DEFERRED (M-51, the zip D58 successor decision).

## 3. Rich-text document editing — desktop-only by implementation

Desktop ships a WYSIWYG contentEditable editor (rich-text-editor.tsx, toolbar
+ emoji picker) with the plain↔rich toggle and strip guard; the vault format
carries `<!--clavis-rich-->`+HTML sentinel documents, and both engines
understand them (mobile core: richdoc.ts `IsRichDocument`:47). Mobile reads
and edits **plain** documents byte-exact (DocumentEditorSheet.tsx:105) but
rich documents are **read-only with the honest "Edit it in Clavis on your
computer" notice** (strings.ts:390). A rich doc created on desktop cannot be
edited on the phone. This is the single largest true feature gap: the formats
cross devices, but the editing capability does not. Closing it needs a
mobile rich-text surface (a contentEditable/webview editor with the same
toolbar vocabulary, or an equivalent native composer) — a W-scale workstream
of its own.

## 3b. Tag chips / #tag filter surface — PARTIAL

Core search supports `#tag`/`@folder` query syntax identically on both sides
(`search.ts` tier rules vs desktop search.ts:3), but the desktop's tag list
interface and the mobile's tag-chip surface are both thinner than the other
in places: desktop sorts its locale keys for a five-mode sort picker while
mobile carries the same five modes on the Library header. Tags ride editors
and detail chips on mobile; the `#tag` syntax works; no tag-browsing UI on
either side. Not a blocker for unification (equal), but worth naming.

## 4. Desktop's vice-versa gaps (mobile-strengths, desktop-missing)

The owner's condition cuts both ways — if the apps are "the same thing but
for different platforms," the desktop owes mobile its features too:

1. **Icon picking/rendering — desktop does not render the `icon` field.**
   model.go:119–127 (desktop): *"picking and showing icons stays the mobile's
   surface."* A mobile user who picks an emoji icon sees it lost in the
   desktop UI. **A real gap in the desktop.**
2. **Clipboard auto-clear — desktop ABSENT** (SPEC.md:446 out-of-scope),
   mobile ships the native 60 s auto-clear (`modules/clipboard-html`, EXTRA_
   IS_SENSITIVE). The privacy-relevant setting ("clipboard auto-clear
   timeout") is thus mobile-only today. **A real gap in the desktop.**
3. **Clipboard HTML flavor** — mobile's native module writes text/html for
   formatted copies (clipboardPort.ts:50–52); desktop's copy of documents
   uses the webview write (§57). Equal-enough; not a blocker.
4. **Vault security envelope — mobile-stronger by design (M-78):** mobile
   wraps every vault in AES-256-GCM with a keystore-wrapped key; desktop is
   plaintext-at-rest by owner choice. Not a parity blocker (a deliberate
   owner choice, both documented); listed for honesty.

Platform-shell (exempt from parity by nature): desktop — tray, global
hotkey, window management, autostart, self-update, native file dialogs,
Windows clipboard privacy formats; mobile — share-sheet export transport,
SAF picker, haptic, Quick sheet as the hotkey analog, per-entry OS Share.
The self-update asymmetry is a recorded NON-GOAL on mobile (D9/D50), and the
lock/biometric refusal is §80 on mobile / SPEC.md:446 out-of-scope on
desktop — both shell-locked, not counted.

## 5. The gap list — what unification requires (mobile half)

| # | Gap | Class | Suggested round |
|---|---|---|---|
| 1 | Shared scan/merge home (verbs 1–2 + the edit/delete-everywhere sheets) | UI for shipped engine | **W5-a** (the standing candidate) |
| 2 | Folder rename + delete (verbs 10–11) | UI for shipped engine | **W5-a or its own small round** — same screens, the tree long-press menu |
| 3 | Per-entry/group export + .md/.txt multi-file import (verbs 3–4 + export engines) | UI for shipped engines | **W5-b** (the D58 zip decision rides it) |
| 4 | Duplicate + split-for-group (verbs 5–6) | UI for shipped engine | rides 1 (the shared sheets) or its own polish round |
| 5 | copyGroupMarkdown, openUrl, clearRecoveredNotice (verbs 8–9, 12) | small UI wiring | one polish round |
| 5b | Env-paste + doc-paste group creation (verb 7) | UI for shipped engine | rides 3 (the paste box) |
| 6 | Rich-text document editing on mobile | **new implementation** | **W-scale** — the largest single gap |
| 7 | Desktop icon render (+ pick) | desktop repo's own fix | desktop's own session |
| 8 | Desktop clipboard auto-clear | desktop repo's own fix | desktop's own session |
| 9 | Sorting five-mode parity | equal already | none |

Once 1–6 are flown (mobile) and 7–8 (desktop, their own sessions), the apps
are 1:1 in user-reachable features modulo platform shell, and the version
unification lands with the next release pair.

## 6. The version-unification design (the recommendation)

**If and only if §5's list is closed: unify the version numbers.** The
stamp surfaces and the migration rule:

- **Mobile stamps (D52 five places):** root `package.json` version,
  `packages/core/src/version.ts` APP_VERSION, `packages/app/app.config.ts`
  version + android.versionCode + ios.buildNumber, and the vX.Y.Z tag at
  HEAD under `--require-tag`. The next mobile bump per D52 was
  0.29.0/31/31.
- **Desktop stamps:** `build/winres/info.json` `file_version`/`product_version`
  (currently `1.28.0.0`) and the tag vX.Y.Z (per the w*_version_stamp.py
  scripts' pattern).
- **Recommended landing: the stair-step.** Mobile flies 0.29.0 → 0.30.0 →
  0.31.0 while desktop flies 1.29.0 → 1.30.0 → 1.31.0, and the pair meets at
  **v33** (mobile `33.0.0`, desktop `1.33.0` — same two-digit trailing
  number, both tags `v33.0.0`/`v1.33.0`; or drop the leading 1: the owner
  names the final shape). Rationale: never skip a mobile versionCode
  (Android requires monotonic versionCodes — 30 → 31 → 32 → 33), never skip
  a desktop minor (CHANGELOG continuity), and every lockstep round stays a
  normal release. The alternative — jumping both to a fresh shared
  `33.0.0`/`v33` series immediately — is available at any time but burns
  the cleanest numbering history; the stair-step keeps every release a
  real, tested pair.
- **Lockstep rule for the unified era:** one round = one shared trailing
  number = one mobile release + one desktop release, both tagged with the
  same trailing number, both flying their own §123/§71 pipelines. The
  desktop half always flies in its own repo, its own session.
- **versionCode continues independently:** the unified version is the
  marketing/version-string; Android's versionCode keeps counting
  31, 32, 33… (monotonic, never reused) regardless of the version-string
  shape.

## 7. What this session recorded (zero signatures burned)

- `DECISIONS.md` §127 — the mandate + the audit verdict + the unification
  design, status PROPOSED.
- `docs/06-VERSION-UNIFICATION-AUDIT.md` — this document.
- `HANDOFF.md` — the pointer updated for the W5 audit state.
- The closing push carries the four-file ledger record (docs-only; zero
  workflow triggers — every release copy stays workflow_dispatch-only
  except the armed v0.28.0 copy, and docs pushes burn zero signatures).
