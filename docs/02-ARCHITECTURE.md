# Clavis Mobile — 02 Architecture: the fixed system design

Companion to SPEC.md (the product/UX body) and 01-ANALYSIS.md (the parity baseline).
Sections here are cited from SPEC as "ARCH §N". The design is fixed by Sessions 2–3
(reconstructed *(rc2)*, DECISIONS.md header); deviations from it are spec changes.

---

## §1 Layers

```
┌────────────────────────────────────────────────────────────┐
│ packages/app      Expo + React Native UI (Library home,    │
│                   Quick sheet, editors, settings, lock)    │
│                   — no core logic, no direct file access   │
├────────────────────────────────────────────────────────────┤
│ packages/strings  every user-facing string (SPEC §8.2)     │
│ packages/tokens   design tokens + lint:tokens/check:contrast│
├────────────────────────────────────────────────────────────┤
│ packages/core     the ported desktop core (pure TS, zero   │
│                   RN imports, runs under Vitest/Node):     │
│                   store · fragment · shared · richdoc ·    │
│                   exchange · search · service (39 actions) │
│                   · envelope (seal/open, @noble/ciphers)   │
├──────────────────────── ports (D36) ───────────────────────┤
│ PersistPort  ClipboardPort  KeyPort  PickerPort  SharePort │
│ LogPort      (interfaces implemented by packages/app)      │
├────────────────────────────────────────────────────────────┤
│ modules/clipboard-html  the ONE local native module        │
│ expo-secure-store / expo-local-authentication (SDK)        │
│ OS sandbox: vault/ (envelope, deletions.json, backups/)    │
└────────────────────────────────────────────────────────────┘
```

Rule: dependencies point **down** only. `packages/core` is the single place where vault
semantics live; `packages/app` renders state and dispatches actions. Nothing outside
`packages/core` may parse or serialize `clavis-data.json`.

## §2 Data flow & the redaction envelope (SPEC §6 core invariant, D12)

1. UI dispatches `(action, payloadJSON)` — the exact desktop call shape (01-ANALYSIS §3).
2. `service.dispatch` validates, mutates the store, and returns
   `{ok, …extras, state}` where `state` is the **redacted snapshot** (values `""`,
   documents `""`, hints only — 01-ANALYSIS §4). The snapshot is memoized on the store
   version and **invalidated on lock**.
3. Values cross the boundary only through the three on-demand reads (`getValue`,
   `getGroupDocument`, `getGroupCopyText`) — UI state that received a value (reveal,
   editor draft) is cleared when the screen unmounts **and** on lock (D18).
4. Copy flows: `copy`/`copyGroupMarkdown` run entirely inside the core + `ClipboardPort`;
   the UI receives `{copied, lineCount, containsSecret}` and shows feedback — the text
   never enters UI state.
5. Persistence: the store marshals **byte-exact `clavis-data.json`** and hands the bytes to
   `PersistPort.write`; the envelope service seals them (§3) before anything touches disk.

## §3 The lock & key envelope (SPEC §4/§6, D6/D20/D32/D34)

```
envelope key (32 bytes, random)                ← generated once at first run
      │ wrapped by OS keystore/keychain
      ▼
expo-secure-store item "clavis.envelope.key"   (requireAuthentication, D20)
      │ unwrapped only after a biometric/passcode event
      ▼
AES-256-GCM(@noble/ciphers)
      plaintext  = the byte-exact clavis-data.json
      nonce      = fresh 96 bits per seal (never reused, test-pinned)
      AAD        = "clavis-mobile-envelope|1|<schemaVersion>"
      ▼
vault/clavis-mobile-envelope  {format, envelopeVersion:1, appVersion, nonce, ciphertext}
```

- Backups are sealed snapshots of the same shape, in `vault/backups/` with the desktop's
  naming/kinds/retention (D35). `deletions.json` stays plain (ids + timestamps only).
- Key loss (D21): unwrap failure → the **key-loss screen**, never the corruption banner;
  the envelope file is left in place for later attempts (e.g. the biometric re-enrollment
  that invalidated it cannot be undone, but a restored backup import starts a new vault).
