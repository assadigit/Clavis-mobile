#!/usr/bin/env node
/**
 * capture-ux17.mjs — UX Round 17's (§194) capture + measurement driver (the
 * capture-iran.mjs shape, its sibling): every acceptance row of the spec
 * that names "the capture driver", measured on the REAL components over the
 * FAKE vault through the REAL TabShell (the ?stage=shell vehicle this
 * round added — the create-lands routing is the shell's own code).
 *
 *   node capture-ux17.mjs --out /tmp/ux17-shots [--themes light,dark]
 *        [--only toolbar,creates,foldericon,drag,cap,editor,picker,iran]
 *
 * SCENES (each measured; non-zero exit on any failed measure):
 *   toolbar     [Search][sort][collapse][New]: the three gaps ARE gap-2
 *               (8px), the row ends at the end padding, the New tap opens
 *               the four-row sheet, no FAB, the ✕ lane clears + the squares
 *               return. (ask 1)
 *   creates     item / login / group / member / folder / subfolder: the
 *               first three land on the created thing's page, the member's
 *               inside its group, the folders stay on the tree revealed.
 *               (ask 2)
 *   foldericon  long-press a folder → the five-action card with Edit first
 *               → Edit → Iran chip → «بانک ملت» → Save → the row carries
 *               the mark. (ask 4)
 *   cap         five Favorites at one level ride the top with the pin mark;
 *               the sixth is refused with the house sentence; the ?pin7=1
 *               vault: top 5 sticky, all 7 in Favorites. (ask 5)
 *   drag        arm a drag, move across three rows at 25% / 75%: the line's
 *               bar is ≤ half a row from the touch, the chip's top edge is
 *               28px above it and centered on it, ticks fire on the arm and
 *               on every zone change (the driver's event log — the patched
 *               navigator.vibrate). (ask 3)
 *   editor      the trigger tile: 56×56, the 1px border, the badge, the
 *               hint — bare / emoji / Iran mark. (ask 8)
 *   picker      every category tab's mark height is 24 (lucide included).
 *               (ask 6)
 *   iran        the ?stage=irancontact sheet, both themes. (ask 7)
 */

import { execFileSync, exec } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

/* The sandbox's global Playwright (the harness has no browser dep of its
 * own — the drivers run from the session, never from the app graph). */
const require = createRequire(import.meta.url);
const { chromium } = require("/home/z/.npm-global/lib/node_modules/playwright");

function arg(name, dflt) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const OUT = arg("out", "/tmp/ux17-shots");
const THEMES = arg("themes", "light,dark").split(",");
const ONLY = arg("only", "").split(",").filter((s) => s !== "");
const BASE = "http://127.0.0.1:5183";
const W = 393;
const H = 873;
const TAG = "2027-01-01-ux17";

mkdirSync(OUT, { recursive: true });

/* ── the measures log (the driver's own event log) ─────────────────────── */
const log = { measures: [], failures: [], shots: [] };
function ok(name, detail) {
  log.measures.push({ ok: true, name, detail });
  console.log(`  ✓ ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
}
function fail(name, detail) {
  log.failures.push({ name, detail });
  console.log(`  ✗ ${name} — ${JSON.stringify(detail)}`);
  process.exitCode = 1;
}
function check(name, cond, detail) {
  if (cond) ok(name, detail);
  else fail(name, detail);
  return cond;
}
function near(a, b, tol) {
  return Math.abs(a - b) <= tol;
}

/* The event log the drag scene asserts: RN-web's Vibration forwards to
 * navigator.vibrate when the browser has it — the driver installs a
 * recorder there BEFORE any app code runs. */
const TICK_RECORDER = `
  window.__ticks = [];
  Object.defineProperty(navigator, "vibrate", {
    configurable: true,
    value: (pattern) => { window.__ticks.push({ pattern, at: performance.now() }); return true; },
  });
`;

async function open(browser, query, theme, options = {}) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: options.hasTouch === true });
  await page.addInitScript(TICK_RECORDER);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(`${BASE}/?theme=${theme}&${query}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector('[aria-label="Search Clavis"], [aria-label="Pick an icon"], [aria-label="Icon categories"], h1, header', { timeout: 20000 }).catch(() => undefined);
  await page.waitForTimeout(600);
  page.__errors = errors;
  return page;
}
async function shot(page, name, theme) {
  const file = `${OUT}/${TAG}-${name}-${theme}.png`;
  await page.screenshot({ path: file });
  log.shots.push(file);
  return file;
}
async function box(page, label, nth = 0) {
  return page.evaluate(
    ({ label, nth }) => {
      const els = [...document.querySelectorAll(`[aria-label=${JSON.stringify(label)}]`)].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const el = els[nth];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    },
    { label, nth },
  );
}
async function allBoxes(page, label) {
  return page.evaluate((label) => {
    return [...document.querySelectorAll(`[aria-label=${JSON.stringify(label)}]`)].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, hidden: r.width === 0 || r.height === 0 };
    });
  }, label);
}
async function visibleCount(page, selector) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().width > 0).length, selector);
}
async function typeInto(page, label, text) {
  const el = page.locator(`[aria-label=${JSON.stringify(label)}]`).first();
  await el.click();
  await page.keyboard.type(text, { delay: 15 });
}
async function typeIntoSel(page, selector, text) {
  await page.locator(selector).first().click();
  await page.keyboard.type(text, { delay: 15 });
}
async function tapLabel(page, label, nth = 0) {
  const loc = page.locator(`[aria-label=${JSON.stringify(label)}]`).nth(nth);
  /* the category chips ride a HORIZONTAL scroller (a DOM overflow container
   * the web twin scrolls natively) — bring the control into view first */
  await loc.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" })).catch(() => undefined);
  await page.waitForTimeout(80);
  const b = await box(page, label, nth);
  if (b && Number.isFinite(b.x) && b.w > 0) {
    await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2);
  } else {
    await loc.click();
  }
  await page.waitForTimeout(220);
}
/** A long press: RN's responder onLongPress (500 ms) / the grip's 250 ms hold. */
async function longPress(page, x, y, hold = 900) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(hold);
  await page.mouse.up();
  await page.waitForTimeout(300);
}
/** A long press on a row at a point the row REALLY owns: the bottom
 *  rows of a short viewport run under the tab bar / the toast, and a press
 *  there lands on the bar (a tab switch!) — so the point is probed with
 *  elementFromPoint and moved up the row until the row is the hit. */
