# Spec — Bilingual Farsi/English (fa/en), BOTH platforms — the translation round

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DRAFT — DECIDED to build, details below. The owner's ask (§120)
is the mandate; the open questions at the end go to the owner before
implementation if any answer would change the architecture.** Target
release: mobile **v0.21.0 / versionCode 23**, desktop **v1.22.0** (the
lockstep pair). Roadmap placement: Phase 2.8 (inserted before Phase 3's
board — see `docs/04-ROADMAP.md`).

## Goal

Clavis speaks **two languages — Farsi (فارسی) and English** — on both
platforms, switchable **in Settings** at any time. Farsi renders in the
**Vazirmatn** typeface and lays out **right-to-left**; English stays
exactly as it is today. The translations are **shared between the
desktop and the mobile** so both clients speak with one voice, and the
choice is **per-device** (each app remembers its own language — the
vault file carries no language).

## What the owner asked (verbatim, §120)

- "The app must be bilingual farsi/english, prepare translation which
  will be applied in desktop and mobile version with vazir font.
  changeable in settings."

Three commitments fall out of those words: (1) full UI translation on
both platforms, not a partial pass; (2) the **Vazir** font for Farsi
(the mobile already ships Vazirmatn — §88 — so the family is decided:
**Vazirmatn**, the canonical maintained release of Vazir); (3) a
**Settings** control, which means the language is a user choice, not an
OS-follow default.

## The inventory (what exists today — audited 2026-12-08)

| Surface | Mobile (v0.20.1) | Desktop (v1.20.0) |
|---|---|---|
| String modules | `@clavis/strings` (87 keys, the §8.2 table) + `packages/app/src/strings.ts` (222 keys — the §79 landing/settings/library surface) | `frontend/src/lib/clavis/messages.ts` (30 keys, the copy/export voice) + **~200 inline JSX literals** across the components |
| Font seam | `AppText`/`AppTextInput` wrappers set `fontFamily: "Vazirmatn"`; the family is embedded by the expo-font plugin as an Android XML resource (3 weights) — **already the app's one font** | `--font-ui: "Inter Variable", …` — one CSS token; loaded via `@fontsource-variable/inter` in both entries |
| Direction | none — no `I18nManager`, no `dir` anywhere | `dir="auto"` already on a handful of user-content nodes (sidebar, import flows); **the layout itself is LTR-only** |
| Settings | SecureStore KV (`clavis.mobile.theme`, `clavis.mobile.treeSort`) — app-local, never the vault | the Go vault's `Settings` struct (`updateSettings` verb, app.go:36 `AppVersion = "1.20.0"`); theme is `html.solid` |
| Core error strings | parity constants in `packages/core` — **never localized** (§8.1, D38) | same, Go side (`internal/store`) — **never localized** |

