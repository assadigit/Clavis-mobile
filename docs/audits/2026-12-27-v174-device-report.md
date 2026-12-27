# Clavis Mobile — the v0.46.0 device report: investigation & fixes (DECISIONS §174)

**The headline answer first — no, we did not choose a bad language for Android.**
The stack is Expo/React Native + Hermes with the desktop's core ported to
TypeScript, and every lag you felt traces to four specific, now-fixed code
paths — none of them inherent to the stack. Measured before/after on the
benchmark CPU (your phone is ~5–10× slower; the *ratios* are the point,
scripts/perf-bench.mjs reproduces every number):

| Path | Before | After | What it was |
|---|---|---|---|
| Sealing the vault (1 MB, every mutation) | 104 ms | **38 ms** | The base64 encoder appended one char at a time — **81 of the 104 ms was that loop**; now one native fromCharCode batch per chunk, byte-identical output (round-trip pinned at every length) |
| Search per keystroke (2,000 entries) | 22 ms | **9 ms** | The join compared every entry against every row — O(pool×rows), 4M comparisons at 2,000 entries; now one Set lookup |
| Model re-read on unrelated UI changes | 2 full rebuilds | **0** | The model getter was a new closure every App render (theme/locale/notice), so the shell AND the home each rebuilt the whole model |
| Row re-render on toast/copied beat | every mounted row | **only changed rows** | The row is memoized with stable callbacks now |

Every vault mutation (a star tap, a copy, a save) still rewrites the whole
sealed vault by design (the desktop does the same; the format is frozen) —
that path is now as cheap as pure-JS AES-GCM allows.

## The nine reports, one by one
1. **Favorite star** — (a) the glyph is now FULLY FILLED when favorited
   (the brand pair, verified live: tap → filled in place, back+reopen
   holds it, unstar restores the outline). (b) The "1–2 minutes / refresh
   between pages" delay was a real staleness bug: the star tap healed only
   the Home screen's own copy; the shell model — which the Favorites tab
   renders — stayed stale until an unrelated event refreshed it. Every
   Library mutation now rides the shell's own refresh, so the star tap
   heals every tab immediately.
2. **Performance** — see the table above. Root causes were algorithmic
   (the base64 loop, the O(n²) join, the identity churn), not the language.
3. **Bottom nav shifting** — the native inset wrapper painted its first
   frames at the raw screen edge and jumped when the OS inset dispatch
   arrived late (device-dependent, hence "sometimes"). The app now mounts
   one safe-area provider seeded with the *synchronous* native initial
   metrics, and the shell seats its chrome on insets padding off that — the
   first layout is already correct.
4. **Rich-text toolbar** — two full-width rows of five (inline styles /
   block structures), 48dp boxes, larger glyphs. The 44dp touch floor is
   the box itself now (no more hitSlop around a 28dp box).
5. **Emoji/icon picker** — root cause: on Android, color emoji can all
   *advance* at the same width, so the tofu probe classified every emoji
   as unsupported → every tab dropped → empty grid. The probe is now
   self-validating (four disqualification gates: dead baseline, truncated
   measurement, a pre-Unicode-6 control glyph reading tofu-equal, a
   pathological <20% pass rate) — a disqualified probe filters NOTHING, so
   an empty picker is structurally impossible. Both levels are also
   reachable from either avatar state now (an in-level Emoji | Icon
   switcher).
6. **Menu spacing** — the section-start margin stepped from 12dp to 6dp
   (folders read 20dp apart with the row gap; now 14dp — standard density).
7. **Drag-to-first** — the natural "drag above the list" gesture used to
   hit no target and die silently. The finger above the whole list now
   resolves to the first same-kind row's top gap (moveCategory index 0) —
   pinned pure and wired.
8. **Fields-only items** — the save gate passes when the main text is
   empty but a custom field carries content (the desktop's own §59
   postal-code case; the core always accepted such items). Verified live.
9. **Per-field icons** — every custom field row has its own emoji seat
   (44dp button, the §88 emoji picker as an in-sheet level); the icon
   renders beside the field's name in the detail. The optional
   CustomField.icon is additive — old vaults re-save byte-exact, and
   desktop backups round-trip (a desktop re-save drops the decoration, a
   recorded caveat).

## Verification
All seven gates green on every commit: typecheck ×4 · vitest **906/906**
(14 new §174 pins; every re-aimed pin kept its intent) · ESLint · lint:tokens
· lint:jsx 43 files · check:contrast 62 AA + 5 decorative · check:version.
The harness verified the star flip + persistence, the fields-pass save, both
picker levels, and captured before/after shots (docs/assets/2026-12-27-v174/).
The device-only halves ride the release checklist as ever — the pickers and
the nav shift especially (the fix classes were diagnosed from the code and
pinned, but only your phone can confirm them).

The honest flags: ask 3 (the nav shift) and ask 5's device half are diagnosed
from the native library's own timing and the probe's failure class — they
need your device to confirm. If anything still misbehaves, the v0.46.1
patch channel is one commit away.
