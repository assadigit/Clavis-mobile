# modules/clipboard-html

The ONE local native module (fixed constraint D31/D41), Expo Modules API,
autolinked through CNG (D51). **Implemented in Build Session 9 (§85)** —
Android side first (the only build target, §63); the iOS half lands when an
iOS device joins the fleet.

Scope (D41, write-only — nothing else):

- `write(text, html?, sensitive?, autoClearMs?)` — sets the clipboard;
  `sensitive` sets Android's `EXTRA_IS_SENSITIVE` (hides the Android 13+
  clipboard preview and excludes it from history where honored; API 33+ is
  the floor, D60 — no legacy branches); `html` is the rich-text
  formatted-copy flavor (desktop D§57 `text/html` + plain-text fallback);
  `autoClearMs` schedules the 60-second clear natively (D19 — JS timers die
  with backgrounding; the clear must not). Fail-closed: any failure returns
  `false`, never a phantom success with an unprotected secret (SC-10).
- `clear()` — immediate clear (an empty clip; `clearPrimaryClip()` is a
  no-op on some OEMs).

No reads, no paste observation, no other methods. React Native's
`expo-clipboard` cannot set the sensitivity flags or write an HTML flavor;
that is why this module exists.

Layout notes (the JS side is types-only): the native surface is resolved by
the app's adapter (`packages/app/src/core/clipboardPort.ts`) through
`requireOptionalNativeModule` from `"expo"` — resolved in the APP's context,
because the monorepo's isolated store does not hoist `expo` to the repo
root. The adapter is the D36 seam the core's Service receives; its suite
(`clipboardPort.test.ts`) pins the fail-closed contract over a mocked seam.

