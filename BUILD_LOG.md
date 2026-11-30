# Build Log — Clavis Mobile

Running record per SPEC §11: what was built, what was verified where, what could
not be tested and why. The honesty rule (desktop AGENTS.md §1) applies: never
claim verification that did not happen.

## Build Session 1 — 2026-11-30 → 2026-12-01 — the core parity suite (kick-off items 1–3)

**Scope state:** kick-off items 1–3 executed (monorepo skeleton, packages/core
store + model + normalize, envelope). Items 4–5 (lock screen on a device, EAS)
move to Build Session 2 — see "Not done" below.

### Built

- Monorepo skeleton per SPEC §9.1: Bun workspaces (`packages/core`, `packages/app`
  placeholder, `packages/strings`, `packages/tokens`; `modules/clipboard-html`
  reserved with its D41 scope; `tools/`), `tsconfig.base.json` strict (D39), root
  `vitest.config.ts`, ESLint flat config, the five CI gates (`typecheck`,
  `test:core`, `lint`, `lint:tokens`, `check:contrast` — the last two are
  vacuous-passing stubs that fail loudly the moment real token sources land, D26).
- packages/core — the store-package port: `model.ts`, `normalize.ts`, `store.ts`,
  `tombstones.ts`, `import.ts`, `fragment.ts`, `shared.ts`, `richdoc.ts`,
  `json.ts` (the marshal shim) + the barrel. Exchange: `dotenv.ts`, `markdown.ts`,
  `safe.ts`. Envelope: `envelope.ts` + `ports.ts` (D32–D35, concretized as D69).
  `version.ts` (D52, place 1 of 5).
- DECISIONS §60–§72 (owner Q&A + core port conventions).

### Verified (this sandbox: bun 1.3.14, vitest 5.1.2, tsc 5.9.3)

- **121/121 tests, 7 files.** 97 Go test functions mirrored verbatim, names
  byte-identical: store 51/51, fragment 12/12, shared 13/13, richdoc 4/4,
  exchange 17/17. Zero mirrored cases skipped; zero implementation parity bugs
  surfaced by the mirrors. Plus the mobile-only pins: envelope 19 (the four
  Session-3 pins present: round-trip, AAD tamper, nonce freshness, key-loss path)
  and marshal-shim 5 (`json.test.ts`).
- All five CI gates green; the suite is stable across repeated runs.
- Byte-parity spot-checks against the Go source (independent of the mirrored
  tests): pinned error strings byte-identical ("…newer version of Clavis. Please
  update the app.", `clavis-data.broken-` naming); marshal discipline pinned
  (2-space indent, no trailing newline, key order, omitempty, U+2028/29
  re-escaping, no HTML escaping).

### Not done / not verified (honest)

- **No device run.** `packages/app` is a placeholder; nothing has been installed
  on the POCO M2012K11AG (§63). The §3.5 performance gates are unmeasured — there
  is no app to measure. iOS: NOT VERIFIED — no iOS device exists in the fleet
  (§63).
- **EAS not started:** `eas.json`/`app.config.ts` unwritten (§10); the D60 floors
  (Android 13 / iOS 17) get set via `expo-build-properties` at the app scaffold;
  distribution per §62 = sideloaded APK, no store.
- **Not ported yet** (later Phase-1 sessions per the §9.4 map): `search.ts`,
  `service.ts` (the 39-action dispatch, the D12 redaction envelope, stateMap),
  `types.ts`, `packages/strings` population (§8.2), tokens (D26/D27), the
  clipboard-html module implementation (D41).
- The D46 fixture (`desktop-v1.16.0-export.json`) is not yet committed — no test
  in this slice required it; it drives the §11.3 round-trip checklist later.

### Build Session 2 scope

`service.ts` + `search.ts` + `types.ts` (the §9.2 dispatch seam, redaction
envelope) → the app shell (lock screen D17/D18, starter vault, NativeWind D61,
tokens D26/D27) → `eas.json` + `app.config.ts` (D60 floors, D62 APK) →
development-build APK installed on the POCO → the first device entry in this log.
