# Audit — the Library tree + drag-and-drop for the mobile app (v0.15.0, versionCode 16)

Date: 2026-12-04. Owner ask (both apps, verbatim): "a tree like
structure for items and groups and folders. So it can appear like this in
the UI — Group / - item one / - item two / Group two / - item one /
- item two … use can be able to open them in tree-like." Answers on
record: **Q1 = A** (the tree becomes the main browsing view in both apps —
mobile: the Library list becomes the tree, the category chips go), **Q2 =
A** (lockstep pair: the desktop's v1.18.0 + this app's
v0.15.0/versionCode 16, inserted before Phase 3), **Q3 = C** (full
drag-and-drop on both apps). The desktop side is DONE (released as the
reference); spec `docs/specs/library-tree-drag-drop.md`, the desktop's
DECISIONS §61.

## What the audit examined

The core store/service (`packages/core/src/store`, `service.ts`), the
Library view model (`packages/app/src/core/libraryModel.ts`), the Library
home (`packages/app/src/ui/LibraryHome.tsx`), the NewSheet/EditorSheet
folder path, the strings module, the test harness (vitest node-pure rule,
D36), and the version guard (`tools/check-version.mjs`).

## Findings

1. **The vault already encodes the whole tree — zero format work.** The
   mobile reads the desktop's file byte-for-byte (D3): `Category.parentId`
   nests folders (≤ 8 levels, `sanitizeCategoryTree` on load), Item/Group
   `categoryId` places entries, `Group.itemIds` holds ordered member
   references. Nothing new is stored; `schemaVersion` stays 1 and the
   339-test parity suite stays untouched.
2. **Every mutation the tree needs already has a dispatch verb.**
   `updateItem`/`updateGroup` (categoryId patch, `""` = clear),
   `addItemsToGroup` (deduped, skips tombstoned ids), `setCategoryParent`
   (self/cycle/depth-8 refusals with exact messages), `createCategory`
   (`{name, parentId}` — **parent support exists in the service but NO
   mobile UI ever sends it: the nested-folder creation gap this slice
   closes**). No core change, no envelope change.
3. **The Library model already computes everything the tree derives from.**
   `libraryModel.ts` builds `rows` (every live entry), categories with
   subtree counts, `subtreeByCategory`, `uncategorizedCount`. The tree is
   one more pure derivation over the same model — `buildTreeRows`, the
   mobile twin of the desktop's `entry-list/tree.ts`, node-pure and
   testable beside its source (D36 — no React Native imports).
4. **The chips are the flat list's chrome.** Today: All + per-category +
   Uncategorized chips (fixed-height pills after the v0.8.0 fix) switch
   `LibraryFilter` views; the FlatList below is the ranked flat list. Q1=A
   retires the chips — the tree IS the category navigation (folders render
   as rows), and uncategorized entries are simply the root level's loose
   entries. A search query keeps today's ranked flat list — the query is
   the toggle (desktop parity, its spec decision 1).
5. **Segment order mirrors the desktop for cross-app parity:** per folder —
   subfolders (`sortOrder`, name) → groups → loose items; entry segments
   ranked like today's empty-query list (pinned → useCount → lastUsedAt →
   name); group members in the group's own `itemIds` order; an item
   appears under its folder AND under every group referencing it
   (reference semantics — the owner's sketch).
6. **Drag without a new dependency (Q3=C, the §31 minimal-deps rule).** The
   app has NO gesture-handler/drag library and adding one (a new native
   module through Expo prebuild) is the heavy path. RN's built-in
   **PanResponder + Animated + per-row onLayout registry** covers the
   whole gesture: a dedicated drag grip on each row, long-press to lift,
   finger-Y matched against the measured row rectangles (the hovered
   target highlights), release resolves through the pure `resolveDrop`
   (the desktop's own shape: verb+payload+toast / noop / refuse) and
   dispatches. The "move to top level" target renders as a trailing strip
   row only while dragging. Read-only hides the grips (the §114 rule —
   affordances agree with the dispatches).
7. **Folder rows are disclosure rows, not detail rows** (the desktop's
   decision 3): tapping a folder toggles expand/collapse; the folder's
   count comes from the model's subtree counts; entries keep today's
   EntryRow anatomy. A folder long-press action card gains "New subfolder
   here" — `createCategory {name, parentId}` — closing the gap (finding 2)
   through the same ActionCard pattern the rows already use (§111.5).
8. **The §81 a11y discipline:** NO new accessibilityRole values (the
   Android whitelist: button/header/alert); disclosure chevrons and drag
   grips are buttons with labels; `accessibilityElementsHidden` on the
   decorative glyphs. The tree's depth is visual indent (a leading inset
   per level, tokens only).
9. **Verification shape:** the pure derivation + drop resolution get the
   node-pure vitest suite (D36); the gesture is the owner's device
   checklist (the §3.5 budget holders stay untouched — the tree renders
   the same row count ± folder rows).

## Verdict

Everything exists: the model computes the tree's inputs, the service owns
the verbs, the refusal messages are already exact strings. The work is a
pure module + a Library UI swap (chips → tree rows + grips) + the
nested-folder action — no core change, no new dependency, no format risk.
No audit-blocking unknowns.
