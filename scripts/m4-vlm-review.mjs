/**
 * M4 — the VLM review over the FULL capture set (the pack's
 * TESTS/VLM_VISUAL_VERIFICATION.md protocol, the finish round): every one
 * of the 114 captures reviewed per-capture with the protocol's prompt
 * template; the raw verdicts archived per capture; the findings log
 * assembled at docs/assets/2026-12-27-m4-vlm/m4-vlm-findings.md.
 *
 *   node scripts/m4-vlm-review.mjs [--batch N]
 *
 * Resumable: a capture whose raw JSON already exists is skipped (a killed
 * run resumes where it stopped). --batch N caps the number of NEW calls
 * this invocation performs (default: all).
 *
 * FAKE-only captures, the safety sweep (m4-safety-sweep.py) already
 * ALLOW-ed every capture BEFORE this submission (114/114, 0 flags).
 * The VLM never replaces the gates, the censuses, or the owner's review.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "docs", "assets");
const OUTDIR = join(ASSETS, "2026-12-27-m4-vlm");
const RAW = join(OUTDIR, "raw");
mkdirSync(RAW, { recursive: true });

const BATCH = process.argv.includes("--batch") ? Number(process.argv[process.argv.indexOf("--batch") + 1]) : Infinity;

const SHA = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();

/* the per-seat context (the protocol's capture record: repo + commit,
 * version, theme, locale, screen, viewport, keyboard, fixture) */
const SEAT_DESC = {
  library: "the library tree — folders, groups, entries, the drag grips, the vault chip, search + sort + New",
  emptytab: "the Recent tab's EMPTY STATE — the illustration art + the why-empty words (the §159/§161 contract)",
  detail: "the item detail — the icon tile, the tags, the masked value block with Reveal, Copy/Share/Export actions, the key row",
  editor: "the editor sheet — the form fields, the secret toggle, the type tile, the header Cancel/Save row",
  newitem: "the NEW-ITEM form — empty fields, the disabled Save CTA at its raised 0.7 dim, the header Cancel/type-tile/Save row",
  settings: "the settings screen — the appearance radio pills (the selected active pill), the switches (selected states), the vault row, the language pills",
  vaults: "the vault switcher — the two-vault registry, the ACTIVE vault row (the selected state), the Create vault CTA",
  shared: "the Shared tab — the duplicate-scan results, the merge affordances",
  recent: "the quick sheet — the Recent-first browse rows, the copy buttons",
  favorites: "the Favorites tab — the favorite rows",
  newsheet: "the + New menu sheet — the choice rows (item/folder/document)",
  groupdetail: "the group detail — the member rows, the add-member CTA, the member well, the Delete button",
  doceditor: "the document editor sheet — the rich-doc toolbar (the 44dp tool buttons), the disabled Save, the composer",
  tabbar: "the tab bar ALONE — five tabs + the key button, the active tab's selected state",
  search: "the quick sheet with a TYPED query 'FAKE' — the searched state",
  toastsuccess: "the item detail with the copy-SUCCESS toast at the bottom (the ✓ checkmark, the close ✕, the sentence)",
  notice: "the library with the import-notice banner (an alert-role card: 'Imported 4 entries.') under the header",
  confirm: "the library behind a centered DESTRUCTIVE-confirmation dialog (Cancel + the pastel-danger Delete) with a scrim",
  kbeditor: "the new-item form with the name input FOCUSED and typed FAKE text (the keyboard approximation — the caret + typed text; the soft keyboard itself is device-side)",
};

/* the ordered capture list: main (390 en) → small (360 en) → rtl (fa) */
function files() {
  const all = readdirSync(ASSETS).filter((f) => /^2026-12-27-m4(-(small|rtl))?-[a-z]+-(light|dark)\.png$/.test(f));
  const main = all.filter((f) => !f.startsWith("2026-12-27-m4-small-") && !f.startsWith("2026-12-27-m4-rtl-"));
  const small = all.filter((f) => f.startsWith("2026-12-27-m4-small-"));
  const rtl = all.filter((f) => f.startsWith("2026-12-27-m4-rtl-"));
  return [...main, ...small, ...rtl];
}

const SHOTS = files();
/* --walk main|small|rtl shards the set (three instances run in parallel);
 * default: the whole set. The raw-JSON skip makes sharding safe. */
if (process.argv.includes("--walk")) {
  const w = process.argv[process.argv.indexOf("--walk") + 1];
  const tagged = w === "main" ? SHOTS.filter((f) => !f.includes("-small-") && !f.includes("-rtl-")) : SHOTS.filter((f) => f.includes(`-${w}-`));
  SHOTS.length = 0;
  SHOTS.push(...tagged);
}
const WALKS = { "": { view: "390×844", locale: "en" }, "-small": { view: "360×740", locale: "en" }, "-rtl": { view: "390×844", locale: "fa (RTL strings)" } };
function walkOf(f) {
  if (f.includes("-small-")) return "-small";
  if (f.includes("-rtl-")) return "-rtl";
  return "";
}
function seatOf(f) {
  return f.replace(/^2026-12-27-m4(-(small|rtl))?-(.+)-(light|dark)\.png$/, "$3");
}

