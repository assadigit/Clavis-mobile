# Clavis Mobile — 07 The W5 Parity Round: the core+strings foundation (mobile v0.29.0)

**Round session:** Build Session 50 (the W5 opener, 2026-12-15). This wave
(M-A) lands the core half of §127's gap list: the export engine's dispatch
verb, the rich-text sanitizer's node-pure port, the openURL seam's app half,
and every string the ten new surfaces will speak. No screen ships yet — the
screens (A1–A8's UI) land on this foundation in the next wave.

| | |
|---|---|
| **Spec source** | `W5-PLAN.md` Part A (the ten surfaces) + DECISIONS §127 (the §126 audit's corrected counts: the dispatch surface was 43 verbs at v0.28.0, not 40 — `backupNow` was the 43rd) |
| **Reference (ported from)** | Desktop Clavis, main `7a46ba23dd`, tag `v1.28.0` (read-only: `app_exports.go`, `internal/store/fragment.go`, `internal/exchange/markdown.go`, `frontend/src/components/clavis/editors/rich-text.ts` + its test, `frontend/src/lib/clavis/locales/en.ts`/`fa.ts`, `group-editor.tsx`, `sidebar.tsx`, `shared-modals.tsx`) |
| **Landing system** | Clavis Mobile `v0.29.0` (versionCode 31), W5 in flight; suite 501 → **538** (7 exportEntry + 30 richtext-sanitize), fa-seam walker green with ZERO changes to it |
| **Target** | 0.29.0 / vc31 / bn31 — the stair-step's first step beside desktop 1.29.0 (§127 §6) |

## 1. The ten surfaces this round builds the foundation for (W5-PLAN Part A)

**A1 — the Shared tab.** The scan/merge home rides `detectSharedDuplicates`
+ `mergeSharedDuplicates` (shipped since §48's engine round); this wave adds
`tabs.shared` ("Shared", the nav label — the desktop sidebar's word, not the
editor toggle's) and the full `sharedHome.*` table, the desktop's §48
sentences verbatim (title, lead, youHave(n), the duplicates card, scanAgain,
the found-lead/mid/tail merge pitch, the cluster card's copies(n)/
sameValueIn(n)/times(n), the merge dialog's theseHold(n)/keepAs/
extraCopies(n)/trashTail, matchingNote). The fa mirror is the desktop's own
fa.ts, byte-for-byte.

**A2 — folder rename + delete.** The folder card gains Rename (inline dialog
→ `renameCategory`) and Delete (`deleteCategory`, confirm with the
"subfolders move up one level; entries stay, unfiled" sentence). The
`folders.*` table carries the card's rows plus the desktop sidebar's
renamedToast / deletedCategory(name) / deletedCategoryWithSubs(name) toasts
verbatim.

**A3 — duplicate + split.** EntryDetail's Duplicate row (`duplicateItem`,
"Duplicated as 'X (copy)'.") and the shared edit/delete three-choice sheets
("Update everywhere (N groups)" / "Only for 'group' (keep a separate copy)"
/ "Delete everywhere") — `duplicate.*` + `sharedSheets.*`, the desktop's §5.6
words with ONE mobile-shaped split: deleteBody becomes lead + tail so the
group list renders between them (the tail is a mobile sentence, flagged in
strings-fa.ts).

**A4 — group paste modes.** The newGroup mode's radio cards ("Add items one
by one" / "Paste whole document"), the env box with live preview
(`createGroupFromEnv`), the doc box (`createGroupFromDoc`) — `groupPaste.*`,
the desktop group-editor's create-mode sentences lifted verbatim under the
mobile key names.

**A5 — the export surface.** The new `exportEntry` dispatch verb (below) +
the `exportRows.*` labels — groupMarkdown is the desktop's "Copy all as
markdown", groupText the desktop group menu's own "Export Text" sentence
(the editorFields.exportText label reused for group-txt, group-editor.tsx:552).

**A6 — multi-file import.** Settings' Data tools gains "Import Markdown /
TXT" (SAF picker → `importFilesPreview` → the conflict dialog →
`importFilesApply`) — `importFiles.*`, the desktop dataTools sentences
verbatim.

**A7 — openUrl + dismiss.** The openURL seam's app half wires (below);
`openLink.*` carries the desktop memberRow's label and aria(url).

**A8 — rich-text editing.** The sanitizer lands core-side this wave (below);
`richDoc.*` carries the desktop's richHint, the strip pair, the toolbar's
labels, the docMode toggle — the composer screen ships next wave.

**A9/A10 — strings + tests.** Ten tables en+fa; the suite 501 → 538 with the
fa-seam walker untouched (G5: fa walked, not diffed).

## 2. The landed code

**`exportEntry` (service.ts, the 44th action).** The desktop's ExportSave
minus the Windows dialog: `{kind: "item"|"group", id, what: "md"|"txt"|"json"}`
→ `{ok: true, body, filename}` — md/txt through ExportEntryMarkdown/
ExportEntryText, json through ExportEntryFragment (the backup-safe
clavis-fragment; group+json refused — the mobile ships the item fragment
only). READ-ONLY: no clipboard write, no MarkUsed, no store mutation, no
state embed. The filename is the engines' own `SafeFilename(name) + ext`
(the Share sheet's title); unknown id → the engines' notFound through
FailErr; bad kind|what → the sibling cases' Fail(400) idiom. The file-head's
stale "40-action" citations now name §127's corrected count (43) and
exportEntry as W5's 44th — history is not renumbered.

**`richtext-sanitize.ts` (store/, node-pure).** The desktop rich-text.ts's
sanitizer ported with NO DOMParser: a minimal tag scanner reproduces the
exact keeplist (div p br b strong i em u s strike ul ol li span),
DROP_WITH_CONTENT (script style iframe object embed link meta title,
removed with children), unwrap-everything-else, and the style rule (kept
only on div/p/span/li, filtered to text-align/font-weight/font-style/
text-decoration/text-decoration-line with the keyword-only STYLE_VALUE_RE;
nothing kept → attribute removed). Exports escapeHtml, plainToRich,
sanitizeRichHtml (the desktop's sanitizeRich) and richHasFormatting (the
desktop's exact heuristic); RichSentinel is reused from ./richdoc, never
duplicated. Entities byte-identical to the desktop's escapeHtml.

**The openURL hook (serviceClient.ts).** The core's optional OpenURL seam
(D67: the dispatch surface is sync) now has its app half: React Native
Linking, fire-and-forget async with the synchronous null report. The scheme
gate (http/https only) stays core-side — the desktop's rule, service.go:597.

**`groupsContaining` (libraryModel.ts).** Every group whose member list names
the item, in model order, mapped to {id, name} — the desktop twin is the
item editor's usedIn list; redacted by construction (T3).

## 3. The G3 envelope law (unchanged, restated)

The state envelope stays redacted: masked data carries `valueLast4` only;
real values cross the service boundary only through the existing on-demand
reads (getValue, getGroupDocument, getGroupCopyText) and the copy actions'
core-side clipboard writes. `exportEntry` joins the on-demand class — its
bodies are the same bytes the desktop's export engines emit, summoned
explicitly by the user, flowing to the OS Share sheet, never into the state
snapshot or the store. The vault format, schemaVersion and every snapshot
rule are untouched; the round-trip suites are the proof.

## 4. The gates

`bun run typecheck` (×4) · `bun run test:core` (vitest, 538/538) ·
`bun run lint` (ESLint) · `bun run lint:tokens` — all green at the landing
tree; the D52 stamps ride the release wave (0.29.0 / vc31 / bn31).