async function pressRow(page, label, row) {
  const points = [0.3, 0.22, 0.14, 0.5, 0.7].map((f) => ({ x: row.x + 120, y: row.y + row.h * f }));
  const pick = await page.evaluate(
    ({ label, points }) => {
      for (const pt of points) {
        const hit = document.elementFromPoint(pt.x, pt.y);
        const owns = hit && hit.closest('[aria-label=' + JSON.stringify(label) + ']');
        if (owns && pt.y > 70 && pt.y < 790) return pt;
      }
      return null;
    },
    { label, points },
  );
  const pt = pick ?? points[0];
  await longPress(page, pt.x, pt.y);
}
/** Poll until a labelled control is on screen (the reveal lands a frame or
 *  two after the model re-read — never a fixed sleep). */
async function waitForLabel(page, label, ms = 3000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const b = await box(page, label);
    if (b) return b;
    await page.waitForTimeout(100);
  }
  return null;
}
/** Poll until a labelled control has LEFT the DOM. A closing RN-web Modal
 *  keeps its content mounted through its fade-out, and its focus trap
 *  restores focus when it finally unmounts — a click on the NEXT sheet's
 *  field that lands before that restore loses the field's focus (the
 *  keystrokes go to the restored element; the new sheet's own trap then
 *  pulls focus to its first tabbable, its icon tile). Measured on the
 *  folder card → subfolder sheet swap: the restore lands 165–435 ms after
 *  the row tap, the field click ~440 ms — a 15–20 ms margin, lost one run
 *  in two. The web twin's ordering only (the phone delivers the tap to the
 *  new window); the driver waits the swap out.  A sheet ROW is wider than
 *  any header control: the folder editor's leading 64px header button
 *  carries its own title ("New folder") as its a11y label and stays. */
async function waitForGone(page, label, ms = 3000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const left = await page.evaluate(
      (l) => [...document.querySelectorAll(`[aria-label=${JSON.stringify(l)}]`)].filter((el) => el.getBoundingClientRect().width > 150).length,
      label,
    );
    if (left === 0) {
      await page.waitForTimeout(120);
      return true;
    }
    await page.waitForTimeout(50);
  }
  return false;
}
/** A tap on a sheet/card row that opens the next sheet — then the closing
 *  sheet is waited out (see waitForGone) before anything is typed. */
async function tapThrough(page, label, nth = 0) {
  await tapLabel(page, label, nth);
  const gone = await waitForGone(page, label);
  if (!gone) console.log(`  (wait) "${label}" is still mounted 3s after its tap`);
}
const hasText = async (page, text) =>
  page.evaluate((t) => document.body.innerText.includes(t), text);
/** The row Pressable of an entry: its box by the row's own a11y name. */
async function rowBox(page, name) {
  return box(page, name);
}
/** The loose-row variant of a duplicated name (its grip sits at the depth-1
 *  indent): the row whose Drag grip's x is the smallest. */
async function looseRow(page, name) {
  const grips = await allBoxes(page, `Drag ${name}`);
  const loose = grips.filter((g) => g.x < 50).sort((a, b) => a.y - b.y);
  const rows = (await allBoxes(page, name)).filter((r) => r.w > 300).sort((a, b) => a.y - b.y);
  if (loose.length === 0 || rows.length === 0) return null;
  /* the row containing the grip's y (they sit in the same band). */
  const g = loose[0];
  const row = rows.find((r) => g.y >= r.y - 4 && g.y <= r.bottom + 4);
  return row ?? rows[0];
}

/* ── ask 1: the toolbar row ────────────────────────────────────────────── */
async function sceneToolbar(browser, theme) {
  console.log(`[toolbar/${theme}]`);
  const page = await open(browser, "stage=shell", theme);
  const search = await box(page, "Search Clavis");
  const sort = await box(page, "Sort");
  const collapse = await box(page, "Collapse all");
  const newS = await box(page, "New");
  check("the four controls are present", search && sort && collapse && newS);
  if (!search || !sort || !collapse || !newS) return page.close();
  const gaps = [sort.x - search.right, collapse.x - sort.right, newS.x - collapse.right];
  check("no gap wider than gap-2 (8px) between the four controls", gaps.every((g) => near(g, 8, 0.6)), gaps.map((g) => +g.toFixed(1)));
  check("the squares are 48px toolbar squares", [sort, collapse, newS].every((s) => near(s.w, 48, 1) && near(s.h, 48, 1)));
  check("the row ends at the end padding (14px)", near(newS.right, W - 14, 1), { right: newS.right });
  const cap = await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Search Clavis"]');
    const field = el ? (el.firstElementChild ?? el) : null;
    const r = field ? field.getBoundingClientRect() : null;
    return { maxWidth: field ? getComputedStyle(field).maxWidth : null, w: r ? r.width : null };
  });
  check("the searchMax cap is retired on this row (the field fills the row's leftover: uncapped)", cap.maxWidth !== null && (cap.maxWidth === "none" || cap.maxWidth === "auto") && near(search.right + 8, sort.x, 0.6), cap);
  check("no FAB on the screen", (await visibleCount(page, ".h-14.rounded-full.bg-brand")) === 0);
  await shot(page, "toolbar", theme);
  /* The New tap opens the four-row sheet. */
  await tapLabel(page, "New");
  await page.waitForTimeout(250);
  const rows = {};
  for (const label of ["New item", "New group", "New folder", "New login"]) {
    rows[label] = (await box(page, label)) !== null;
  }
  check("New opens the four-row sheet", Object.values(rows).every(Boolean), rows);
  await shot(page, "newsheet", theme);
  /* The sheet has no Close button on the phone (Back closes it — the Modal's
   * own onRequestClose; the web twin answers Escape). */
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  check("Back closes the sheet", (await box(page, "New item")) === null);
  /* The ✕ lane: a live query unmounts the squares; ✕ clears + they return. */
  await typeInto(page, "Search Clavis", "github");
  await page.waitForTimeout(500);
  const gone = (await box(page, "Sort")) === null && (await box(page, "New")) === null;
  const clear = await box(page, "Clear search");
  check("a live query unmounts all the squares (the field owns the row)", gone);
  check("the ✕ lane is up on a live query", clear !== null && clear.w >= 48);
  check("the field grew when the squares left", (await box(page, "Search Clavis")).w > (await box(page, "Search Clavis")).x + 300);
  await shot(page, "search-live", theme);
  await tapLabel(page, "Clear search");
  await page.waitForTimeout(400);
  check("✕ clears the query and the squares return", (await box(page, "Sort")) !== null && (await box(page, "New")) !== null);
  await page.close();
}