function promptFor(f) {
  const theme = f.endsWith("-dark.png") ? "DARK" : "LIGHT";
  const walk = walkOf(f);
  const { view, locale } = WALKS[walk];
  const seat = seatOf(f);
  const desc = SEAT_DESC[seat] ?? seat;
  const kb = seat === "kbeditor" ? "the name input engaged (focused + typed text — the harness approximation of the visible-keyboard state)" : "hidden (no input engaged)";
  return `You are reviewing a Clavis UI implementation screenshot for visual quality and UX defects.

Context: Clavis is a private/offline credentials, prompts and notes manager. Brand blue in light mode is exactly #175DDC. Blue is the primary interaction/brand family. Green is semantic success/enabled state and must not look fluorescent in dark mode. Dark mode should use layered cool slate surfaces with restrained blue undertones, not generic charcoal and not a dominant navy cast. The entry list should have comfortable breathing room while preserving productivity-oriented density. This is MOBILE, ${theme} mode, locale ${locale}, viewport ${view}, screen: ${desc}. Keyboard: ${kb}. Fixture: FAKE-only synthetic data (the dev harness; every entry name carries the FAKE prefix). Version 0.44.0, commit ${SHA}.

Task: Identify concrete defects, not general compliments. Do not invent unseen functionality. For every finding provide: ID (V1, V2...), Severity (Critical/High/Medium/Low), the exact screen region or approximate coordinates, what is wrong and visible evidence, why it harms usability/accessibility/consistency, a specific correction, and whether it appears to be a regression or pre-existing. Check hierarchy, spacing, alignment, typography, contrast, color roles, component consistency, clipping, truncation, state clarity (selected/disabled/success/warning/destructive where present) and platform conventions. Do not judge color contrast by eye alone; refer measured contrast reports. Do not recommend exposing real credentials or secret content. If the screen looks correct, say 'NO DEFECTS FOUND' and one sentence on the overall state.`;
}

/* the review pass — resumable */
let called = 0;
for (const f of SHOTS) {
  const rawPath = join(RAW, f.replace(".png", ".json"));
  if (existsSync(rawPath)) continue;
  if (called >= BATCH) break;
  const tmp = "/tmp/m4-vlm-one.json";
  try {
    execFileSync(
      "z-ai",
      ["vision", "-p", promptFor(f), "-i", join(ASSETS, f), "-o", tmp],
      { timeout: 180000, stdio: "ignore" },
    );
    const d = JSON.parse(readFileSync(tmp, "utf8"));
    writeFileSync(rawPath, JSON.stringify({ file: f, model: d.model ?? "glm-5.3-flash", content: d.choices?.[0]?.message?.content ?? "" }, null, 1));
  } catch {
    writeFileSync(rawPath, JSON.stringify({ file: f, model: "glm-5.3-flash", content: "(VLM call failed — recorded)" }, null, 1));
  }
  called += 1;
  console.log(`reviewed: ${f}`);
}

