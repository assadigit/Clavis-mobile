# Clavis Mobile

The mobile port of [Clavis](https://github.com/assadigit/Clavis) — the Windows tray app for
storing and fast-copying credentials, prompts and notes. Expo + React Native +
TypeScript; the desktop's Go core is ported as a pure-TypeScript `packages/core` with a
one-to-one mirrored test suite; the vault is AES-256-GCM at rest in a
`clavis-mobile-envelope` whose plaintext payload is the **byte-exact `clavis-data.json`**
— the same file the desktop reads and writes, so vaults move between phone and desktop by
plain export/import. No network at runtime. No accounts. No cloud.

**Status: spec complete (v1.0.0), implementation not yet started.** This repository
currently contains the four-session specification set:

```
docs/SPEC.md            the spec of record (§0–§12, complete; §10–§12 = build/testing/roadmap)
docs/01-ANALYSIS.md     the parity baseline: 41-row inventory, constants, the 39-action
                        dispatch surface with exact error strings, redaction invariants,
                        the Go→TS porting map
docs/02-ARCHITECTURE.md layers, the redaction envelope, the lock & key envelope, ports,
                        the clipboard module, lifecycle, trust boundaries T1–T8
DECISIONS.md            the decision log (§1–§59; recovery header explains the (rc)/(rc2)
                        markers after two environment losses)
CHANGELOG.md            session entries, newest first
HANDOFF.md              repo state + the Phase-1 implementation kick-off prompt
```

Parity baseline: the desktop repo at tag `v1.16.0` (commit `194648b`), read-only. The
mobile stack and rules are fixed in `docs/SPEC.md` §0/§2/§9; the four invariants that
govern every session: strict `clavis-data.json` compatibility (D3), AES-256-GCM at rest
with an OS-wrapped key (D6), manual import/export as the only sync (D7), and the redaction
envelope at the core boundary (D12).

Start with `HANDOFF.md` — it carries the onboarding order and the first build session's
kick-off prompt.