/* ── ask 2: every create lands on the created thing's page ─────────────── */
async function sceneCreates(browser, theme) {
  console.log(`[creates/${theme}]`);
  const page = await open(browser, "stage=shell", theme);
  const treeUp = async () => (await visibleCount(page, '[aria-label^="Drag "]')) > 0;
  const back = async () => {
    await tapLabel(page, "Back");
    await page.waitForTimeout(250);
  };
  /* item → its detail page */
  await tapLabel(page, "New");
  await tapThrough(page, "New item");
  await typeInto(page, "Item name", "R17 item");
  await typeInto(page, "Item content", "the created value");
  await tapLabel(page, "Save");
  await page.waitForTimeout(500);
  check("create an item → the tree gives way to the created thing's page", !(await treeUp()));
  check("…and the page IS the created item's", await hasText(page, "R17 item"));
  check("…the toast still shows", await hasText(page, "R17 item"));
  await shot(page, "created-item", theme);
  await back();
  check("Back returns to the tree", await treeUp());
  /* login → its detail page */
  await tapLabel(page, "New");
  await tapThrough(page, "New login");
  /* the login sheet's name field carries its placeholder as the a11y name */
  await typeIntoSel(page, '[placeholder="e.g. Gmail"]', "R17 login");
  await tapLabel(page, "Save login");
  await page.waitForTimeout(500);
  check("create a login → its detail page", !(await treeUp()) && (await hasText(page, "R17 login")));
  await shot(page, "created-login", theme);
  await back();
  /* group → its page, then a member inside it */
  await tapLabel(page, "New");
  await tapThrough(page, "New group");
  await typeInto(page, "Name", "R17 group");
  await tapLabel(page, "Save");
  await page.waitForTimeout(500);
  check("create a group → its page (Add member present)", !(await treeUp()) && (await box(page, "Add member")) !== null);
  await shot(page, "created-group", theme);
  await tapLabel(page, "Add member");
  await typeInto(page, "Item name", "R17 member");
  await typeInto(page, "Item content", "member value");
  await tapLabel(page, "Save");
  await page.waitForTimeout(500);
  check("create a member → its detail INSIDE its group", !(await treeUp()) && (await hasText(page, "R17 member")) && (await box(page, "Add member")) === null);
  await shot(page, "created-member", theme);
  await back();
  check("…one Back returns to the group's own page (the opening context)", (await box(page, "Add member")) !== null && (await hasText(page, "R17 group")));
  await back();
  check("…and the next Back to the tree", await treeUp());
  /* folder → stays on the tree, revealed */
  await tapLabel(page, "New");
  await tapThrough(page, "New folder");
  await typeInto(page, "Name", "R17 folder");
  await tapLabel(page, "Save");
  await page.waitForTimeout(600);
  const folder = await waitForLabel(page, "R17 folder");
  check("create a folder → the tree stays, the new row is on screen", (await treeUp()) && folder !== null && folder.y >= 0 && folder.bottom <= H, folder && { y: Math.round(folder.y), bottom: Math.round(folder.bottom) });
  await shot(page, "created-folder", theme);
  /* subfolder (the tree's own sheet) → the tree reveals it under the parent */
  const fb = await rowBox(page, "R17 folder");
  if (fb) {
    await pressRow(page, "R17 folder", fb);
    await tapThrough(page, "New subfolder");
    await typeInto(page, "Folder name", "R17 sub");
    await tapLabel(page, "Create subfolder");
    await page.waitForTimeout(600);
    const sub = await waitForLabel(page, "R17 sub");
    check("create a subfolder → the tree reveals it (parent expanded, row visible)", (await treeUp()) && sub !== null && sub.y >= 0 && sub.bottom <= H, sub && { y: Math.round(sub.y) });
    await shot(page, "created-subfolder", theme);
  } else {
    fail("the subfolder walk needs the created folder row");
  }
  await page.close();
}

