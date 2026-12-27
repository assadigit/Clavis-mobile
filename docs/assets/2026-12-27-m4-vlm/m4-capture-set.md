# M4.1 — The full screenshot matrix + the capture set of record

> Agents: read AGENTS.md in the repo root first (the desktop repo's — this repo's shared discipline), and follow it for this whole task.

**Session:** M4 of the Clavis Design System & UX Implementation Pack (`SPECS/sessions/M4_MOBILE_VLM_FINISH_PARITY.md`), checkpoint M4.1. **The tree:** `main` @ `08250fd` (the M3 close) + this round's harness stages. **The vehicle:** the FAKE-only dev harness (127.0.0.1:5183), the chrome removed per shot (the M3 full eval — RNW never forwards data-testid), the driver `scripts/m4-phone-capture.mjs`, the verifier `scripts/m4-verify-captures.mjs`. No device/emulator (the recorded boundary); tablet honestly out of scope (the tree has no tablet layout — single-column phone-only, verified in app.config.ts and the UI trees).

## The required matrix → the stage list (19 stages)

| The brief's matrix row | The seat | Stage |
| --- | --- | --- |
| Main list with multiple groups and entries | LibraryHome, the real tree | `library` |
| Empty state | RecentView's tab empty (the §159/§161 art + words, 264px) | `emptytab` (`recentview?empty=1`) |
| Item detail/editor | ItemDetail + EditorSheet + the new-item form + the rich-doc editor + the group detail | `detail` · `editor` · `newitem` · `doceditor` · `groupdetail` |
| Settings/appearance | SettingsScreen (the appearance radio pills + the switches) | `settings` |
| Success feedback | **NEW** — the REAL Toast (✓ + close ✕) over the REAL ItemDetail | `toastsuccess` |
| Warning feedback | **NEW** — the REAL LibraryHome with the REAL §85 import-notice banner (alert role) | `notice` |
| Destructive feedback | **NEW** — the REAL ConfirmDialog (the item-delete confirm, pastel danger fill + scrim) over the REAL library | `confirm` |
| Switches + selected states | the settings switches + radio pills, the vaults' active row, the tab bar's active tab | `settings` · `vaults` · `tabbar` |
| Light/dark | every stage × both themes | all walks |
| English LTR / Persian RTL | the fa walk (`?locale=fa`) | the `rtl` walk |
| Large/small supported phones | 390×844 + 360×740 | the `main` + `small` walks |
| Keyboard visible/hidden (the harness approximation) | the new-item form with the name input focused + typed FAKE text | `kbeditor` (a driver step over `newitem`) |

The three NEW harness stages (`harness/src/main.tsx`, harness-only — the real components, the real strings, FAKE names): `toastsuccess` (the ✓ copy toast, `strings.copy.copiedEntry("FAKE GitHub token")`), `notice` (`library.imported(4)` — the real App.tsx:616 composition), `confirm` (`detail.deleteConfirmTitle("FAKE GitHub token")` + `strings.editor.cancel` + `detail.deleteAction` + the `deleteBodyTail` body). The `kbeditor` seat is a driver step: the new-item form's name input focused + "FAKE kbd note" typed — the §166 recorded approximation (the soft keyboard is device-side; RN default avoidance owns it; the capture records the input-engaged state: caret + typed text). The searched sheet (`search` — the QuickSheet with a typed "FAKE" query, the §136 keystroke lesson) and the tab empties ride the same walks.

**The matrix's missing-stage gap, found and fixed:** the M3 driver had NO seats for the brief's feedback rows (success/warning/destructive) — the M4.1 harness-stage census found the gap (the M2 "shared"-placeholder precedent); the three new stages close it. The new stages pass the §81 contract live: `unnamed: 0` on every one; roles `button/heading/alert` only (+ RNW's Modal-internal presentation/dialog on `confirm`, the excluded harness internals).

## The walks (114 captures, all verified non-blank)

| Walk | Viewport | Locale | Stages × themes | Captures |
| --- | --- | --- | --- | --- |
| `main` | 390×844 | en | 19 × light+dark | 38 |
| `small` | 360×740 | en | 19 × light+dark | 38 |
| `rtl` | 390×844 | fa | 19 × light+dark | 38 |
| **Total** | | | | **114** |

`node scripts/m4-verify-captures.mjs` → **non-blank: 114/114 verified** (each ≥3 distinct colors, no >99.5% single-color frame; the M2 placeholder lesson — a placeholder frame would also fail the A/B below).

## The A/B against the M3 close (the baseline evidence)

The 13 overlapping seats at 390×844 en × both themes, plus the `tabbar` pair at 360×740 (its M3 home): **26/26 pairs byte-identical, 0.000% every one** — the M4 baseline IS the M3 close, pixel-for-pixel. M4.1 changed no rendered pixel of any M3 seat (the harness additions are new stages only; no app source, no token, no class changed). The six new seats (`emptytab`/`search`/`toastsuccess`/`notice`/`confirm`/`kbeditor`) have no prior — they are M4's own rows.

## The honest boundaries (carried into M4.2)

- No device/emulator: the RNW harness is the capture vehicle (the M0 §2 record); the hitSlop seats ride the M3 source pins.
- The `?locale=fa` walk verifies the strings/numerals seam — NOT the native layout mirror (I18nManager.forceRTL is device-side at App.tsx:237; RNW never turns isRTL on in the browser — the M3 adjudicated boundary).
- The keyboard row rides the harness approximation (§166's recorded boundary); the soft keyboard itself is device-side.
- Tablet: out of scope — the tree ships a single-column phone layout only (no tablet breakpoint exists anywhere in the app source).
- The kbeditor fixture types FAKE text into the FAKE-only harness — no real data, ever.

**Next:** M4.2 — the VLM review over the full 114-capture set (the pack's `TESTS/VLM_VISUAL_VERIFICATION.md` protocol; the model probe confirmed image input available this window — glm-5.3-flash, the same model M3 used). The log: `m4-vlm-findings.md` beside this record.
