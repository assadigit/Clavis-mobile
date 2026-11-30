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

## Build Session 2 — 2026-12-01 — core complete, the app shell, and release v0.1.0

**Scope state:** the §9.4 core map is COMPLETE (service + types + search landed); the app
shell exists (lock screen → starter vault vertical slice, kick-off item 4); **release
v0.1.0 built, signed, and published as the repo's first GitHub Release (§73)** —
`app-release.apk`, arm64-v8a, ~28 MB.

### Built

- **Core (parity, mirrored):** `service/service.ts` (the 39-action dispatch, D12
  redaction envelope, stateMap memo; 17/17 Go test mirrors) + `types.ts`; `search/`
  (Go tiers/filters/ranking + the frontend's folders/Recent folded in; 6 Go + 16
  frontend mirrors + 5 mobile pins). Suite: **165/165** (was 121).
- **Support packages:** `tokens.ts` (124 tokens, the desktop palette verbatim, dark
  standalone-complete) + `strings` (63/65 §8.2 keys); both style gates are REAL now
  (self-tested: a planted hex literal fails lint:tokens; a bad token fails
  check:contrast; 30/30 WCAG AA pairs).
- **The app shell** (packages/app, Expo SDK 58 / React 19.3 / RN 0.88.1 / NativeWind
  4.2.7): the LOCKED → READY state machine with KEY_LOSS, LOAD_FAILED and the D18
  background MASK; biometric unlock gating the expo-secure-store key unwrap (D20);
  the envelope-sealing PersistPort adapter over expo-file-system/next (ARCH §2,
  D35); the starter vault Library home (D22) via the §9.2 getState seam; dark mode
  follows the OS.
- **Build track:** `app.config.ts` (CNG, D60 floors: minSdk 33 / iOS 17 nominal) +
  `eas.json` (D49 profiles, dormant per D62) + the `withAndroidSigning` config
  plugin (§73: repo-root keys/, outside android/) + `tools/check-version.mjs`
  (D52 five-place guard). Release keystore generated once, committed to this
  private repo (§73 rationale).
- DECISIONS §73–§78; template artifacts (packages/app AGENTS.md/LICENSE) removed.

### The release (v0.1.0)

- `CLAVIS_ENV=production expo prebuild` + `gradlew assembleRelease`, arm64-v8a only
  (the POCO M2012K11AG is the fleet, §63; one ABI = less RAM, smaller APK).
- **Signed** (V2; cert SHA-256 `71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359`).
- **Permissions: exactly `USE_BIOMETRIC` (+ its legacy alias `USE_FINGERPRINT`) and
  `VIBRATE` (D11's copy haptic). NO INTERNET — D9 enforced at the OS level: the
  app cannot make a network request even if code tried. No storage, no overlay.**
- minSdk 33 / targetSdk 36 / versionCode 1 / versionName 0.1.0 (five-place guard OK).
- Published: git tag `v0.1.0` + GitHub Release with the APK attached (§73).

### The build saga (constraints + fixes — for the next session)

The sandbox (3.9 GB RAM, 9.9 GB disk) fought an RN release build the whole way.
The durable protocol (§78): foreground gradle with `--max-workers=1`,
`-Xmx768m`, kotlin in-process, arm64-only, UTF-8 locale (`MalformedInputException`
in C locale), `-x lintVitalRelease` (lint tooling not needed for the artifact),
`CLAVIS_ENV=production` at prebuild. Disk hygiene: transforms cache corrupts if a
run dies disk-full (wipe `~/.gradle/caches/9.4.1/transforms` and rebuild); orphaned
bun store copies (version swaps) purge in GBs; build intermediates + `.cxx` caches
are deletable AFTER the APK exists. Bun's isolated linker doesn't expose transitive
build tools to Metro/Babel — `babel-preset-expo`, `@babel/plugin-transform-react-jsx`,
`react-native-css-interop` became direct devDeps; reanimated 4.7.1 pairs with
worklets 0.13.2 (the assert task enforces it).

### Not done / not verified (honest)

- **No device run yet.** The APK has never been installed on the POCO — the owner
  installs v0.1.0 from the GitHub Release (that install IS the first device test:
  cold start locked → biometric unlock → starter vault). §3.5 performance gates:
  unmeasured (no device session yet). iOS: NOT VERIFIED (no iOS device, §63).
- Not in this slice: the Quick sheet, editors, search UI, import/export UI,
  copy actions (the ClipboardPort is fail-closed until modules/clipboard-html
  lands), settings, the D54 generated icon set (template placeholder icons ship
  in v0.1.0), the 39-action dispatch matrix walk (§11.1), the D46 fixture.
- Lint-vital skipped in the local pipeline (CI gates still cover code quality);
  re-enable if store builds ever resume (D62 dormant).

### Build Session 3 scope

Owner device feedback from v0.1.0 → then: the copy path end-to-end
(modules/clipboard-html D31/D41 + ClipboardPort wiring + the Quick sheet D10/D11)
→ editors (§5.4/§5.5) → search UI (§5.1) → import/export (§5.8, needs
expo-document-picker + SharePort) → the §11 device protocol with the §3.5 gates.
