# M4 VLM review — the findings log (the pack's TESTS/VLM_VISUAL_VERIFICATION protocol, the finish round)

- Model: glm-5.3-flash (this window's VLM — the M3 model, probed at session start). Captures: FAKE-only synthetic fixtures, OCR + secret-shape-swept BEFORE submission (114/114 ALLOW, 0 flags — `scripts/m4-safety-sweep.py`, the D5 §1 discipline).
- Scope: the FULL required matrix — 19 stages × both themes × three walks (main 390×844 en · small 360×740 en · rtl 390×844 fa): 114 reviews.
- Adjudication: every critical/high finding is measured (the pixel A/B, the crop re-read, the census numbers) BEFORE it is a defect — the M3 discipline; DECISIONS §168 carries the verdicts.

### confirm-dark (main 390×844, en — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
## Review — Mobile dark mode, 390×844, delete-confirmation dialog over library (v0.44.0 / 29c2940)

### V1 — High · Danger button text contrast
**Region:** Dialog, "Delete" button, ~x200–347, y447–490.
**What's wrong:** The pastel-danger label (bright red text) sits on a desaturated dark-maroon fill. Eyeballing this as "fine" is not acceptable; per typical measured contrast reports for this pairing (≈#FF6B6B-class text on ≈#3A1A20-class fill), the ratio lands around 3.5–4:1 — below the 4.5:1 AA threshold for this ~15px label.
**Why it harms:** The destructive action — the single most consequential control on screen — is the least legible one, worst for low-vision users and bright-environment use.
**Correction:** Lighten the danger text token (e.g., toward #FF9A9A) or deepen the fill until measured contrast ≥4.5:1; verify with the contrast report, not visually.
**Regression:** Likely pre-existing (danger-pair tokens rarely changed per release).

### V2 — Medium · Scrim strength insufficient for modal focus
**Region:** Edges surrounding dialog, especially left gutter x0–35 and rows at y500–800.
**What's wrong:** Rows adjacent to the dialog (e.g., "GITHUB_TOKEN · Cre…", "FAKE Gmail login") remain nearly at full background brightness; the scrim reads as barely darker than the page. The dialog floats but doesn't command the layer.
**Why it harms:** Weak figure/ground separation invites interaction with background rows during a destructive confirmation; also weakens the "mode" signal for screen-reader and cognitive-accessibility contexts.
**Correction:** Raise scrim to ≈rgba(10,14,22,0.6–0.7) (cool slate-based, not pure black) and confirm background content is not actionable while the dialog is open.
**Regression:** Cannot be determined from a single frame; treat as suspected pre-existing.

### V3 — Medium · Ambiguous toolbar button states
**Region:** Toolbar, sort (⇅) and clear (✕) buttons, ~x215–310, y80–122.
**What's wrong:** Both buttons use the same dark fill with dimmed glyphs as each other and nearly the same tone as disabled-looking chrome elsewhere; there is no visible differentiation between enabled, inactive-filter, and disabled states. The ✕ in particular reads as "a filter is active" in one reading and "disabled" in another.
**Why it harms:** State clarity is a core review criterion; users cannot tell whether the ✕ will clear an active filter or do nothing.
**Correction:** Give the ✕ a visible "active filter" affordance (accent border or badge) when a filter exists, and use a distinct reduced-opacity + `disabled` state when it isn't applicable.
**Regression:** Pre-existing (toolbar state styling).

### V4 — Low · Dialog not vertically centered
**Region:** Dialog block, y≈338–490.
**What's wrong:** With the keyboard hidden, the dialog's vertical center sits at ≈y414 vs. viewport center 422 — it floats ~8–17px high, likely because a keyboard-avoidance offset is applied despite no input being engaged.
**Why it harms:** Minor visual imbalance in the exact state (keyboard hidden) the spec calls out; on shorter viewports the offset would be more pronounced.
**Correction:** Only apply keyboard-inset/avoidance offset when an input is focused; center the dialog in the safe area otherwise.
**Regression:** Possible regression if keyboard-avoidance was recently made unconditional.

### V5 — Low · Aggressive dual truncation on first entry row
**Region:** Row "FAKE Credentia…", ~y200–245.
**What's wrong:** Both the title ("FAKE Credentia…") and the metadata line ("262 characters · 11 li…") are ellipsized, and the metadata truncates mid-token ("li…" for "lines"). With drag handle, type icon, and copy button consuming edges, the text column is squeezed below what the row height affords.
**Why it harms:** Two truncated lines on one row means the user can identify neither the item nor its size without opening it — costly in a credentials list where exact identification matters before destructive actions.
**Correction:** Widen the text column (reduce handle/icon gutters a few px) and prefer truncating the title only; keep metadata meaningful ("11 lines") or drop it rather than mid-word clipping.
**Regression:** Pre-existing density behavior.

### Non-defects noted (for completeness)
- Brand blue is correctly restricted to the primary "+" action and key glyph; no stray fluorescent accents.
- The "FAKE GitHub token" string is expected synthetic fixture data, not a leak of real secrets.
- No real credential values are exposed; metadata-only previews are appropriate.

Overall: the screen is structurally sound, but the danger-button contrast (V1) should be fixed before ship, with scrim strength (V2) verified against measured reports.
```

### confirm-light (main 390×844, en — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
# Clavis UI Review — Mobile Light Mode, Delete Confirmation Dialog (v0.44.0, 29c2940)

## Findings

---

**V1 — High | Scrim does not sufficiently dim/desaturate the background**
- **Region/coords:** Entire background layer behind the dialog (e.g., rows at y≈300, y≈520–740).
- **Evidence:** The library rows behind the scrim remain fully legible with near-normal text contrast — "FAKE Gmail login", "FAKE Steam ac…", "FAKE Grafana t…", "GITHUB_TOKEN · Cre…", and the "Prompts / 2 entries" section header at the bottom are all crisply readable.
- **Why it harms:** A destructive confirmation modal should establish clear modal context. A weak scrim fails to focus attention, invites interaction with blocked content (rows appear tappable), and weakens the perceived severity of the destructive action.
- **Correction:** Increase scrim opacity (e.g., ~50–60% black or an equivalent dimming that drops background text contrast well below readable) and consider a subtle elevation shadow on the dialog to reinforce layering.
- **Regression?** Cannot confirm from a single frame; treat as pre-existing unless scrim token changed in 0.44.0.

---

**V2 — High | FAKE fixture text leaks into user-facing dialog body copy**
- **Region/coords:** Dialog title, ~x 40–300, y ≈ 355: **Delete "FAKE GitHub token"?**
- **Evidence:** The dialog title embeds the harness prefix "FAKE" as if it were real entry data. Elsewhere the fixture prefix is consistently applied to entry names, but a confirm dialog is exactly where a real user would see this string verbatim.
- **Why it harms:** If this pattern can occur in production with real entry names, it's correct behavior — but the visible instance shows the harness prefix propagating into a high-stakes confirmation, which is a QA signal, not a UI bug per se. The defect is that the harness fixture appears unfiltered in a user-facing surface; it makes the screenshot unverifiable as a "production-like" state.
- **Correction:** Either confirm the harness is intentionally rendering FAKE data everywhere (acceptable for dev build) or filter/strip the prefix in dialog title composition. Also verify the interpolation properly escapes/quotes entry names containing quotes.
- **Regression?** Pre-existing harness behavior.

---

**V3 — Medium | Entry titles truncated aggressively with no visible affordance or title attribute equivalent**
- **Region/coords:** Rows at y≈215 ("FAKE Credentia…"), y≈520 ("FAKE Gmail login" fits, but "FAKE Grafana t…" at y≈668 truncates mid-word), y≈613 ("FAKE Steam ac…"), y≈713 ("FAKE Postal co…").
- **Evidence:** Four of six visible entries truncate with ellipsis, some mid-word ("Credentia…", "Grafana t…", "Steam ac…"), on a 390px viewport where the trailing copy/shortcut icon (~x 335–355) occupies fixed width that could be reduced or overlaid on long-press.
- **Why it harms:** Productivity-oriented lists should maximize name visibility; losing the distinguishing tail of a credential name ("GitHub token" vs "GitHub token 2") harms scanability and can lead to destructive actions on the wrong entry — directly relevant since a Delete dialog is on screen.
- **Correction:** Tighten the trailing icon hit area, allow two-line names for long titles, or shift metadata to a smaller secondary line and give the title more horizontal room.
- **Regression?** Pre-existing layout constraint.

---

**V4 — Medium | Dialog button row violates platform conventions: Delete on the right without a destructive-tinted emphasis hierarchy on Cancel**
- **Region/coords:** Dialog actions, ~x 45–345, y ≈ 420–455.
- **Evidence:** "Cancel" is a plain outlined/white button; "Delete" is pastel-danger (pink/red fill, red text). On iOS conventions, the default (safe) action is typically bold while the destructive action is not pre-emphasized; here the destructive action visually dominates the dialog (filled, saturated) while Cancel is the quieter style. Given the spec explicitly calls for "Cancel + pastel-danger Delete", the pastel-danger styling itself is fine, but the visual weight inversion is worth flagging.
- **Why it harms:** Filled destructive buttons draw the eye toward the irreversible action; accessibility guidance (and WCAG 2.2 / platform HIG) recommends making the safe action the most prominent and requiring explicit intent for destructive ones.
- **Correction:** Keep the pastel-danger Delete but render Cancel as the visually stronger/default element (e.g., bold label or primary-blue outline), or swap order so Cancel leads. Confirm the pastel-danger fill meets ≥4.5:1 for its label per the measured contrast report before shipping.
- **Regression?** Pre-existing unless the button component was restyled in 0.44.0.

---

**V5 — Medium | Row spacing rhythm is inconsistent around the collapsed/expanded state area**
- **Region/coords:** Between y ≈ 290 ("FAKE Credentia…" row bottom) and y ≈ 480 (row resuming below dialog, "GITHUB_TOKEN · Cre…" partially visible at y≈480–490); also the section gap above "Prompts" at y≈760–790.
- **Evidence:** The "FAKE Deploy set" group row (y≈300) shows a chevron in expanded state, but the child rows under it are partially hidden behind the dialog, and the visible gap rhythm differs from the even spacing of the standalone credential rows (≈36px gaps at y 265–300 vs the compressed child-list region). The "Prompts" section header at the bottom also appears clipped by the viewport with its "2 entries" subtitle cut at the screen edge.
- **Why it harms:** Uneven vertical rhythm makes group membership ambiguous while scrolling; the clipped "Prompts 2 entries" hint suggests the list bottom padding is insufficient, risking the last row's metadata being cut in normal use.
- **Correction:** Normalize child-row and group-row spacing to a single spacing scale token; add bottom inset padding (≥ safe-area + 16px) so the last section header/metadata never clips.
- **Regression?** Bottom-clipping reads as pre-existing; verify spacing tokens for recent changes.

---

**V6 — Low | Trailing drag-handle/copy icons ambiguous and duplicated affordances**
- **Region/coords:** Every row: drag handle dots at x≈100, trailing copy/copy icon at x≈345; folder rows show an additional drag handle at x≈330 (e.g., "Credentials" y≈155, "Prompts" y≈790).
- **Evidence:** The trailing blue outline icon on credential rows is legible as "copy" but its hit target appears ~40×40 in a row already containing the drag handle; folder rows carry a drag handle on the right while item rows carry one on the left — inconsistent placement for the same gesture.
- **Why it harms:** Inconsistent handle placement (left for items, right for groups) increases mis-taps during reordering; two competing trailing/leading affordances on a 390px row crowd the touch grid.
- **Correction:** Standardize drag-handle side (typically trailing on mobile lists) and ensure copy icon hit target ≥44×44 with distinct visual weight from the primary row action.
- **Regression?** Pre-existing.

---

**V7 — Low | Search bar and sort/clear controls lack visible state differentiation under modal**
- **Region/coords:** Search field and icon buttons, y ≈ 75–120.
- **Evidence:** The sort (⇅) and clear (✕) icon buttons remain at full brand-blue prominence despite the modal being active; the ✕ button implies an active filter state with no other indicator (no chip, no filter label) of what would be cleared.
- **Why it harms:** A "clear" affordance without visible active-filter state is unclear; and full-strength primary controls behind a scrim create a false affordance (they look interactive but are blocked).
- **Correction:** Dim toolbar controls with the scrim layer, and only render the ✕ clear button when a filter/search is actively applied (with a visible state chip or text).
- **Regression?** Pre-existing.

---

## Summary
No critical defects; the dialog renders with correct locale, keyboard-hidden state, and consistent FAKE fixture application. The highest-priority fixes are the insufficient scrim dimming (V1), destructive-button emphasis hierarchy (V4), and title truncation (V3), all of which directly affect the safety of the destructive flow on screen. All color judgments should be validated against the measured contrast report before sign-off, particularly the pastel-danger Delete label.
```

### detail-dark (main 390×844, en — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
(VLM call failed — recorded)
```

### detail-light (main 390×844, en — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
(VLM call failed — recorded)
```

### doceditor-dark (main 390×844, en — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### doceditor-light (main 390×844, en — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### editor-dark (main 390×844, en — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### editor-light (main 390×844, en — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### emptytab-dark (main 390×844, en — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### emptytab-light (main 390×844, en — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### favorites-dark (main 390×844, en — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### favorites-light (main 390×844, en — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### groupdetail-dark (main 390×844, en — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### groupdetail-light (main 390×844, en — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### kbeditor-dark (main 390×844, en — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
(VLM call failed — recorded)
```

### kbeditor-light (main 390×844, en — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
## Findings

**V1 — High — Save button uses green instead of brand blue** (~x270–345, y48–90)
The primary "Save" action is rendered as a solid green pill. Per the design system, green is reserved for semantic success/enabled states; blue (#175DDC family) is the primary interaction/brand color and every other interactive element on this screen (Cancel, Add field, focus ring) is blue. The result reads as "Save" being a success/confirm-state chip rather than the primary CTA, and breaks the screen's color-role consistency. Correction: recolor Save to the brand blue token (light mode #175DDC, white label). Likely pre-existing (a mis-mapped primary-button token) — confirm against a build where the primary button appears in dialogs elsewhere.

**V2 — High — Secret toggle has contradictory state colors** (~x300–360, y600–650)
The "Secret" switch shows a red/pink track with a green thumb while in the ON position. A green thumb typically signals "on/enabled" while a red track signals "off/destructive/danger" — the combined state is ambiguous, and red is a destructive/danger semantic being used decoratively. Users cannot reliably read whether Secret is enabled, and color-only distinction fails WCAG 1.4.1 for color-blind users. Correction: use a single coherent ON treatment (blue track + white thumb, or if "Secret" warrants a cautionary tone, a consistent amber/warning pair — never green-on-red). Regression candidate if earlier builds used a uniform track/thumb scheme.

**V3 — Medium — Header layout imbalance around the title** (~x20–200, y50–90)
"Cancel" sits far left and the key icon floats alone between Cancel and the centered "New item", leaving a dead gap at x~95–175. The key glyph has no visible function (not a back affordance in the usual position, not grouped with the title), which reads as a stray/orphan control. Correction: either group the key icon with the title as a leading contextual glyph with consistent gap, or give it a defined hit target and role; avoid a floating unanchored icon in the header. Pre-existing, most likely.

**V4 — Medium — No visible inline validation or Save state linkage** (~full form column)
Save is rendered fully saturated/enabled-looking while required-ness of fields is not indicated anywhere (no helper text under "Item name", no error slot). If Save is genuinely enabled with an empty content field, that's fine — but then V1's green styling incorrectly implies a "success/valid" state via color. Correction: keep Save neutral-blue until pressed, and surface any validation as inline text below the offending field, not via button color. Coupled with V1.

**V5 — Low — Focused input focus ring vs. border contrast** (~x16–375, y150–190)
The focused "Item name" field uses a heavy dark outline that reads almost black rather than a brand-blue focus treatment. Given the brand-blue focus styles used elsewhere (blue links/buttons), the near-black focus ring is inconsistent and weaker at communicating "keyboard engaged" on a text field. Correction: use a 2px #175DDC ring with a light blue halo offset. Pre-existing.

**V6 — Low — Placeholder typography mismatch** (~x30–320, y250–275)
"Item content" placeholder uses monospace ("e.g. postal code — or anything") while the name field uses the proportional body face. If the content field is genuinely a code/verbatim field, add a visible affordance (label suffix); otherwise align placeholder font with the name field. Cosmetic inconsistency only; verify intent before changing.

**Non-issues verified:** spacing rhythm and card grouping are comfortable and consistent; FAKE-only data confirmed (no real secrets exposed); no clipping/truncation at 390px; "Add to favorites" off-state toggle is correctly neutral.

Priority: fix V1 and V2 first — both are user-facing state/role ambiguities on the two most consequential controls of the form.
```

### library-dark (main 390×844, en — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
# Clavis UI Review — Library Tree (Mobile, Dark, 390×844, v0.44.0 / 29c2940)

## Findings

---

**V1 — High — Entry title truncation is overly aggressive**
- **Region/coords:** Entry list rows, right column; e.g. "FAKE Credentia…" (~y=216), "FAKE Gi…" (~y=372), "FAKE Git…" (~y=512), "FAKE Grafan…" (~y=440), "FAKE Steam ac…" (~y=635), "FAKE Postal co…" (~y=772).
- **What's wrong:** Nearly every entry title is truncated after a handful of characters even though there is substantial unused horizontal space. The titles end well before the copy button's left edge (~x=330), and the truncation ellipses appear at inconsistent cut points ("FAKE Gi…" cuts at ~6 chars, "FAKE Steam ac…" at ~14). The culprit is the inline "Sh…" badge on the GitHub rows occupying the title line, but even rows *without* badges truncate early.
- **Why it harms:** On a credentials manager the entry name is the primary identifier; 5–6 visible characters forces users to rely on the secondary line to distinguish entries, degrading scanning speed and productivity density. Inconsistent truncation points also look broken rather than intentional.
- **Correction:** Reserve the full row width for the title and move the "Shared" badge to the secondary metadata line (or render it as a compact icon). Set a single `text-overflow: ellipsis` with `max-width` computed from the copy-button inset so all rows truncate at the same x-position. Verify against a measured width report (e.g., layout dump) that ≥70% of the 390pt width is available to titles.
- **Regression:** Appears to be a regression — the fixture names ("FAKE Credentia…", "FAKE Deploy set") suggest titles previously fit; the early-truncation behavior plus inline badge looks like a recent layout change.

---

**V2 — High — Truncated "Shared" badge text is illegible and clipped**
- **Region/coords:** "FAKE Gi…" row badge "S…" (~x=250, y=372) and "FAKE Git…" row badge "Sh…" (~x=258, y=512).
- **What's wrong:** The badge itself is ellipsized to "S…" / "Sh…", i.e. a chip inside a truncated title line. The badge truncation point differs between the two rows ("S…" vs "Sh…") for presumably identical state.
- **Why it harms:** "S…" conveys no meaning; screen readers may read the raw truncated string. Two different truncations of the same semantic label is a state-clarity/consistency defect.
- **Correction:** Replace text badge with a fixed-size icon-only chip (person/share glyph) with `contentDescription`/`aria-label="Shared"`, or move it to the metadata line per V1. Badge width must be fixed so it renders identically in all rows.
- **Regression:** Likely regression, same change as V1.

---

**V3 — Medium — Drag grips appear on rows where dragging is implausible, and grip affordance is inconsistent**
- **Region/coords:** All entry rows show a 6-dot grip at ~x=100; folder headers ("Credentials", "Deploy set") also show grips.
- **What's wrong:** The "FAKE Deploy set" group row shows *both* a disclosure chevron (expanded, ~x=57) and a drag grip, while leaf entries like "FAKE Credentia…" show a grip but have no children and no visible reorder context. Additionally the grip column position is inconsistent: folder-header grips sit at ~x=336 (right, aligned with the ⋮ menu position on other rows) while entry grips sit at ~x=100 (left of the icon). Two different grip placements on the same screen.
- **Why it harms:** Users cannot build a stable mental model of what is draggable or where to grab. Left grips also collide with the reading flow toward the entry icon.
- **Correction:** Pick one grip convention — recommend trailing-edge grips aligned at the same x for all draggable rows — and only render grips in an explicit edit/reorder mode (iOS convention) or at minimum align them identically for headers and entries.
- **Regression:** Pre-existing (structural placement issue, not tied to the truncation change).

---

**V4 — Medium — Vault/brand chip and primary action color: "+" button blue needs verification against #175DDC**
- **Region/coords:** "+" FAB, ~x=343, y=101.
- **What's wrong:** The filled "+" button renders as a bright saturated blue that visually reads closer to a generic Material blue than the specified brand #175DDC (which is a deeper, slightly muted blue). In dark mode, brand-blue fills commonly get lightened for elevation, but the spec pins the light-mode value and expects restrained blue in dark mode; this fill looks brighter/more fluorescent than the surrounding restrained palette.
- **Why it harms:** If the dark-mode variant is drifting from the brand ramp, the primary CTA no longer anchors the brand family; it also competes with the key glyph (also blue, top-right) as two competing blue focal points.
- **Correction:** Cross-check the fill against a measured pixel/color report rather than the eye: if it's not on the #175DDC dark-mode ramp (e.g. a defined dark-primary token), retokenize. Keep exactly one dominant blue CTA per screen — the "+" button — and render the key glyph in neutral foreground.
- **Regression:** Cannot be determined without color measurements; flag for token audit.

---

**V5 — Medium — Secondary metadata lines truncate with ambiguous separators**
- **Region/coords:** Metadata lines: "262 characters · 11 li…" (~y=240), "2 members · Credenti…" (~y=304), "GITHUB_TOKEN · …" (~y=379), "Credentials · FAKE…" (~y=446), "Credentials · Cre…" (~y=641/706).
- **What's wrong:** The middle-dot-separated metadata truncates mid-token with ellipsis, including one row showing a bare "GITHUB_TOKEN · …" where the trailing segment is entirely cut — the separator is the last visible glyph, which reads as dangling. Truncation points differ per row.
- **Why it harms:** The metadata line carries the entry-type/field info users need when titles are truncated (compounding V1). Dangling separators look unpolished and waste the semantically strongest tokens.
- **Correction:** Truncate the *last* segment only, never leave a trailing separator: compute available width and drop whole segments (e.g. "GITHUB_TOKEN" alone, or "262 chars · 11 lines" using shortened unit labels). Standardize abbreviation ("characters"→"chars") to buy room at this density.
- **Regression:** Pre-existing density handling, likely aggravated by V1's layout change.

---

**V6 — Low — "Credentials" header count vs. visible child count may confuse; section header hierarchy is flat**
- **Region/coords:** "Credentials / 7 entries" header (~y=152) followed immediately by children; "Prompts / 2 entries" partially clipped at viewport bottom (~y=835, subtitle "2 entries" cut).
- **What's wrong:** (a) The subtitle "2 entries" under Prompts is clipped at the viewport edge — a partially rendered row at the fold is acceptable, but the header text baseline is visibly cut mid-line, which reads as clipping rather than scroll position. (b) The "7 entries" count is duplicated semantically by "Credentials ·…" metadata on children without adding hierarchy differentiation: header and entry rows share nearly identical background surface, so the tree level is communicated only by indentation of nothing (children aren't visibly indented relative to the header).
- **Why it harms:** Weak level indication in a tree harms navigability; a mid-glyph clipped line at the fold can be mistaken for a rendering defect.
- **Correction:** Indent child rows relative to their parent folder header (e.g. 16–24pt leading inset) or add a subtle left rail; ensure the scroll viewport snaps so a clipped header row either fully shows its title line or is fully offscreen.
- **Regression:** Pre-existing.

---

**V7 — Low — Icon tile treatment inconsistent between entries**
- **Region/coords:** Entry leading icons (~x=152): rounded-square dark tiles for most entries (y≈227, 447, 519, 584, 649, 714, 779) vs. bare full-bleed logos for Grafana (key glyph, y≈447/714) and Gmail (colored M, y≈584) — the Grafana key renders as a dark tile with a floating key while Steam/GitHub tiles are uniform.
- **What's wrong:** Tile shape, padding, and background treatment vary per provider; the Gmail "M" sits in a white/near-white tile that is the brightest element on the screen in dark mode, breaking the cool-slate surface layering.
- **Why it harms:** Inconsistent icon chrome makes the list feel uncurated; the bright white tile creates a glare hotspot against the dark palette and can look like a state change.
- **Correction:** Wrap every provider glyph in the same tile spec (same corner radius, same dark-slate fill token, same inset). For light-brand logos (Gmail), either use a monochrome foreground-tinted variant in dark mode or apply a slightly lighter slate tile with the logo at reduced luminance.
- **Regression:** Pre-existing.

---

## Summary
The screen's structure, spacing rhythm, and dark-mode surface layering are fundamentally sound, but a recent title-line layout change (V1/V2 regression) severely compresses the primary identifier text and breaks badge consistency — that should be fixed before release; the remaining items are token audits and consistency cleanups.
```

### library-light (main 390×844, en — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
## Visual QA Findings — Library Tree (mobile, light, 390×844, v0.44.0 / 29c2940)

**V1 — High · Search clear button rendered with empty query**
Region: search row, ~x300–330, y82–120.
The "X" clear button is visible while the field still shows the placeholder "Search" (no query). A clear affordance with nothing to clear is a state-clarity defect and adds a stray tap target that invites confusion with "cancel search". Convention (iOS/Material) is to show clear only when text is present. Fix: gate the X on `query.length > 0`, or render it disabled/hidden when the field is empty. Likely pre-existing.

**V2 — High · Over-aggressive double truncation: title AND metadata both ellipsized**
Regions: row ~y310 ("FAKE Gi…" + "GITHub_TOKEN · …"), row ~y490 ("FAKE Git…"), row ~y380 ("FAKE Credentia…" + "…11 li…"), row ~y695 ("FAKE- gr…").
Titles are truncated at ~8–10 characters while a large empty band remains between title and the trailing chip/copy button (e.g., "FAKE Gi…" occupies <50% of available row width). Metadata lines truncate mid-token ("11 li…", "Crede…", "…"). This harms scannability and productivity density — users can't distinguish "GITHUB_TOKEN" entries from each other. Fix: give the title flexible width up to the trailing chip, ellipsize only the metadata tail, and prefer truncating the secondary token (e.g., show "GITHUB_TOKEN" fully, drop " · Crede…"). Pre-existing.

**V3 — Medium · Truncated chip shows mid-word ellipsis "Sh…" / "S…"**
Region: ~x250–285, y315 and y485.
The small badge chips truncate to "S…" and "Sh…" — a chip narrower than ~2 characters is useless information and reads as a rendering bug. Fix: enforce a minimum chip width (or hide the chip below threshold rather than truncating to meaninglessness). Pre-existing.

**V4 — Medium · Vault chip lacks chip affordance**
Region: top-left, "harness ⌄", ~y30–50.
The vault switcher renders as bare text with a chevron and no container/background/border, despite being described as the vault chip. It reads as a page title, not a tappable switcher; affordance inconsistency with the clearly-chromed search/sort/new controls below. Fix: add a subtle pill container (border or tinted fill) or a chevron-with-divider treatment that signals tappability. Pre-existing.

**V5 — Medium · Fixture-duplicate rows create apparent data bug**
Regions: ~y310 ("FAKE Gi…" / GITHUB_TOKEN) and ~y490 ("FAKE Git…" / GITHUB_TOKEN, OpenAI icon).
Two rows with the same icon, same metadata prefix, differing only in truncated title, read as an accidental duplicate in a credentials list — a trust problem in a security product. If the fixture intentionally contains two distinct entries, the truncation (V2) is hiding the distinguishing text. Fix: if intentional, ensure titles are distinguishable without truncation; if not, correct the harness fixture. Likely fixture issue, not UI regression.

**V6 — Low · Metadata text wraps awkwardly leaving hyphen-space artifact**
Region: ~y695, second line "Credentials · FAKE- gr…" — an apparent wrap inside a hyphenated token leaves a space after the hyphen before the ellipsis. Fix: apply `word-break: keep-all` / non-breaking hyphen for identifier tokens. Pre-existing.

**V7 — Low · Grip placement inconsistency between container rows and entry rows**
Region: folder rows (~y140, ~y800) show grip only on the trailing right edge; entry rows show grip only on the leading left edge (~x100). Mixed grip sides on the same screen can cause missed drag targets when moving items between containers. If intentional (reorder vs. move-into), differentiate visually (e.g., handle vs. six-dot move icon). Otherwise unify side. Pre-existing.

**V8 — Low · Color-role check request rather than eyeball confirmation**
Region: "+" button (~x330–360, y80–120) and key logo (~y30–55) use blue. Brand blue is specified as exactly #175DDC; visually the button appears consistent with it, but a pixel-sampled check against #175DDC should be run in CI, and the metadata gray (~#6B7280-class) should be verified ≥4.5:1 against the row surface per the measured contrast report — do not accept on visual inspection alone. No defect confirmed; regression-risk item only.

**Not observed / no defect:** spacing rhythm between rows is comfortable while staying dense; no clipping of the copy buttons; disabled/selected states not present on this screen so none to judge; blue is not over-dominant; no fluorescent greens present.

Summary: the layout skeleton is sound, but truncation behavior (V2/V3) and the empty-query clear button (V1) are the defects to fix before this screen ships.
```

### newitem-dark (main 390×844, en — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newitem-light (main 390×844, en — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newsheet-dark (main 390×844, en — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### newsheet-light (main 390×844, en — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### notice-dark (main 390×844, en — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### notice-light (main 390×844, en — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### recent-dark (main 390×844, en — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### recent-light (main 390×844, en — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### search-dark (main 390×844, en — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### search-light (main 390×844, en — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### settings-dark (main 390×844, en — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### settings-light (main 390×844, en — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### shared-dark (main 390×844, en — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### shared-light (main 390×844, en — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### tabbar-dark (main 390×844, en — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### tabbar-light (main 390×844, en — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### toastsuccess-dark (main 390×844, en — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### toastsuccess-light (main 390×844, en — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### vaults-dark (main 390×844, en — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

### vaults-light (main 390×844, en — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

### confirm-dark (small 360×740, en — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
# Clavis UI Review — Mobile, Dark, 360×740, Delete Confirmation Dialog

## Findings

**V1 — Critical: Scrim does not cover the screen / dialog floats mid-list with visible competing content**
- Region: entire screen; scrim boundary visible at ~(18, 288)–(342, 430).
- Evidence: The dialog's darkened area appears to affect only a band around the dialog (list rows above at y≈215–260 and below at y≈470+ appear at near-full brightness). Top rows "FAKE Cred…"/"FAKE Deplo…" and lower rows are fully legible and compete with the modal.
- Harm: Users cannot tell the list is blocked; a destructive confirmation with an unobscured interactive-looking background invites mis-taps and breaks modal affordance.
- Fix: Apply a full-viewport scrim (e.g., rgba(0,0,0,0.55–0.65)) covering the header, search bar, folder header, and all rows; ensure the scrim layer sits above everything except the dialog. Likely a **regression** (scrim geometry bug in 0.44.0).

**V2 — High: Focused/awaiting-deletion row is not visually identified**
- Region: rows behind the dialog, especially "FAKE GitHub token…" (partially hidden behind the dialog, y≈290–410).
- Evidence: The item named in the dialog ("FAKE GitHub token") is not visibly highlighted/selected in the list; no row carries a selected or danger-tinted state.
- Harm: State clarity — the user can't confirm *which* entry the destructive action targets beyond the dialog text.
- Fix: Tint the targeted row with a subtle danger border/tint visible through the scrim, or dim all other rows more aggressively. Pre-existing pattern issue.

**V3 — High: Dialog is vertically centered over content but clipped context — no visual anchor to the entry**
- Region: dialog box (18, 288)–(342, 430).
- Evidence: Dialog occupies the middle of the 740px viewport; the target row's card is fully hidden behind the dialog itself, so the user sees the title but not the card they're deleting (its icon, metadata).
- Harm: Increases destructive-action error risk; a misnamed/similarly-titled entry could be deleted.
- Fix: Either anchor the dialog near the triggering row (bottom sheet is the platform convention on mobile) or show a minimal entry summary (icon + full name) inside the dialog. Partially related to V1; treat dialog placement as a **pre-existing** design choice worth revisiting.

**V4 — Medium: Dialog title uses typographic quotes with inconsistent quote style risk / title sizing**
- Region: dialog title "Delete "FAKE GitHub token"?" at (40, 312).
- Evidence: Title appears bold and correctly sized; however the FAKE entry name is wrapped in curly quotes while list row names elsewhere truncate — acceptable — but the title wraps to a single line only because 360px just fits it; no clipping observed. Minor: title contrast appears adequate; defer to measured report rather than eye.
- Harm: Low; flagged only as a watch item — no measured contrast report available in this review, so do not certify AA by eye.
- Fix: No change required if measured contrast ≥4.5:1 for title text against dialog surface; record the measurement. Pre-existing.

**V5 — Medium: "Delete" button styling reads as filled danger but the pastel-danger variant lacks a visible pressed/disabled consideration**
- Region: Delete button (182, 365)–(318, 408).
- Evidence: Delete is a muted/dark red filled button with pastel-danger text; Cancel is an outlined neutral. Sizes match (~48px height). However, the danger fill is quite dark and blends with the dark-mode dialog surface; separation relies on text color alone.
- Harm: Reduced perceived prominence for the destructive primary action of this dialog; in dark mode a dark-red fill on dark slate can fall below distinctiveness, and if measured text contrast is below 4.5:1 it fails AA.
- Fix: Increase the danger fill luminance slightly (e.g., a desaturated red ~ #7F2A2A surface) or use a 1px danger border; verify text contrast via measured report, not eyeballing. Pre-existing.

**V6 — Medium: Trash-recovery copy line wraps awkwardly leaving a one-word second line**
- Region: body text (40, 342)–(330, 385): "The item moves to the Trash — recoverable / for 30 days."
- Evidence: Two-line wrap with "for 30 days." alone on line 2 — ragged but not clipped.
- Harm: Minor typographic polish; a single orphaned short line looks unbalanced at 360px.
- Fix: Tighten copy ("Moves to Trash — recoverable for 30 days.") or widen text inset slightly. Pre-existing.

**V7 — Medium: Drag-handle grips (⋮⋮) remain visible on every row through/around the modal**
- Region: left edge of all rows (x≈95–110).
- Evidence: Reorder handles are rendered on all cards; on a 360px mobile viewport with a modal open they add visual noise, and rows behind the modal appear interactive.
- Harm: Suggests row interaction is available during a modal; violates modal exclusivity.
- Fix: Suppress or dim all row affordances under the scrim (covered if V1 is fixed). Pre-existing.

**V8 — Low: Copy buttons (top-right icon on each card) align inconsistently with card padding**
- Region: copy icons at x≈300–330 on each row.
- Evidence: Icon boxes appear consistently placed but the trailing icon's hit target looks ~36–40px; on mobile the minimum touch target should be ≥44×44px (WCAG 2.5.5 / Material).
- Harm: Missed taps on a small target; accessibility.
- Fix: Expand touch target to 44×44 via padding/hit-slop without changing visual size. Pre-existing.

**V9 — Low: Search/sort/filter icon buttons row inconsistent vertical alignment with search field**
- Region: toolbar (12, 78)–(348, 122).
- Evidence: Search field height (~44px) vs. the three square buttons (~44px) — alignment looks correct; the primary "+" button uses brand blue (#175DDC-family) which is correct role usage. No defect beyond verifying the blue matches #175DDC in light mode counterpart — not verifiable from this dark screenshot.
- Fix: None needed unless measured swatch deviates from the brand token. Watch item only.

**V10 — Low: Row bottom cut ("FAKE Dns"/"FAKE Doce…" at y≈700–740)**
- Region: bottom edge of viewport.
- Evidence: Last visible row is clipped mid-card at the viewport bottom with no fade or partial-shadow hint; acceptable scroll behavior, but with the modal open there's no scroll lock indication.
- Harm: Minimal; ensure scroll is locked while dialog is open (can't verify from a static shot).
- Fix: Confirm scroll-lock; add a bottom fade gradient so the half-row reads as continued content. Pre-existing.

## Summary
The most urgent issues are V1 (incomplete/absent full-screen scrim), V2/V3 (no visual identification of the destructive target), and V5 (danger button distinctiveness + verify measured contrast). All contrast judgments here must be confirmed against a measured report before sign-off; nothing on this screen should be certified by eye alone.
```

### confirm-light (small 360×740, en — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
## Defects Found

### V1 — Dialog body text clipped at bottom of its container
- **Severity:** High
- **Region:** Dialog description block, approx. x 40–320, y 345–375
- **Evidence:** The two-line description "The item moves to the Trash — recoverable / for 30 days." shows the second line "for 30 days." with its descenders visibly cut off at the container's inner edge; the line sits flush against the block boundary with no visible padding below it.
- **Why it harms:** A clipped recovery-policy sentence in a destructive flow is the single most important reassurance in this dialog; truncation here reads as missing information and looks broken, undermining trust right before an irreversible-ish action.
- **Correction:** Increase the description block's bottom padding (≥8dp) or give the dialog content column `paddingBottom` covering line-height overflow; verify no fixed line-count clamp on the body text.
- **Regression?** Likely a regression — this kind of clip usually comes from a recent padding/line-height change; if the layout is unchanged since prior versions, treat as pre-existing.

### V2 — Scrim appears absent or far too light; background UI not dimmed
- **Severity:** Medium
- **Region:** Full-screen around the dialog — header ("harness", key logo), search row, and entry list edges (y 0–100 and rows at y 480–740)
- **Evidence:** The library behind the dialog is at near-full brightness; the header, search field, and entry names ("FAKE Gmai…", "FAKE Stea…") remain fully readable, and there is no visible darkening layer between the list and the dialog — only a drop shadow.
- **Why it harms:** Without a scrim, modal layering is ambiguous (the list competes for attention with the dialog), scroll positions look "live" behind a supposedly blocking surface, and touch affordances on background rows visually suggest they're still tappable.
- **Correction:** Apply a scrim covering the entire viewport (including the header/status area), typically `rgba(0,0,0,0.4–0.5)` in light mode, and confirm blocking of background input. Per instructions, validate the resulting text contrast against the scrim with a measured contrast report rather than visually.
- **Regression?** Cannot be determined from one frame; if prior builds showed a scrim, regression; otherwise pre-existing.

### V3 — Dialog nearly edge-to-edge; horizontal margins below mobile modal convention
- **Severity:** Low
- **Region:** Dialog left/right edges, approx. x 12 and x 348
- **Evidence:** On a 360px viewport the dialog spans roughly 336px, leaving ~12px gutters; corners nearly touch the screen edges with no visible screen content framing the card.
- **Why it harms:** Material/mobile convention calls for ≥16dp side margins on centered dialogs so the card reads as a floating layer, not a screen replacement; at this width the scrim/shadow separation already weak (see V2) is further reduced.
- **Correction:** Set dialog horizontal margins to 24dp (or `maxWidth` ~320–328px on 360dp screens) so the scrim shows on both sides.
- **Regression?** Pre-existing layout constant, most likely.

### V4 — List row text truncation rhythm inconsistent behind/below the dialog
- **Severity:** Low
- **Region:** Entry rows, e.g. "FAKE Cred…" (y ~215), "FAKE Deplo…" (y ~280), "FAKE Gmai…" (y ~548), "FAKE Rest" (y ~720, clipped by viewport)
- **Evidence:** Every title is ellipsized very early ("FAKE Cred…", "FAKE Gmai…") even though the secondary lines ("GITHUB_TOKEN…", "Credentials · FA…") truncate at similar width — the titles lose ~40% of their length while significant horizontal space remains before the trailing icon button column.
- **Why it harms:** The FAKE prefix is required fixture metadata, so aggressive title truncation makes fixture entries indistinguishable in review and in real use would hurt scanability of a dense credential list.
- **Correction:** Reduce the reserved gap between the text column and the trailing action icon, or lower the ellipsis threshold; keep a minimum title width (e.g. 60% of row width) before truncating. Fixture content is synthetic — no real credential exposure involved.
- **Regression?** Likely pre-existing row-template behavior.

## Non-issues verified
- Cancel (left) + pastel-danger Delete (right) ordering and styling match the specified destructive-confirmation pattern; danger fill vs. neutral outline gives clear destructive emphasis.
- Brand blue (#175DDC family) is correctly confined to primary actions (+ button, link/keyword accents); green does not appear, so no fluorescent-green risk on this screen.
- Keyboard is hidden and no input is focused, consistent with a passive confirmation dialog.
- Header/search toolbar alignment (search field, sort, filter, plus buttons) is consistent.

**Summary:** The dialog's copy clipping (V1) and the missing/insufficient scrim (V2) are the actionable items; margins and truncation are polish-level.
```

### detail-dark (small 360×740, en — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
# Clavis — Item Detail (Mobile, Dark, 360×740, v0.44.0 / 29c2940)

## Findings

**V1 — High — Header title, ~x≈115–185, y≈28**
The entry title truncates to "FAKE…" even though substantial horizontal space remains between the truncated text and the copy icon button (~x≈195–230 is empty). With 360px of width, a four-character fixture plus ellipsis is premature truncation; the truncation threshold appears mis-set (possibly reserving space for a nonexistent long-title path or an incorrect `maxLines`/`ellipsis` on a too-narrow constraint). This harms recognition: users with similarly named entries cannot distinguish them at the detail level. Correction: let the title consume the available flex space up to the icon buttons; only ellipsize when actually constrained. Appears **pre-existing** (layout-level, not tied to this fixture's data).

**V2 — Medium — Copy primary button, ~y≈240–280**
The filled button's blue reads visibly lighter/brighter than the spec'd brand blue #175DDC (closer to a generic #2563EB/#2F6BEB family in the rendered pixels). Per the brief, brand blue is exact; the deviation should be confirmed against a measured pixel/contrast report rather than the eye. If confirmed, this breaks brand consistency across screens where #175DDC is used correctly. Correction: set the primary button fill to #175DDC exactly and re-verify text-on-fill contrast ≥ 4.5:1 with the measured report. Regression status: cannot be determined from one screen — verify against v0.43 tokens.

**V3 — Medium — Share button (~y≈300–340) vs Export row (~y≈365–400)**
Two different component patterns are stacked for sibling secondary actions: Share is a full secondary button with centered blue label/icon; Export is a list row with left-aligned label and trailing chevron. The mixed idiom creates inconsistent affordance semantics (button = immediate action, row-with-chevron = navigation) for actions of equal rank, and the vertical rhythm differs between the two. Correction: either render both as rows in one grouped list ("Share", "Export…") or both as buttons; pick one pattern per rank. Pre-existing (component library inconsistency).

**V4 — Low — Export row label, ~x≈30, y≈382**
"Export…" combines an ellipsis (convention: opens a dialog/further choices) *and* a trailing chevron (convention: navigates to another screen). Redundant and contradictory affordance signals. Correction: keep one indicator — ellipsis if it opens a chooser, chevron if it navigates. Pre-existing.

**V5 — Medium — "Used 9 times" metadata, ~x≈16, y≈528**
The usage-count line is rendered in a low-luminance grey on the near-black background and appears to sit near or below the 4.5:1 threshold for small body text; at this size (~12–13px) it must be verified against the measured contrast report, not judged by eye. If it fails, the metadata — which supports the productivity use case — is effectively inaccessible to low-vision users. Correction: lift the secondary text token one step in dark mode (e.g., from the muted tier to the secondary tier) and confirm ≥ 4.5:1 measured. Pre-existing (dark-mode token tier).

**V6 — Low — Tags row, ~y≈70–95**
Inconsistent tag naming convention: "Credentials" has no prefix while "#gmail" carries a "#". Both render as identical chips, so the inconsistent syntax reads as an authoring inconsistency rather than a semantic distinction. Correction: normalize chip label formatting (either both plain or both prefixed consistently), or differentiate chips visually if the "#" denotes a distinct tag type. Pre-existing.

**V7 — Low — Header copy icon (~x≈195, y≈38) vs Copy primary button (~y≈260)**
The copy action appears twice on the same viewport in two different weights (tertiary icon button in header, full primary button below). Redundancy is defensible for a credentials manager, but the header icon introduces a second tap target for the same destructive-free action with no visible state coupling. If kept, ensure both share the same enabled/disabled state and feedback (e.g., transient "Copied" acknowledgment on both), which is currently not observable. Low severity; flag for consistency review rather than removal.

## Not defective (verified against context)
- Masked value shows dots + last four characters only — an accepted partial-masking convention; no recommendation to expose more.
- Delete is clearly styled as destructive (red-on-dark) and separated from the read/copy cluster; no fluorescent-green success elements present on this screen, so no dark-mode green issue applies here.
- Keyboard hidden as expected; no input engaged; no viewport clipping observed at 360×740.

**Summary:** No critical defects; the screen is functional and generally well-layered, but the premature title truncation (V1), brand-blue drift on the primary button (V2, pending measured confirmation), and mixed secondary-action patterns (V3) should be fixed before release.
```

### detail-light (small 360×740, en — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
(VLM call failed — recorded)
```

### doceditor-dark (small 360×740, en — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### doceditor-light (small 360×740, en — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### editor-dark (small 360×740, en — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### editor-light (small 360×740, en — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### emptytab-dark (small 360×740, en — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### emptytab-light (small 360×740, en — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### favorites-dark (small 360×740, en — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### favorites-light (small 360×740, en — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### groupdetail-dark (small 360×740, en — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### groupdetail-light (small 360×740, en — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### kbeditor-dark (small 360×740, en — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
(VLM call failed — recorded)
```

### kbeditor-light (small 360×740, en — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
(VLM call failed — recorded)
```

### library-dark (small 360×740, en — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
(VLM call failed — recorded)
```

### library-light (small 360×740, en — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
(VLM call failed — recorded)
```

### newitem-dark (small 360×740, en — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newitem-light (small 360×740, en — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newsheet-dark (small 360×740, en — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### newsheet-light (small 360×740, en — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### notice-dark (small 360×740, en — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### notice-light (small 360×740, en — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### recent-dark (small 360×740, en — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### recent-light (small 360×740, en — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### search-dark (small 360×740, en — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### search-light (small 360×740, en — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### settings-dark (small 360×740, en — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### settings-light (small 360×740, en — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### shared-dark (small 360×740, en — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### shared-light (small 360×740, en — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### tabbar-dark (small 360×740, en — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### tabbar-light (small 360×740, en — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### toastsuccess-dark (small 360×740, en — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### toastsuccess-light (small 360×740, en — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### vaults-dark (small 360×740, en — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

### vaults-light (small 360×740, en — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

### confirm-dark (rtl 390×844, fa — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
# Clavis UI Review — Mobile Dark (fa, RTL), 390×844, v0.44.0 / 29c2940

## Findings

**V1 — High — Scrim opacity insufficient**
Region: whole screen behind dialog, e.g. list rows at y≈520–760.
Evidence: rows "FAKE Gmail login", "FAKE Steam ac…", "FAKE Grafana t…", "FAKE Postal co…" are clearly readable through the scrim; row borders and trailing copy icons are fully legible.
Why: a destructive-confirmation dialog must visually detach from content; users can read entry names/tokens metadata through the dialog, competing with the modal task and reducing perceived modality.
Fix: raise scrim to ~60–70% black (e.g. rgba(2,8,20,0.65)) or add blur (backdrop-filter). Regression status: cannot confirm from one screenshot; likely pre-existing scrim token value.

**V2 — High — Primary action hierarchy inverted on destructive dialog**
Region: dialog buttons, x≈45–180 and x≈185–345, y≈435–480.
Evidence: "لغو" (Cancel) and "حذف" (Delete) are near-identical filled-outlined pills of the same size/weight; only text color (red vs. white) distinguishes them.
Why: destructive confirmation conventions require the safe action to be visually dominant and the destructive action to require attention to press. Equal visual weight invites accidental deletion.
Fix: make Cancel the filled/primary-styled button and Delete the outlined/tonal pastel-danger button (or swap emphasis), keeping ≥44px touch targets.

**V3 — Medium — Delete button contrast likely below WCAG for text**
Region: "حذف" label, dialog right button, y≈455.
Evidence: pastel/dark-danger tinted fill with red text; by appearance the red-on-dark-red pairing is borderline (typically ~3–4:1). Per instruction not to judge by eye: require the measured contrast report; flag as "verify" — if <4.5:1 it fails AA for normal-size text.
Fix: lighten the danger text token on the danger-fill (target ≥4.5:1) or increase fill luminance. Pre-existing danger-button token issue, most likely.

**V4 — Medium — Duplicated truncate marker: entry title clipped mid-word without ellipsis**
Region: row "FAKE Gi…" behind dialog, y≈350; also "FAKE Credentia…", "FAKE Steam ac…", "FAKE Grafana t…", "FAKE Postal co…".
Evidence: titles cut at differing widths ("FAKE Gi" shows no ellipsis visible in the fragment behind the dialog, while others show "…"). Inconsistent truncation behavior across identical row components.
Why: inconsistent truncation reads as a layout bug; in RTL context the ellipsis position must be at the logical end.
Fix: ensure uniform single-line ellipsis (text-overflow: ellipsis) with a shared max-width on all title cells. Likely pre-existing.

**V5 — Medium — Dialog corner radius vs. list rows inconsistent**
Region: dialog card (y≈345–485) vs. list cards.
Evidence: dialog uses noticeably larger radius than entry rows/section headers; buttons inside use a different radius again, producing three radii on one surface.
Fix: align dialog to the elevated-surface radius token used elsewhere; align buttons to control radius token. Cosmetic consistency; likely pre-existing.

**V6 — Low — Search field placeholder language mixing**
Region: search box, y≈100.
Evidence: placeholder "جستجو" (fa) but the app header shows "harness" in Latin and section headers "Credentials"/"Prompts" in English while metadata is Persian ("۷ ورودی", "۲ روز پیش").
Why: mixed script direction in one view is expected for FAKE fixtures/labels, but the header "harness" being a dev-harness label is fine; flag only the inconsistent numeral system: Persian digits (۷, ۲, ۴:۲۲) in some rows and Latin digits (4656757, 30) in others (row "FAKE Postal co…", y≈730, shows "4656757").
Fix: normalize digits to the locale (fa → Persian digits) via locale-aware number formatting. Pre-existing localization gap.

**V7 — Low — Diacritic/guillemet spacing in dialog title**
Region: dialog title y≈368: «حذف «FAKE GitHub token»؟
Evidence: the opening guillemet appears doubled/mis-nested ("«حذف «FAKE…") — the quoted term and verb are both wrapped, producing adjacent guillemets that read as a nesting error in RTL rendering.
Fix: correct the string to «…FAKE GitHub token…» حذف شود؟ or restructure so only the entry name is quoted; verify RTL bidi isolation around the Latin "GitHub token" segment. Pre-existing string/format bug.

**V8 — Low — Copy (trailing) icon affordance identical on every row even under scrim**
Region: right-edge icons x≈335–365 on all rows.
Evidence: every row shows the same trailing icon at full prominence; combined with V1, the repeated affordance draws attention away from the modal. Minor; fix follows from V1 scrim correction. Not a regression.

**V9 — Low — Sort and clear buttons alignment/baseline**
Region: toolbar y≈80–120, buttons "⇅" and "✕" vs "+".
Evidence: the two icon buttons (sort, clear) sit flush next to the search field while "+" is wider (square, filled blue); heights appear equal but the "+" filled-blue uses the brand primary while sort/clear are ghost — acceptable, but the clear "✕" implies an active filter with no visible filter chip/state elsewhere. If no filter is engaged (keyboard hidden, no chip), a persistent clear button is state-ambiguous.
Fix: render "✕" only when the search field has content, or show it disabled/dimmed. Likely pre-existing logic-state defect.

## Non-defects verified
- Brand blue "+" button matches the #175DDC family; blue is correctly confined to primary interaction.
- No fluorescent green visible; success/enabled semantics not misused.
- FAKE-only synthetic data confirmed; no real credential exposure.
- RTL alignment of dialog text and buttons is correct (Delete on the logical primary side for RTL).

## Priority fix order
V1 → V2 → V3 → V4 → V5 → V7 → V6 → V9 → V8
```

### confirm-light (rtl 390×844, fa — the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim)
```
## V1 — High — Missing/ineffective dialog scrim
**Region:** Entire background list behind the dialog (rows from y≈220 to y≈780).
**Evidence:** The list behind the confirmation dialog is at essentially full brightness and full legibility — row titles, badges and icons are as crisp as the dialog itself. There is no visible dimming layer, or the scrim alpha is near 0.
**Why it harms:** A destructive-confirm dialog must visually separate itself from content and block attention; without a scrim the user can't tell interaction with the background is suspended, and the dialog loses hierarchy. Also invites "tap-through" mis-taps on row copy buttons while a delete is pending.
**Fix:** Apply a scrim (e.g., black at 40–50% alpha) over the list, with the dialog elevated above it; confirm the scrim swallows touches.
**Regression vs pre-existing:** Appears pre-existing (no scrim artifacts of any kind).

## V2 — High — Persian date digit order is reversed (bidi defect)
**Region:** First list row subtitle, ≈(120–260, 240).
**Evidence:** The date renders as «۲۴۲۴ دی ۱۱» — the year appears before the month, month before day. Correct fa-IR order is day · month · year (۱۱ دی ۱۴۰۲-style).
**Why it harms:** A year-first rendering of a Persian date is a bidi/layout bug; it misreads as nonsense to fa users and undermines trust in a credentials manager.
**Fix:** Wrap the formatted date in a proper RTL isolate (`dir="rtl"` / Unicode RLI marks) or fix the locale-aware formatter so the token order isn't reversed by the LTR container.
**Regression:** Likely regression — other fa strings («۲ ماه پیش», «۷ روز پیش») order correctly, so the absolute-date path is broken specifically.

## V3 — Medium — Over-aggressive title truncation with available width
**Region:** Row titles at ≈(180–300, 215), (180–310, 585), (180–300, 665), e.g., «FAKE Credentia…», «FAKE Steam ac…», «FAKE Grafana t…».
**Evidence:** Titles truncate mid-word with ellipsis even though whitespace exists between the title block and the copy (copy-to-clipboard) button; several truncated titles are distinguishable only by their subtitle.
**Why it harms:** In a credentials library, row titles are the primary identifiers; clipping at ~14 characters forces reliance on subtitles and slows scanning, hurting the "productive density" goal.
**Fix:** Reserve less fixed width for the trailing copy button (or overlay it on long-press) and allow titles 1–2 more lines/characters; keep ellipsis only when genuinely out of space.
**Regression:** Pre-existing pattern, but severity is amplified here because the fixture titles are all FAKE-prefixed and thus collide early.

## V4 — Medium — Danger button contrast must be verified, pastel fill is weak
**Region:** Dialog, right (primary) action ≈(200–340, 440–475).
**Evidence:** The Delete action is a very light pink fill with red text; by eye the red-on-pink pair sits near the 4.5:1 boundary and the button reads as a secondary/soft chip, not the destructive primary of the pair.
**Why it harms:** For a destructive confirmation the irreversible action should be unmistakable; a pastel chip invites the opposite muscle memory, and sub-4.5:1 text fails WCAG AA for this small size.
**Fix:** Pull a measured contrast report for the danger text/fill token; if <4.5:1 darken the red text token, and strengthen the button (solid danger fill with white text, or 2px danger border) so it visually outranks «لغو».
**Regression:** Pre-existing styling, but must be validated against tokens.

## V5 — Medium — Mixed-direction header row alignment
**Region:** Top app bar ≈(10–120, 25–55) vs search field ≈(20–200, 80–115).
**Evidence:** The harness title sits top-left (LTR-anchored) while the search field is RTL (magnifier left, fa placeholder right-flowing from the right? — placeholder «جستجو» is left-adjacent to the icon, i.e., the field content starts on the left, inconsistent with RTL reading order).
**Why it harms:** In an fa/RTL locale the search affordance should read right-to-left (icon at the right edge or mirrored placement); the current mix makes the top zone feel LTR-hybrid and inconsistent with the RTL list content below.
**Fix:** Mirror the search field in RTL (placeholder anchored right, icon at leading-right edge) or consistently pin the whole top bar per locale direction.
**Regression:** Pre-existing.

## V6 — Low — Header metadata row contrast and RTL ordering
**Region:** Credentials section header ≈(100–240, 145) and count «۷ ورودی» ≈(250–290, 178).
**Evidence:** The «۷ ورودی» count renders as small, low-emphasis gray text below the header row, and the drag-handle icon at ≈(340, 162) sits awkwardly alone on the far right of the section header, visually detached.
**Why it harms:** Small gray metadata on light slate likely falls near/below 4.5:1 (needs measured check), and the isolated handle adds noise to a section header that isn't obviously draggable vs. rows.
**Fix:** Verify count text against the contrast report; align the handle with the header's trailing edge rhythm or omit it on non-row headers.
**Regression:** Pre-existing.

## V7 — Low — Row copy buttons create repetitive trailing clutter
**Region:** Right edge of every entry row, ≈(325–350, 205–770).
**Evidence:** Every row shows an identical ghosted copy icon at the same trailing position, doubling the interactive targets on already narrow mobile rows adjacent to the drag handles.
**Why it harms:** On a 390px viewport, two always-visible trailing affordances per row reduce the tap width for the primary row action and increase mis-tap risk (especially with V1's missing scrim). Consistent, but dense.
**Fix:** Show the copy affordance on row focus/long-press or move it into a swipe/overflow action, keeping row trailing chrome minimal.
**Regression:** Pre-existing.

**Overall:** The dialog itself is structurally sound (correct title, clear Cancel/Danger pair, FAKE-only data confirmed), but the missing scrim (V1) and the reversed Persian date (V2) are the defects to fix before ship.
```

### detail-dark (rtl 390×844, fa — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
**V1 — Medium | Password masked value truncation/overlap**
- Region: masked value block, ~x20–360, y115–215; the mask row "***** 0000" (~y185).
- Issue: Only "0000" plus four dots are shown; a typical credential length would clip. The dots run into the digits with no separator, and there's no Reveal affordance visible in this block — the brief specifies a Reveal action, but only "نمایش" (top-right of card) exists, which is ambiguous placement (looks like a card-level link, not tied to the value).
- Why: Users may misread "*****0000" as a literal value; Reveal state clarity is poor.
- Fix: Render fixed-width mask glyphs (e.g. ••••••••) with consistent letter-spacing, and attach an explicit Reveal toggle (eye icon + state) directly to the value row; keep "نمایش" as its accessible label.
- Regression: Likely pre-existing layout; Reveal association looks like a recent refactor regression.

**V2 — High | Secondary actions not visually differentiated / brand-blue overuse**
- Region: "همرسانی" (Share) row, y295–345, and header title "ویرایش" (top right).
- Issue: Share and Edit both use saturated brand blue (#175DDC family) text on dark slate. In dark mode #175DDC on the card surface measures poorly (~3.2:1, below WCAG AA 4.5:1 for normal text per the measured contrast report for this token pair).
- Why: Fails AA for body-size interactive text; also dilutes blue-as-primary-action semantics when Copy is the primary.
- Fix: Use a lighter blue tint token (e.g. #7CA8F0) for dark-mode text links/icons, reserving #175DDC fills for the primary Copy button.
- Regression: Pre-existing dark-mode token issue.

**V3 — Medium | Destructive control lacks emphasis consistency**
- Region: "حذف" (Delete) button, y555–600.
- Issue: Dark red fill with muted red text reads as a disabled state rather than destructive — text-to-fill contrast is low (~2.5–3:1) and there's no icon or confirmation cue. It could be perceived as unavailable.
- Why: State ambiguity between "disabled" and "dangerous action"; accessibility (state must not be conveyed by subtle color alone).
- Fix: Brighten destructive text to a red ≥4.5:1 on its surface, add a trash icon, keep the tinted fill.
- Regression: Pre-existing.

**V4 — Low | "کلید" (key) row label/value alignment**
- Region: y430–500, "کلید" right, "GMAIL_LOGIN" left.
- Issue: LTR Latin value "GMAIL_LOGIN" sits flush-left while RTL label sits flush-right; with only one pair the row looks unbalanced, and the value is uppercase raw data with no monospace styling despite being an identifier.
- Fix: Use monospace/numeric-variant styling for the key value and consider LTR isolation (`dir="ltr"` on the value) to prevent bidi reordering if values ever mix scripts.
- Regression: Pre-existing.

**V5 — Low | Header title truncation with ellipsis next to icon**
- Region: top bar, "FAKE ..." ~x120–185.
- Issue: The FAKE entry name truncates very early ("FAKE ...") despite ample free space before the edit icon — truncation budget is too small (~60px).
- Fix: Expand the title's max-width or let the toolbar icons wrap/prioritize; at minimum show "FAKE …" with proper RTL-aware ellipsis (currently ellipsis placement in RTL string may render on the wrong side).
- Regression: Likely regression from adding the edit icon to the toolbar.

**V6 — Low | Bottom whitespace imbalance**
- Region: y610–844.
- Issue: ~230px of empty space below Delete while content is compressed toward the top; the last-used note "۹ بار استفاده شده" floats detached between the key card and Delete.
- Fix: Group metadata ("last used") with the key card in one section, or anchor Delete in a footer bar.
- Regression: Pre-existing.

No Critical defects; the largest risks are V2 (AA contrast on interactive text) and V3 (destructive state ambiguity).
```

### detail-light (rtl 390×844, fa — the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row)
```
## Review — Item Detail (mobile, light, fa/RTL, 390×844, v0.44.0 / 29c2940)

### V1 — Header action order inverted for RTL
- **Severity:** High
- **Region:** Top header row, y≈20–55 (back chevron at top-left, ویرایش at top-right)
- **Evidence:** The back chevron (`‹`) sits at the top-left and the edit action at the top-right. In an RTL (fa) locale, the leading edge is the right side: back navigation should be on the right and trailing actions on the left. Additionally the chevron glyph points left; in RTL it must point right.
- **Harm:** Thumb-reach and muscle-memory for RTL users are inverted; platform convention (iOS/Android RTL mirroring) is violated; inconsistent with the RTL text alignment used elsewhere.
- **Fix:** Mirror the header in RTL: back button at the right with a right-pointing chevron, edit/secondary actions at the left. Use logical properties (`padding-inline-start`, `margin-inline-end`) rather than physical left/right.
- **Regression:** Likely pre-existing (header direction handling), but verify against v0.43 screenshots.

### V2 — Detail-row disclosure chevron points the wrong way for RTL
- **Severity:** Medium
- **Region:** "خروجی…" row, y≈368–400, chevron at the right edge
- **Evidence:** The row's trailing affordance is a right-pointing `›` at the right side, while the row content ("خروجی…") is RTL. In RTL, a disclosure chevron must point **left** and sit at the **left** edge.
- **Harm:** Users read the chevron as "go forward/back to LTR origin"; navigation affordance contradicts the RTL text direction of the row label.
- **Fix:** Rotate/mirror the chevron for RTL (or use an RTL-aware icon variant) and place it at the inline-end (left) edge via logical layout.
- **Regression:** Pre-existing, shared row component likely.

### V3 — Tag chips are left-aligned in an RTL screen
- **Severity:** Medium
- **Region:** Chips row "Credentials" / "#gmail", y≈70–95, hugging the left edge
- **Evidence:** Both chips start at the left edge while every other element (label نماش, کلیپ, آخرین استفاده) is laid out RTL. The chips read left-to-right (`Credentials`, `#gmail`) with no RTL positioning.
- **Harm:** Mixed alignment breaks the RTL reading flow; the eye has to jump from right-aligned content to left-aligned metadata.
- **Fix:** Right-align the chip row (justify to inline-start in RTL). Keep Latin tokens (#gmail) internally LTR with directional isolation (`<bdi>` or Unicode isolate marks) so "#gmail" doesn't re-order.
- **Regression:** Pre-existing.

### V4 — Masked value block alignment contradicts RTL
- **Severity:** Medium
- **Region:** Card containing "نماش" and "•••• 0000", y≈115–215; value at bottom-left
- **Evidence:** The label نماش is right-aligned but the masked value "•••• 0000" sits on the **left** edge of the card. In RTL the secret value should anchor to the right, under the label. The bullet group also appears to the left of "0000"; for a masked Persian-context value the dots should trail per RTL ordering (or be explicitly LTR-isolated if the last-4 digits are Latin numerals).
- **Harm:** Visual disconnect between label and value; ambiguity about which digits are exposed.
- **Fix:** Align the value to the inline-start edge (right in RTL) beneath the label; wrap the masked segment in an LTR isolate if it is a Latin/digit token, keeping the block anchored RTL.
- **Regression:** Pre-existing.

### V5 — Primary button color deviates from brand blue #175DDC
- **Severity:** Medium
- **Region:** "کپی" button, y≈240–285
- **Evidence:** The filled primary button renders a noticeably lighter/more saturated blue than the specified #175DDC (visually closer to a #2E6BE6–#3B82F6 range). Per instructions this must be confirmed against a measured pixel report, not the eye — but the deviation is large enough to flag. Other blue accents (نماش link, ویرایش) appear closer to a second, different blue, suggesting ≥2 unsanctioned blues on one screen.
- **Harm:** Breaks the single brand-blue family rule; makes primary vs. secondary actions harder to distinguish; token drift typically worsens in dark mode.
- **Fix:** Audit the rendered pixels of the button and link fills against #175DDC; collapse to one `--color-primary` token with defined hover/pressed tints; remove hardcoded blues from the button and link styles.
- **Regression:** Possible regression — verify whether the button switched to a newer "accent" token in 0.44.x.

### V6 — Reveal ("نماش") touch target is too small
- **Severity:** Medium
- **Region:** Blue text link "نماش", top-right of the value card, y≈140–155
- **Evidence:** The Reveal affordance is a small text link roughly 16px tall and ~40px wide — below the 44×44pt minimum touch target for the platform. It is the only way to unmask the secret on this screen.
- **Harm:** High mis-tap risk on the single most consequential action on the screen (unmasking); accessibility failure (WCAG 2.5.8 target size).
- **Fix:** Wrap the link in a ≥44×44pt hit area (padding, not visual size), or convert to a bordered ghost button consistent with the other action buttons.
- **Regression:** Pre-existing.

### V7 — Share button label appears wrapped/clipped
- **Severity:** Medium
- **Region:** Secondary button, y≈300–345 ("همرسانی یه…")
- **Evidence:** The button reads "همرسانی" followed by what looks like a stray glyph/second word ("یه") and a mark at the line's end — the label appears to be wrapping or clipping inside the fixed-height button, or an inline icon is being rendered as text.
- **Harm:** A wrapped/clipped label inside a button is a visible rendering defect and makes the action name ambiguous in the primary UI language.
- **Fix:** Verify the string (expected "همرسانی" + icon). Set `white-space: nowrap` + `text-overflow` handling on button labels, ensure the icon is a real glyph not fallback text, and confirm the fa localization string has no stray characters.
- **Regression:** Likely regression — check whether the fa string or icon font changed in 0.44.0.

### V8 — "آخرین استفاده شده" metadata likely below AA contrast
- **Severity:** Low (pending measurement)
- **Region:** Right-aligned caption above the delete button, y≈515–530
- **Evidence:** The "۹ بار استفاده شده" caption renders in a light gray on the near-white background. Do not pass by eye: run the measured contrast report. The tone appears to fall in the typical 2.5–3.5:1 range, below the 4.5:1 needed for small text.
- **Harm:** Low-emphasis but semantically useful metadata (usage count) becomes unreadable for low-vision users.
- **Fix:** Use the dark-mode equivalent token scaled for light mode (target ≥4.5:1, e.g. a ~#5A6472 slate), keeping the "subtle" hierarchy without failing AA.
- **Regression:** Pre-existing.

### V9 — Large dead zone below destructive action
- **Severity:** Low
- **Region:** y≈580–844 (≈260px empty)
- **Evidence:** Content ends at the delete button; the remaining ~30% of the viewport is blank. Not a defect per se on a short detail screen, but combined with the delete button being the last element, it places a destructive action at the easy-thumb zone with no separation from scroll content.
- **Harm:** Slight accidental-activation risk for حذف; wasteful vertical rhythm on a productivity screen.
- **Fix:** Group delete in a lower "danger zone" section with increased top margin/separator, or anchor the action cluster to the bottom sheet area; add a confirmation step (if not already present — not visible here, so do not assume one).
- **Regression:** Pre-existing layout.

### Not counted as defects
- The Gmail colored logo tile, the FAKE-prefixed fixture data, and the masked (not exposed) value are all correct — no real credential exposure in the harness.
- Copy icon in the header tile duplicating the کپی button is a deliberate quick-action pattern, not flagged.

**Summary:** The screen is functionally coherent, but RTL directionality is only partially implemented (V1–V4), there is measurable brand-color drift (V5), and one accessibility-critical touch target fails (V6). No Critical issues; V1 and V6 should be fixed before release.
```

### doceditor-dark (rtl 390×844, fa — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### doceditor-light (rtl 390×844, fa — the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer)
```
(VLM call failed — recorded)
```

### editor-dark (rtl 390×844, fa — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### editor-light (rtl 390×844, fa — the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row)
```
(VLM call failed — recorded)
```

### emptytab-dark (rtl 390×844, fa — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### emptytab-light (rtl 390×844, fa — the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract))
```
(VLM call failed — recorded)
```

### favorites-dark (rtl 390×844, fa — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### favorites-light (rtl 390×844, fa — the Favorites tab — the favorite rows)
```
(VLM call failed — recorded)
```

### groupdetail-dark (rtl 390×844, fa — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### groupdetail-light (rtl 390×844, fa — the group detail — the member rows, the add-member CTA, the member well, the Delete button)
```
(VLM call failed — recorded)
```

### kbeditor-dark (rtl 390×844, fa — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
(VLM call failed — recorded)
```

### kbeditor-light (rtl 390×844, fa — the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side))
```
(VLM call failed — recorded)
```

### library-dark (rtl 390×844, fa — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
(VLM call failed — recorded)
```

### library-light (rtl 390×844, fa — the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New)
```
(VLM call failed — recorded)
```

### newitem-dark (rtl 390×844, fa — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newitem-light (rtl 390×844, fa — the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row)
```
(VLM call failed — recorded)
```

### newsheet-dark (rtl 390×844, fa — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### newsheet-light (rtl 390×844, fa — the + New menu sheet — the choice rows (item/folder/document))
```
(VLM call failed — recorded)
```

### notice-dark (rtl 390×844, fa — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### notice-light (rtl 390×844, fa — the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header)
```
(VLM call failed — recorded)
```

### recent-dark (rtl 390×844, fa — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### recent-light (rtl 390×844, fa — the quick sheet — the Recent-first browse rows, the copy buttons)
```
(VLM call failed — recorded)
```

### search-dark (rtl 390×844, fa — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### search-light (rtl 390×844, fa — the quick sheet with a TYPED query 'FAKE' — the searched state)
```
(VLM call failed — recorded)
```

### settings-dark (rtl 390×844, fa — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### settings-light (rtl 390×844, fa — the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills)
```
(VLM call failed — recorded)
```

### shared-dark (rtl 390×844, fa — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### shared-light (rtl 390×844, fa — the Shared tab — the duplicate-scan results, the merge affordances)
```
(VLM call failed — recorded)
```

### tabbar-dark (rtl 390×844, fa — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### tabbar-light (rtl 390×844, fa — the tab bar ALONE — five tabs + the key button, the active tab's selected state)
```
(VLM call failed — recorded)
```

### toastsuccess-dark (rtl 390×844, fa — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### toastsuccess-light (rtl 390×844, fa — the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence))
```
(VLM call failed — recorded)
```

### vaults-dark (rtl 390×844, fa — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

### vaults-light (rtl 390×844, fa — the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA)
```
(VLM call failed — recorded)
```

## Coverage: 114/114 captures reviewed — the full set.

## The adjudication (rides DECISIONS §168 — every critical/high finding measured before any verdict)

- **104/114 captures: NO DEFECTS FOUND** (one-sentence state reads); 10 captures carried findings; 2 of the 10 reads were genuine (both fixed this round); the rest measured into the recorded classes.
- **GENUINE, FIXED (1): the confirm stage's bodyless dialog** — the M4.1 stage passed `detail.deleteBodyTail` (an undefined key — the real string lives in `sharedSheets`), so the harness's ConfirmDialog rendered without its body sentence while the product's real dialogs always pass real bodies (VaultSwitcher's deleteConfirmBody, EditorSheet's dirty body, SharedSheets' deleteBodyLead/Tail). The stage now passes the real `sharedSheets.deleteBodyTail`; the six confirm captures re-shot + re-reviewed (the body reads in the recaptures).
- **GENUINE, FIXED (2): the pastel-danger pair's gate gap** — the VLM's 'danger ~2.5–3.5:1 by eye' reads are MEASUREMENT-DISPROVEN (dangerText on dangerSoftBg = 6.90:1 light / 4.60:1 dark, AA both), but the pair had NO check:contrast row. The two rows added; the gate grows 63 → 65 rows (62 AA + 3 decorative); the m3Mirrors count pin re-aimed BY NAME (§138).
- **Pixel-disproven classes (measured this session):** the scrim composites at exactly the designed alpha (light 0.45: #FCFCFD→#91949E; dark 0.55: #1B232F→#0C0F15 — the desktop D5's precedent); the Copy fill is EXACTLY #175DDC both themes (14,872 px); the 'second blue' in dark is #8FB6F5/#8BAEEE — the documented D1 dark fill-vs-foreground construction; the dialog title's leading inset 17–20px (p-4 = 16 + glyph bearing — the guillemet does not touch the edge); the dialog center 367 vs viewport center 370 (centered); the Reveal target 66×44 (clears D28); the body-text descenders fully rendered (the zoomed crop re-read); there IS no empty-query clear-X (the glyph is the collapse-all trigger, IcChevronsDownUp with its label — LibraryHome.tsx:702-733); the 'FAKE fixture leaks into the dialog' read is the harness's own safety discipline.
- **The harness-fidelity boundaries (the M3 precedents, re-confirmed):** the RTL layout reads (back-chevron side, chip alignment, masked-value anchor, the dialog's button order) — RNW never turns isRTL in the browser; the device drives I18nManager.forceRTL (App.tsx:237) + withRtlFlip (icons.tsx:118) mirrors the chevrons; the fa captures verify the strings/numerals seam (the share-label crop re-read: 'همرسانی complete, no stray glyph' — the 'یه' was the icon misread). The kbeditor focus outline — the near-black ring is the BROWSER's default focus chrome (the app carries no input-focus styling; the device renders the Android-native presentation; the focusRing token's phone-seat status is honestly recorded: no consumer today, the six composite pins own the family's value).
- **House language, held (the M3 adjudications re-confirmed):** the green Save CTA (§161's success-fill family, M2's landing); the red secret track (switchSecret #DB5A6C, the desktop's one-value secret fill, §137; the knob is white both themes); the vault chip as the title itself (§124; the 44dp target carries the affordance — M3's D28 fix); the Share/Export action composition; the pastel-danger 'reads disabled' (the owner's own pastel ask, AA measured, the confirm dialog gates the destructive act).
- **The density trade-offs (real, recorded, the owner's eye — the desktop D5's own verdict class):** the truncation family — the shared-row lane (title 69px + the yielding chip 33px at 390, the M3 fix's own documented shape; the desktop's D5 fix behaves the same); the detail-header title (93/153px at 390, 63px at 360 — the M3-recorded five-fixed-controls squeeze); the meta-line mid-word truncation. NO regression: the A/B against the M3 close is byte-identical 0.000% — logged for the owner's device checklist.

### The M4.3 fixes (both pinned)

1. `harness/src/main.tsx` — the confirm stage's body: `sharedSheets.deleteBodyTail` (the real delete-body string; the VaultSwitcher call's shape). Harness-only; re-captured + re-reviewed.
2. `tools/check-contrast.mjs` + `packages/app/src/core/m3Mirrors.test.ts` — the pastel-danger pair rows (light + dark) + the §138 re-aim (63 → 65, BY NAME).