- Envelope tests (Session 3, `envelope.test.ts`): seal/open round-trip; AAD tamper ⇒ open
  fails; nonce freshness (many seals, all unique); key-loss path (unwrap refuses ⇒
  key-loss state, not corruption state).

## §4 Ports (D36)

| Port | Methods | Implemented by |
|---|---|---|
| `PersistPort` | `write(path, bytes)`, `read(path)`, `rename`, `listBackups`, `remove`, `tmpPath(base)` | expo-file-system in `packages/app` |
| `ClipboardPort` | `write({text, html?, sensitive?, autoClearMs?})` → `boolean`, `clear()` | `modules/clipboard-html` |
| `KeyPort` | `wrapKey(bytes)`, `unwrapKey()` → `bytes \| KeyLoss`, `requiresAuth: boolean` (§79: `false` — the opt-in lock gates app-side, before unwrap) | expo-secure-store (+ expo-local-authentication for the opt-in gate) |
| `PickerPort` | `pickImportFiles()` → `[{name, content}]` | OS document picker (multi-select) |
| `SharePort` | `share({bytes, fileName, mime})` | OS share sheet |
| `LogPort` | `log(…)` — value-free by contract (01-ANALYSIS §4.10) | debug console / no-op in production |

The core receives ports via dependency injection; tests provide in-memory fakes. This is
what makes the desktop's "pure Go core + Windows shell" split survive as "pure TS core +
RN shell".

## §5 Module preview (expanded by SPEC §9)

`modules/clipboard-html` (D31/D41) — the only local native module:

- `write({ text, html?, sensitive?, autoClearMs? })` → `boolean`; `clear()`.
- Android: writes to the system clipboard; `sensitive` sets the sensitivity flag (hides
  the Android 13+ clipboard preview and excludes from history where the OS honors it);
  the 60 s auto-clear (D19) is a native scheduled clear.
- iOS: `UIPasteboard` items with `text/plain` (+ optional `text/html` for formatted
  copies, desktop D§57); `sensitive` ⇒ local-only pasteboard option + expiration
  (`autoClearMs`); the auto-clear is the expiration.
- **Fail-closed** (the desktop's SC-10 invariant): if setting the privacy option fails on
  a sensitive write, the write returns `false` and the pasteboard is cleared — a secret
  must never sit unprotected.
- No read. No paste observation. No network. Nothing else.

## §6 Lifecycle (measured by SPEC §3.5 gates)

```
cold start ──(≤800 ms)──▶ lock screen
   │ (process start, not resume; the envelope is NOT opened yet)
   ▼
unlock (biometric/passcode) ──▶ KeyPort.unwrap ──▶ envelope open ──▶ store load
   │                                                                        │
   │                         (≤350 ms unlock → interactive list)            │
   ▼                                                                        ▼
Library home ◀──────────── redacted state ◀────────────── normalize/migrate/recover
   │  Quick sheet open ──(≤350 ms)──▶ first frame
   │
   ├─ foreground: normal operation (mutations → sealed atomic writes)
   ├─ background (AppState): re-lock immediately (D18) — mask in app switcher;
   │                        reveal state, editor drafts, undo ring cleared
   └─ unlock timeout: n/a (unlock is per-launch/per-background, no idle timer)
```

Load path parity (01-ANALYSIS rows 17–23): tombstones applied first; migration/
read-only/corrupt-recovery branches identical to desktop; the recovered banner and the
read-only banner render with the desktop's exact strings.

## §7 Trust boundaries (expanded to T1–T8 in SPEC §6.5)

The boundaries, one line each here, full treatment in SPEC §6.5: T1 OS sandbox (envelope
at rest) · T2 keystore/keychain (biometric-gated key) · T3 core boundary (redaction
envelope) · T4 clipboard (write-only, sensitivity, 60 s clear) · T5 share/picker (the
only data egress, user-initiated plaintext by design) · T6 network (none at runtime, D9)
· T7 store/update (OTA absent, D50) · T8 screen (app-switcher mask; screenshot policy).
