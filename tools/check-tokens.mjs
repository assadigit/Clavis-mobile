#!/usr/bin/env node
/**
 * CLAVIS — token lint (mobile port of the desktop's
 * frontend/scripts/check-tokens.mjs; UI-audit round 1, Phase 8; F-011 /
 * upgrade U-01; D26/D42).
 *
 * The token discipline is the codebase's biggest visual strength — this
 * script keeps it that way. It fails the build when a color or size literal
 * escapes packages/tokens/src/tokens.ts.
 *
 * Rules:
 *   1. Hex colors are allowed ONLY inside packages/tokens/src/tokens.ts.
 *   2. `px` and `ms` literals are not allowed anywhere else in UI-reachable
 *      code.
 *   Both rules share the documented allowlist below — every entry has its
 *   reason (the desktop's allowlist covered only size literals; the one
 *   mobile entry is a color). Test files and comments are exempt.
 *
 * Policed scope — UI-reachable code only (the desktop gate policed its
 * frontend/src; the mobile equivalent of that tree):
 *   - packages/app          the Expo app, whole package (the scaffold keeps
 *                           its sources at the package root; a later move
 *                           under src/ needs no gate change)
 *   - packages/strings/src  the UI strings
 *   - packages/tokens/src   everything except the token file itself
 * NOT policed, by design:
 *   - packages/core — the parity port of the Go core (D38): its constants
 *     and formats are pinned by the mirrored service tests, not by the
 *     design system (the desktop gate never policed the Go backend either).
 *   - modules/      — the native clipboard module, not UI code.
 *   - tools/        — these gates; their own patterns would self-match.
 *
 * Run from the repo root:  node tools/check-tokens.mjs   (or: bun run lint:tokens)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)), ""); // repo root
const TOKEN_FILE = "packages/tokens/src/tokens.ts";

/* ---- allowlist: a literal line is OK only if one of these matches it ----
 *
 * The desktop's seven entries were all web-CSS idioms with no React Native
 * equivalent; each is dropped here with its reason:
 *   /1px solid/             — hairline borders; RN uses numeric borderWidth.
 *   /inset 3px/             — the selected-row CSS accent bar (globals.css);
 *                             RN draws it as a View, no box-shadow inset.
 *   /width: 8px/            — web scrollbar width (UA quirk); RN lists
 *                             scroll natively.
 *   /min-width: 20px/       — web scrollbar thumb; same as above.
 *   /min\(\d+px/            — modal/popup window width caps; mobile screens
 *                             and sheets are sized in dp via percentages and
 *                             flex, no CSS min().
 *   /minmax\(170px, 1fr\)/  — the web editor's responsive grid floor; no CSS
 *                             grid on mobile (stacked editors, D13).
 *   /calc\(440px/           — the desktop popup window's design width; the
 *                             mobile Quick sheet is a bottom sheet (D5) —
 *                             no window geometry.
 * One mobile-specific entry exists (see below). RN sizes are unitless dp and
 * durations unitless ms, so the tokens cover every legitimate size. Add an
 * entry here only with a one-line reason — and delete it when its reason
 * expires. */
const ALLOWED_PATTERNS = [
  // The Expo template placeholder (packages/app/App.tsx) hard-codes its demo
  // background — a template leftover, not a design value. DELETE this entry
  // when the placeholder is replaced by the real shell; every real screen
  // takes its colors from the tokens.
  /backgroundColor: '#fff'/,
];

const POLICED_DIRS = [
  "packages/app",
  "packages/strings/src",
  "packages/tokens/src",
];

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/;
const UNIT_RE = /\b\d+(?:\.\d+)?(px|ms)\b/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === "node_modules" || name === "dist" || name === ".expo" || name === "coverage") continue;
      walk(p, out);
    } else if (/\.(tsx|ts|css)$/.test(name) && !/\.test\./.test(name)) {
      out.push(p);
    }
  }
  return out;
}

function lineAllowed(line) {
  return ALLOWED_PATTERNS.some((re) => re.test(line));
}

/* ── The ui-scale round's rule (docs/ui-scale/SPEC.md §4) ────────────────
 * Sized seats ride sc(): every scaled class family (the text roles, the
 * toolbar/cta/row/menu/bar heights + widths, the tile/glyph/pill sizes,
 * the screen padding family, and the body role) may appear in app UI
 * source ONLY inside an sc(...) call — a literal seat renders today's
 * size at every preset and silently breaks the interface scale. The
 * suffixed variants (-sm/-nm/-lg) may never appear in app source: they
 * are the tokens package's and the Tailwind configs' vocabulary, spelled
 * by sc() at runtime (the configs' safelist compiles them).
 * The sc(...) calls are stripped with BALANCED parens over the WHOLE
 * comment-stripped file text (a template's interpolation can span lines),
 * then each match reports at its own line. */