The numbers: **mobile ≈ 310 keys** to translate (87 + 222, minus ~10
function-shaped overlaps), **desktop ≈ 230** (30 + ~200 literals — the
literal harvest is the desktop's migration step). Roughly **~340 unique
English strings** after deduplication across both (many overlap:
`Cancel`, `Save`, `Settings`, the copy-voice toasts).

## The architecture

### 1. One shared dictionary, two repos

The translations live as **one TypeScript dictionary** in the mobile
monorepo — `packages/strings/src/locales/fa.ts` — because that is where
the string discipline already lives (`@clavis/strings`, the D47
`clavis/no-literal-strings` ESLint rule). The desktop consumes the same
file **vendored** (copied in by script, byte-verified — the §119
lesson: no API-push drift), at `frontend/src/lib/clavis/locales/fa.ts`.

- **Shape:** the dictionary mirrors `@clavis/strings`'s own nested
  object — same keys, Farsi values, same function shapes
  (`(n: number) => …` pluralizers, `(name: string) => …` inserts).
  `packages/strings/src/index.ts` gains:

  ```ts
  export type Locale = "en" | "fa";
  export const locales: Readonly<Record<Locale, typeof strings>> = {
    en: strings,
    fa: faStrings,
  };
  ```

  The **en table stays the source of truth**; `fa.ts` is
  type-checked against it (`typeof strings` — a missing or extra key is
  a compile error, not a runtime blank).

- **The desktop's literals migrate first** (its step 1 below): its
  ~200 inline strings move into its own `en.ts` module with the same
  nested keys as the mobile's §79 surface where the strings are shared
  (`Cancel`, `Save`, `Settings`, `Delete`…), so the vendored `fa.ts`
  serves both. The desktop keeps its `messages.ts` key names — they map
  1:1 onto `@clavis/strings`'s copy-voice keys (the module was the
  harvest source, strings.ts's header says so).

- **NO i18n framework** (no i18next, no react-intl): the app has one
  locale pair, static dictionaries, and typed nested objects — a
  `t.tree.sortMenu.title` lookup beats an `t("tree.sortMenu.title")`
  indirection, and the type system carries the key table (D47 keeps it
  honest). This is the desktop's own messages.ts precedent, one level
  up.

### 2. The runtime seam — how a component reads a string

**Mobile:** `packages/app/src/strings.ts` becomes the one read seam. It
grows a locale-aware accessor: the app holds the locale in React state
(root-level `LocaleContext`, provided from App.tsx beside the theme),
and every screen reads strings through the context, not the static
import. The migration is mechanical: `strings.x` → `t.x` where `t =
useStrings()` — the same discipline the components already follow (the
D47 rule keeps them importing from the seam, so the seam is the only
file that changes shape).

**Desktop:** the same shape — a `LocaleContext` in the React root
(`manager-entry.tsx`, `popup-entry.tsx`), `useStrings()` hook, the
vendored dictionary behind it. The desktop's inline literals migrate to
the hook's keys in its step-1 sweep.

**Core error strings stay English on both platforms** (§8.1, D38 —
parity constants, pinned by `service.test.ts` / Go tests). The §8.2
rows marked "core constant" (`banner.readOnly`, `errors.generic`)
already pass them through unwrapped; that policy is unchanged. The
refusal sentences from `resolveDrop` (mobile-only UI layer) ARE UI
strings and DO translate. **User content (entry names, values,
documents, category names) is never translated, never force-directed —
it renders with `dir="auto"`** (the bidi rule below).

### 3. RTL — the layout flips, the logic doesn't

**Mobile (React Native):** `I18nManager.allowRTL(true)` +
`I18nManager.forceRTL(locale === "fa")` at boot; the locale change
prompts the OS's standard restart notice (Android applies RTL at
process start — the toggle shows "restart to apply" the way every RN
app must). The tree's indentation math (`12 + depth * INDENT_PER_LEVEL`)
flips automatically under `I18nManager` (RN mirrors `paddingLeft` as
the logical start side when the direction is RTL — **verified in the
implementation session, not assumed**: if the NativeWind inline styles
do not mirror, the fix is `paddingStart`/`paddingEnd` at the seam, a
two-line change in the row styles). Chevrons: `ChevronRight`/`ChevronLeft`
swap roles under RTL — the icons gain a `direction-aware` wrapper at
the `ui/icons.tsx` seam (one flip transform, one place). The drag
engine is untouched: its hit-testing is window-coordinate math, not
layout direction.

**Desktop (web):** `document.documentElement.dir = "rtl"` +
`lang = "fa"` on the root when the locale is Farsi (the `<html
class="clavis-root">` element — one effect at the entry). CSS logical
properties: the design-tokens.css audit finds every `left/right`
physical property and moves it to `start/end` (the tokens file is the
one seam — component CSS uses variables). The windows are Wails/WebView
surfaces; the webview honors `dir` natively.

**Mixed content (the bidi rule):** any node that renders USER data
(entry names in toasts, document titles, the search echo) keeps
`dir="auto"` — already the desktop's habit in four places; the mobile
adopts the same rule on its toasts and detail views. UI chrome (labels,
buttons, rows) follows the app direction.

### 4. Vazirmatn — both platforms, one typeface

The owner named Vazir; the family is **Vazirmatn** (its maintained
canonical release, OFL — the mobile has shipped it since §88).

- **Mobile:** nothing to add — Vazirmatn is already the one family
  (Regular/Medium/SemiBold embedded, `AppText` sets it globally).
  Latin text in Farsi mode renders in Vazirmatn too (it carries a full
  Latin set — by design, one family, no fallback flash).
- **Desktop:** add `@fontsource/vazirmatn` (same mechanism as Inter,
  both entries import it). `--font-ui` becomes locale-aware:
  `html[lang="fa"] { --font-ui: "Vazirmatn Variable", "Vazirmatn", … }`
  — one token override, every surface follows (the tokens file is the
  only change). English keeps Inter.

### 5. The Settings control

**Mobile:** the Settings screen gains a **Language** row —
`زبان / Language` — opening the same picker pattern as the sort menu
(English / فارسی), persisted in SecureStore as
`clavis.mobile.locale` beside the theme (app-local, never the vault —
the theme's own rule). Default: **English** (v0.21.0 ships with en as
default; the owner flips to fa on their device if they want it).

