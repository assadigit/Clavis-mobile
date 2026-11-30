# modules/clipboard-html

The ONE local native module (fixed constraint D31/D41), Expo Modules API,
autolinked through CNG (D51). Lands with the packages/app scaffold — this is
its reserved place in the monorepo, not an implementation.

Scope (D41, write-only — nothing else):

- `write({ text, html?, sensitive?, autoClearMs? })` — sets the clipboard;
  `sensitive` sets Android's `EXTRA_IS_SENSITIVE` (hides the Android 13+
  clipboard preview; API 33+ is the floor, D60 — no legacy branches) and iOS
  local-only pasteboard + expiration; `html` is the rich-text formatted-copy
  flavor (desktop D§57 `text/html + text/plain`); `autoClearMs` schedules the
  60-second clear natively (D19 — JS timers die with backgrounding).
- `clear()` — immediate clear.

No reads, no paste observation, no other methods. React Native's
`expo-clipboard` cannot set the sensitivity flags or write an HTML flavor;
that is why this module exists.