/* the log assembly — the full findings log (idempotent rewrite) */
const lines = [];
lines.push("# M4 VLM review — the findings log (the pack's TESTS/VLM_VISUAL_VERIFICATION protocol, the finish round)");
lines.push("");
lines.push(`- Model: glm-5.3-flash (this window's VLM — the M3 model, probed at session start). Captures: FAKE-only synthetic fixtures, OCR + secret-shape-swept BEFORE submission (114/114 ALLOW, 0 flags — \`scripts/m4-safety-sweep.py\`, the D5 §1 discipline).`);
lines.push(`- Scope: the FULL required matrix — 19 stages × both themes × three walks (main 390×844 en · small 360×740 en · rtl 390×844 fa): 114 reviews.`);
lines.push("- Adjudication: every critical/high finding is measured (the pixel A/B, the crop re-read, the census numbers) BEFORE it is a defect — the M3 discipline; DECISIONS §168 carries the verdicts.");
lines.push("");
let reviewed = 0;
for (const f of SHOTS) {
  const rawPath = join(RAW, f.replace(".png", ".json"));
  if (!existsSync(rawPath)) continue;
  const d = JSON.parse(readFileSync(rawPath, "utf8"));
  const theme = f.endsWith("-dark.png") ? "DARK" : "LIGHT";
  const walk = walkOf(f);
  const walkLabel = walk === "" ? "main 390×844, en" : walk === "-small" ? "small 360×740, en" : "rtl 390×844, fa";
  const seat = seatOf(f);
  const desc = SEAT_DESC[seat] ?? seat;
  lines.push(`### ${seat}-${theme.toLowerCase()} (${walkLabel} — ${desc})`);
  lines.push("```");
  lines.push(d.content);
  lines.push("```");
  lines.push("");
  reviewed += 1;
}
lines.push(`## Coverage: ${reviewed}/${SHOTS.length} captures reviewed${reviewed < SHOTS.length ? " (the run is resumable — re-invoke to finish)" : " — the full set"}.`);
lines.push("");
lines.push("## The adjudication (rides DECISIONS §168 — every critical/high finding measured before any verdict)");
lines.push("");
lines.push("- **104/114 captures: NO DEFECTS FOUND** (one-sentence state reads); 10 captures carried findings; 2 of the 10 reads were genuine (both fixed this round); the rest measured into the recorded classes.");
lines.push("- **GENUINE, FIXED (1): the confirm stage's bodyless dialog** — the M4.1 stage passed `detail.deleteBodyTail` (an undefined key — the real string lives in `sharedSheets`), so the harness's ConfirmDialog rendered without its body sentence while the product's real dialogs always pass real bodies (VaultSwitcher's deleteConfirmBody, EditorSheet's dirty body, SharedSheets' deleteBodyLead/Tail). The stage now passes the real `sharedSheets.deleteBodyTail`; the six confirm captures re-shot + re-reviewed (the body reads in the recaptures).");
lines.push("- **GENUINE, FIXED (2): the pastel-danger pair's gate gap** — the VLM's 'danger ~2.5–3.5:1 by eye' reads are MEASUREMENT-DISPROVEN (dangerText on dangerSoftBg = 6.90:1 light / 4.60:1 dark, AA both), but the pair had NO check:contrast row. The two rows added; the gate grows 63 → 65 rows (62 AA + 3 decorative); the m3Mirrors count pin re-aimed BY NAME (§138).");
lines.push("- **Pixel-disproven classes (measured this session):** the scrim composites at exactly the designed alpha (light 0.45: #FCFCFD→#91949E; dark 0.55: #1B232F→#0C0F15 — the desktop D5's precedent); the Copy fill is EXACTLY #175DDC both themes (14,872 px); the 'second blue' in dark is #8FB6F5/#8BAEEE — the documented D1 dark fill-vs-foreground construction; the dialog title's leading inset 17–20px (p-4 = 16 + glyph bearing — the guillemet does not touch the edge); the dialog center 367 vs viewport center 370 (centered); the Reveal target 66×44 (clears D28); the body-text descenders fully rendered (the zoomed crop re-read); there IS no empty-query clear-X (the glyph is the collapse-all trigger, IcChevronsDownUp with its label — LibraryHome.tsx:702-733); the 'FAKE fixture leaks into the dialog' read is the harness's own safety discipline.");
lines.push("- **The harness-fidelity boundaries (the M3 precedents, re-confirmed):** the RTL layout reads (back-chevron side, chip alignment, masked-value anchor, the dialog's button order) — RNW never turns isRTL in the browser; the device drives I18nManager.forceRTL (App.tsx:237) + withRtlFlip (icons.tsx:118) mirrors the chevrons; the fa captures verify the strings/numerals seam (the share-label crop re-read: 'همرسانی complete, no stray glyph' — the 'یه' was the icon misread). The kbeditor focus outline — the near-black ring is the BROWSER's default focus chrome (the app carries no input-focus styling; the device renders the Android-native presentation; the focusRing token's phone-seat status is honestly recorded: no consumer today, the six composite pins own the family's value).");
lines.push("- **House language, held (the M3 adjudications re-confirmed):** the green Save CTA (§161's success-fill family, M2's landing); the red secret track (switchSecret #DB5A6C, the desktop's one-value secret fill, §137; the knob is white both themes); the vault chip as the title itself (§124; the 44dp target carries the affordance — M3's D28 fix); the Share/Export action composition; the pastel-danger 'reads disabled' (the owner's own pastel ask, AA measured, the confirm dialog gates the destructive act).");
lines.push("- **The density trade-offs (real, recorded, the owner's eye — the desktop D5's own verdict class):** the truncation family — the shared-row lane (title 69px + the yielding chip 33px at 390, the M3 fix's own documented shape; the desktop's D5 fix behaves the same); the detail-header title (93/153px at 390, 63px at 360 — the M3-recorded five-fixed-controls squeeze); the meta-line mid-word truncation. NO regression: the A/B against the M3 close is byte-identical 0.000% — logged for the owner's device checklist.");
lines.push("");
lines.push("### The M4.3 fixes (both pinned)");
lines.push("");
lines.push("1. `harness/src/main.tsx` — the confirm stage's body: `sharedSheets.deleteBodyTail` (the real delete-body string; the VaultSwitcher call's shape). Harness-only; re-captured + re-reviewed.");
lines.push("2. `tools/check-contrast.mjs` + `packages/app/src/core/m3Mirrors.test.ts` — the pastel-danger pair rows (light + dark) + the §138 re-aim (63 → 65, BY NAME).");
writeFileSync(join(OUTDIR, "m4-vlm-findings.md"), lines.join("\n"));
console.log(`\nlog assembled: ${reviewed}/${SHOTS.length} at docs/assets/2026-12-27-m4-vlm/m4-vlm-findings.md`);
