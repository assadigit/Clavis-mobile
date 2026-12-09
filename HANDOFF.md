# Handoff — Clavis Mobile (Build Session 39 — the bilingual v0.21.0: code, gates, ledgers, APK ALL DONE locally; the tag + Release are the owner's push away)

**Where the project stands: the bilingual fa/en round (§120) is COMPLETE
in the local clone at `/home/z/my-project/Clavis-mobile` — code, gates,
ledgers, and the signed APK. v0.21.0 / versionCode 23 / buildNumber 23,
tagged locally. What did NOT happen: any push or GitHub Release — this
sandbox window has no GitHub credential (no PAT, no gh, no push-capable
MCP; the private repo is unreadable anonymously). The owner's release
kit (APK + notes + git bundle + the exact commands) ships via the
session's download/ directory.**

## What the release carries

- The §120 app-level half, all seven items: `strings-fa.ts` (the app
  seam's 23 tables, Widen-checked), `core/locale.ts`
  (clavis.mobile.locale + the pure-modules' mirror), the
  LocaleContext/I18nManager wiring in App.tsx, the 20-file screen
  sweep, the RTL audit (paddingStart, the chevron scaleX wrapper, the
  ms-/start- sweep), the Settings Language row, and the node-pure
  fa-seam smoke test.
- Gates on the release tree: typecheck ×4 at ZERO, vitest **395/395**
  (375 + 20: 12 fa-seam + 8 locale), ESLint, token lint, AA contrast
  30/30, D52 ×5 green, the version guard passing WITH --require-tag.
- **The APK: 30,330,969 bytes, sha256
  88289b26a5bb81da558e159776323685c1adf9aef53b04182ffd3ea5734bde63;
  aapt versionCode 23 / 0.21.0 / minSdk 33 / VIBRATE only / arm64-v8a;
  apksigner V2 cert 71c9add3… (the §73 lineage).** Built from a
  twice-rebuilt zero toolchain (BUILD_LOG Session 39's entry: the OOM
  war — kotlin daemon capped, the 640m/1792m two-phase R8 recipe; the
  ENOSPC war — the stub-NDK config trick, the transforms/CXX sweeps).
- `docs/releases/v0.21.0-release-notes.md` — the paste-ready Release
  body: what's-new, the §78 device checklist, the 292-leaf fa/en
  glossary (regenerated from `appStringsFor(en/fa)`, functions shown
  with «1» placeholders, `undo.toast`'s returned table materialized).

## The owner's release kit (download/ of the session that made this)

- `Clavis-v0.21.0.apk` — the signed build.
- `clavis-mobile-v0.21.0.bundle` — the full history at `main` + the
  `v0.21.0` tag.
- `v0.21.0-release-notes.md` — the Release body.
- `README.md` — the exact publish commands (fetch the bundle, the
  force-with-lease adoption of the true history, the tag push, `gh
  release create` with the notes + APK).

## The remote's state (the honest ledger)

The session's first window pushed ~70% of the content via MCP
push_files (the log it left behind: commits faf9b63…f22e774, including
the D52 bump in package.json/version.ts). That state is UNVERIFIED from
here (no read credential) and its history is API-made commits, not this
clone's real history (c9cc1c6…efad4a0, ab84781, the release commit).
The bundle's force-with-lease push replaces it wholesale — one command,
the true history adopted, no file-by-file gap accounting needed. If the
owner prefers to keep the remote's history, the remaining gap is the 8
scanned views + 6 test files (they must go together) + app.config.ts +
the four ledgers + docs/releases/ — the bundle path is strictly
simpler.

## The next round (Task B, the order the owner set)

The multi-vault round (§121): **desktop v1.23.0 is ALREADY RELEASED**
(its repo's own log confirms: the vault registry + switcher + migration
shipped, its Release notes carry the regenerated glossary). The mobile
port is next: **v0.22.0 / versionCode 24** — `core/vaults.ts` (the
registry + active pointer + per-vault keys, the shape of the desktop's
`internal/vaults`), the vaults.json at the data root (never SecureStore,
never synced), the one-time byte-preserving move into `vaults/<id>/`
("Main"), the home-surface dropdown + Manage-vaults page, per-vault
backups. Every new surface string rides the §120 dictionaries (en+fa)
from day one. Read `docs/specs/multi-vault.md` + DECISIONS §121 + the
desktop's v1.23.0 as the reference before writing code.

The discipline unchanged: D52 five-place bumps, the six gates, §7/§48
(the PAT never enters a file), §78's honest build record, §110's
node-pure tests + the device checklist riding the Release notes.