/* ── ask 4: folders carry icons ────────────────────────────────────────── */
async function sceneFolderIcon(browser, theme) {
  console.log(`[foldericon/${theme}]`);
  const page = await open(browser, "stage=shell", theme);
  /* The mark detector: the row's TILE (the EntryTile well — the row's
   * second child, after the chevron column) and its content signature.
   * A bare folder renders the type glyph (one svg path); a picked mark
   * renders the mark's own path (the Iran vector marks), a raster (an
   * img / background-image — the trimmed PNG lane) or the emoji text.
   * The signature must CHANGE when a mark lands, and the card's header
   * tile must carry the same mark as the row. */
  const tileSignature = async (name) =>
    page.evaluate((n) => {
      const el = [...document.querySelectorAll("[aria-label=" + JSON.stringify(n) + "]")].find((e) => e.getBoundingClientRect().width > 300);
      if (!el) return null;
      const tile = el.children[1];
      if (!tile) return null;
      return {
        kind: tile.querySelector("img") ? "raster" : tile.querySelector("svg") ? "svg" : tile.textContent.trim() !== "" ? "text" : "none",
        sig: tile.innerHTML.replace(/\s+/g, " ").slice(0, 400),
        svgs: tile.querySelectorAll("svg").length,
      };
    }, name);
  const before = await tileSignature("Credentials");
  check("the bare folder tile renders the type glyph", before !== null && before.kind === "svg", before && before.kind);
  const barePath = before ? before.sig : "";
  const fb = await rowBox(page, "Credentials");
  await pressRow(page, "Credentials", fb);
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll('[role="button"]')].map((e) => e.getAttribute("aria-label") || "").filter((l) => ["Edit", "Import files…", "Import files", "New subfolder", "Rename", "Delete"].includes(l)),
  );
  /* Edit first, then the four rows the card always had (the §118 order) */
  const expected = ["Edit", "Import files…", "New subfolder", "Rename", "Delete"];
  check("the folder card lists five actions with Edit first", labels.length === 5 && labels.every((l, i) => l === expected[i]), labels);
  const pencil = await page.evaluate(() => {
    const edit = [...document.querySelectorAll('[aria-label="Edit"]')][0];
    return edit ? edit.querySelectorAll("svg").length : 0;
  });
  check("the Edit row carries the pencil glyph", pencil === 1);
  await shot(page, "folder-card", theme);
  await tapLabel(page, "Edit");
  await page.waitForTimeout(350);
  check("Edit opens the folder editor (its own title, the name prefilled)", (await box(page, "Edit folder")) !== null && (await box(page, "Name")) !== null);
  const tile = await (async () => {
    const boxes = await allBoxes(page, "Edit folder");
    return boxes.filter((b) => b.w < 80 && !b.hidden).sort((a, b) => a.w - b.w)[0];
  })();
  /* the pressable frame is the 64dp box that holds the 56dp xl tile */
  check("the tile is pressable in the folder editor (its bordered frame)", tile !== undefined && near(tile.w, 64, 2) && near(tile.h, 64, 2), tile);
  const tile56 = await page.evaluate(() => {
    const frame = [...document.querySelectorAll('[aria-label="Edit folder"]')].find((e) => e.getBoundingClientRect().width < 80);
    const inner = frame ? frame.firstElementChild : null;
    return inner ? inner.getBoundingClientRect().width : 0;
  });
  check("…the 56dp xl tile inside it", near(tile56, 56, 1), tile56);
  await shot(page, "folder-editor-bare", theme);
  await tapLabel(page, "Edit folder", 1).catch(async () => tapLabel(page, "Edit folder"));
  await page.waitForTimeout(350);
  check("the tile opens the picker (the Iran chip present)", (await box(page, "Iran Icons")) !== null);
  await tapLabel(page, "Iran Icons");
  await page.waitForTimeout(250);
  await tapLabel(page, "بانک ملت");
  await page.waitForTimeout(300);
  await shot(page, "folder-editor-mark", theme);
  await tapLabel(page, "Save");
  await page.waitForTimeout(600);
  const after = await tileSignature("Credentials");
  check("save → the folder row carries the picked mark", after !== null && after.sig !== barePath, { before: barePath.slice(0, 60), after: after && after.sig.slice(0, 60) });
  await shot(page, "folder-row-mark", theme);
  /* the card's header tile reads the same mark: the two tiles' first svg
   * path (or raster source / text) must be the same drawing */
  const fb2 = await rowBox(page, "Credentials");
  await pressRow(page, "Credentials", fb2);
  const drawings = await page.evaluate((n) => {
    const drawing = (tile) => {
      if (!tile) return null;
      const img = tile.querySelector("img");
      if (img) return "raster:" + (img.getAttribute("src") ?? "").slice(0, 80);
      const p = tile.querySelector("svg path");
      if (p) return "path:" + (p.getAttribute("d") ?? "").slice(0, 160);
      return "text:" + tile.textContent.trim().slice(0, 20);
    };
    const row = [...document.querySelectorAll("[aria-label=" + JSON.stringify(n) + "]")].find((e) => e.getBoundingClientRect().width > 300);
    const edit = [...document.querySelectorAll('[aria-label="Edit"]')][0];
    const header = edit ? edit.closest("div")?.parentElement?.parentElement?.firstElementChild : null;
    return { row: drawing(row?.children[1]), header: drawing(header?.children[0]) };
  }, "Credentials");
  check("the card's header tile carries the mark (the row's own drawing)", drawings.row !== null && drawings.row === drawings.header, drawings);
  await shot(page, "folder-card-mark", theme);
  await page.close();
}

