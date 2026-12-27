#!/usr/bin/env node
/* Find bare /* ... *​/ comments in JSX *children position* — the
   987.png bug class (ported from the desktop repo's
   frontend/scripts/find-bare-jsx-comments.mjs, its D4 round): a comment
   written between two JSX elements without { } braces renders as literal
   visible text in the running app. The desktop's seat was
   category-select.tsx's add-category row; the class is universal, so the
   phone ships the same AST gate.
   Approach: for each .tsx file, feed the source through the TypeScript
   compiler API and walk the AST looking for the pattern the TS parser
   itself produces for that mistake: sibling JsxText nodes whose text
   (trimmed) is non-empty AND starts with "/*" (or "//"). A legit comment
   inside braces is a JsxExpression — it never produces JsxText.
   Scope: packages/app/src (the shipped tree) + harness/src (the capture
   vehicle — its own bare comments would render in every capture). */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* The TypeScript compiler lives in the repo root's node_modules. The
   pathToFileURL form is the D5 lesson (the desktop's CI red: a bare
   absolute path breaks Node's ESM loader on Windows —
   ERR_UNSUPPORTED_ESP_URL_SCHEME 'd:'); on POSIX it is the same file URL
   the loader already accepts. */
const tsPath = join(root, "node_modules", "typescript", "lib", "typescript.js");
const ts = (await import(pathToFileURL(tsPath).href)).default;

function walkDir(dir, out) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkDir(p, out);
    else if (name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

const files = [
  ...walkDir(join(root, "packages", "app", "src"), []),
  ...walkDir(join(root, "harness", "src"), []),
];
let findings = 0;
for (const file of files) {
  const source = readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const walk = (node) => {
    if (ts.isJsxText(node)) {
      const t = node.getText(sf).trim();
      // The rendered bug: JSX text that IS a comment (starts with /* or //).
      if (t.startsWith("/*") || t.startsWith("//")) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        const short = t.replace(/\s+/g, " ").slice(0, 90);
        console.log(`${file}:${line + 1}: VISIBLE COMMENT → "${short}"`);
        findings++;
      }
      return;
    }
    ts.forEachChild(node, walk);
  };
  walk(sf);
}
console.log(findings === 0 ? `\nOK: no bare JSX-position comments found (${files.length} files scanned).` : `\n${findings} finding(s).`);
process.exit(findings === 0 ? 0 : 1);
