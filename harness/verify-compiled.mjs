/**
 * verify-compiled.mjs — the redesign's compiled-output proof (dev-only,
 * UNSHIPPED — the harness family). Compiles the REAL Android bundle (Expo's
 * Metro + NativeWind pipeline — the exact style registry a release build runs)
 * and prints the compiled native rules for the given Tailwind classes plus the
 * runtime rem value. This is how Phase 1 proved the §2 rem fix in the bundle
 * itself (rem:16 · text-base fontSize 16 · min-h-touch 48) instead of
 * trusting the web harness — the harness's 16px root had hidden the device's
 * 14 rendering from every capture (the §178 F9 blind-spot class).
 *
 *   node verify-compiled.mjs [--classes text-base,min-h-touch,...]
 *
 * Run from anywhere — paths resolve relative to this file. Writes to
 * /tmp only; needs packages/app's node_modules installed (bun install).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."); // the repo root
const APP = join(ROOT, "packages/app");
const OUT = "/tmp/clavis-bundle/verify";
const argv = process.argv.slice(2);
const ci = argv.indexOf("--classes");
const DEFAULT =
  "text-xs,text-sm,text-base,text-lg,text-xl,text-2xl,text-title,text-section,text-row,text-body,text-button,text-detail,text-tab," +
  "min-h-11,min-h-12,min-h-14,min-h-touch,min-h-toolbar,min-h-cta,min-h-row,h-glyph,w-glyph,h-tile,w-tile," +
  "rounded-lg,rounded-xl,rounded-card,rounded-control,rounded-sheet,rounded-t-sheet,h-pill,w-pill,h-6,w-6";
const classes = (ci === -1 ? DEFAULT : argv[ci + 1]).split(",");

mkdirSync(OUT, { recursive: true });
rmSync(`${OUT}/index.android.bundle`, { force: true });
let log = "";
try {
  log = execFileSync(
    "node_modules/.bin/expo",
    ["export:embed", "--entry-file", "index.ts", "--platform", "android", "--dev", "false",
     "--bundle-output", `${OUT}/index.android.bundle`, "--assets-dest", OUT],
    { cwd: APP, env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1", EXPO_OFFLINE: "1" },
      encoding: "utf8", timeout: 10 * 60 * 1000, stdio: ["ignore", "pipe", "pipe"] },
  );
} catch (e) {
  console.error("BUNDLE FAILED", e.stdout, e.stderr);
  process.exit(1);
}
const bundle = readFileSync(`${OUT}/index.android.bundle`, "utf8");
const rem = /rem:([0-9.]+)/.exec(bundle)?.[1];
console.log(`runtime rem (compiled) = ${rem}`);
const tsv = [`class\tcompiled`];
for (const c of classes) {
  const m = new RegExp(`"${c.replace(/[-]/g, "\\-")}":\\{n:\\[\\{s:\\[[0-9]+,[0-9]+\\],d:\\[(\\[\\[[^\\]]*\\]\\])\\]\\}\\]\\}`).exec(bundle);
  const simple = new RegExp(`"${c.replace(/[-]/g, "\\-")}":\\{[^}]*\\}`).exec(bundle);
  tsv.push(`${c}\t${m ? m[1] : simple ? simple[0] : "(not compiled — unused by app code)"}`);
}
console.log(tsv.join("\n"));
const ok = Number(rem) === 16;
console.log(ok ? "RESULT: rem = 16 ✓" : "RESULT: rem != 16 ✗");
process.exit(ok ? 0 : 1);