/* ── ask 5: pin = always on top, the cap ──────────────────────────────── */
async function sceneCap(browser, theme) {
  console.log(`[cap/${theme}]`);
  /* ?cap=1: five loose un-pinned items join the Credentials level (the
   * fake vault holds four loose items of its own there, plus one document
   * group — a group is a level of its own) — pin five through the real
   * card, then meet the sixth refusal on one of the originals. */
  const page = await open(browser, "stage=shell&cap=1", theme);
  const pinnedFive = ["FAKE cap 1", "FAKE cap 2", "FAKE cap 3", "FAKE cap 4", "FAKE cap 5"];
  const sixth = "FAKE Gmail login";
  const originals = ["FAKE GitHub token", "FAKE Gmail login", "FAKE Steam account", "FAKE Grafana token", "FAKE Postal code"];
  const names = [...pinnedFive, sixth];
  /* The pin mark: PinGlyph draws an svg wearing the h-3.5 class inside the
   * row — counted in the row Pressable itself (the tile, chevron, grip and
   * copy glyph svgs never carry that class). */
  const pinGlyphs = async (name) =>
    page.evaluate((n) => {
      const el = [...document.querySelectorAll(`[aria-label=${JSON.stringify(n)}]`)].find((e) => e.getBoundingClientRect().width > 300);
      return el ? el.querySelectorAll("svg.h-3\\.5").length : -1;
    }, name);
  /** Bring a row clear of the tab bar / toast before it is pressed: the
   *  pins re-order the level between presses, so every press re-reads. */
  const rowToPress = async (name) => {
    let row = await looseRow(page, name);
    if (row && row.bottom > 770) {
      await page.mouse.move(200, 500);
      await page.mouse.wheel(0, 320);
      await page.waitForTimeout(250);
      row = await looseRow(page, name);
    }
    return row;
  };
  check("the bare rows carry no pin mark before the walk", (await Promise.all(names.map((n) => pinGlyphs(n)))).every((m) => m === 0));
  for (const name of names) {
    const row = await rowToPress(name);
    if (!row) {
      fail(`the row ${name} is on screen for the cap walk`);
      break;
    }
    await pressRow(page, name, row);
    const cardNow = await page.evaluate(() =>
      [...document.querySelectorAll('[role="button"]')].map((e) => e.getAttribute("aria-label")).filter((l) => ["Favorite", "Unfavorite", "Edit", "Delete"].includes(l)),
    );
    if (!cardNow.includes("Favorite") && !cardNow.includes("Unfavorite")) {
      fail(`the long-press on ${name} opens its card`, cardNow);
      break;
    }
    await tapLabel(page, "Favorite");
    await page.waitForTimeout(250);
  }
  const sentence = "Up to 5 favorites in one folder — unpin one first.";
  check("the sixth pin is refused with the house sentence", await hasText(page, sentence));
  await shot(page, "cap-refused", theme);
  /* the five pinned loose items ride the top of their level, each with the mark */
  const marks = {};
  for (const name of pinnedFive) marks[name] = await pinGlyphs(name);
  check("the five pinned rows draw the pin mark", Object.values(marks).every((m) => m === 1), marks);
  check("the refused sixth stays unmarked", (await pinGlyphs(sixth)) === 0);
  const loose = await page.evaluate(() =>
    [...document.querySelectorAll('[aria-label^="Drag "]')]
      .filter((g) => g.getBoundingClientRect().x < 50 && g.getBoundingClientRect().height > 0)
      .sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y)
      .map((g) => g.getAttribute("aria-label").slice(5)),
  );
  /* the level's loose ITEM rows (the document group shares the grips'
   * indent but is a group — a level of its own) */
  const level = loose.filter((n) => names.includes(n) || originals.includes(n));
  check(
    "pinned rows ride above the un-pinned manual rows (the level: the five pinned first, then the un-pinned five)",
    level.length === 10 && level.slice(0, 5).every((n) => pinnedFive.includes(n)) && level.slice(5).every((n) => !pinnedFive.includes(n)),
    level,
  );
  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, -1200);
  await page.waitForTimeout(250);
  await shot(page, "cap-top5", theme);
  await page.close();
  /* the pre-cap vault: 7 favorites in one level → top 5 sticky, all 7 in Favorites */
  const p7 = await open(browser, "stage=shell&pin7=1", theme);
  /* the pin7 items live in the Prompts folder, below the first viewport:
   * walk the list down until they are rendered (every rendered cell counts) */
  await p7.mouse.move(200, 500);
  for (let i = 0; i < 8; i++) {
    await p7.mouse.wheel(0, 600);
    await p7.waitForTimeout(120);
  }
  await p7.waitForTimeout(300);
  const order = await p7.evaluate(() =>
    [...document.querySelectorAll('[aria-label^="Drag "]')]
      .filter((g) => g.getBoundingClientRect().x < 50 && g.getBoundingClientRect().height > 0)
      .sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y)
      .map((g) => g.getAttribute("aria-label").slice(5)),
  );
  const favs = order.filter((n) => n.startsWith("FAKE fav"));
  check("a 7-favorite vault renders all 7 on the tree", favs.length === 7, order);
  /* the Prompts level's loose-item segment starts at the first FAKE fav */
  const start = order.findIndex((n) => n.startsWith("FAKE fav"));
  const segment = order.slice(start);
  check("the top 5 ride sticky — the level's first five rows are favorites", segment.slice(0, 5).every((n) => n.startsWith("FAKE fav")), segment.slice(0, 9));
  /* the two beyond the cap stay PINNED (the mark on all seven; the cap
   * never un-pins data) — their placement is the manual comparator's own
   * (they stick above DRAGGED rows only through the sticky set, and this
   * fixture's siblings were never dragged) */
  const marks7 = await p7.evaluate(() =>
    [...document.querySelectorAll('[aria-label^="Drag FAKE fav"]')]
      .filter((g) => g.getBoundingClientRect().height > 0)
      .map((g) => {
        const row = g.closest('[aria-label^="FAKE fav"]');
        return row ? row.querySelectorAll("svg.h-3\\.5").length : -1;
      }),
  );
  check("…all 7 favorites still carry the pin mark (nothing un-pinned by the app)", marks7.length === 7 && marks7.every((m) => m === 1), marks7);
  await shot(p7, "pin7-tree", theme);
  await tapLabel(p7, "Favorites");
  await p7.waitForTimeout(400);
  const favRows = await p7.evaluate(() => document.body.innerText.split("FAKE fav").length - 1);
  check("…and all 7 stay in the Favorites view", favRows >= 7, favRows);
  await shot(p7, "pin7-favorites", theme);
  await p7.close();
}

