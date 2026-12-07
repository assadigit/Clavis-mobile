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

if (!existsSync(join(ROOT, TOKEN_FILE))) {
  console.error(`token lint: the token file ${TOKEN_FILE} is missing — D26 requires it.`);
  process.exit(1);
}

const violations = [];
for (const dir of POLICED_DIRS) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) continue; // not scaffolded yet — policed once it appears
  for (const file of walk(abs)) {
    const rel = relative(ROOT, file).split("\\").join("/");
    if (rel === TOKEN_FILE) continue; // the one file allowed to hold literals
    let inBlockComment = false;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((rawLine, i) => {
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