const SCALED_SEAT =
  /(?:^|[^-\w])(?:text-(?:title|section|row|body|button|detail)|min-h-(?:toolbar|cta|row|menu|bar)|h-(?:toolbar|cta|tile|glyph|pill|bar)|w-(?:toolbar|tile|glyph|pill)|(?:p|px|py|pt|pb|pl|pr)-screen)(?![\w-])/g;
/* Only the SCALED families with the scale suffixes — never Tailwind's own
 * text-sm / max-w-sm / h-lg vocabulary. */
const SUFFIXED_VARIANT =
  /(?:^|[^-\w])(?:text-(?:title|section|row|body|button|detail)|min-h-(?:toolbar|cta|row|menu|bar)|h-(?:toolbar|cta|tile|glyph|pill|bar)|w-(?:toolbar|tile|glyph|pill)|(?:p|px|py|pt|pb|pl|pr)-screen)-(?:sm|nm|lg)(?![\w-])/;

/** Strips every name(...) call's ARGUMENT (balanced parens, whole text). */
function stripCalls(text, name) {
  let out = text;
  let from = 0;
  for (;;) {
    const idx = out.indexOf(`${name}(`, from);
    if (idx === -1) break;
    let depth = 0;
    let end = -1;
    for (let i = idx + name.length; i < out.length; i++) {
      const ch = out[i];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    out = out.slice(0, idx) + `${name}()` + out.slice(end + 1);
    from = idx + name.length + 2;
  }
  return out;
}

const violations = [];
for (const dir of POLICED_DIRS) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) continue; // not scaffolded yet — policed once it appears
  for (const file of walk(abs)) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (rel === TOKEN_FILE) continue; // the one file allowed to hold literals
    let inBlockComment = false;
    const lines = readFileSync(file, "utf8").split("\n");
    let uiScaleText = "";
    lines.forEach((rawLine, i) => {
      const lineno = i + 1;
      /* strip comments first (single pass over the line, toggling block state) */
      let code = "";
      let rest = rawLine;
      while (rest.length > 0) {
        if (inBlockComment) {
          const end = rest.indexOf("*/");
          if (end === -1) {
            rest = "";
          } else {
            inBlockComment = false;
            rest = rest.slice(end + 2);
          }
        } else {
          const start = rest.search(/\/\*|\/\//);
          if (start === -1) {
            code += rest;
            rest = "";
          } else if (rest[start] === "/" && rest[start + 1] === "/") {
            rest = "";
          } else {
            code += rest.slice(0, start);
            inBlockComment = true;
            rest = rest.slice(start + 2);
          }
        }
      }
      uiScaleText += code + "\n";
      const line = code.trim();
      if (line === "") return;

      if (HEX_RE.test(line)) {
        if (!lineAllowed(line)) {
          violations.push(`${rel}:${lineno}: hex color outside the token file: ${line}`);
        }
        return; // one report per line
      }
      const m = line.match(UNIT_RE);
      if (m && !lineAllowed(line)) {
        violations.push(`${rel}:${lineno}: ${m[1]} literal outside the token file: ${line}`);
      }
    });
    /* The ui-scale rule (app UI source only; the config derives the
     * families and is exempt from the variant arm by path). */
    if (rel.startsWith("packages/app/src/")) {
      let stripped = stripCalls(uiScaleText, "sc");
      stripped = stripCalls(stripped, "scaleClasses");
      for (const re of [SCALED_SEAT, SUFFIXED_VARIANT]) {
        let match;
        while ((match = re.exec(stripped)) !== null) {
          const upto = stripped.slice(0, match.index);
          const lineno = upto.length - upto.replace(/\n/g, "").length + 1;
          const lineText = (lines[lineno - 1] || "").trim();
          /* The marker (a RAW-line comment, so the comment stripper never
           * eats it): a shared class-list constant whose EVERY seat
           * applies it through sc() — the declaration sits under the
           * marker; its seats are sc()-wrapped, so the strip covers them. */
          const markerNearby = [lineno - 1, lineno - 2, lineno - 3, lineno].some(
            (k) => (lines[k - 1] || "").includes("ui-scale: consumed via sc()") || (lines[k] || "").includes("ui-scale: consumed via sc()"),
          );
          if (re === SCALED_SEAT && markerNearby) continue;
          const which =
            re === SCALED_SEAT
              ? "a scaled size seat outside sc() — sized seats ride sc() (docs/ui-scale/SPEC.md §4)"
              : "a -sm/-nm/-lg suffixed class in app source — the variants are the config's vocabulary, spelled by sc()";
          if (re === SUFFIXED_VARIANT && rel === "packages/app/tailwind.config.ts") continue;
          violations.push(`${rel}:${lineno}: ${which}: ${lineText}`);
          break; // one report per file per rule
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error(
    `token lint: ${violations.length} violation(s) — colors and sizes come from ${TOKEN_FILE}:`,
  );
  for (const v of violations) console.error("  " + v);
  process.exit(1);
}
console.log(`token lint: clean — every color and size lives in ${TOKEN_FILE}.`);
