# Handoff — Clavis Mobile spec set (Session 4, 2026-11-30)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this file
tells you where everything is and what the next (implementation) session should read.

## Status

- **Spec of record: COMPLETE.** SPEC v1.0.0, all 12 sections + authoring plan ✅, final
  assembly pass executed and passed (SPEC §12.4). DECISIONS §1–§59. The four-session
  spec arc is closed.
- **On GitHub and verified (the D48 rule is satisfied).** The owner created
  `assadigit/Clavis-mobile` (private, empty) on github.com; the full local history was
  pushed to `main` and verified three ways: `ls-remote` HEAD == local HEAD, a fetch-back
  with `git diff --stat` empty (every byte read back from GitHub), and a plugin
  read-back over an independent auth path (commit SHA and blob SHAs match). The spec
  set no longer exists only in a sandbox.
- **Pre-build Q&A answered (same day; DECISIONS §60–§66).** OS floors Android 13 /
  iOS 17 (§60); NativeWind chosen for ease of maintenance (§61); **v1 ships as a
  sideloaded APK — no store** (§62, D55 parked); fleet = one device (POCO M2012K11AG,
  personal use, §63); baseline stays desktop v1.16.0, co-development after mobile v1
  (§64); Expo SDK pinned between phases (§65); defaults confirmed (§66). Build
  Session 1 (the kick-off prompt below) is running; BUILD_LOG.md records its state.
- **Build Session 1 (continuation): the core parity suite is COMPLETE and green.**
  Kick-off items 1–3 done — the §9.1 skeleton (five gates pass) and packages/core
  for this slice (model, normalize, store, tombstones, import, fragment, shared,
  richdoc, exchange, envelope, marshal shim): **121/121 tests, 97 Go test functions
  mirrored verbatim, zero skipped, zero parity bugs.** Items 4–5 (lock screen on
  device, EAS) are Build Session 2's scope — BUILD_LOG.md records exactly what is
  and is not verified. Core port conventions: DECISIONS §67–§72.
- **Build Session 3 (2026-12-01): the v0.1.0 device report answered — the
  §79 lock inversion + the first-run landing; release v0.2.0 published.**
  The owner's install of v0.1.0 crashed at the fingerprint prompt (the
  double-gated unlock's exotic keystore-auth path); **v0.2.0 opens normally
  by default (no PIN, no fingerprint), the fingerprint lock is an opt-in
  Settings toggle, and the first landing is exactly "Import from Backup" /
  "Create new Clavis"** — the backup import (desktop clavis-backup .json,
  §5.8A) is wired end-to-end: picked via SAF, validated in memory, applied
  with ImportBackup(replace). Same signing cert as v0.1.0 (installs over
  it); permissions identical (aapt-verified, still NO INTERNET). DECISIONS
  §79; BUILD_LOG has the diagnosis + the second build saga.
- **Build Session 4 (2026-12-02): the v0.2.0 device report answered —
  biometric OUT of Phase 1 (§80); release v0.3.0 published.** With the
  opt-in lock toggled on, the owner's install still prompted and crashed.
  **v0.3.0 has NO biometric surface at all:** expo-local-authentication
  uninstalled, the lock screen/settings-module/LOCKED phase deleted,
  `openVault()` opens straight in; the USE_BIOMETRIC permission family is
  gone from the manifest (aapt-verified: exactly VIBRATE remains — still
  NO INTERNET). The objective is a working MVP; the security options
  return in a later phase as a fresh design (§80.4). Same signing cert
  (installs over v0.2.0). BUILD_LOG's third saga records the sandbox
  process-reaper diagnosis (only repeated foreground gradle rounds
  converge a build).
- **Two environment incidents, both recovered.** Session 3 lost Sessions 1–2 (*(rc)*);
  Session 4 lost everything local again (*(rc2)* — the full set was reconstructed from the
  v1.16.0 sources and the surviving session prompts). Rule going forward (D48 note):
  **push at the end of every session**; a spec set that exists only in a sandbox does not
  exist.