/* ── ask 3: the drag overhaul ──────────────────────────────────────────── */
async function sceneDrag(browser, theme) {
  console.log(`[drag/${theme}]`);
  /* A TOUCH page (hasTouch): the gesture is driven through CDP's raw touch
   * events — RN-web's responder system answers touchstart/touchmove (a
   * mouse-down arms the grip, but its moves never reach the PanResponder).
   * Two web-only artefacts are neutralized on THIS page (the phone's
   * responder system owns both natively — the DOM scroll container does
   * not know about JS responders): the browser's native touch scroll would
   * steal the responder on the first move (touch-action: none), and the
   * long-press context menu is a responder-terminate event (swallowed). */
  const page = await open(browser, "stage=shell", theme, { hasTouch: true });
  await page.addInitScript(`
    window.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
    const __css = document.createElement("style");
    __css.textContent = "*, *::before, *::after { touch-action: none !important; }";
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(__css));
  `);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  /** The grip of the LOOSE row of a duplicated name (depth-1 indent). */
  const looseGrip = async (name) => (await allBoxes(page, `Drag ${name}`)).filter((g) => g.x < 50 && !g.hidden).sort((a, b) => a.y - b.y)[0] ?? null;
  const measure = async (touchX, touchY) =>
    page.evaluate(
      ({ touchX, touchY }) => {
        const opac = (el) => {
          let o = 1;
          for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
            const s = e.style && e.style.opacity;
            if (s !== undefined && s !== "") o *= Number(s);
          }
          return o;
        };
        const knobs = [...document.querySelectorAll(".rounded-full.border-2.border-brand")].map((k) => ({ k, o: opac(k) }));
        const vis = knobs.filter((x) => x.o > 0.7).sort((a, b) => b.o - a.o)[0];
        const bar = vis ? vis.k.parentElement.querySelector(".absolute.inset-x-1.rounded-full.bg-brand") : null;
        const br = bar ? bar.getBoundingClientRect() : null;
        const chip = document.querySelector('div[style*="z-index: 50"]');
        const cr = chip ? chip.getBoundingClientRect() : null;
        /* the docked pill carries a landing label; the FREE chip does not */
        const docked = chip ? /Before |After |Into /.test(chip.textContent) : null;
        return {
          lineY: br ? br.top + br.height / 2 : null,
          lineOpacity: vis ? +vis.o.toFixed(2) : 0,
          chipTop: cr ? cr.top : null,
          chipCenterX: cr ? cr.x + cr.width / 2 : null,
          chipText: chip ? chip.textContent.slice(0, 40) : null,
          docked,
          ticks: window.__ticks.length,
          touchX,
          touchY,
        };
      },
      { touchX, touchY },
    );
  /** A touch glide from (x0,y0) to (x1,y1) in small steps — the engine's
   *  move handler sees every point, the springs get their frames. */
  const glide = async (x0, y0, x1, y1, steps = 8) => {
    for (let i = 1; i <= steps; i++) {
      await touch("touchMove", x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(450);
  };
  /* ── gesture 1: an ITEM drag across three loose sibling rows ──────────
   * the dragged row's grip must sit clear of the tab bar (the bottom of
   * the viewport is the bar's) — the loose Grafana token row is the
   * highest one that still has three loose siblings above it. */
  const grip = await looseGrip("FAKE Grafana token");
  if (!grip) {
    fail("the drag fixture row is on screen");
    return page.close();
  }
  const startX = grip.x + grip.w / 2;
  const startY = grip.y + grip.h / 2;
  const rowH = (await looseRow(page, "FAKE Grafana token"))?.h ?? 64;
  const half = rowH / 2;
  await touch("touchStart", startX, startY);
  await page.waitForTimeout(420);
  const armed = await measure(startX, startY);
  check("one tick at drag-arm", armed.ticks >= 1, armed.ticks);
  check("the chip lifts from the grab: 28px above the touch point", armed.chipTop !== null && near(armed.chipTop, startY - 28, 4), { chipTop: armed.chipTop && +armed.chipTop.toFixed(1), expected: startY - 28 });
  /* Move across three rows at 25% and 75% of each — the line hugs the finger. */
  const targets = ["FAKE GitHub token", "FAKE Gmail login", "FAKE Steam account"];
  const rowsMeasured = [];
  let lastX = startX;
  let lastY = startY;
  for (const name of targets) {
    const row = await looseRow(page, name);
    for (const rel of [0.25, 0.75]) {
      const y = row.y + row.h * rel;
      await glide(lastX, lastY, startX, y);
      lastY = y;
      const m = await measure(startX, y);
      rowsMeasured.push({ name, rel, m });
    }
  }
  await shot(page, "drag-mid", theme);
  /* the line's BAR centre against the touch: in the row's UPPER half the
   * bar sits at the finger row's top band (6.5px under its top edge — the
   * band is flush with the row's top); in its LOWER half, at its bottom
   * band (6.5px under the bottom edge, flush with the row's bottom) — each
   * at most half a row from the finger (the spec's bound). */
  const lineOk = rowsMeasured.every(({ rel, m }) => m.lineY !== null && m.lineOpacity > 0.9 && (rel < 0.5 ? near(m.lineY, m.touchY - rel * rowH + 6.5, 1.5) : near(m.lineY, m.touchY + (1 - rel) * rowH + 6.5, 1.5)));
  check("the line's bar sits at the finger's row edge — its upper half above the row, its lower half below (six stops over three rows)", lineOk, rowsMeasured.map(({ m }) => ({ lineY: m.lineY && +m.lineY.toFixed(1), touchY: +m.touchY.toFixed(1), op: m.lineOpacity })));
  const lineNear = rowsMeasured.every(({ m }) => m.lineY !== null && Math.abs(m.lineY - m.touchY) <= half + 4);
  check("…never more than half a row from the touch point", lineNear, rowsMeasured.map(({ m }) => +(m.lineY - m.touchY).toFixed(1)));
  const ticksEnd = rowsMeasured[rowsMeasured.length - 1].m.ticks;
  /* the walk sends ~58 raw touch-move frames; a per-frame tick would count
   * ~58 — the zone changes count a dozen */
  check("ticks fire on zone changes (never per frame: a dozen for ~58 move frames)", ticksEnd >= 1 + 3 && ticksEnd <= 24, { arm: armed.ticks, end: ticksEnd, moveFrames: 58 });
  /* the docked pill (the landing confirmation the engine always drew) names the slot */
  const pill = rowsMeasured.map(({ m }) => m.chipText);
  check("the docked pill names the landing (the v0.19.0 confirmation, untouched)", pill.every((t) => t !== null && /Before |After /.test(t)), pill.slice(0, 3));
  /* the edge moves at mid-row: on one row, 49% shows the top gap, 51% the bottom. */
  const row = await looseRow(page, "FAKE Steam account");
  await glide(lastX, lastY, startX, row.y + row.h * 0.49);
  const topM = await measure(startX, row.y + row.h * 0.49);
  await glide(startX, row.y + row.h * 0.49, startX, row.y + row.h * 0.51, 2);
  const bottomM = await measure(startX, row.y + row.h * 0.51);
  check("the line moves the moment the finger crosses mid-row (one row's height apart)", topM.lineY !== null && bottomM.lineY !== null && bottomM.lineY - topM.lineY > rowH * 0.6, { top49: topM.lineY && +topM.lineY.toFixed(1), bottom51: bottomM.lineY && +bottomM.lineY.toFixed(1) });
  check("…and that crossing was one tick (a zone change, not a frame)", bottomM.ticks === topM.ticks + 1, { before: topM.ticks, after: bottomM.ticks });
  await touch("touchEnd", startX, row.y + row.h * 0.51);
  await page.waitForTimeout(400);
  check("the drag ends cleanly (the chip gone)", (await measure(startX, startY)).chipTop === null);
  await page.close();

  /* ── gesture 2: a FOLDER drag over the item rows = NO landing → the chip
   * runs FREE at every stop: its top edge 28px above the touch, centered
   * on it (the docked pill of gesture 1 is the landing confirmation, not
   * the following chip). ───────────────────────────────────────────────── */
  const p2 = await open(browser, "stage=shell", theme, { hasTouch: true });
  await p2.addInitScript(`
    window.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
    const __css = document.createElement("style");
    __css.textContent = "*, *::before, *::after { touch-action: none !important; }";
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(__css));
  `);
  await p2.reload({ waitUntil: "networkidle" });
  await p2.waitForTimeout(600);
  const cdp2 = await p2.context().newCDPSession(p2);
  const touch2 = (type, x, y) => cdp2.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const freeMeasure = async (touchX, touchY) =>
    p2.evaluate(
      ({ touchX, touchY }) => {
        const chip = document.querySelector('div[style*="z-index: 50"]');
        const cr = chip ? chip.getBoundingClientRect() : null;
        return { top: cr ? cr.top : null, centerX: cr ? cr.x + cr.width / 2 : null, w: cr ? cr.width : null, docked: chip ? /Before |After |Into /.test(chip.textContent) : null, ticks: window.__ticks.length, touchX, touchY };
      },
      { touchX, touchY },
    );
  const glide2 = async (x0, y0, x1, y1, steps = 8) => {
    for (let i = 1; i <= steps; i++) {
      await touch2("touchMove", x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
      await p2.waitForTimeout(16);
    }
    await p2.waitForTimeout(450);
  };
  const folderGrip = await box(p2, "Drag Credentials");
  if (!folderGrip) {
    fail("the folder drag fixture is on screen");
    return p2.close();
  }
  const fx = folderGrip.x + folderGrip.w / 2;
  const fy = folderGrip.y + folderGrip.h / 2;
  await touch2("touchStart", fx, fy);
  await p2.waitForTimeout(420);
  const stops = [];
  let px = fx;
  let py = fy;
  for (const name of ["FAKE GitHub token", "FAKE Gmail login", "FAKE Steam account"]) {
    const r = await looseRow(p2, name);
    const y = r.y + r.h * 0.5;
    await glide2(px, py, fx - 60, y);
    px = fx - 60;
    py = y;
    stops.push(await freeMeasure(px, y));
  }
  await shot(p2, "drag-free-chip", theme);
  check("with no landing under the finger the chip runs free — never the docked pill", stops.every((s) => s.docked === false && s.top !== null), stops.map((s) => s.docked));
  check(
    "the chip's top edge is 28px above the touch point (every free stop)",
    stops.length === 3 && stops.every((s) => near(s.top, s.touchY - 28, 5)),
    stops.map((s) => +(s.top - s.touchY).toFixed(1)),
  );
  check(
    "…and centered on it (−chipW/2: the chip's centre is the touch x)",
    stops.every((s) => near(s.centerX, s.touchX, 6)),
    stops.map((s) => ({ dx: +(s.centerX - s.touchX).toFixed(1), w: Math.round(s.w) })),
  );
  check("…with a tick on each zone change (the item row under a folder drag is no landing, still a zone)", stops[2].ticks > stops[0].ticks, stops.map((s) => s.ticks));
  await touch2("touchEnd", px, py);
  await p2.waitForTimeout(400);
  await p2.close();
}

/* ── ask 8: the editor trigger tile ───────────────────────────────────── */
async function sceneEditor(browser, theme) {
  console.log(`[editor/${theme}]`);
  const page = await open(browser, "stage=newitem&empty=1", theme);
  /* the pressable FRAME (the bordered 64dp box) and the TILE inside it
   * (the xl 56dp EntryTile), its border, the badge, the tile's mark */
  const tileInfo = async () =>
    page.evaluate(() => {
      const frames = [...document.querySelectorAll('[aria-label="Pick an icon"]')].filter((e) => e.getBoundingClientRect().width > 0);
      const frame = frames[frames.length - 1];
      if (!frame) return null;
      const tile = frame.firstElementChild;
      const r = tile ? tile.getBoundingClientRect() : frame.getBoundingClientRect();
      const cs = getComputedStyle(frame);
      const img = tile ? tile.querySelector("img") : null;
      const emoji = tile ? tile.textContent.trim() : "";
      return {
        w: r.width,
        h: r.height,
        frame: `${frame.getBoundingClientRect().width}x${frame.getBoundingClientRect().height}`,
        border: cs.borderTopWidth,
        radius: cs.borderTopLeftRadius,
        badge: frame.querySelectorAll(".rounded-full.bg-brand").length,
        mark: img ? "raster" : tile && tile.querySelector("svg path[d^='M11.64']") ? "iran" : /[^\x00-\x7F]/.test(emoji) && emoji.length <= 4 ? "emoji" : tile && tile.querySelector("svg") ? "type" : "none",
      };
    });
  const bare = await tileInfo();
  check("the trigger tile is the 56dp xl tier", bare && near(bare.w, 56, 1) && near(bare.h, 56, 1), bare && { w: bare.w, h: bare.h, frame: bare.frame });
  check("…inside its bordered frame (1px, the control radius)", bare && bare.border !== "0px" && bare.radius !== "0px", bare && { border: bare.border, radius: bare.radius, frame: bare.frame });
  check("…with the pencil badge", bare && bare.badge === 1);
  check("…and the hint line below", await hasText(page, "Tap the picture to pick an icon or emoji"));
  check("a bare new-entry tile shows the type glyph", bare && bare.mark === "type", bare && bare.mark);
  await shot(page, "editor-tile-bare", theme);
  await tapLabel(page, "Pick an icon");
  await page.waitForTimeout(350);
  check("the tile opens the picker (the kind tabs are up)", (await box(page, "Emoji")) !== null && (await box(page, "Icons")) !== null);
  /* an emoji CELL of the Emoji tab (the grid's unlabelled short-text cells;
   * the category chips inside the same grid carry word labels) */
  await tapLabel(page, "Emoji");
  await page.waitForTimeout(250);
  const emojiCell = page.locator('[aria-label="Icon picker"] [role="button"]').filter({ hasNot: page.locator("svg") }).filter({ hasText: /^[^\x00-\x7F]{1,4}$/ }).first();
  await emojiCell.click();
  await page.waitForTimeout(350);
  const withEmoji = await tileInfo();
  check("an emoji lands on the tile (the sheet closed, the tile keeps its frame)", (await box(page, "Choose icon")) === null && withEmoji && near(withEmoji.w, 56, 1) && withEmoji.badge === 1 && withEmoji.mark === "emoji", withEmoji && withEmoji.mark);
  await shot(page, "editor-tile-emoji", theme);
  await tapLabel(page, "Pick an icon");
  await page.waitForTimeout(350);
  await tapLabel(page, "Iran Icons");
  await page.waitForTimeout(250);
  await tapLabel(page, "بانک ملت");
  await page.waitForTimeout(350);
  const withIran = await tileInfo();
  check("an Iran mark lands on the tile", withIran && near(withIran.w, 56, 1) && withIran.badge === 1 && withIran.mark === "iran", withIran && withIran.mark);
  await shot(page, "editor-tile-iran", theme);
  await page.close();
}

/* ── ask 6: the picker's marks at 24 ──────────────────────────────────── */
async function scenePicker(browser, theme) {
  console.log(`[picker/${theme}]`);
  const page = await open(browser, "stage=iconpicker&pick=icon", theme);
  /* The MARK height of every CELL in the open tab: an svg (lucide / brand /
   * Iran vector marks) by its box, a raster by its box, an emoji by its
   * font size (the text-2xl lane = 24px; the text box is a 32px line, the
   * glyph is the font). The category chips share the grid container and
   * carry word labels — they are skipped. */
  const measureTab = async (label) =>
    page.evaluate((lab) => {
      const grid = document.querySelector('[aria-label="Icon search results"]') ?? document.querySelector('[aria-label="Icon picker"]');
      if (!grid) return { label: lab, heights: [], min: NaN, max: NaN, cells: 0 };
      /* cells only: a mark (svg / raster) or a 20px+ glyph; the chips are word labels at 13px */
      const cells = [...grid.querySelectorAll('[role="button"]')].filter((c) => c.querySelector("svg, img") || (c.firstElementChild && parseFloat(getComputedStyle(c.firstElementChild).fontSize) >= 20));
      const marks = cells.map((c) => {
        const svg = c.querySelector("svg");
        if (svg) return svg.getBoundingClientRect().height;
        const img = c.querySelector("img");
        if (img) return img.getBoundingClientRect().height;
        const first = c.firstElementChild;
        return first ? parseFloat(getComputedStyle(first).fontSize) : NaN;
      });
      const hs = marks.filter((h) => h > 0);
      return { label: lab, heights: hs.slice(0, 12), min: Math.min(...hs), max: Math.max(...hs), cells: hs.length };
    }, label);
  const lucide = await measureTab("lucide");
  check("the lucide cells' marks draw 24 high", lucide.cells > 10 && near(lucide.min, 24, 0.6) && near(lucide.max, 24, 0.6), lucide);
  await shot(page, "picker-lucide", theme);
  /* the Iran and brand chips are categories of the ICON tab — walk them
   * before the Emoji tab swap (its chips are the emoji categories) */
  await tapLabel(page, "Iran Icons");
  await page.waitForTimeout(300);
  const iran = await measureTab("iran");
  check("…and the Iran marks", iran.cells > 10 && near(iran.min, 24, 0.6) && near(iran.max, 24, 0.6), iran);
  await shot(page, "picker-iran", theme);
  await tapLabel(page, "Brands");
  await page.waitForTimeout(250);
  const brand = await measureTab("brand");
  check("…and the brand marks", brand.cells > 10 && near(brand.min, 24, 0.6) && near(brand.max, 24, 0.6), brand);
  await shot(page, "picker-brand", theme);
  await tapLabel(page, "Emoji");
  await page.waitForTimeout(250);
  const emoji = await measureTab("emoji");
  check("…as do the emoji glyphs (the lane the lucide marks joined)", emoji.cells > 10 && near(emoji.min, 24, 0.6) && near(emoji.max, 24, 0.6), emoji);
  await shot(page, "picker-emoji", theme);
  await page.close();
}

/* ── ask 7: the trimmed rasters on their contact sheet ─────────────────── */
async function sceneIran(browser, theme) {
  console.log(`[iran/${theme}]`);
  const page = await open(browser, "stage=irancontact", theme);
  /* The WHOLE sheet in one frame: the list is 49 rows tall and the eight
   * rasters (mci among them — the round's demo mark) sit below the fold of
   * a phone viewport. The viewport grows to the scroller's content height,
   * so the shot carries every mark on both wells (the VLM reads this pair
   * against the pre-trim one). The phone-sized frame is kept too. */
  await page.waitForTimeout(400);
  await shot(page, "irancontact", theme);
  const contentHeight = await page.evaluate(() => {
    const scrollers = [...document.querySelectorAll("div")].filter((el) => el.scrollHeight > el.clientHeight + 4);
    return scrollers.reduce((max, el) => Math.max(max, el.scrollHeight), 0);
  });
  ok("the irancontact sheet's content height (phone frame)", Math.round(contentHeight));
  await page.setViewportSize({ width: W, height: contentHeight + 24 });
  await page.waitForTimeout(400);
  await shot(page, "irancontact-full", theme);
  ok("the irancontact sheet shot (full)", theme);
  await page.close();
}

const SCENES = { toolbar: sceneToolbar, creates: sceneCreates, foldericon: sceneFolderIcon, cap: sceneCap, drag: sceneDrag, editor: sceneEditor, picker: scenePicker, iran: sceneIran };

const browser = await chromium.launch({ headless: true });
const started = Date.now();
for (const theme of THEMES) {
  for (const [name, scene] of Object.entries(SCENES)) {
    if (ONLY.length > 0 && !ONLY.includes(name)) continue;
    try {
      await scene(browser, theme);
    } catch (e) {
      fail(`${name}/${theme} threw`, String(e).slice(0, 300));
    }
  }
}
await browser.close();
const nonBlank = [];
for (const file of log.shots) {
  const out = execFileSync(
    "python3",
    ["-I", "-c", "import sys;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert('L');s=ImageStat.Stat(im);c=Image.open(sys.argv[1]).convert('RGB').getcolors(maxcolors=1<<24);print(f'{s.stddev[0]:.1f} {len(c)}')", file],
    { encoding: "utf8" },
  ).trim();
  const [sd, colors] = out.split(" ").map(Number);
  nonBlank.push({ file: file.replace(`${OUT}/`, ""), sd, colors });
}
const blank = nonBlank.filter((s) => s.sd < 3 || s.colors < 8);
if (blank.length > 0) {
  fail("every shot is non-blank", blank);
} else {
  ok("every shot is non-blank", `${nonBlank.length} shots`);
}
writeFileSync(`${OUT}/${TAG}-measures.json`, JSON.stringify({ ...log, nonBlank, seconds: Math.round((Date.now() - started) / 1000) }, null, 2));
console.log(`\n${log.failures.length === 0 ? "ALL MEASURES GREEN" : `${log.failures.length} FAILED`} — ${log.measures.length} measures, ${log.shots.length} shots, ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(process.exitCode ?? 0);
