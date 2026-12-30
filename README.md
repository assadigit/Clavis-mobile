# Clavis Mobile

The mobile port of [Clavis](https://github.com/assadigit/Clavis) — the Windows tray app for
storing and fast-copying credentials, prompts and notes. Expo + React Native +
TypeScript; the desktop's Go core is ported as a pure-TypeScript `packages/core` with a
one-to-one mirrored test suite; the vault is AES-256-GCM at rest in a
`clavis-mobile-envelope` whose plaintext payload is the **byte-exact `clavis-data.json`**
— the same file the desktop reads and writes, so vaults move between phone and desktop by
plain export/import. No network at runtime. No accounts. No cloud.

**Status: Phase 1 in progress — release v0.1.0 is live.** The core parity suite is
complete and green (165/165 tests — 97+23 Go test functions mirrored verbatim across
seven files); the app shell (lock screen → starter vault) is built and shipped as
**[release v0.1.0](../../releases)** — an arm64 APK, signed, requesting **no INTERNET
permission** (the no-network rule enforced by the OS itself). Install it by downloading
`app-release.apk` from the release page and sideloading it (Android 13+, arm64). See
`BUILD_LOG.md` for exactly what is built and verified, and `HANDOFF.md` for the
onboarding order.

```
packages/core     the ported desktop core (pure TS) + parity tests — the §9.4 map complete
packages/app      the Expo shell (SDK 58, NativeWind) — lock screen + starter vault slice
packages/strings  every UI string (SPEC §8.2) — landed
packages/tokens   design tokens + the real token/contrast gates — landed
modules/          clipboard-html: the ONE local native module (reserved, D41)
tools/            check-tokens / check-contrast / check-version
keys/             the release keystore (private repo, §73 — never lose it)
docs/             the spec of record: SPEC.md (§0–§12), 01-ANALYSIS, 02-ARCHITECTURE
DECISIONS.md      the decision log (§1–§78)
BUILD_LOG.md      what was built, what was verified where, what could not be tested
HANDOFF.md        repo state + onboarding order + the build-session prompt
```

## Commands

```
bun install
bun run typecheck      # tsc --noEmit, all workspaces
bun run test:core      # the parity suite (Vitest, Node)
bun run lint           # ESLint
bun run lint:tokens    # token gate (stub until tokens land)
bun run check:contrast # contrast gate (stub until tokens land)
```

Parity baseline: the desktop repo at tag `v1.16.0` (commit `194648b`), read-only. The
mobile stack and rules are fixed in `docs/SPEC.md` §0/§2/§9; the four invariants that
govern every session: strict `clavis-data.json` compatibility (D3), AES-256-GCM at rest
with an OS-wrapped key (D6), manual import/export as the only sync (D7), and the redaction
envelope at the core boundary (D12). Distribution: v1 ships as a sideloaded APK on the
owner's device — no store (D62).

Read [`AGENTS.md`](AGENTS.md) first (it routes you), then start with [`HANDOFF.md`](HANDOFF.md).