- **Third incident (context only, same day; historical — resolved the same day).** The
  Session-4 conversation context was lost a third time after every file and the local
  commit (`30cbaaa`) were complete but before the end-of-session push executed; an
  earlier draft of this file claimed the push had happened — it had not, and is
  corrected here. A continuation pass re-verified all seven files intact (git blob SHAs
  against `git ls-tree -r HEAD`), then hit a new blocker: **the GitHub plugin token
  cannot create repositories** (403 on `POST /user/repos`). The set is fully staged
  locally pending the repo's creation — the owner created it later the same day and the
  push ran (see the first bullets). Rule sharpened: the push is the FIRST
  wrap-up step, executed the moment the last file is committed — before any reporting.
- **Fourth pass (same day; historical — resolved): owner tried to authorize repo
  creation — still 403.** The plugin's scope set does not include repository creation;
  its own error says reconnecting will not fix it. Do NOT retry `create_repository`;
  probe the repo instead (was 404 — not created at that point). Manual creation on
  github.com proved to be the only path; everything stayed staged locally (HEAD
  `052c173`, all seven blob SHAs re-verified that pass) until the resolution above.
- **Fifth environment incident (sandbox rollback, 2026-12-01; recovered).**
  Between Build Session 2 and 3 the whole sandbox was rolled back to a stale
  pre-monorepo snapshot (no gradle caches, no Android SDK, a stale spec-only
  repo at the old path). D48 proved its worth: everything through `415298a`
  lived on GitHub; the workspace was restored by a fresh clone (the stale dir
  was diffed, archived to /tmp, and removed), the SDK reinstalled from
  Google's cmdline-tools, and the release rebuilt from scratch. Working
  local path is now `/home/z/my-project/download/clavis-mobile/`.
- **The core is implemented; the app is at its third device gate.** The repo
  holds the spec set + the complete core parity suite (165/165) + the app
  shell (§79/§80 flows: straight-in open, landing, import, settings version
  stamp, key-loss exits) + the release tooling. Build Session 5: the copy
  path (clipboard-html + Quick sheet), editors, search UI, export/share —
  BUILD_LOG's next-slice note; the owner's v0.3.0 report steers.
- GitHub releases: **https://github.com/assadigit/Clavis-mobile/releases** —
  every release carries the APK (§73); v0.1.0, v0.2.0 and v0.3.0 are live
  (each installs over the previous — same cert). The signing keystore lives
  in `keys/` (committed, §73 rationale — never lose it: a lost key means
  the next APK cannot install over the old one).

## What shipped this session

1. Recovery: full reconstruction of Sessions 1–3 (SPEC §0–§9, 01-ANALYSIS, 02-ARCHITECTURE,
   DECISIONS §1–§48) with *(rc2)* markers, grounded in the desktop repo at tag v1.16.0
   (commit `194648b`, cloned read-only at `/home/z/my-project/Clavis`).
2. SPEC §10 (EAS end-to-end: profiles, app.config.ts, CNG, autolinking, versioning,
   no-OTA, store listings, owner README, definition of done).
3. SPEC §11 (four-layer testing & acceptance incl. the 18-row parity checklist and the
   proxy-capture no-network proof).
4. SPEC §12 (phase board, deferred features, non-goals) + the final assembly pass.
5. DECISIONS §49–§59; CHANGELOG Session-4 entry; this HANDOFF; GitHub push — executed
   and verified in the continuation passes (owner created the repo; the full history
   was pushed to `main` and byte-verified — see Status and Repo state).

## Verification (what was checked, and how)

- The 39-action dispatch table, all pinned error strings, constants, test inventories,
  and desktop decisions D§1–§58 in the reconstructed documents were re-extracted from the
  v1.16.0 sources this session (four parallel research passes over the clone) — not from
  memory.
- The assembly pass (SPEC §12.4) was executed as a real check: cross-references resolve;
  18 deviation rows = 18 mirrored acceptance rows; D-numbers used in prose exist; the
  39-count is consistent; the §8.2 key table covers every canonical UI string quoted in
  the spec.
- **Not verified (nothing is built):** all §10/§11 items are specifications for the
  implementation sessions; no EAS build, no device run, no performance measurement has
  happened yet. Honesty rule (desktop AGENTS.md §1) applies to the whole set: the spec is
  done; the app is not started.

## Repo state

