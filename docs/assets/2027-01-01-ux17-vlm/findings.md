# UX Round 17 — the VLM contact-sheet pass (the close's review arm, §194 M3)

- **Model:** glm-5.3-flash (the window's VLM). **Inputs:** the repo's own rasters and the dev harness's screens (FAKE-only synthetic fixtures; no real secret is near any capture).
- **The method:** one read per sheet pair, the prompt and the raw response kept verbatim below; the reviewer's own reading of the same image follows each; verdicts go to DECISIONS §195. The VLM's verdict-level noise at small render sizes is the recorded boundary (§193): the owner's eye is the closing judge.

## Read 1 — the trimmed rasters (ask 7): BEFORE (pre-trim, the `b8a2185` assets restored for the shot) | AFTER (shipped)

`pair-light.png` + `pair-dark.png` — crops of the REAL harness `?stage=irancontact` sheets (393×4528, both themes) at 3×: every row shows the mark in its LIGHT well and its DARK well, before on the left, after on the right. On the dark well the picture box's white paper is visible, so the fill is readable.

The numeric table first — the SAME measurement the pin uses (`tools/iran-trim.mjs`: `coverageOf(decodePng(...))`; `coverage-before-after.json`):

| raster | BEFORE content (canvas) | AFTER content (canvas) | bytes | pass |
|---|---|---|---|---|
| `bank-keshavarzi` | 94.9%×62.7% (512×512) | 98.0%×64.5% (512×512) | 61,048 → 63,416 | trimmed |
| `bank-sepah` | 69.9%×75.2% (512×512) | 91.4%×97.9% (512×512) | 154,847 → 261,823 | trimmed |
| `bank-tejarat` | 100.0%×100.0% (512×512) | 100.0%×100.0% (512×512) | 270,256 → 270,256 | byte-identical |
| `cafebazaar` | 66.0%×69.1% (512×512) | 94.7%×99.2% (512×512) | 68,087 → 86,486 | trimmed |
| `dolateman` | 95.9%×62.5% (512×512) | 98.8%×64.5% (512×512) | 33,506 → 110,406 | trimmed |
| `mci` | 69.1%×44.7% (512×512) | 98.8%×64.3% (512×512) | 7,652 → 77,106 | trimmed |
| `mobinnet` | 86.3%×86.4% (800×514) | 98.4%×63.5% (512×512) | 32,077 → 16,366 | trimmed |
| `tapsi` † | 100.0%×100.0% (512×512) | 100.0%×100.0% (512×512) | 459,196 → 459,196 | (the orphan — deleted) |

All eight ship 512×512; every trimmed raster carries ≥ 96 % of its longer axis (`TRIM.coverageMin` 0.96 — the pin in `packages/app/src/core/iranPack.test.ts`); mobinnet (800×514 source) is a square canvas now; tejarat is byte-identical to its source (the full-bleed guard). † The tapsi row measured the mis-named orphan file, never a shipped mark — see the resolved find below; the shipped set is the seven others. The BEFORE column reproduces the spec's measured table exactly (mci 69 %×44 %, cafebazaar 66 %×69 %, sepah 69 %×75 %, mobinnet 86 %×86 %, keshavarzi 94 %×62 %, dolateman 95 %×62 %).

**The prompt:**
> You are reading two verification sheets from a mobile app's icon set (Iran-pack raster logos), one LIGHT-theme sheet and one DARK-theme sheet. Each sheet has 8 rows; every row shows the SAME logo twice — BEFORE on the left (the pre-trim asset) and AFTER on the right (the shipped, white-space-trimmed asset) — and each side shows the logo inside a small picture box drawn twice: once on a light (white) well and once on a dark navy well. On the dark well the picture box's white paper is visible as a white square, so you can see how much of the picture box the logo fills. Answer strictly from what you see, per row and per sheet (16 answers), in a compact table: row | does the AFTER logo fill its picture box more than BEFORE (more / same / less) | is the AFTER drawing the SAME logo as BEFORE, undistorted — not stretched, not squashed, no cut-off edges (same / distorted / cropped) | any defect you actually see (blur, colour shift, clipped edge, artefact) or 'none'. Then answer: (a) which rows are pixel-identical before vs after? (b) for the row 'mci', estimate in the AFTER dark-well what fraction of the white square the logo's width spans (rough percent). (c) any row where AFTER looks worse than BEFORE? Be literal and concrete; do not speculate about things you cannot see.

**The raw response:**
```
**Important observation up front:** the sheets appear mislabeled/swapped. Sheet 1 (titled "LIGHT theme") actually shows dark wells; Sheet 2 (titled "DARK theme") shows light wells. I answer per sheet as presented.

**Sheet 1 (labeled LIGHT, actually dark wells):**

| row | AFTER fills more? | same logo / undistorted? | defect |
|---|---|---|---|
| bank-sepah | more | same | none |
| bank-tejarat | same | same | none |
| bank-keshavarzi | more (wider) | same | none |
| mci | more (much wider) | same, undistorted | none |
| cafebazaar | more | same | none |
| tapsi | same | same | none |
| mobinnet | less (AFTER loses the dark Persian wordmark; only green knot visible on dark well) | same, not distorted | wordmark illegible/low-contrast on dark well in both, AFTER no worse in geometry |
| dolateman | slightly more | same | none |

**Sheet 2 (labeled DARK, actually light wells):**

| row | AFTER fills more? | same logo / undistorted? | defect |
|---|---|---|---|
| bank-sepah | more | same | none |
| bank-tejarat | same | same | none |
| bank-keshavarzi | more (wider) | same | none |
| mci | more (much wider) | same, undistorted | none |
| cafebazaar | more | same | none |
| tapsi | same | same | none |
| mobinnet | more (AFTER wordmark renders darker/crisper than BEFORE) | same | BEFORE wordmark faint; AFTER correct |
| dolateman | slightly more | same | none |

**(a) Pixel-identical before vs after:** bank-tejarat (labeled "untouched", 100%×100% → 100%×100%) and tapsi (untouched vector, png orphan). Those are the only rows that look identical.

**(b) mci AFTER, dark-well white square:** the logo's width spans roughly **95–100%** of the white square (consistent with the stated 98.8% width).

**(c) Rows where AFTER looks worse:** none clearly worse. mobinnet's AFTER on the dark-well sheet still shows an illegibly low-contrast wordmark, but the BEFORE has the same problem; geometrically AFTER is not worse. No row shows blur, colour shift, or clipped edges in AFTER.
```

**The reviewer's reading of the same sheets:** the six trimmed rows read MORE filled in both themes, with the same drawing and the same colours — mci goes from a small cyan mark in the middle of its paper to a mark that spans the paper's full width (its height keeps its own 1.55:1 proportion — the letterbox rule); sepah, cafebazaar and keshavarzi enlarge by a third; dolateman and mobinnet slightly (they were already wide). Tejarat and tapsi are pixel-identical. No clipped edge, no stretch. The VLM's two side remarks are label noise (each sheet carries BOTH wells — the "LIGHT/DARK theme" in the title names the page theme, not the well) and the mobinnet wordmark's smallness (the same at 28 px in BEFORE and AFTER).

**Verdict:** identity kept on all eight; the fill goal met on the six trimmed; nothing worse. The tapsi row needs its own line — see "The orphan find" below.

### The orphan find (out of the nine asks) — RESOLVED at the next session (DECISIONS §196)
`tapsi.png` (459,196 bytes; sha256 `66a32763613f9b3…`) at `packages/app/assets/iran-icons/` and `tools/iran-icons/` was **not the Tapsi logo** — the picture was a "2021" globe graphic (an Earth rendering with a red 2021 badge). The mark the app draws for `tapsi` is (and was all along) the VECTOR (`tools/iran-icons/tapsi.svg` — the wordmark; the generated pack entry carries `paths`, no `png`), so the globe was never imported, never bundled and never shown — it sat in the repo under the Tapsi name, and it was what the spec's table and the §194 pin measured as "tapsi 100 %×100 % full-bleed" (the tapsi row of the table above measures that orphan). **The fix (the owner's "leave nothing remaining" instruction, 2027-01-01):** both copies deleted; six more unused source rasters found by the new guard went with it (the round's earlier downloads that the MIT-kit vectors replaced — ab-o-fazilab, gaz, iran-post, tci, tipax + the pre-trim `cafebazaar-color.png`; correct logos, never consumed); the generator gained the ORPHAN guard (refuses a source raster no emitted raster owns and a shipped asset without an owner — proven on strays); the pin re-aimed to tejarat alone + "the orphan class stays gone" (the sources and the assets carry exactly the seven raster marks); the README and the comments re-aimed (the trim line now carries the measured numbers). The regenerated pack is byte-identical. The tejarat + tapsi rows of the pair sheets are unchanged by this — the sheets show the app's marks, and the Tapsi mark was the vector before and after.

## Read 2 — the editor's icon trigger tile (ask 8)

`editor-header.png` — the header of the REAL editor (`?stage=newitem`), bare / emoji picked / Iran mark picked, both themes, at 2×.

**The prompt:**
> You are reviewing a verification sheet of a mobile app's editor header (2 themes x 3 states, each tile shown at 2x). Top row = LIGHT theme, bottom row = DARK theme. Columns: (1) the BARE state — nothing picked yet; (2) after an EMOJI was picked; (3) after an Iran mark (the Bank Mellat logo, بانک ملت) was picked. The intended design: a pressable square picture tile of 56dp drawn inside a bordered 64dp frame with a small round blue pencil badge at its bottom-end corner, and a hint line under it. Answer strictly from what you see: (1) For each of the 6 tiles: what is drawn in the tile (describe the mark), is a blue pencil-in-a-circle badge visible, is a border visible around the tile? (2) In the BARE columns, what does the type glyph look like — is it recognisable as a 'new-entry' type mark or unclear? (3) Do the emoji and the Iran mark appear centred and of similar visual size to each other in their tiles? (4) Any concrete visual defect (clipping, misalignment, badge overlapping the mark, unclear badge)? List them with tile coordinates, or say 'none'. Be literal; do not speculate.

**The raw response:**
```
**1) Per-tile contents**

- **LIGHT / BARE:** A blue key glyph inside a light rounded-square frame with a faint border. Blue pencil-in-circle badge visible at bottom-right. Border: yes (very light).
- **LIGHT / EMOJI:** Yellow smiley face (😄) in the bordered square. Blue pencil badge present, bottom-right. Border: yes.
- **LIGHT / IRAN:** Red Bank Mellat logo (red pinwheel/S-shaped mark with a yellow center circle) in the bordered square. Blue pencil badge present, bottom-right. Border: yes.
- **DARK / BARE:** Same blue key glyph on a dark rounded-square frame with a subtle dark border. Blue pencil badge present. Border: yes (subtle).
- **DARK / EMOJI:** Same yellow smiley on dark square. Blue pencil badge present. Border: yes (subtle).
- **DARK / IRAN:** Same red Mellat mark on dark square. Blue pencil badge present. Border: yes (subtle).

**2) Bare-column type glyph**

Both bare tiles show a blue **key** glyph. It is cleanly drawn but does not read as a "new entry" mark — a key is not an obviously recognizable "new entry" type icon; it could be misread (e.g., password/access). So: clear as a glyph, unclear in meaning.

**3) Emoji vs Iran mark size/centering**

Yes — the smiley and the Mellat mark appear roughly the same visual size and both sit centered in their squares (the Mellat mark maybe a hair smaller, but comparable). Centering is consistent across both themes.

**4) Concrete defects**

- **Badge overlaps the mark:** In all 4 emoji/IRAN tiles and both bare tiles, the pencil badge sits partially over the tile's bottom-right corner area; on the **IRAN tiles (LIGHT col 3, DARK col 3)** the badge slightly overlaps the lower-right lobe of the red mark. Same minor overlap on the **key tiles (col 1, both rows)** — badge touches the key's bow. Literal observation; the overlap is small.
- **Badge clarity:** The badge is small and the pencil glyph inside it is tiny; legible at 2x but borderline.
- No clipping of the tiles or marks; no misalignment of the frames or hint text observed.
- Hint line ("Tap the picture to pick an icon or emoji") is present and aligned under the tile in all 6 tiles.
```

**The reviewer's reading:** the bordered 64 dp frame, the 56 dp tile, the blue pencil badge and the hint line are present in all six; the emoji and the Mellat mark sit centred at one visual size (the xl tier's 28 dp). The bare glyph is the KEY — the app's own single-SECRET type mark (§111.3), correct for the new-item seat; the VLM's "unclear as a new-entry mark" is the design language it does not carry. The badge note is real but inherited: the badge is the pre-existing overlay (`bottom-1 end-1 h-5 w-5` — ask 8's "the pencil badge stays", the badge the 40 dp tile already carried, where it covered proportionally more of the mark); at 56 dp it clips no drawing — it touches the lower-end corner of the Mellat mark and the key's bow. Recorded, not changed (a mark inset or a smaller badge is an owner's-eye call).

**Verdict:** ask 8's acceptance holds visually (tile + border + badge + hint in the three states, both themes).

## The boundaries
- 28 px marks on a 56 dp well: the VLM reads fill and identity reliably at 3×; its verdict-level noise (§193) persists for wordmark legibility at this size.
- These are the WEB twin's renders of the same sources the phone bundles (react-native-web + the same PNGs); the phone's own pixels are the device walk's.
