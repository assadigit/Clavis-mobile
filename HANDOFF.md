# Handoff — Clavis Mobile (Build Session 39 — the bilingual v0.21.0 IS SHIPPED: pushed, tagged, released, asset verified — the lockstep pair with desktop v1.22.0 is live)

**Where the project stands: v0.21.0 / versionCode 23 / buildNumber 23 is
RELEASED.** `main` carries the release (the gated tree grafted onto the
repo's real 38-session history as ONE fast-forward commit, eb6ff89 — the
API-made §120 partials preserved beneath it, nothing force-pushed), the tag
`v0.21.0` sits on that commit (the D52 guard green with `--require-tag`),
and **GitHub Release 475291004 is live** with the signed APK attached —
the server-served asset digest byte-identical to the build (sha256
88289b26…), `releases/latest` returning v0.21.0. The owner supplied the
PAT that closed the channel (env-var only — never a file, D48/§7).

## What shipped (the §120 round, complete)

- The app-level half, all seven items: `strings-fa.ts` (the app seam's 23
  tables, Widen-checked), `core/locale.ts` (clavis.mobile.locale + the
  pure-modules' mirror), the LocaleContext/I18nManager wiring with the
  bootLocale restart-notice contract, the 20-file screen sweep, the RTL
  audit (paddingStart, the chevron scaleX wrapper, the ms-/start- sweep —
  the drag engine untouched), the Settings زبان/Language row, and the
  node-pure fa-seam smoke test.
- Gates on the release tree: typecheck ×4 at ZERO, vitest **395/395**
  (375 + 20: 12 fa-seam + 8 locale), ESLint, token lint, AA contrast
  30/30, D52 ×5 green, the version guard green with `--require-tag`.
- **The APK: 30,330,969 bytes, sha256
  88289b26a5bb81da558e159776323685c1adf9aef53b04182ffd3ea5734bde63;
  aapt versionCode 23 / 0.21.0 / minSdk 33 / VIBRATE only / arm64-v8a;
  apksigner V2 cert 71c9add3… (the §73 lineage — installs over every
  prior release).** Built from a twice-rebuilt zero toolchain (BUILD_LOG
  Session 39: the OOM war — kotlin daemon capped, the 640m/1792m
  two-phase R8; the ENOSPC war — the stub-NDK config trick, the
  transforms/CXX sweeps).
- The Release notes: `docs/releases/v0.21.0-release-notes.md` — what's
  new, the §78 device checklist, the 292-leaf fa/en glossary (regenerated
  from `appStringsFor(en/fa)`).

## The honest ledger for the record

- The code half's sandbox window had NO GitHub credential — the release
  was prepared locally (APK + notes + a git bundle as the owner's kit in
  download/) and the honest record said so. The owner's PAT arrived the
  next message; the deploy then ran with it.
- A force-push of the local reconstructed lineage was considered and
  REJECTED: reading the remote showed its main carrying the full project
  history — a destructive replace was unnecessary. The graft (one commit,
  byte-identical tree, fast-forward) carried the release without losing
  a byte of history.
- **NOT VERIFIED, as ever:** anything on a device — the owner's install
  IS the device test (the Release notes' checklist: the Language toggle,
  the restart notice, the mirrored tree, RTL drag, Farsi toasts with
  Farsi digits, user data untouched, back to English = byte-today); iOS
  (§63).

## The next round (Task B, the order the owner set)

The multi-vault round (§121): **desktop v1.23.0 is ALREADY RELEASED**
(the vault registry + switcher + migration shipped; its Release notes
carry the regenerated glossary). The mobile port is next: **v0.22.0 /
versionCode 24** — `core/vaults.ts` (the registry + active pointer +
per-vault keys, the shape of the desktop's `internal/vaults`), the
vaults.json at the data root (never SecureStore, never synced), the
one-time byte-preserving move into `vaults/<id>/` ("Main"), the
home-surface dropdown + Manage-vaults page, per-vault backups. Every new
surface string rides the §120 dictionaries (en+fa) from day one. Read
`docs/specs/multi-vault.md` + DECISIONS §121 + the desktop's v1.23.0 as
the reference before writing code.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48
(the PAT never enters a file), §78's honest build record, §110's
node-pure tests + the device checklist riding the Release notes.