**Desktop:** a Language row in settings-view.tsx — the same picker,
persisted **app-locally** (`localStorage`, the html.solid theme's own
mechanism — NOT the vault's Settings struct; a per-device display
choice, exactly like the theme, and it must not sync into the vault
file).

**The restart rule (honest UX):** mobile shows "restart to apply"
(Android's RTL constraint); desktop applies live (the webview re-flows
— no restart).

### 6. The translation itself

- **Source:** every English string from the tables above — the mobile's
  `@clavis/strings` + `strings.ts`, the desktop's `messages.ts` + the
  harvested literals. The glossary is **owner-reviewable**: the
  deliverable includes the full fa/en table in the release notes so the
  owner can flag any word before or after release.
- **Voice:** the Farsi is the same voice as the English — short,
  plain, sentence-case-toasted. Terms of art stay English in parens
  where Farsi convention does (e.g. «کپی فرمت‌شده (formatted)» is NOT
  needed — the copy voice says `کپی فرمت‌شده` alone; but the app NAME
  **Clavis** never translates).
- **Numbers:** Farsi mode uses **Farsi digits (۰۱۲۳۴۵۶۷۸۹)** in UI
  chrome (counts, stats) via `toLocaleString("fa-IR")` — but **values,
  names, and document content are never re-digitized** (user data is
  sacred; only chrome numbers localize). Dates stay ISO (the app shows
  none today — no work).
- **Pluralization:** Farsi has no plural-suffix branching for numbers
  (the noun stays singular after a numeral) — the `(n)` functions
  simplify: `۳ خط کپی شد.` for all n. This is a translation-time
  decision recorded in the dictionary, not a framework need.

### 7. Testing & gates (the phase's exit)

1. **Dictionary completeness gate:** a vitest test
   (`packages/strings/src/locales.test.ts`) walks `locales.en` and
   asserts `locales.fa` has the identical key tree — every leaf
   present, no extras, function shapes match (typeof per leaf).
   The desktop runs the same test against its vendored copy.
2. **No-literal gate (D47 extension):** the ESLint rule's mobile
   exemption list (`strings.ts` + the locale files) is the only place
   English/Farsi literals may live. The desktop's step-1 sweep is
   verified by a grep gate: zero English sentence literals left in
   components (same shape as the §119 wiring pin).
3. **Snapshot sanity:** the mobile's existing suites assert English
   strings — they run under the default en locale, unchanged. A new
   fa-mode smoke test renders the Library tree + Settings + one editor
   in fa and asserts the rendered text (RTL order, Farsi labels, Farsi
   digits on the folder count).
4. **The six mobile gates + desktop CI green** (typecheck ×4, vitest,
   ESLint, token lint, AA contrast 30/30, D52; desktop: go test,
   vitest, its build).
5. **The device checklist rides the Release notes** (the §78 ritual):
   toggle in Settings, restart notice, tree indents mirrored, drag
   still drops correctly in RTL (the hit-test is coordinate math —
   verify anyway), toasts in Farsi with Farsi digits, user data
   untouched and `dir="auto"`, back over to English = byte-today.

### 8. Vault & envelope — unchanged

`schemaVersion` stays 1; no core change; no envelope change; the
language never enters the vault file (per-device, both platforms —
the theme precedent). Backups round-trip identically. **The desktop's
vault Settings struct is NOT touched** (its language lives in
localStorage).

## Implementation order (the lockstep pair)

1. **Desktop v1.22.0 first** (its release is the reference — the
   §118/§121 pattern): the literal harvest → `en.ts`/`fa.ts` + the
   LocaleContext + `--font-ui` override + `dir` effect + the Settings
   row + the grep gate + vendored-copy test.
2. **The dictionary lands in `packages/strings/src/locales/`** (both
   languages' shared keys) — the mobile's own `fa.ts` extends it with
   the mobile-only §79 surface (landing, lock, keyloss, the tree).
3. **Mobile v0.21.0 / versionCode 23**: the LocaleContext + the
   I18nManager wiring + `paddingStart/End` fixes where the audit finds
   them + the chevron direction wrapper + the Settings Language row +
   the SecureStore item + the fa smoke test + the six gates.
4. Both Releases carry the full fa/en glossary in their notes (the
   owner's review surface).

## Open questions for the owner (none block the architecture)

1. **Default language on a fresh install** — English (recommended, the
   status quo for existing installs) or Farsi?
2. **Farsi digits in chrome** (recommended yes: «۳ آیتم») or Latin
   digits everywhere?
3. Any Farsi terms the owner wants specifically (e.g. «گاوصندوق» vs
   the transliteration «والت» for "vault")? The glossary ships in the
   release notes for exactly this kind of flag.

— End of the bilingual spec —
