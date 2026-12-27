# The dev capture harness (UNSHIPPED dev tool)

The desktop repo's `frontend/src/dev-harness-entry.tsx` pattern, mobile-shaped:
this folder renders the **real** `packages/app` components in a plain browser
(react-native-web) against a **FAKE-only vault** loaded through the **real**
core Store + Service over an in-memory persist port — the VLM capture vehicle
for the UI/UX refinement rounds when no Android emulator exists (no KVM, no
SDK in the sandbox).

Nothing here ships: the folder is outside every release gate (typecheck ×4,
ESLint, vitest, the token/contrast lints, and build-all.sh's metro graph —
no `packages/app` module imports anything from `harness/`). FAKE data only —
the `fake-vault.ts` fixtures mirror the desktop harness's own FAKE-* vault so
screenshots speak the same fixture language across both repos. No real vault
or secret is ever near this folder.

## Run it

```
cd harness && bun install && bun run dev   # http://127.0.0.1:5183
```

Stages (the `?stage=` param — the desktop's `?mode=` convention):
`recent` (the Recent-first sheet) · `search` (type into the autofocused input
from the browser) · `library` (LibraryHome — the real tree, the §139 M1
capture vehicle) · `detail` (FAKE GitHub token) · `group` (FAKE Deploy set)
· `editor` (FAKE Postal code — the custom-fields + visibility surfaces).
· `docdetail` (UX Round 16: the DOCUMENT detail variant — `?doc=`
fake-doc-group-1 plain / fake-doc-group-2 rich). `&theme=dark` for the dark
carrier. The bottom-anchored toggle is harness chrome (the §137 lesson):
hide it via eval before captures.

## How it works (the seams)

- `react-native` resolves to `src/stubs/rn.ts` — react-native-web with every
  component wrapped so the incoming `className` (NativeWind classes) lands on
  the DOM node; the compiled Tailwind stylesheet (`tailwind.config.cjs`,
  the app's token-derived theme) styles the real classes. `dark:` variants
  resolve from the `dark` class the app's own carrier applies.
- The paired vite aliases patch RN-web's `createDOMProps`/`forwardedProps`
  (className passthrough for the paths that bypass the wrapper).
- `react-native-svg` resolves its `.web.js` build (the Lucide strokes render).
- The `nativewind` jsx runtime redirects to React's (className rides the DOM
  instead of NativeWind's style registry); `cssInterop` is the identity.
- `src/main.tsx` boots the real Store (`New` over `memory-port.ts`'s seeded
  FAKE `clavis-data.json`) and the real Service with a no-op clipboard port,
  builds the model via the real `buildLibraryModel` (content scope ON — the
  §126 W2 default), and mounts the stage component with the service's real
  dispatch — the QuickSheet's search runs the REAL engine over the REAL model.
- The expo seams (secure-store, status-bar, crypto, file-system) are stubbed
  in `src/stubs/`.

## Fidelity notes (recorded honestly)

The vehicle is react-native-web at a 390×844 viewport with the app's own
Vazirmatn font and token-derived Tailwind theme — an approximation of the
Android render, not a pixel twin. Every comparison this folder serves rides
the SAME vehicle for its before and after shots (the "own baseline" rule);
absolute-Android questions still need the device. Known approximations:
RN-web's flexbox/text layout engine differs in detail from Yoga, the Modal
portal adds its own stacking, and `active:` press states ride the DOM's
`:active` instead of RN's pressed state.
