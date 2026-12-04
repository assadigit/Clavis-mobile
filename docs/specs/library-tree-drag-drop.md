# Spec — the Library tree + drag-and-drop (v0.15.0, versionCode 16)

Audit: `docs/audits/2026-12-04-library-tree-drag-drop.md`. Lockstep pair:
the desktop's v1.18.0 (its spec `docs/specs/library-tree-drag-drop.md`,
DECISIONS §61 — released first as the reference). The owner's answers
Q1=A / Q2=A / Q3=C (2026-12-04).

## Goal

The Library tab's list becomes the **tree**: folders nest and expand,
groups open to their member items, items sit under their folder —
matching the desktop v1.18.0's middle column — and rows move by **drag**
(the owner's Q3=C): item → folder/group, group → folder, folder →
folder, any → the top level. The category chips retire (the tree is the
category navigation now). Any search query keeps today's ranked flat
list. Released as **v0.15.0 / versionCode 16**.

```
▾ Credentials                    (folder, tap = expand/collapse)
    ▾ Deploy set                  (group)
        - GitHub token            (member item)
        - Backup codes
    - Personal email              (loose item)
▸ Work                            (folder, collapsed)
▾ Uncategorized
    - Quick note
▾ Side project                    (root-level group)
    - Lighthouse prompt           (member)
```

## Scope

- **The tree view:** with an empty query the Library list renders the
  tree (the chips are removed entirely): per folder node — subfolders
  (`sortOrder`, then name) → groups → loose items; entry segments in
  today's empty-query rank (pinned → useCount → lastUsedAt → name);
  group members in the group's own `itemIds` order; live entries only.
  An item appears under its folder AND under every group referencing it
  (reference semantics — the owner's sketch, the desktop's rule).
  Root level: top folders → root groups → uncategorized loose entries.
  A query (any non-empty) keeps today's flat ranked list exactly — the
  query is the toggle. All/unategorized/category filter views retire
  with the chips.
- **Folder rows:** chevron-disclosure rows (tap toggles expand/collapse;
  the count line is the subtree's live entry count). Folder rows never
  open a detail — they are navigation, not entries.
- **Expand/collapse state:** session-only React state, starts fully
  expanded; nothing is written to the vault (desktop parity).
- **Drag-and-drop (Q3=C, no new dependency — audit finding 6):**
  - every entry row (item, group, and a group's member rows) and every
    folder row carries a **drag grip**; long-press the grip lifts the
    row (PanResponder + Animated); the finger's Y against the measured
    row rectangles highlights the hovered target; release resolves
  - item → folder: `updateItem {id, patch: {categoryId}}`
  - item → group: `addItemsToGroup {groupId, itemIds: [id]}` — document
    groups are not drop targets; already-member drops no-op with a toast
  - group → folder: `updateGroup {id, patch: {categoryId}}`
  - folder → folder: `setCategoryParent {id, parentId}` — the store's
    refusal messages (cycle / self / depth > 8 / unknown) toast verbatim
  - any → **the top-level strip**: a "Move to top level" row rendered at
    the list's foot while a drag is live — `categoryId: ""` /
    `parentId: null`
  - invalid pairings (folder → group, group → group, item → item) are
    never drop targets; read-only hides every grip
- **Nested-folder creation (the gap the audit's finding 2 names):**
  the folder long-press action card gains **"New subfolder here"** —
  `createCategory {name, parentId}` through a small inline name sheet;
  the desktop's sidebar parity. The + menu's "New folder" keeps creating
  top-level folders.
- **Toasts:** moves confirm ("Moved "X" to "Y"." / "Added "X" to "Y"."),
  no-ops explain, refusals quote the store's message — the desktop's
  exact strings.
- **Strings:** the new words land in `strings.ts`'s `library.*`
  (tree, move, drop targets, subfolder) following the §8.2 proposed
  keys convention.

## Out of scope

- Drag-to-reorder inside segments (order is derived; the desktop refused
  it for the same reason — a format change D3 blocks).
- Auto-expanding a collapsed folder under a drag hover.
- The Quick sheet (keeps its drill model), the Trash view, Settings, the
  detail screens (member rows stay press-open; their own drag is the
  Phase 4 manage-members work).
- Any vault-format, envelope, search-index, or core change (audit
  finding 1/2: everything exists).
- iOS drag equivalents beyond the same PanResponder path (one code path;
  the owner's device checklist carries both).

## Decisions

1. The tree replaces the chips; a non-empty query collapses to today's
   ranked flat list, clearing it restores the tree (the query is the
   toggle) — desktop decision 1 parity.
2. Segment order mirrors the desktop (subfolders → groups → items) for
   cross-app parity; entries keep today's ranking so rows keep their
   familiar order inside folders.
3. `packages/app/src/core/libraryTree.ts` (node-pure, D36):
   `buildTreeRows(model, collapsed, filter)` + `resolveDrop(model, drag,
   target)` (verb+payload+toast / noop / refuse) + the depth/height
   mirrors — the desktop's `tree.ts` ported over the mobile's
   LibraryModel. Tests beside the source (`libraryTree.test.ts`).
4. Drag via PanResponder + Animated + the onLayout row registry — no new
   dependency (audit finding 6); the drop resolution is the pure
   function, so the rules are testable headlessly.
5. Folder rows: disclosure rows with subtree counts; long-press action
   card gains "New subfolder here" (closes the nested-folder gap
   through the tree — the EditorSheet's newFolder path stays top-level
   only, unchanged).
6. The a11y discipline holds: buttons with labels only (the §81
   whitelist), decorative glyphs `accessibilityElementsHidden`, 44 dp
   targets (D28), tokens only (`lint:tokens`).
7. Version v0.15.0 / versionCode 16 / buildNumber 16 stamped in the
   D52 five places; the roadmap's later phases relabel +1 from here.

## Plan (milestones)

- **M1** — this document set: audit + spec + DECISIONS §118 + the
  roadmap's slice insert + SPEC §3.4/§5.3 amendments + CHANGELOG.
- **M2** — `libraryTree.ts` + `libraryTree.test.ts`: the derivation
  (nesting, segment order, member order, reference contexts, root strip,
  collapsed-set behavior) and the drop resolution (the five verbs, the
  refusals verbatim, the no-ops) — node-pure, pinned against a real
  Service fixture (the §85 suite's own pattern).
- **M3** — the UI: `LibraryHome` swaps the chips + flat FlatList for the
  tree FlatList (folder rows, indented EntryRows, member rows), the drag
  grip + PanResponder engine (`ui/treeDrag.ts` — the row-registry +
  hit-test helpers, node-pure for the hit-test), the top-level strip,
  the folder action card's "New subfolder here" inline sheet, the new
  strings.
- **M4** — gates green (`typecheck`, `test:core`, `lint`,
  `lint:tokens`, `check:contrast`, `check:version --require-tag`), the
  release ritual (tag v0.15.0 → the APK workflow → the device
  checklist rides the Release notes), docs (BUILD_LOG, HANDOFF,
  CHANGELOG, the roadmap's STATUS line).

## Done-criteria

- [x] The empty-query Library renders the tree: nested folders (≤ 8
      levels), groups with members in `itemIds` order, loose +
      uncategorized entries in the segment order; no chips.
- [x] Folders and groups expand/collapse (tap + chevron); state is
      session-only, fully expanded at start.
- [x] A query flattens to today's ranked list exactly; clearing it
      restores the tree.
- [x] All five drag moves work through the existing verbs; refusals
      (document groups, cycles, depth, invalid pairings) toast the exact
      messages; no-ops explain themselves; read-only hides the grips.
- [x] "New subfolder here" creates a nested folder
      (`createCategory` with `parentId`) from a folder's action card.
- [x] `libraryTree.test.ts` green with the suite; typecheck, lint,
      token lint, contrast, the version guard all green.
- [x] v0.15.0 / versionCode 16 stamped in the D52 five places. **Pending
      at this writing:** the tag push, the §78 APK build, the GitHub
      Release and the device checklist riding its notes — verified in
      BUILD_LOG/HANDOFF at session close.
