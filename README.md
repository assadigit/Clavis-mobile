# Clavis Mobile

The mobile port of [Clavis](https://github.com/assadigit/Clavis) — the Windows tray app for
storing and fast-copying credentials, prompts and notes. Expo + React Native +
TypeScript; the desktop's Go core is ported as a pure-TypeScript `packages/core` with a
one-to-one mirrored test suite; the vault is AES-256-GCM at rest in a
`clavis-mobile-envelope` whose plaintext payload is the **byte-exact `clavis-data.json`**
— the same file the desktop reads and writes, so vaults move between phone and desktop by
plain export/import. No network at runtime. No accounts. No cloud.

**Status: Phase 1 in progress.** The core parity suite is complete and green (121/121
tests — 97 Go test functions mirrored verbatim); the app shell is next. See
`BUILD_LOG.md` for exactly what is built and verified, and `HANDOFF.md` for the
onboarding order.

```
packages/core     the ported desktop core (pure TS) + parity tests — DONE for slice 1
packages/app      the Expo shell — placeholder, Build Session 2
packages/strings  every UI string (SPEC §8.2) — placeholder
packages/tokens   design tokens + the token/contrast gates — placeholder
modules/          clipboard-html: the ONE local native module (reserved, D41)
tools/            check-tokens / check-contrast (stubs until tokens land, D26)
docs/             the spec of record: SPEC.md (§0–§12), 01-ANALYSIS, 02-ARCHITECTURE
DECISIONS.md      the decision log (§1–§72)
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

Start with `HANDOFF.md`.
