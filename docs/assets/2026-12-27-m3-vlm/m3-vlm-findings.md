# M3 VLM review — the findings log (the pack's TESTS/VLM_VISUAL_VERIFICATION protocol, MOBILE template)

- Model: glm-5.3-flash (this window's VLM). Captures: FAKE-only synthetic fixtures (the dev harness; every name carries the FAKE prefix — the safety gate holds).
- Scope: the M3 seats — the raised disabled dim (newitem/doceditor), the D28 fixes (the tool buttons, the add-member CTA), the RTL walk, the small-device walk.
- The prompt template: the pack's dimensions (hierarchy, spacing, alignment, contrast, color roles, consistency, clipping, truncation, state clarity, platform conventions) with the protocol's ID/Severity/region/evidence/fix per finding.

### newitem-light (LIGHT, en — the editor's new-item form — the disabled Save CTA at the raised 0.7 dim, the header Cancel/type-tile/Save row)
```
## Clavis — New Item Editor (Mobile, Light) Review

**Findings**

**F1 — High | Item content field | Placeholder set in monospace while every other control uses the app sans-serif.** "e.g. postal code — or anything" renders in a typewriter face, which reads as a code/terminal affordance and breaks typographic consistency for a general-purpose note field. Use the same typeface as the "e.g. Postal code" placeholder in the name field.

**F2 — Medium | Secret toggle | Track uses red for the "on" state.** Red is universally destructive/danger semantics; here it merely means "mark as secret." It also clashes with the green success role defined by the Save CTA, making the two colored controls communicate contradictory emotional states. Use a neutral/primary (brand blue #175DDC) track for the enabled state; reserve red for actual destructive actions (e.g., delete item).

**F3 — Medium | Header, between Cancel and title | Stray key glyph has no affordance or alignment role.** The small key icon floats asymmetrically in the header row — not grouped with Cancel, not part of the centered "New item" title, and not tappable-looking. It adds noise and is ambiguous (item type? security indicator?). Either remove it, or anchor it as an explicit, labeled item-type selector aligned to the title's baseline.

**F4 — Medium | Save CTA (disabled) | Disabled state conveys no cause.** A 70%-dimmed green button tells the user the tap won't work but not why (empty required field?). The rule is discoverable only by trial. Keep the 70% dim but add helper text ("Enter a name to save") or auto-focus the name field so the causal link is immediate.

**F5 — Low | "Note" chip vs "Add field" button | Two competing secondary-affordance styles stacked vertically.** The "Note" chip is a filled-gray pill with icon; "Add field" is an outlined blue text button. Both are "add content" actions, yet their visual language and size differ, weakening predictability. Unify on one secondary-button style and comparable heights.

**F6 — Low | "Note" chip touch target | Narrow width (~90×40px).** It meets minimum height but is the smallest target on the screen and sits adjacent to the content field's edge; accidental misses are likely on thumb-reach. Extend to full row width or ≥48dp height per Material guidance.

**F7 — Low | Placeholders | "postal code" repeated verbatim in both fields.** The name and content hints duplicate the same example, suggesting the content field mirrors the name rather than holding distinct data (e.g., password, notes). Differentiate the examples ("e.g. Work email").

**F8 — Low | Disabled Save | Label contrast.** White text on the dimmed green is roughly 2:1 against the button fill — below the 3:1 minimum for disabled-state legibility conventions. If the 70% dim is fixed, darken the disabled fill (e.g., desaturated slate-green) instead of fading toward the background so the label stays readable while still signaling inactive.

No Critical issues: layout is stable, nothing clips or truncates, and the form structure (name → content → metadata) is coherent.
```

### newitem-dark (DARK, en — the editor's new-item form — the disabled Save CTA at the raised 0.7 dim)
```
# Clavis — New Item Editor (Dark) Review

## Findings

**D1 — Critical · Header / Save button**
The Save button appears **bright green and fully opaque**, not at the 70% disabled dim. At full saturation it reads as an active, tappable CTA while the form is empty. Tapping it will appear broken or silently do nothing. Correction: apply 0.7 opacity (or the disabled token) so the state matches the design spec, and ensure the hit test is still disabled.

**D2 — High · Header left · Cancel control**
The "Cancel" action is rendered as a blue-outlined chip, visually heavier than a standard iOS/UX header action. It competes with Save for attention, but Cancel is destructive-avoidance, not primary. Correction: demote to a plain blue text label per platform convention; keep primary emphasis on the right-side action.

**D3 — High · Header center · Key icon button**
The floating key/lock icon button between Cancel and the title has no visible purpose, no label, and ambiguous touch target (~40px with unclear hit bounds). It also breaks the title-centering: "New item" is not optically centered because of the asymmetric left cluster. Correction: give it an accessible name, confirm ≥44×44pt target, or move it into the body; center the title against the full header width.

**D4 — Medium · Save button contrast**
The disabled Save label appears light gray-green on dark green; even at 70% dim, the label-to-fill contrast should be verified ≥3:1 so the disabled state is legible (dark green on near-black background also risks the button shape blending into the canvas). Correction: keep the 0.7 dim but add a subtle border or use the dim on fill only, with label contrast preserved.

**D5 — Medium · Item content placeholder**
Placeholder text renders in a **monospace font** while the item-name field and all other labels use the sans-serif. Inconsistent typography suggests a code-style input that users didn't ask for. Correction: use the standard body font for the placeholder (monospace only if the field type actually requires it, e.g. TOTP seed).

**D6 — Medium · Save disabled-state clarity (content pattern)**
Green is the semantic success color; using green for the Save CTA is a color-role violation — green on a form implies completion/validation, but here the form is invalid. Correction: use the brand blue #175DDC for the primary CTA (dimmed when disabled), reserving green for success feedback (e.g., post-save toast).

**D7 — Low · Toggle row — "Secret"**
The enabled toggle is red/pink rather than a neutral or brand accent. Red is a destructive/danger semantic; a "Secret" toggle is not an error state. Correction: use brand blue for the on-state (or green only if the platform's success semantics genuinely apply, which here it doesn't — recommend blue).

**D8 — Low · Spacing rhythm**
Gap above the "Custom fields" card (~20px) differs from the ~12px rhythm used between the other list rows, creating uneven vertical rhythm between "Advanced options", "Custom fields", and the rows below. Correction: normalize to a single 12–16px stack spacing.

**D9 — Low · "Value visibility in the app · Full"**
Mixed static value ("Full") inside a chevron-disclosure row without visual distinction between label and current value; the value could be mistaken for part of the title. Correction: render the value in secondary/muted color per iOS settings-row convention.

**D10 — Low · Empty state under content field**
The "Note" chip is the only content-type affordance; with no other type chips visible, its singular placement looks orphaned below the large content field. Consider whether a type selector belongs adjacent to the field with clearer grouping, or confirm ≥44pt target height.

## Summary
Most severe: **D1** — the disabled Save state is not actually rendered at the specified 0.7 dim, so the state is misleading and taps appear broken. **D6** compounds it by putting the primary CTA in the success color rather than brand blue.
```

### doceditor-light (LIGHT, en — the document editor sheet — the 44dp tool buttons + the disabled Save)
```
# Clavis — Document Editor Sheet (Light, Mobile) — Defect Review

## D1 — Critical | Header, top-right
**What:** The Save button is a small green pill (~64×36dp) that appears fully opaque and enabled-looking, contradicting the stated spec of a disabled state at 70% opacity. Its green also reads as a generic success green rather than a disabled treatment of brand blue #175DDC.
**Why it harms usability:** A primary action rendered in saturated green with no visual damping invites taps that do nothing; users cannot tell the state is disabled, and green here conflicts with the semantic "success" role (Save is not a success confirmation).
**Correction:** Render Save at 70% opacity, desaturated/greyed per disabled style, keep ≥44dp height, and reserve green strictly for success feedback (e.g., post-save confirmation).

## D2 — High | Header, touch targets
**What:** Both header buttons (Cancel, Save) are ~36–40dp tall, below the 44dp minimum stated for this screen's tool buttons, and Cancel's bordered pill is visually heavier than the Save pill despite Cancel being the secondary action.
**Why:** Sub-44dp targets cause mis-taps; the secondary Cancel having a strong border + blue text outranks the primary Save, inverting the action hierarchy.
**Correction:** Enlarge both to 44dp minimum; make Cancel a plain blue text button (no border) and Save the filled primary.

## D3 — High | Toolbar, second row of tool buttons
**What:** The second toolbar row contains four buttons whose glyph slots show only tiny, nearly invisible marks (faint dots / stray characters) plus an "×". Three buttons appear blank or broken — likely list/indent/outdent/quote tools whose icons failed to render or are clipped.
**Why:** Unlabeled/unrendered controls are unusable and unpredictable; users cannot identify list or indent functions.
**Correction:** Restore proper glyphs (• list, ⇥/⇤ indent, ❝ quote) or add labels; ensure icon rendering is not clipped by the 44dp hit box.

## D4 — Medium | Toolbar, rows 1–2 alignment
**What:** Row 1 has 6 buttons left-aligned with trailing empty space; row 2 has 4 buttons left-aligned. The rows don't share a consistent grid width, and the "×" (clear-format, presumably) sits in row 2 mixed with formatting tools rather than grouped with destructive/clear actions.
**Why:** Inconsistent alignment and grouping slow scanning and cause wrong-button errors.
**Correction:** Align both rows to the same 6-column grid; move clear-formatting "×" to the end of row 1 or separate it with a divider.

## D5 — Medium | Toolbar glyph sizing/contrast
**What:** Symbols in row 1 (/, U, S, •, 1.) are thin and light-weight; the "•" bullet and "1." are especially low-contrast small glyphs inside large boxes.
**Why:** Low legibility of glyph labels slows recognition, especially at small sizes or in bright light.
**Correction:** Use a consistent icon set at ~20dp with ~4.5:1 contrast; render bullet/numbered-list as standard icons, not text glyphs.

## D6 — Medium | Editor body, line spacing
**What:** Within paragraphs, line spacing is tight ("The **bold** points… nuance." wraps with ~1.1–1.2 line height) while block spacing between paragraphs/bullets is comparatively large, producing uneven vertical rhythm.
**Why:** Tight intra-paragraph leading hurts readability of long credentials notes.
**Correction:** Set body line-height to ~1.4 with consistent paragraph margins.

## D7 — Medium | Footer meta row
**What:** "166 characters · 8 lines" sits close under the editor card and is small/low emphasis, but it's a plain left-aligned line floating in whitespace; it also lacks a live-update affordance visually (looks static).
**Why:** Ambiguous whether counts update while typing; weak anchoring looks like stray text.
**Correction:** Give it consistent padding tied to the card, style as caption, and ensure it updates live.

## D8 — Low | Segmented tabs (Plain text / Rich text)
**What:** The two-tab control is fine, but the selected "Rich text" blue text (#175DDC-like) on light blue fill is the only strong blue in the toolbar area; the unselected tab's label weight matches selected, weakening state distinction.
**Why:** Selected/unselected states are distinguished mainly by fill, not text weight/color.
**Correction:** Bump selected label to semibold and dim unselected to secondary grey.

## D9 — Low | Large empty region below meta row
**What:** ~40% of the screen below the character count is empty with no affordance (no keyboard-visible spacing logic, no "tap to continue editing" hint), making the sheet feel unfinished.
**Why:** Dead space without purpose reads as a layout bug on tall devices.
**Correction:** Let the editor card flex to fill available height, or anchor the meta row/keyboard accessory at the bottom.

**Note on the disabled state (per prompt):** As rendered, the disabled Save does not meet the intended legibility treatment — it shows as a fully saturated green enabled-looking pill rather than a 70%-opacity, clearly inactive control, which is itself the defect (D1).
```

### groupdetail-light (LIGHT, en — the group detail — the add-member CTA enlarged to 44dp + the member well)
```
# Clavis — Group Detail Review (Mobile, Light)

**F-01 — Critical — Header**
Title "FAKE Deploy s…" is truncated even with generous free space; an ellipsized group name defeats recognition in a credentials manager where names are the primary identifier. Fix: allow the title to wrap to two lines or shrink to fit (auto-size / marquee is not enough—prefer 2-line clamp).

**F-02 — High — Actions block ("Copy all as markdown" / "Share")**
Two stacked full-width primary-looking buttons compete for attention; "Copy all as markdown" is a solid brand-blue fill while "Share" is outlined — visual weight is inverted (Copy is a secondary utility here). Fix: demote Copy to outlined/tonal and reserve the filled blue for the primary task (add member / done). Also the trailing ellipsis in "Copy all as markdown" implies a dialog will open; none does. Remove "…".

**F-03 — High — Add-member CTA (Members card)**
The enlarged 44dp "+" is a floating square button pinned to the card's top-right, overlapping the visual rhythm of the header row and using a filled blue that's heavier than any other card action. Its purpose ("add member") is icon-only with no label — for a destructive-adjacent credential app, an unlabeled plus is ambiguous. Fix: use "Add member" text/tonal button aligned to the "Members" baseline, keeping ≥44dp height.

**F-04 — Medium — "Edit" link (header)**
"Edit" sits at the top-right as blue text with no chevron/state; tapping region is likely <44dp and it's ambiguous whether it edits the group or enters selection mode. Fix: give it 44dp min hit area and clarify scope ("Edit group" or use standard contextual menu).

**F-05 — Medium — Member rows: masked value truncation**
"GITHUB_TOKEN · FAKE-ghp-0000000…" truncates with an ellipsis directly against the copy button; the user cannot verify which credential is which beyond the label. Acceptable for secrets, but the label row itself ("FAKE GitHub token") duplicates the word FAKE with the group name — redundant. More importantly, there is no reveal/tap affordance indicated; rows look static. Fix: make row tap behavior explicit (chevron or pressed state) and rely on labels, not masked values, for differentiation.

**F-06 — Medium — Copy buttons inside member wells**
The copy icon buttons are inside bordered wells at roughly 40dp with a light-blue tint — they read as selected/toggled rather than as buttons. Fix: reduce tint or add border to match the "Share" outlined style; ensure ≥44dp.

**F-07 — Medium — "Not used yet" helper text**
Orphaned gray microcopy floating below the Members card with no association or icon. Ambiguous: unused what — group, credential, feature? Fix: attach it to its referent ("This group hasn't been used yet") or remove.

**F-08 — Medium — Delete button**
Full-width red-tinted destructive button placed immediately under content with no separation and no confirmation cue. On a screen listing live tokens, accidental taps are high-risk. Fix: add spacing/separator, use outlined destructive style, and require confirm dialog.

**F-09 — Low — "Credentials" chip**
A lone filter/tag chip floating under the header serves no visible function (nothing to filter on this screen). Fix: remove or move into the header as a subtitle.

**F-10 — Low — Missing green Save button**
Brief states a green disabled Save (70% opacity) should be present; it is absent entirely from the screen, so the dirty-state model is unclear. Fix: add the disabled Save per spec. On the specified state itself: 70% opacity green on light backgrounds keeps the label legible and unambiguously reads as disabled, though confirm it still meets 3:1 for the label text; if not, prefer a gray-green tonal fill over pure opacity.

**F-11 — Low — Bottom spacing**
Content ends high with a large empty region; Delete is not pinned, so one-handed reach puts the destructive action mid-screen rather than bottom-anchored. Fix: anchor Delete to the bottom safe area.
```

### rtl-library-light (LIGHT, fa RTL — the library tree in Farsi — the mirrored indent, shaped numerals, the vault chip)
```
# Clavis — Library Tree (fa, RTL, Light) Review

**Note up front:** the described green Save button does not appear anywhere in this screenshot, so its 70% disabled state could not be verified. Everything below is based on visible content.

---

**D1 — Critical — Vault/scope indicator missing**
Region: header / toolbar.
The "vault chip" called out in the spec is not present. There is no visual indication of which vault is open beyond the ambiguous "harness" text, which reads as a page title, not a vault scope chip. Users cannot confirm at a glance which vault they are browsing or searching — a real safety issue in a credentials manager.
**Fix:** add the vault chip adjacent to the title (e.g., pill labeled "harness" with vault icon, brand blue outline).

**D2 — High — RTL mirroring incomplete on list rows**
Region: item rows.
Expand chevrons sit at the **left** edge and drag handles float on the left outside the row, while metadata ("۲ هنموی · Credentials") is right-aligned. In an RTL layout, navigation chevrons should point right / sit at the trailing (left) edge, and the drag affordance should be mirrored. The result is a half-mirrored layout: the eye enters from the right but hits secondary metadata first.
**Fix:** mirror chevron/drag-handle placement; keep Latin item titles LTR-isolated inside RTL rows.

**D3 — High — Garbled/corrupted Persian strings**
Region: folder rows and "FAKE Grafana" row.
"۷ ویرگی" and "۲ هنموی" are not valid Persian words (likely rendering/shaping corruption or wrong glyphs — should presumably be something like "۷ موارد" / "۲ عنصر"). Also "FAKE Grafana" shows "Credentiـ" with a stray kashida. In a credentials tool, garbled labels destroy trust and can hide real metadata.
**Fix:** audit string tables and font shaping (Arabic-script fallback); correct the source strings.

**D4 — High — Shared badge clipped**
Region: "FAKE ..." (OpenAI) and "FAKE Gi..." rows.
The "مشترکی" chip is truncated/overlapping the title ("FAKE ..." is itself truncated to almost nothing) — the badge and title compete for the same narrow line and both lose. Reading the title becomes impossible.
**Fix:** reserve min title width; wrap the badge to the metadata line or truncate the badge with ellipsis last, title first.

**D5 — Medium — Excessive title truncation with available space**
Region: "FAKE Credentia…", "FAKE Grafan…", "FAKE Steam ac…".
Titles truncate aggressively even though row width allows more; sublines truncate mid-word ("Cre…", "FAKE…"). With near-duplicate "FAKE" names, users can't distinguish entries without opening them.
**Fix:** reduce copy-button footprint or move it to swipe action; allow 2-line titles; truncate sublines at a word boundary.

**D6 — Medium — Inconsistent row anatomy**
Region: list.
Some rows have expand chevrons (Grafana token row has none; Gmail row none), drag handles appear on item rows but with varying presence, and the "FAKE Deploy set" row has both chevron and handle while similar rows don't. Inconsistent affordances make the hierarchy (folder vs. item vs. nested item) unreadable.
**Fix:** one row template: chevron only for expandable nodes, handle only where reorder applies.

**D7 — Medium — Touch targets below 44–48dp**
Region: row chevrons, drag handles, "×" clear button in search.
These controls are visibly smaller than the primary blue "+" and copy buttons; chevrons and the clear button look ~32dp. Small targets cause mis-taps, dangerous when the adjacent action is a copy-to-clipboard of a secret.
**Fix:** expand hit slop to ≥44×44dp on all row/icon controls.

**D8 — Medium — Low-contrast secondary text and drag handles**
Region: metadata lines, handles.
Gray metadata on white rows (e.g., "Credentials · ۴۶۶۶۷۵۷") and the light-gray drag grips appear below 4.5:1 contrast. Hurts scanability and accessibility.
**Fix:** darken secondary text toward ~#5B6B7F; handles to a mid slate.

**D9 — Low — Search icon on wrong side for RTL**
Region: search field.
Magnifier sits at the left (LTR convention) while the placeholder "جستجو" is right-aligned. RTL convention places the leading icon at the right.
**Fix:** mirror the icon to the right of the field.

**D10 — Low — Sorting and filter controls unlabeled**
Region: toolbar.
The sort (⇅) and filter (✕?) icon buttons have no labels or state indication; ✕ next to + is ambiguous (clear filters? close?). Also the ✕ is redundant unless a filter is active — no active-filter state is shown.
**Fix:** show ✕ only when a filter is active; add state indication on the sort button.

---

**Summary:** 1 Critical, 3 High, 4 Medium, 2 Low. The most urgent items are the missing vault chip (D1) and the corrupted Persian strings (D3), followed by the half-mirrored RTL rows (D2) and badge clipping (D4).
```

### rtl-settings-light (LIGHT, fa RTL — the settings screen in Farsi — rows, radio pills, switches)
```
# Clavis — Settings Screen (fa, RTL, Light) Review

**F-01 · High · Tab segmented control** — RTL order is inverted. "سیستم" (the first/default option) sits leftmost while it should be the rightmost item in a Persian segmented control; the visual scan order (right→left) reads "تاریک، روشن، سیستم". Correction: mirror the segment order for RTL so the first option is rightmost.

**F-02 · High · Typography/copy — "عبددهای فارسی"** — Clear typo: reads "عبددهای" instead of "اعداد" (Persian numerals). This is the feature name; a typo in a settings label undermines trust in a credentials manager. Correction: "اعداد فارسی".

**F-03 · High · Direction/chevrons** — All disclosure chevrons point right (→ ">"), which in RTL implies "forward = left". Users read them as "back". Correction: mirror chevrons to point left in RTL (or use platform-mirrored icons).

**F-04 · Medium · Color roles — green toggles** — Both switches use saturated green as the "on" color. Green is reserved as the semantic success color; interactive/on-state should use brand blue #175DDC (as the selected pills correctly do). This creates inconsistent affordance language and risks users reading toggles as "success" states. Correction: recolor switch track/thumb active state to #175DDC.

**F-05 · Medium · Mixed-direction row — "گاوصندوق‌ها Main"** — The Latin word "Main" is wedged between the Persian label and the chevron; with the right-pointing chevron the reading order is ambiguous ("Main" looks like it modifies the wrong side). Correction: localize the label (e.g., "اصلی") or place the Latin tag in a consistent trailing meta slot with explicit bidi isolation.

**F-06 · Medium · Destructive action — trash icon** — The delete/language-level trash icon is a small, low-contrast gray glyph inline with a navigation row. Small hit area (~24px, below 44/48dp), easily mis-tapped next to a nav chevron, and destructive action lacks separation. Correction: move it to a detail screen or add ≥44dp target, red tint, and spacing/separator from the chevron.

**F-07 · Medium · Missing Save control** — The spec defines a green Save button in a disabled state (70% opacity), but no Save button appears on screen; the card ends at "هدرسانی پشتیبان" and only footer text follows. Either it's clipped or omitted — users get no explicit commit point for the toggles/segment choices. Correction: ensure the disabled Save button is rendered (70% opacity, legible label) or confirm settings auto-save and remove the spec.

**F-08 · Low · Touch targets on switches** — The switch controls appear visually compact (~small track); with descriptive text below each label, the tappable row region is unclear. Correction: make the full row (label + description) toggleable with ≥48dp height.

**F-09 · Low · Row height inconsistency** — Rows inside the vault card and export card have noticeably different vertical padding (e.g., "سطح زبان و بازیابی" row is tighter than "دروردبیری پشتیبان"). Correction: normalize row min-height and padding tokens across cards.

**F-10 · Low · Footer contrast** — The two-line gray footer text ("پرونده‌های خارج‌بر…" / "آیتم‌ها…") sits on light background at what appears to be ~3:1 or lower contrast at very small size. Correction: raise to ≥4.5:1 and/or increase size to 12–13sp.

**Note on disabled state:** No disabled Save button is actually visible in this screenshot (F-07), so its 70%-opacity legibility cannot be assessed — once rendered, 70% opacity on green with a dark label should remain readable.
```

### rtl-doceditor-dark (DARK, fa RTL — the document editor in Farsi dark — the toolbar + composer)
```
## Defect Findings

**D1 — High | Composer body region | Wrong script/direction for locale**
The document content ("FAKE Launch brief 🚀", "Ship checklist:", "Signed, the FAKE crew") is English LTR while the app locale is fa-RTL. Title is left-aligned instead of right-aligned. Users in a Persian locale expect the editor caret, alignment, and placeholder content to start from the right. Correction: seed the document in Persian, set `dir="rtl"`/`text-align: right` on the composer, and right-align the title.

**D2 — High | Bottom status line | Word-count alignment and clipping risk**
"۱۶۶ واژه · ۸ خط" is placed at the far left edge with almost no bottom margin. In RTL, metadata should align to the right (or mirror under the composer), and the line sits dangerously close to the screen edge, risking clipping on notched devices. Correction: right-align the status line and add ≥16px bottom inset respecting safe areas.

**D3 — High | Save button (top-right region) | Disabled state not semantically clear**
The green button renders at 70% opacity but is otherwise a fully saturated brand-green CTA in the primary action slot. A 70%-opacity solid green still reads as "active save" — users will tap it and conclude the app is broken when nothing happens. Correction: keep the 70% opacity but desaturate the green toward the slate surface (e.g., green-tinted gray fill, muted text) and/or add a disabled accessibility state; green at full chroma should be reserved for the enabled success state.

**D4 — Medium | Tab row (عنوان / متن ساده) | Selected-tab contrast and state ambiguity**
The selected tab uses brand blue #175DDC text on a dark slate fill. #175DDC on dark slate is roughly 3:1 contrast — below 4.5:1 for small text — and the blue-on-dark pill looks similar in weight to the unselected gray tab, so selection state is weak. Correction: lighten the selected text (e.g., #6FA0F0) or add a stronger fill/border indicator; per brand rules, use the blue as a border/fill accent rather than small text color in dark mode.

**D5 — Medium | Formatting toolbar | Ambiguous glyph icons and undersized touch targets**
The "S" for strikethrough is a bare letter indistinguishable from text, and the two bottom-left keys ("•"-style) look like placeholder dots rather than recognizable bullet/quote/indent glyphs — users can't predict what they do. Several keys measure ~36–40px, below the 48dp Android minimum. Correction: use proper strikethrough/quote/indent icons, and expand key hit areas to ≥48dp with padding.

**D6 — Medium | Bullet list in composer | List markers on wrong side**
Bullet dots render on the left of the list items even though the app is RTL (they should appear on the right in Persian documents). Mixed-direction rendering also leaves the list flush-left while the signature line is flush-right, creating ragged, inconsistent alignment. Correction: apply RTL list styling (`padding-right`, markers on the right) and consistent paragraph alignment.

**D7 — Medium | Composer blockquote row (toolbar, second row) | Inconsistent key sizing/spacing**
The second toolbar row has 4 keys of differing widths with a large empty gap on the right, breaking the grid rhythm of row one (6 evenly sized keys). Correction: match key widths/heights to row one and distribute symmetrically.

**D8 — Low | Cancel button (top-right… actually top-left in mirrored layout) | Contrast of blue "لغو"**
The "لغو" text uses the same dark-mode blue as D4; at small text size it's borderline for contrast and its white outline pill makes it compete with the tabs below. Correction: lighten to a blue-300 tone or reduce the border emphasis so it doesn't rival the primary action's visual weight.

**D9 — Low | App bar | Save and title vertical rhythm**
The Save pill and title sit high with generous top padding while the tab row below is tightly packed — the header feels vertically unbalanced. Correction: normalize 12–16px vertical padding across app-bar elements.

Note on the disabled state per brief: the 70% opacity does keep the green legible against the dark slate background — the legibility of the label is fine; the problem (D3) is state perception, not contrast.
```

### small-library-light (LIGHT, en at 360x740 — the library on the small-device walk — the tab bar at the 44dp floor)
```
# Clavis Library Screen — Visual/UX Review (360×740, light)

**Note first:** the brief describes a disabled green Save button, but no Save button (or tab bar) is present in this screenshot — the list runs off the bottom edge with no navigation floor. Findings below are from what is actually rendered.

---

**D1 — High | Row titles | Critical truncation caused by fixed furniture**
Every entry title is ellipsized extremely early ("FAKE Cred…", "F…", "FA…", "FAKE Stea…"). One row's entire name is reduced to a single letter ("F…"). Cause: the always-visible drag handle (≈32dp), fixed-width icon chip, and the copy button consume ~180dp, leaving the title less than half the row width. Users cannot distinguish "FA…" from "F…" entries — in a credentials manager, misidentifying a credential is a real risk. **Fix:** hide drag handles until edit/long-press mode (standard iOS/Material pattern), and let the copy affordance collapse into the row's press state; give titles the reclaimed width.

**D2 — Medium | Drag handles | Persistent affordance with no mode**
Six-dot handles are shown on every row in a browsing context, implying the list is always reorderable. This adds visual noise, steals width (see D1), and creates ambiguous touch overlap with the row itself. **Fix:** reveal handles only in an explicit "Edit" state.

**D3 — Medium | Secondary metadata | Same truncation disease, inconsistent content**
Subtitle truncation is arbitrary and inconsistent: "GITHUB_TO…", "2 members · Cr…", "Credentials · FA…", "Credentials · …". Mixed value types (member counts vs. key names vs. folder paths) with no visual differentiation make rows scan poorly. **Fix:** fix one metadata schema per row type (e.g., "Folder · N members") and prioritize the most distinguishing token before the ellipsis.

**D4 — Medium | Copy buttons | Weak affordance contrast & unclear state**
The per-row copy buttons are white-on-white with a pale blue stroke — they read as disabled or decorative, and provide no pressed/copied feedback visible in any state. Contrast of the glyph against the white card is borderline (~2:1). **Fix:** increase glyph contrast (brand blue #175DDC or neutral 600), add a "Copied" toast/snackbar or transient state change on tap.

**D5 — Medium | Bottom edge | No tab bar / no scroll floor**
The context specifies a tab bar at a 44dp floor, but the list content bleeds off the bottom of the viewport with no navigation bar, no fade/gradient, and no safe-area padding. The last row ("FAKE Rest…") is clipped mid-title. **Fix:** reserve the tab bar zone with content inset (`padding-bottom: tabbar + 8dp`) so list items never clip under navigation.

**D6 — Low | Nested cards | Ambiguous containment**
The "Credentials · 7 entries" header card visually nests rows inside it, but subsequent rows (FAKE Deplo…, etc.) sit outside at the same elevation with their own expansion chevron. It's unclear which rows belong to the "Credentials" group. **Fix:** either indent grouped children consistently or use a single flat list with group headers as section dividers.

**D7 — Low | Header row | Mixed corner radii**
The search field uses a fully-rounded pill, the +/sort/filter buttons use a different radius, and the list cards use a third. Three radius tokens on one screen reads as unpolished. **Fix:** standardize on one radius (e.g., 12dp) for interactive chips/cards, pill reserved for the search field only.

**D8 — Low | "Shared" pill placement | Overlaps truncated title**
The "Shared" badge sits immediately after an already-truncated title ("F…", "FA…"), competing for the tiny remaining space and making the badge look like part of the name. **Fix:** move the Shared badge to the trailing edge (above/below the copy button) or render it as a tinted dot/icon before the subtitle.

**D9 — Low | Top header | Lowercase "harness" with dropdown affordance**
The screen title is lowercase while all other labels are capitalized ("Search", "Credentials"); inconsistent typography hierarchy, and the caret is small (~20dp effective target) for a container-switcher that is a primary navigation action. **Fix:** capitalize the title, expand the tappable area to the full title block (≥44dp height).

**D10 — Low | Icon button targets | Sort/filter buttons below 44dp height**
The two icon buttons next to search appear ≈40dp tall — under the 44dp floor called out in the brief. Tight for gloved or one-handed use. **Fix:** enforce 44×44dp minimum for all top-bar icon buttons.

---

**On the disabled Save state (per brief, not visible here):** a 70%-opacity green Save button is the right approach for a disabled state in light mode — it stays legible against white while clearly signaling non-interactivity — provided the label keeps ≥4.5:1 effective contrast after the opacity reduction.
```

## Adjudication rides DECISIONS §167 — every critical/high finding is pixel-checked before any fix.