- GitHub: `assadigit/Clavis-mobile` (private; canonical name as the owner created it) —
  **live; `main` holds the spec set plus the build**: `30cbaaa` (spec set v1.0.0) →
  `052c173` (honest correction) → `98ef6c5` (continuation pass 2), the wrap-up record,
  the pre-build Q&A (`30e857e`), and the Build Session 1 core-port commits (see
  `git log`). Verified at `98ef6c5`: remote HEAD == local HEAD, fetch-back
  `diff --stat` empty, root tree `99e7050e`, all seven blob SHAs match
  `git ls-tree -r HEAD`; plugin read-back (get_commit + get_file_contents) confirms
  the same SHAs over the plugin's own auth path. The plugin CAN read and push this
  repo (empty `list_branches` probe succeeded) but still CANNOT create repos (403).
  The first push ran over git HTTPS with an owner-provided PAT, used ephemerally via a
  temporary askpass helper — never stored in any file or config; the owner may revoke
  it. The desktop parity baseline lives at `assadigit/Clavis`, tag `v1.16.0` — never
  modify it; clone it read-only when you need to check parity (the reconstruction did
  exactly that).
- Local (this sandbox): spec set + implementation at
  `/home/z/my-project/download/clavis-mobile/` (fresh clone from GitHub main
  after the sandbox rollback — see the incident bullet; remote `origin` is the
  clean https URL, no credentials stored); desktop clone at
  `/home/z/my-project/Clavis` (detached at `194648b`).

## What implementation sessions should read first (onboarding order)

1. `DECISIONS.md` — the whole arc, §1–§79 (note the *(rc)/(rc2)* header).
2. `BUILD_LOG.md` — what exists, what is verified, what is next (incl. §78's
   build protocol — the sandbox fights the build; the protocol wins).
3. `docs/SPEC.md` §0 (rules + the four constraints) → §1–§3 (product, stack, budgets) →
   §9 (monorepo & CI) — the shape of the build.
4. `docs/01-ANALYSIS.md` — the parity baseline: what ports, what constants, the 39-action
   surface with exact error strings, redaction invariants, the Go→TS map.
5. `docs/02-ARCHITECTURE.md` — layers, the two envelopes (redaction + lock/key), ports,
   lifecycle, trust boundaries.
6. The landed code: `packages/core/src` — the established conventions (DECISIONS
   §67–§72) and the test-mirror pattern to continue.
7. The desktop repo (read-only, tag v1.16.0): `internal/service/service_test.go` and
   `internal/search/search_test.go` are the next tests to mirror one-to-one;
   `frontend/scripts/check-{tokens,contrast}.mjs` are the gates to port when tokens
   land.

## Implementation kick-off prompt (Phase 1, first build session)

**Execution state (after Build Session 2):** items 1–4 below are DONE (core
165/165, app shell, release v0.1.0 published as a GitHub Release — §73's local
pipeline superseded the EAS step per D62/D73). The device-verification bullet
inside item 4 is the owner's v0.1.0 install. Item 5's push discipline is the
standing D48 rule. Build Session 3 starts from BUILD_LOG's scope section.

