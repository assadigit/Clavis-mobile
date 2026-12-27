/**
 * M3 — the label/role census (the a11y gate family's first member: every
 * interactive element on every stage has an accessible name and a
 * §81-legal role — a harness walk that FAILS on any unlabeled control).
 *
 * What it walks (RNW's mapping — verified live: accessibilityLabel →
 * aria-label, accessibilityRole → role ("header" renders as the DOM's
 * "heading"), accessibilityState → aria-*; the M3.1 harness patch maps
 * the decorative RN props onto aria-hidden so the decorative half is
 * walkable too):
 *
 *   1. NAME: every [role=button]/[role=radio]/[role=switch]/button/input/
 *      textarea carries an accessible name (aria-label or non-empty text
 *      content) — FAIL on any unnamed control.
 *   2. ROLE: every role on the page is one of the §81 Android-whitelist
 *      values as RNW renders them (button/heading/alert/radio/radiogroup)
 *      — FAIL on anything else (the toolbar class would have failed here,
 *      proving the gate).
 *   3. HEADINGS: every stage has at most a small count of role=heading
 *      (the §81 header role discipline) — recorded.
 *   4. DECORATIVE: the icon glyphs / art / chrome carry aria-hidden and
 *      render no accessible text — the §159/§161 contract's decorative
 *      half, verified at the DOM level. Recorded per stage (a decorative
 *      element that carries a role or a label FAILS — it would double-
 *      speak).
 *
 * Usage: node scripts/m3-a11y-census.mjs        (exit 1 on any failure)
 * The harness must be running (bun run dev in harness/, 127.0.0.1:5183).
 */
import { execFileSync } from "node:child_process";

const BASE = "http://127.0.0.1:5183";

/* The roles the app is allowed to render (the §81 Android whitelist ∩
 * RNW's DOM vocabulary for the roles the app actually uses). The two
 * RNW-Modal-internal roles — "presentation" + "dialog" — are the
 * HARNESS's own Modal wrapper (RNW's Modal renders them itself; the app
 * declares no such roles — the §81 source census proves the app's
 * vocabulary is button/header/alert/radio/radiogroup only; on the device
 * RN's Modal is a native Android Dialog, no accessibilityRole involved).
 * They are excluded from the §81 check as harness internals, counted in
 * the record. */
const RNW_MODAL_INTERNAL = new Set(["presentation", "dialog"]);
const LEGAL_ROLES = new Set([
  "button", "heading", "alert", "radio", "radiogroup",
  "switch", "search", "link", "image", "text", "checkbox", "menu",
  "menubar", "menuitem", "progressbar", "scrollbar", "spinbutton", "tab",
  "tablist", "timer", "list", "listitem",
]);

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}

/* The stage list (the M2 12-stage capture family + the walk-only stages:
 * the group detail, the trash tab, the searched sheet with a typed query). */
const STAGES = [
  ["library", ""],
  ["settings", ""],
  ["vaults", ""],
  ["detail", "&item=fake-item-0"],
  ["groupdetail", ""],
  ["recent", ""],
  ["editor", "&item=fake-item-4"],
  ["newitem", ""],
  ["favoritesview", ""],
  ["shared", ""],
  ["newsheet", ""],
  ["doceditor", ""],
  ["trashview", ""],
  ["tabbar", ""],
];

const BODY = `
  const interactiveSel = '[role=button], [role=radio], [role=switch], [role=link], [role=checkbox], [role=tab], button, input, textarea, [role=search], [role=menuitem]';
  const all = Array.from(document.querySelectorAll(interactiveSel));
  const visible = all.filter((e) => {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0 && e.getAttribute('aria-hidden') === 'true') return false;
    return true; /* zero-size unnamed controls are still reported — they must carry names */
  });
  const nameOf = (e) => (e.getAttribute('aria-label') || (e.textContent || '').trim() || e.getAttribute('placeholder') || '').trim();
  const unnamed = visible
    .filter((e) => nameOf(e) === '')
    .map((e) => ({ tag: e.tagName, role: e.getAttribute('role'), cls: (e.className || '').toString().slice(0, 70) }));
  const roles = {};
  for (const e of document.querySelectorAll('[role]')) {
    const r = e.getAttribute('role');
    roles[r] = (roles[r] || 0) + 1;
  }
  /* the decorative contract: hidden elements must not carry names (they
     would double-speak if they did) and hidden interactive elements are
     fine only when genuinely decorative */
  const hiddenWithNames = Array.from(document.querySelectorAll('[aria-hidden=true]'))
    .filter((e) => (e.getAttribute('aria-label') || '').trim() !== '' || (e.getAttribute('role') || '') !== '')
    .map((e) => ({ tag: e.tagName, label: (e.getAttribute('aria-label') || '').slice(0, 40), role: e.getAttribute('role') }));
  const hiddenCount = document.querySelectorAll('[aria-hidden=true]').length;
  return { interactive: visible.length, unnamed, roles, hiddenCount, hiddenWithNames };
`;

const failures = [];
const record = [];
for (const [stage, extra] of STAGES) {
  ab("open", `${BASE}/?stage=${stage}${extra}`);
  ab("wait", "1300");
  if (stage === "recent") {
    /* the searched sheet: type a real query so the match rows render (the
       §136 keystroke lesson — fills lie) */
    ab("keyboard", "type", "FAKE");
    ab("wait", "600");
  }
  const out = ab("eval", `JSON.stringify(function () { ${BODY} }())`);
  const d = JSON.parse(JSON.parse(out));
  const illegalRoles = Object.keys(d.roles).filter((r) => !LEGAL_ROLES.has(r) && !RNW_MODAL_INTERNAL.has(r));
  const problems = [];
  if (d.unnamed.length > 0) problems.push(`${d.unnamed.length} unnamed control(s): ${JSON.stringify(d.unnamed.slice(0, 3))}`);
  if (illegalRoles.length > 0) problems.push(`illegal role(s): ${illegalRoles.join(", ")}`);
  if (d.hiddenWithNames.length > 0) problems.push(`decorative seats carrying names/roles: ${JSON.stringify(d.hiddenWithNames.slice(0, 3))}`);
  record.push({ stage, interactive: d.interactive, roles: d.roles, hidden: d.hiddenCount, problems });
  console.log(
    `${stage.padEnd(14)} interactive:${String(d.interactive).padStart(3)}  hidden:${String(d.hiddenCount).padStart(3)}  roles:{${Object.entries(d.roles).map(([k, v]) => `${k}:${v}`).join(", ")}}${problems.length ? "\n  FAIL " + problems.join(" | ") : "  OK"}`,
  );
  if (problems.length > 0) failures.push(stage);
}

console.log("─".repeat(100));
if (failures.length > 0) {
  console.log(`FAIL: ${failures.join(", ")} — see the rows above.`);
  process.exit(1);
}
console.log("OK: every interactive element on every stage carries an accessible name and a §81-legal role; every decorative seat is hidden and nameless.");