```
Clavis Mobile — Build Session 1 (Phase 1, first vertical slice)

CONTEXT

Clavis is a Windows tray app (Wails + Go + React/TypeScript) for storing and fast-copying
credentials, prompts and notes. Its mobile port is fully specified: the spec set lives in
the repo you are working in (docs/SPEC.md, docs/01-ANALYSIS.md, docs/02-ARCHITECTURE.md,
DECISIONS.md §1–§66, CHANGELOG.md, HANDOFF.md) and is COMPLETE (spec of record v1.0.0).
The desktop repo is cloned READ-ONLY at /home/z/my-project/Clavis, detached at tag
v1.16.0 (commit 194648bec8eb023ba5c6aa613f63a72cd11bc99d). Never modify it; treat it as
the parity baseline and the source of the tests you mirror.

READ, IN THIS ORDER, BEFORE WRITING ANYTHING

1. HANDOFF.md (onboarding order + repo state).
2. DECISIONS.md §1–§59 (note the recovery header).
3. docs/SPEC.md §0 (rules, the four constraints, the deviation protocol), §1–§3
   (product, stack, performance budgets), §9 (monorepo, ports, CI gates, §9.4 naming).
4. docs/01-ANALYSIS.md — §1 (what ports), §2 (constants), §5 (the Go→TS map). You will
   implement from this.
5. docs/02-ARCHITECTURE.md §1–§4 (layers, data flow, the lock & key envelope, ports).
6. The Go sources you are porting (read them; do not reimplement from memory):
   Clavis/internal/store/model.go, normalize.go, store.go, store_test.go,
   fragment.go + fragment_test.go, shared.go + shared_test.go, richdoc.go +
   richdoc_test.go; Clavis/internal/service/service.go + service_test.go.

SCOPE — THE FIRST VERTICAL SLICE ONLY (everything else stays unbuilt)

1. Monorepo skeleton exactly per SPEC §9.1: Bun workspaces (packages/core, packages/app,
   packages/strings, packages/tokens, modules/clipboard-html, tools/), tsconfig.base
   strict, Vitest wired, the CI gates runnable locally (typecheck, test:core, lint,
   lint:tokens, check:contrast — stubs allowed where the phase hasn't reached them, but
   the commands must exist and pass).
2. packages/core store + model + normalize (01-ANALYSIS §5 map): VaultData shapes with
   exact JSON keys, NowISO, StarterVault, DefaultSettings, the lenient normalize rules
   (isSecret default true, category tree sanitize, depth 8), atomic write through the
   PersistPort (tmp-<pid>-<seq> → rename, sweep at open), backups (daily/pre-*, index,
   retention), migration/read-only/corrupt-recovery paths with the EXACT error and
   banner strings, tombstones, trash, undo ring. Mirror store_test.go one-to-one as
   store.test.ts (Go test names verbatim; TestDataFolderLockExclusive becomes
   lock-absence assertions per deviation 4-D5).
3. The envelope (SPEC §4, D32–D35): AES-256-GCM via @noble/ciphers, byte-exact
   clavis-data.json payload, AAD, nonce freshness; envelope.test.ts (seal/open round-trip,
   AAD tamper, nonce freshness, key-loss path) with an in-memory KeyPort fake.
4. The lock screen + starter vault on a device: packages/app opens to the lock screen
   (biometric via expo-local-authentication + expo-secure-store requireAuthentication,
   D20), unlocks the envelope, loads the store, and shows the (redacted) starter vault
   list — enough to unlock a starter vault on a physical device via the development
   EAS profile (SPEC §10.1) with modules/clipboard-html autolinked. The Quick sheet,
   editors, search UI, import/export UI are NOT in this slice.
5. Push to GitHub at the end of the session (D48 rule): the spec repo gains the
   implementation monorepo at its root.

DONE MEANS

- bun run typecheck, test:core, lint, lint:tokens, check:contrast all green.
- store.test.ts mirrors store_test.go case-for-case (list any deliberately deferred case
  in the session report — do not silently skip).
- envelope.test.ts green (all four Session-3 pins).
- The development EAS profile (or a local prebuild dev client) installs on at least one
  physical/emulated device, opens locked, unlocks with biometry, and shows the starter
  vault (Credentials / Prompts / Notes, empty).
- BUILD_LOG.md started: what was built, what was verified on which device, what could
  not be tested and why.

RULES (carried forward verbatim from the spec sessions)

- Desktop parity is the default. Call out every deviation with a one-line reason, inline
  plus the section's deviations list (SPEC §0.3 protocol). Keep the mobile numbering.
- No secret values in examples, ever — placeholders (<value>, …) and masked strings only.
- When choosing between options, pick one and note the alternative in one line.
- New decisions go into DECISIONS.md as one line each (what was unclear, what you chose,
  why), numbered continuously from §60. Never rewrite existing entries.
- Concrete, buildable language: exact file names, exact constants, exact strings, exact
  profile fields.
- Do not modify /home/z/my-project/Clavis. Read-only reference.
- The four fixed constraints you must not violate: strict clavis-data.json compatibility
  at every crossing (D3); AES-256-GCM at rest with OS-wrapped key (D6); manual
  import/export as the only sync (D7); the redaction envelope at the core boundary (D12).
```
