## 2027-01-02 (cont. — the desktop close's answers) — starred entries stay on top in EVERY sort order, and the white paper behind the Iranian logos is transparent — the phone's half of the owner's two rules ("in both mobile and pc") — NO release, tag or version change (the owner's word only; DECISIONS §199)

- **What changes on the phone (once it ships):** a pinned (starred) entry stays at the top of its list in **every** sort order — Name, Recent and the other finding sorts now order only the entries that are NOT starred, exactly like the computer app. In dark mode the Iranian logos «همراه اول», سپه and کشاورزی no longer sit on a **white patch**: the white paper behind a trimmed logo is transparent on both apps, and the logo files are byte-for-byte the same on each. A logo keeps its own light-gray and dark tones (سپه's silver seal; مبین‌نت's dark wordmark is still hard to read in dark mode).
- **How it was verified:** all seven repo gates green (typecheck ×4 · 1291/1291 tests — two pins re-aimed or added for the new rules · the lints · contrast · check:version 0.51.1/65 — no stamp); the REAL Android bundle built clean on the final tree with all seven regenerated logos confirmed inside by their hashes; the trimmed logos byte-identical to the computer app's.
- **Not verified without a real phone:** how the transparent-paper logos and the every-mode pinning look on the device — that is the owner's walk.
- **The next event is the owner's:** the release word (the next release — its version is the owner's word; v0.51.1/vc65/bn65 was taken by the per-field share seat's flight, DECISIONS §198 — would carry these two rules). Nothing was stamped, tagged or released.

## 2027-01-02 — v0.51.1: a SHARE button beside every custom field's copy; the per-field copy pinned single-field (the owner's urgent report)

- **What you can do now:** on an item's page, every row under **Custom fields** carries two small buttons — **copy** (as before) and, new, **share**. Share opens Android's own share sheet with just that one field (`City: Tehran`), so you no longer need the primary **Share** above, which shares the whole item. English and Farsi, light and dark; nothing else on the page moved.
- **The copy report ("hit copy … instead of just copy'ing that specific row of custom field, all of the items under custom field gets copied"):** on v0.51.0's code a row's copy already writes exactly that row — checked two ways BEFORE any change: the real store + clipboard seam over a four-field item (every row copies its own value and nothing else; the primary Copy writes the item's own value only), and the real item page driven in the web harness (the City row's copy lands `Tehran`, the PIN row's `0000`). The symptom did not reproduce, so the copy's BEHAVIOUR is unchanged; what changed is its SHAPE — the row is now read through one small extractor (`fieldCopyText(fields, i)`) that can only ever answer row *i*, and a regression test over a four-field item walks the exact copy path against the real core. If the phone still shows every field copied: a screen recording would settle it — the two seats that live only on the device are Android's own long-press selection menu on a revealed card, and the keyboard's clipboard history.
- **How it was verified:** the seven gates green on the final tree — typecheck ×4 · vitest 1289/1289 (+12) · ESLint · token lint · JSX lint · contrast 66 AA · check:version; the web harness walk of the real item page in light, dark and Farsi/RTL (the share handoff read `City: Tehran` / `PIN: 0000`; two copy presses read `0000` / `Tehran`).
- **Not verified without a real phone:** the Android share sheet itself (the harness reads what the app hands over, not the OS sheet that opens).

## 2027-01-01 (the release) — v0.51.0/vc64/bn64 FLIES UX ROUND 17: the rebuilt toolbar, the create landing, folders with icons, Pin on top, the drag overhaul, the bigger editor icon picture, the first-hold menu, logos filling their tiles — ship for the owner's device verdict (DECISIONS §194–§197; run 53151485953 ALL GREEN first firing; the APK byte-verified 39,875,769 bytes sha256 cdf1ca00…d01b7ef; the same signing key)

- **The flight (the owner's order — "Release."):** the arming push 21fe9f3 — NO feature code (the round's commits were already pushed and green), only the stamp + the arming: the D52 five-place stamp 0.51.0/64/64 + build-all.sh's guards saying the pair + release-v0.51.0.yml armed (the v0.50.0 lane's trigger retired; exactly one live push trigger) + the release notes. The run: the keystore restored from the repo's secrets — **the same key as every previous release** (the 71c9add3 lineage continues; existing installs update normally) — the conductor's seven gates green in the run (1277/1277 tests), the signed APK built, the annotated tag + the Release published; the title and the notes verified verbatim.
- **What ships:** everything in UX Round 17 — the toolbar `[Search][sort][collapse][+]` with no dead gap and New in it (the floating + button retired), every create landing you on the created thing (item / login / group → its page; folder → the tree, scrolled to the new row), folders carrying icons + the folder card's **Edit** row, **Pin = always on top** (up to five per level; the sixth refused), the drag overhaul (the row lifts under your finger, haptic ticks, the line jumps at mid-row), the editor's bigger icon picture with its border, pencil badge and hint, the first hold opening Android's Paste / Select all menu in every editor field, the icon picker's pictures as big as the emoji, and the Iranian logos filling their tiles.
- **The next event is the owner's:** the ~5-minute device walk rides the Release notes, in order (the toolbar → the landing → the folder card → Pin → the drag → the editor hold → the picker). **The honest list:** the drag's *feel* and the native menu are the phone's last mile. Clean → the round CLOSES and the desktop half (v1.58.0) builds on the owner's order.

## 2027-01-01 (latest) — UX ROUND 17: the toolbar rebuilt, every create landing on the created thing, folders carrying icons, pin = always-on-top, the drag overhaul, the bigger editor icon picture, the first-hold menu, logos filling their tiles — NO release, tag or version change at build time (the owner's word only; DECISIONS §194–§196; the contract `clavis-ux-round-17-spec.md`)

- **What you can do now (the nine asks):** (1) **the library toolbar** — `[Search][sort][collapse][+]` with no dead gap; the **+** opens the New sheet (item / login / group / folder); start typing and the squares step aside so the search owns the whole row; the ✕ clears it. The floating + button is **gone** — one creation seat (the spec's D-1; one hunk to bring back if you want it). (2) **every create lands you on the created thing** — an item, a login or a group opens its own page (a new member opens inside its group); a folder or a subfolder stays on the tree, scrolled to the new row. (3) **folders carry icons** — long-press a folder → **Edit** (now first on the card) → tap the picture → pick an icon or an emoji → Save; the New-folder form and the subfolder sheet carry the picture too. (4) **Pin = always on top** — long-press → Pin; up to five per level, the sixth is refused with a message; pinned rows carry a small pin mark on the main list; an old vault with more than five keeps them all, the first five ride the top. (5) **the drag** — grab a row's grip: the row lifts under your finger (28dp above it, centred), a light haptic tick on the grab and each time the line moves to another row; drop in a row's upper half = before it, lower half = after it — the line jumps exactly at the halfway point. (6) **the editor's icon picture is bigger** — 56dp with a border, a pencil badge and the hint "Tap the picture to pick an icon or emoji" (فارسی too); same on the login sheet and the subfolder sheet. (7) **the first hold opens Android's menu** — hold once in an empty editor field (the item editor's five, the document editor's draft, the login's note): Paste / Select all appears; holding an un-focused rich-document block selects the whole block. (8) **the icon picker's icons draw as big as the emoji** (all four tabs at 24dp). (9) **logos fill their tiles** — the Iranian logos that sat in white paper (همراه اول، کافه‌بازار، سپه، کشاورزی، دولت‌من، مبین‌نت) now fill their picture; a generator pass, never a hand-edited asset, with a test that refuses an untrimmed file.
- **How it was verified:** all seven repo gates green (typecheck ×4 · 1277/1277 tests · the lints · contrast · check:version 0.50.0/63 — no stamp); the REAL Android bundle built clean on the final tree (the §190 lesson); the capture driver's 137 measures + 58 shots across both themes all green; every trimmed logo identity-checked by a vision model before → after in both themes (docs/assets/2027-01-01-ux17-vlm/).
- **Not verified without a real phone:** the drag's *feel* (the springs and the haptic ticks — the web harness proves geometry and tick counts, not feel), the first-hold native menu (Android draws it), the haptics themselves.
- **The sweep:** a wrong file that sat under the Tapsi name in the icon sources (an unrelated "2021" globe picture — never bundled, never shown) was deleted with six unused source images; the icon generator now refuses such strays. The desktop repo's remote was tidied the same way (its stale branches and an open docs PR closed — only `main` remains).
- **The next event is the owner's:** the release word (the lane v0.51.0/vc64/bn64) and the ~5-minute device walk that rides the release notes.

## 2027-01-01 (the release) — v0.50.0/vc63/bn63 FLIES the 2027-01-01 round: the Iran Icons division + the owner's four UX asks ship for the owner's device verdict (DECISIONS §192–§193; run 53065206861 ALL GREEN first firing — the keystore deferral's secrets-restored SAME KEY signs, the 71c9add3 lineage continues; the APK byte-verified 39,633,497 bytes sha256 80696226…11ee against GitHub's own digest; releases/latest → v0.50.0)

- **The flight (the owner's order — "Release."):** the arming push f29439c — NO feature code (the round's three commits were already pushed and green), only the stamp + the keystore deferral + the arming: the D52 five-place stamp 0.50.0/63/63 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.50.0.yml` ARMED (the v0.49.0 trigger retired the same push; exactly one live push trigger verified by a scripted scan) + the notes at docs/releases/v0.50.0-release-notes.md. The seven gates green on the exact stamped tree first. **THE §192 KEYSTORE DEFERRAL rides this lane:** keys/ stops being tracked (the PUBLIC repo carried the release keystore + plaintext passwords); the workflow restores the SAME key material from GitHub Actions secrets before the build — the run log's own guards prove the same 71c9add3 signer, so **existing installs update normally**; the history purge + rotation remain the owner's deferred decisions.
- **What ships:** everything in the round — «نمادهای ایرانی» (70 Iranian bank + organization marks, both-script search, suggestions), the search ✕, the native editor long-press menu, the bigger item-page icon (the heading copy retired), «اشتراک‌گذاری».
- **The next event is the owner's:** the 5-minute device walk rides the Release notes (the ✕ → the editor hold → the bigger tile → فارسی → «نمادهای ایرانی»).

## 2027-01-01 (latest) — THE 2027-01-01 ROUND: the owner's four UX asks + THE IRAN ICONS division + the repo tidy-up — NO release, tag or version change (the owner's word only; DECISIONS §192)

- **What you can do now (the four asks):** (1) **the search ✕** — both search fields (the library's main search and the icon picker's box) show a small ✕ while you type; one tap empties the field. It mirrors correctly in فارسی. (2) **the native editor menu** — hold your finger in any editor field (the document editor, the rich composer, the item editor's value/note/fields) and Android's own Paste / Select all / Copy toolbar appears; holding an unfocused rich-text block first focuses it so the menu is always one hold away. (3) **the bigger item-page icon** — the identity tile on the item page grew ~33% (40→56dp inside a 64dp frame); the copy button next to the item's name is gone (your allowance — the space went to the icon; the row-copy and field-copy buttons are untouched). (4) **the Farsi share voice** — every Share label now reads «اشتراک‌گذاری» (with its correct half-space).
- **Iran Icons — the new division (your order):** the icon picker's Icons tab now carries a twelfth chip, **«نمادهای ایرانی»**, holding **70 marks**: every Iranian bank (ملی، ملت، سپه، صادرات، تجارت، پارسیان، پاسارگاد، کشاورزی، مسکن، رفاه، سامان، سینا، دی، شهر، قوامین، انصار… plus بلوبانک، بانکینو، فیوچربانک، بانک مرکزی and the five banks merged into سپه in 2025), the payment services (شپرک، آسان‌پرداخت، سداد، زرین‌پال، پی‌پینگ، زیبال، دیجی‌پی، اسنپ‌پی…), and your organization list (مخابرات، ایرانسل، همراه اول، پست، تیپاکس، دیجی‌کالا، اسنپ، تپسی، کافه‌بازار، مایکت، آپارات، آب و فاضلاب، برق، گاز، مبین‌نت، دولت‌من). **Search in BOTH scripts at once** — «ملت» and "mellat" both find بانک ملت; a stray Arabic ي or a spaced half-space still finds its mark. An entry named «حساب بانک ملت» suggests the mark in the picker's Suggested row. **سامانه ثنا is the one honest miss** — every reachable source is geo-blocked or a third-party app's own art; its row returns the day a source lands.
- **The tidy-up (your orders):** the three stale branches deleted, PR #2 closed as superseded (its diff stays on the PR page), only main remains. The keystore finding is **deferred to the next release lane** per your answer (stop tracking keys/ + GitHub Actions secrets at the next arming push; the deeper rotation decision stays yours).
- **How it was verified:** all seven repo gates green (typecheck ×4 · 1219/1219 tests · the lints · contrast · check:version 0.49.0/62); the REAL Android bundle built clean (the §190 lesson); every logo identity-checked by a vision model in both themes — 13 real defects found and fixed (unreadable sources swapped for the banks' own designed app icons, hand-vectored variants, and four generator-level rendering bugs: the evenodd holes, the near-black and near-white ink flips, the CSS-class paints); 20 harness captures (both themes, both languages) with every behavioral measure green. **The honest no-device list:** the native menu itself is Android's own draw (the device is the last mile), the raster marks keep their designed colors on dark (no ink-flip possible), and the wordmark logos (دیجی‌کالا، اسنپ…) are as small as their official logos are. The suite is 1219/1219; no version change — everything rides the next release you order.

## 2027-01-01 (the release) — v0.49.0/vc62/bn62 FLIES the styled Markdown view: the M2 round ships for the owner's device verdict (DECISIONS §189–§191; run 53017136274 ALL GREEN first firing; the APK byte-verified 38,638,473 bytes sha256 7fdd713a…d03c against GitHub's own digest; releases/latest → v0.49.0)

- **The flight (the owner's order — "A — Release it", the A/B ask's release arm):** the arming push bbfcacc — NO feature code (the round's three commits were already pushed and green), only the stamp + the arming: the D52 five-place stamp 0.49.0/62/62 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.49.0.yml` ARMED (the v0.48.0 trigger retired the same push; exactly one live push trigger verified by construction) + the notes at docs/releases/v0.49.0-release-notes.md (the honest no-device section + the four-step device checklist). The seven gates green on the exact stamped tree first (typecheck ×4 · vitest 1203/1203 · ESLint · lint:tokens · lint:jsx 46 files · contrast 66 AA + 5 · check:version 0.49.0/62 pre-tag).
- **What ships:** everything in the M2 round — the styled Markdown view (Preview | Source on the document screen, Preview the default; Edit | Preview in the editor, the unsaved draft styled; XML-style tags always visible as text; no network — images show alt words, links show addresses; Persian/English per-block direction; code always left-to-right; documents over 100 KB open in Source with a "Show preview" button; styling display-only, Copy returns the original bytes). The Markdown program's mobile half is now complete: the import (v0.47.0) + the styled view (this lane) — the desktop half flew as v1.55.0/v1.56.0.
- **The next event is the owner's:** the 4-minute device walk rides the release notes, in order (the styled Preview → Source flip → the >100 KB "Show preview" beat → the editor's Preview→Edit→save → فارسی). Clean → the Markdown program CLOSES on the phone; anything off → the v0.48.1 patch channel.

## 2027-01-01 (latest) — M2: the styled Markdown view — imported (and any) Markdown documents now render with headings, lists, code blocks and tables; NO release, tag or version change (the owner's word only; DECISIONS §189–§190; the spec docs/specs/markdown-import-and-preview.md §7 M2)

- **What you can do now:** open a document that looks like Markdown (a heading, or a fenced code block, or two different signs among lists / bold / quotes / tables / links) and it renders **styled** — a **Preview | Source** switch sits above the content, **Preview** the default: headings at real sizes, bold/italic/strikethrough, ordered and task lists, quotes with a start-edge bar, tables that scroll sideways, fenced code in monospace with its **own Copy code button**, and the leading `---` front matter as a quiet **Properties** box. **Source** is today's plain card, unchanged. In the document editor an **Edit | Preview** switch arrives too — **Preview** opens first for a Markdown document and shows the current unsaved draft styled; switching never changes or saves anything (Save still stores exactly what you typed).
- **The rules that matter (the spec §6, all verified):** XML-style tags like `<instructions>` always stay VISIBLE AS TEXT — prompts depend on this; single line breaks show as breaks; NO network — images show their alt words, links show their address and nothing navigates; each block lays out by its own first strong character (a Persian paragraph reads right-to-left inside an English document and vice versa); code and front matter are always left-to-right; documents over **100 KB** open in Source with a **Show preview** button (the tested size — the desktop's own number, mirrored); styling is display-only — the stored text is never converted and Copy always returns the original bytes. Plain text and rich documents behave exactly as before; a `.env`-style KEY=value block is never styled as Markdown.
- **The engine, verified on Hermes before anything was built (DECISIONS §189):** the same parse family the desktop app uses (remark-parse + remark-gfm + remark-breaks + unified — exact pinned versions, each released more than 14 days ago), drawn with React Native components, NO WebView. The probe: the stack executes under a real Hermes interpreter with output byte-identical to node's, and the exact engine the app ships byte-compiles both the libraries and the real app bundle.
- **One defect the web checks could never catch, found and fixed:** the first real Android bundle build of the round died — a phantom CSS class had grown out of a hyphenated word and a regex inside the new source's comments (the Tailwind scanner reads everything under src/). Fixed at the root; the real bundle and the shipping-engine bytecode both verified after. The web-only harness can never catch this class — only the real bundle build can.
- **The interface scale respected:** every sized seat in the new UI rides the scale helper, and the full clip matrix (both widths × both font scales × both languages × both themes × all three presets × 12 screens = 576 runs) is clean.
- **Not verified without a real phone:** the native mount speed at each size (the harness measured ~0.7 s at 100 KB over the web renderer; the phone is the last mile), the on-device bidi render of mixed Persian/English blocks, the real clipboard write of the code-copy button, the native sideways scroll of wide tables/code. The owner's walk: open an imported .md → Preview; flip Source; tap "Show preview" on a big one; the editor's Preview → Edit → save; فارسی. The suite is 1203/1203, all seven repo checks green.

## 2026-12-31 (the release) — v0.48.0/vc61/bn61 FLIES the ui-scale round: the interface scale (Small / Normal / Large) + the four fixes ship for the owner's device verdict (DECISIONS §187 the build + §188 the flight; run 52981897819 ALL GREEN first firing — the §186 lessons baked into the lane from the start, no detours; the APK byte-verified 38,305,117 bytes sha256 cf9d6a50…c2fa against GitHub's own digest; releases/latest → v0.48.0)

- **The flight (the owner's order — "Release."):** the arming push e0255b0 — NO feature code (the round's ten commits were already pushed and green), only the stamp + the arming: the D52 five-place stamp 0.48.0/61/61 + build-all.sh's guards SAYING the pair (with the refusal messages' one-version lag fixed — both now say 61/0.48.0) + `release-v0.48.0.yml` ARMED (the v0.47.0 trigger retired the same push; exactly one live push trigger by construction; every deploy argument re-aimed — one `--tag-message`, the `--facts` + report steps kept whole) + the notes at docs/releases/v0.48.0-release-notes.md. The seven gates green on the exact stamped tree first (typecheck ×4 · vitest 1157/1157 · ESLint · lint:tokens · lint:jsx 45 files · contrast 66 AA + 5 · check:version 0.48.0/61 pre-tag).
- **What ships:** everything in the round — **Settings → Appearance → Interface size** (Small | Normal | Large; Normal the new default; Large exactly yesterday's look; Small never below the pre-redesign rhythm; instant + survives restart) **+ the four fixes**: the Farsi back chevron (the invisible-on-device rendering defect fixed at the root — every RTL chevron healed), the shorter search bar with the anchored sort/collapse squares (two hidden width defects fixed on the way), the always-visible drag grips (the Reorder mode retired), and the GitHub row in About. Nothing about your data changes; the no-INTERNET build posture unchanged.
- **The next event is the owner's:** the 5-minute device walk rides the release notes, in order (the scale flip + restart → the Farsi back chevron → the shorter search bar + squares → the grips → About → GitHub). Clean → the round CLOSES and **M2 (the styled Markdown view) is the next round** — its paste-ready prompt rides the HANDOFF. Anything off → the v0.48.1 patch channel.

## 2026-12-31 (latest) — the ui-scale round: the interface scale (Small / Normal / Large — Normal the new default) + the four fixes; NO release, tag or version change (the owner's word only; DECISIONS §187; the round's records in docs/ui-scale/)

- **New (the interface scale — the owner's WhatsApp-style ask):** Settings → Appearance gains **Interface size** («اندازهٔ نمایش») — a three-way **Small | Normal | Large** switch that applies instantly and survives a restart. **Normal is the new default** (smaller than today); **Large is exactly today's look** (kept byte-for-byte — the proof: the compiled classes are byte-equal and the Large captures are pixel-identical to before the round); **Small is smaller again but stays larger than the pre-redesign v0.46.4 rhythm** (rows 58 vs 56, touch floor 48 vs 44 — a side-by-side comparison shot is in docs/ui-scale/shots/phase-3/). Every sized seat in the app (522 of them — the text roles, row and button heights, icon tiles, glyph sizes, the screen padding) now follows the chosen preset; the touch floor (48) and the 13px text floor hold at every preset; nothing under the hood changes (no new dependencies, the vault/format/encryption/masking untouched).
- **Fix — the back button on the detail pages (the owner's "no back button on top corner"):** the root cause was Farsi-specific — the chevron's RTL mirroring passed its flip as a style *array*, which silently defeated NativeWind's className→color/size bridge on the device (the class resolved but the icon drew fully transparent; English always drew fine, and the web harness never showed it). The fix heals every RTL chevron at once: the back button on item/group/document detail (now visibly mirroring to point at the start edge in Farsi), the folder disclosure chevrons, the Settings drill-ins.
- **Fix — the search bar and the sort/collapse controls:** the search field stops stretching to the row's end (capped at 208dp) and the sort + collapse buttons anchor the row's end edge as true squares — two hidden defects fixed on the way: those buttons were never actually square (~24dp wide since the redesign, under the touch floor) and 14 touch targets across the app were width-broken the same way; all now the real floors.
- **Fix — the drag handles:** the grips draw on EVERY row now (full ink, unmistakable — the owner's "they're not in sight"), the wasted blank 48dp band before every plain row is gone (the grip takes its place), drag behaviour itself unchanged. The old Reorder mode (whose whole purpose was handle visibility) retired: the sort sheet's "Reorder" row and the floating Done button went with it.
- **Fix — GitHub in About:** the About card gains a GitHub row (the out-link icon, «گیت‌هاب» in Farsi) that opens the project's page in the browser — no new permission, no new dependency; the no-INTERNET build posture verified unchanged.
- **The clip matrix:** every screen checked at both widths × both font scales × both languages × both themes × all three presets — zero clipping (two real overflow finds at Farsi × large font were fixed with truncate-shrinking labels).
- **Not verified without a real phone:** the RTL chevron's device render (proven at the mechanism + harness level), the grips' drag feel, the actual browser open, the scale classes under the device's runtime, the keyboard-open editor per preset. The device walk is the round's closing event.
- **For the owner's phone walk:** (1) Settings → Appearance → Interface size — flip all three steps, check the rows/buttons/text grow and shrink everywhere, restart the app, confirm the choice survived; (2) Farsi + light: open any item — the back chevron is at the top corner, mirrored to point right; (3) the search bar is shorter, the sort/collapse buttons sit at the far edge as proper squares; (4) every row shows its drag grip (hold-and-drag still works); (5) Settings → About → GitHub opens the browser. Anything off → the v0.47.1 patch channel.

## 2026-12-31 (the release) — v0.47.0/vc60/bn60 FLIES the Markdown import: the M1 round ships for the owner's device verdict (DECISIONS §186; run 52952729350 ALL GREEN third firing; the APK byte-verified 38,283,929 bytes sha256 2eaa8527…5d49 against GitHub's own digest on an independent re-download; releases/latest → v0.47.0)

- **The flight (the owner's order — "Release this sprint. I mean the import thing"):** the arming push ec77eca — the D52 five-place stamp 0.47.0/60/60 + build-all.sh's guards SAYING the pair + the APK copy name + release-v0.47.0.yml ARMED (the v0.46.7 trigger retired the same push) + the notes at docs/releases/v0.47.0-release-notes.md (the honest no-device section + the five-step device checklist). The seven gates green on the exact stamped tree BEFORE the push (typecheck ×4 · vitest 1123/1123 · ESLint · lint:tokens · lint:jsx · contrast 66 AA + 5 · check:version 0.47.0/60).
- **Two honest detours, both fixed in-flight (recorded in DECISIONS §186):** the first firing no-op'd on the copied lane's stale v0.46.7 deploy arguments (nothing published, nothing moved); the second died on the --facts argument the over-eager replacement had dropped; the third flew green end to end.
- **What ships:** the folder import — long-press a folder → "Import files…" → the review sheet (New / Duplicate with Skip / Replace / Keep both on the row / Can't import with its reason) → Import N files with one backup + one save, all or nothing; the desktop's v1.55.0 rules ported one-to-one and proven by the mirrored parity suite (1065 → 1123); both §213 honest edges worded; Farsi + fa-IR numerals. NOT in this lane: the styled view (M2).
- **The next event is the owner's:** the device walk rides the release notes, in order (the entry row → the review with a mixed pick → the import + toast → Keep both numbering → فارسی). Clean → the round closes and M2 (the styled view) is the next round.

## 2026-12-31 — M1: the Markdown import lands on the phone (docs/specs/markdown-import-and-preview.md §7 M1 — the desktop half flew as v1.55.0; the mirrored parity suite proves the two apps agree for the same files); NO release, tag or version change (the owner's word only)

- **What you can do now:** long-press a folder → **Import files…** leads the card → pick any number of .md / .txt files → the review sheet shows one row per file — **New**, **Duplicate** (with its reason and Skip / Replace / Keep both on the row, the spec's defaults preselected), or **Can't import** (with its reason) — then **Import N files** imports the batch with one backup and one save, all or nothing. Up to 100 files, 10 MB in total, both limits surfaced honestly. A cancelled pick does nothing. After the import: a toast with added / replaced / skipped. Farsi too, fa-IR numerals included.
- **Same rules, same results as the desktop:** the §4 engine is the desktop's v1.55.0 engine ported one-to-one to packages/core, and every desktop test case has its mobile twin with the same fixtures (the rules, the duplicates, the safety, the Settings path, the service wire, the parse re-aim) — the suite grew 1065 → 1123, all green, all seven repo checks pass.
- **The desktop's parse changes came with it:** a plain .md now imports as a document (it used to be skipped); Obsidian-style front matter stays part of the document; a broken Clavis type: header is reported, never silently a document; the Settings import's "Reuse existing" now skips a document file (§214).
- **Both recorded edges worded in the UI, not fixed in the engine (§213):** a file whose front matter carries a type: key Clavis does not understand is "Can't import"; a picked file literally named "Name (2).md" beside "Name.md" lands as "Name (2) (2)".
- **Not verified without a real phone:** the SAF multi-pick, the on-device Modal render, the picker's background cycle. The pick seam is the already-shipped one; the harness walk (nine shots, en/fa/dark, every row vocabulary live) is the evidence. The device walk is the round's closing event. The styled view (the imported document rendering with headings and code blocks) is the NEXT round — M2.
- **The build:** the spec §7 pattern — the lead's contracts (the engine stub, the sheet stub, the strings), five sub-agents each on separate files with their own gates, then the independent reviewer (APPROVED WITH FINDINGS — both NOTEs fixed: the promised app test file built, the record's test-count corrected), then this close (DECISIONS §185). Eleven commits on main, 75feb67 → the close.

## 2026-12-30 (latest) — v0.46.7/vc59/bn59 FLIES the icon and emoji picker sheet: docs/picker/SPEC.md's three phases ship for the owner's device verdict (DECISIONS §184; run 52688836661 ALL GREEN first firing; the APK byte-verified 38,259,169 bytes sha256 d8fefd47…1c43f; releases/latest → v0.46.7)

- **The flight (the owner's order — the exact word "Release."):** the arming push 92ccb1f — NO feature code (the round's four commits b619a93 → 66ccdf0 → cd2755d → 6cf1f95 were already pushed and green), only the stamp + the arming: the D52 five-place stamp 0.46.7/59/59 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.46.7.yml` ARMED (the v0.46.6 trigger retired the same push) + the notes at docs/releases/v0.46.7-release-notes.md. The seven gates green on the exact stamped tree first (typecheck ×4 · vitest 1065/1065 · ESLint · lint:tokens · lint:jsx 44 files · contrast 66 AA + 5 · check:version 0.46.7/59). Run 52688836661 ALL GREEN first firing (05:42:46Z → 05:51:46Z): the annotated tag v0.46.7 at 92ccb1f, Release 503488758 with the notes + the byte-verified APK (658-entry container sanity-checked), releases/latest → v0.46.7; the owner's copy at download/Clavis-v0.46.7.apk.
- **Change (the picker — SPEC §3, §4):** the two in-sheet picker levels are replaced by ONE bottom sheet drawn over the editor — the form stays mounted, a typed draft survives a pick; `Choose icon` | `Remove` (only when a mark is set) | ✕; one **Icons | Emoji** switch; a 7-column grid of equal cells so a short last row lines up; the selected icon tinted AND bordered; the avatar tile carries a pencil badge; Back, ✕ and the scrim close the sheet only. All three callers (the entry avatar, the login avatar, the custom field's emoji-only seat).
- **Fix (§9):** the status bar clock and icons inside every full-screen editor follow the theme — dark icons on the light editor, light icons on the dark one (each editor mounts its own StatusBar inside its Modal).
- **Change (search — §5):** the search box works on both tabs; on the emoji tab every typed word must match, across all categories, and Farsi words work («ایمیل» finds the e-mail emoji); a clear "No match for…" with a Clear search button.
- **New (Recently used — §6):** the last seven picks, newest first, on the phone only (never the vault); "Start from scratch" leaves it alone, like the theme and language choices.
- **New (Suggested — §7):** icons suggested from the entry's NAME alone (brand → concept → name matches), offline, never applied without a tap; never reads the value, password or notes.
- Nothing about your data changes: no migration, no format change; the one-mark rule, masking/visibility rules, clipboard behaviour, the vault format and the four invariants untouched (verified by diff).
- **Tests:** 978 → 1065 (+87 across five new files); the 20 pins the move displaced re-aimed BY NAME, never deleted or weakened; the contrast gate 64 → 66 AA rows. The full check {360, 393} × {1, 1.3} × {en, fa} × {light, dark}: zero clipping.
- **The §184 lesson:** a frozen-lockfile install run OVER a live node_modules relinked the store into a mixed layout and broke seven test files; a clean install from the same unchanged lockfile restored the suite. The no-change check is a clean install from now on.
- **The next event is the owner's:** the device checklist rides the v0.46.7 Release notes, in order (the status bar first). Clean → the picker round closes; anything off → the v0.46.8 patch channel.

## 2026-12-30 — v0.46.6/vc58/bn58 FLIES the Comfortable redesign's visible round: the whole restyle ships for the owner's device verdict (DECISIONS §183; docs/redesign/SPEC.md phases 2-7; run 52671885092 ALL GREEN first firing; the APK byte-verified 38,241,901 bytes sha256 7d0aebd7…fe19e; releases/latest → v0.46.6)

- **The flight (the owner's order — "Release the new ersion"):** the arming push d4cd590 — NO redesign code (the nine phase commits were already pushed and green, PROGRESS.md carrying every note), only the stamp + the arming: the D52 five-place stamp 0.46.6/58/58 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.46.6.yml` ARMED (the v0.46.5 push trigger retired the same push) + the paste-ready notes carrying the honest no-device section + the device checklist (the Q1 quirk first, Home + the Reorder mode, a detail page, an editor with the keyboard, Settings' switches, فارسی, large font); the seven gates green on the exact stamped tree BEFORE the push (typecheck ×4 · vitest 978/978 · ESLint · lint:tokens · lint:jsx 45 files · contrast 64 AA + 5 · check:version 0.46.6/58, the pre-tag mode; the frozen-lockfile installs no-change checks first). Run 52671885092 ALL GREEN first firing (03:33:20Z → ~03:42Z): the annotated tag v0.46.6 at d4cd590, Release 503384952 with the notes + the byte-verified APK (38,241,901 bytes, sha256 7d0aebd7…fe19e — confirmed against GitHub's own asset digest on an independent re-download), releases/latest → v0.46.6; the owner's copy at download/Clavis-v0.46.6.apk.
- **Fix (the owner's device quirk Q1, first):** the group and document Copy buttons' icon rides BESIDE the word everywhere (the item's row shape joined at the two seats; fixed at 91bbdff before the phases).
- **Change (Home):** rows 72 with 17/14 text · the search field 52 · the sort/collapse pair 52 with the 22dp glyph · the small "+" RETIRED for the extended floating **New**/**Done** pair (56, icon + label) · the bottom bar 72 with the 64×32 brand pill behind the active tab · **Reorder**: drag handles hidden by default; the sort sheet's Reorder row arms them, Done or Android Back leaves; the drag semantics and the screen-reader labels unchanged.
- **Change (the detail screens):** ONE primary **Copy** (56, full-width) above the content; **Edit | Share** share one 52 row (Share always available — a lone Edit fills the row); **Delete | Export** under the content; fields in 16-radius cards with 14 labels over 16 values; per-field copy/reveal at 48; the members well and rows in the same language.
- **Change (the editors):** inputs 52, labels 14 + 13 hints, **Save** the 56 green CTA in the header — reachable with the keyboard open by construction; the pickers' chrome floored; the New-login and import sheets match the family; the rich-doc toolbar 52.
- **Change (Settings):** grouped rounded cards with small grey headings, rows 56; **Appearance and Language are proper segmented switches** (with radio semantics for screen readers, the dark-theme label contrast fixed).
- **Change (everywhere else):** Recent/Favorites/Trash/welcome/errors/dialogs/toasts in the same language; **nothing anywhere prints smaller than 13**; every screen checked at both widths, both languages and 1.3× system font (one real overflow — an editor field row — found and fixed); the full plain-language summary + before/after pictures live in `docs/redesign/`.
- Nothing about your data changes: no migration, no format change; masking/visibility rules, clipboard behaviour, the vault format and the four invariants untouched (verified by diff).
- **The next event is the owner's:** the device checklist rides the v0.46.6 Release notes, in order. Clean → the Comfortable redesign closes (phases 0-7 all flown); anything off → the v0.46.7 patch channel.

## 2026-12-29 (latest) — v0.46.5/vc57/bn57 FLIES the Comfortable redesign's foundation: the size fix + the 48dp touch floor + the token layer ship for the owner's device verdict (DECISIONS §182; docs/redesign/SPEC.md phases 0-1; run 52554471425 ALL GREEN first firing; the APK byte-verified 38,235,801 bytes sha256 6fb19ec7…caed; releases/latest → v0.46.5)

- **The flight (the owner's confirmed order — "Yes — release v0.46.5 now" at the wrap-up):** the arming push bb40ab9 — NO redesign code (the phases 0-1 commits c7c48a8..36554d6 were already pushed and green), only the stamp + the arming: the D52 five-place stamp 0.46.5/57/57 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.46.5.yml` ARMED (the v0.46.4 push trigger retired the same push) + the paste-ready notes carrying the honest no-device section + the device checklist (overall size, the copy/back touch targets, the Farsi screens, nothing-else-changed); the seven gates green on the exact stamped tree BEFORE the push (typecheck ×4 · vitest 978/978 · ESLint · lint:tokens · lint:jsx 45 files · contrast 64 AA + 5 · check:version 0.46.5/57, the pre-tag mode; the frozen-lockfile install a no-change check first). Run 52554471425 ALL GREEN first firing (15:38:22Z → 15:50:13Z): the annotated tag v0.46.5 at bb40ab9, Release 502626360 with the notes + the byte-verified APK (38,235,801 bytes, sha256 6fb19ec7…caed — confirmed against GitHub's own asset digest on an independent re-download), releases/latest → v0.46.5; the owner's copy at download/Clavis-v0.46.5.apk.
- **Fix (the round's core — the redesign spec's §2 root cause):** everything renders at its true size on the phone — `metro.config.js` now passes `inlineRem: 16` to `withNativeWind` (4.2.7 defaults it to 14), so every rem class had rendered 12.5% smaller on the device than designed (text-base 14 not 16; the "48" rows really 42; the web harness's 16px root hid it from every capture). Proven in the compiled Android bundle: rem:16 · text-base fontSize 16 · min-h-touch 48.
- **Fix:** the 48dp touch floor — every 44dp control raised to 48 (`min-h-11`/`min-w-11` → `min-h-touch`/`min-w-touch` across 20 files; the pins re-aimed BY NAME, intent kept).
- **Change:** the Comfortable token layer lands as the redesign's foundation — packages/tokens gains the type roles (24/20/17/16/14/13 with ≈1.4 leading), the radii (16/14/24) and the layout sizes (touch 48, row 72, tile 44, glyph 22, toolbar 52, primary 56, bar 72, the pill 64×32); tailwind.config.ts derives the named classes; the harness's mirror verified identical. The visible restyle follows on this lane.
- **The next event is the owner's:** the device checklist rides the v0.46.5 Release notes, in order. Clean → the foundation holds and the redesign continues (the Phase 1 remainder, then Phase 2: Home, rows, reorder mode, the New button, the bottom bar); anything off → the v0.46.6 patch channel.

## 2026-12-29 (latest) — v0.46.4/vc56/bn56 FLIES the device-report round: the nine fixes + the one honest answer ship for the owner's device verdict (DECISIONS §181 on §180; run 52430923745 ALL GREEN first firing; the APK byte-verified 38,235,405 bytes sha256 1dcc390a…ade07; releases/latest → v0.46.4)

- **The flight (the owner's order "Release."):** the arming push e9b03b1 — NO code, only the stamp + the arming (the §180 fixes were already pushed and green): the D52 five-place stamp 0.46.4/56/56 + build-all.sh's guards SAYING the pair + the APK copy name + release-v0.46.4.yml ARMED (the v0.46.3 trigger retired the same push) + the paste-ready notes carrying the checklist (the brand sizing + the avatar squares + the Shared switch + New login + the action shape, in the round's order; the honest emoji-picker answer); the seven gates green on the exact stamped tree before the push (typecheck ×4 · vitest 978/978 · ESLint · lint:tokens · lint:jsx 45 files · contrast 64 AA + 5 · check:version 0.46.4/56, the pre-tag mode; the frozen-lockfile install a no-change check first — the §172 lesson held). One catch fixed before the push: the conductor was copied after the v0.46.3 trigger's retirement and landed without its push trigger — restored and re-verified. No re-flight this round (the §180 commits never touched scripts/**). Run 52430923745 ALL GREEN first firing (02:10:11Z → 02:19:28Z): the annotated tag v0.46.4 (tag object 59819679) at e9b03b1, Release 501756715 with the notes + the byte-verified APK (38,235,405 bytes, sha256 1dcc390a…ade07 — confirmed against GitHub's own asset digest on an independent re-download), releases/latest → v0.46.4; the owner's copy at download/Clavis-v0.46.4.apk.
- **What shipped (the §180 round — the bullets below carry the detail):** the brand-glyph sizing fix (a device-only rendering defect — the explicit Svg size), the visible avatar tile, the back chevron, the Copy / Edit labels, the used-count retired, the Shared-credentials module switch + the four-tab bar Home · Recent · Favorites · Settings, the ONE action shape with icons on every kind, and New login (the desktop's Add Login twin). Ask 3 answered honestly: no native Android emoji picker exists for apps.
- **The next event is the owner's:** the device checklist rides the v0.46.4 Release notes, in order. Clean → the §180 round closes; anything still off → the v0.46.5 patch channel + the §176 recorded follow-ups (F7 the editor keystroke scoping, F5 the expandableIds second walk, the stateMap round-trip, the per-row identity).
- **Fix:** the brand icons render at their real size on the phone — the `<Svg>` sized through `className` alone was ignored on the device (no `cssInterop` for react-native-svg) and every brand filled its cell edge to edge; explicit `width`/`height` now carry the size (the web harness had hidden the defect).
- **Fix:** the avatar tile is a VISIBLE square — the full-strength line border joins the well fill on every row tile (32dp) and the detail header (48dp, rounded).
- **Fix:** the back chevron is 24dp with a 2.5 stroke (the 48dp hit box unchanged).
- **Fix:** the action labels are just **Copy** / **Edit** on every kind (document and group included; en + fa).
- **Fix:** "Used N times" no longer renders on the item, group, or document page.
- **Feature (the Shared-credentials switch):** Settings → Shared credentials — a per-device switch (default on) that shows or hides the scan/merge page and the shared marks on items; off hides the surfaces only, the vault is untouched. The page left the bottom bar and lives behind the switch as a Settings sub-view.
- **Change:** the bottom bar is four tabs in the owner's order — **Home · Recent · Favorites · Settings**.
- **Feature (New login):** the + menu's fourth create — the desktop's "Add Login" mirrored: name + icon, folder, username / password / authenticator key, website rows, an optional note; saved as a regular credential (the password is the value, the rest custom fields — no format change, both apps read it the same).
- **Change:** ONE action shape on every page — **Copy → Edit → Share** above the content, **Delete | Export** side by side under it, every button with its icon; the export rows expand under the row.
- **Answered:** no native Android emoji picker exists for apps (the emoji panel belongs to the keyboard); the custom picker stays and is fixed — its two levels already share one grid rhythm.

## 2026-12-29 — v0.46.3/vc55/bn55 FLIES the §178 round: the performance round II + the UI/UX queue ship for the owner's device verdict (DECISIONS §179 on §178; run 52421374481 ALL GREEN first firing; the APK byte-verified 38,217,889 bytes sha256 45e39951…432; releases/latest → v0.46.3)

- **The flight (the owner's order "If nothing is remaining release the new version. if anything is remaining finish them up." — the §178 queue re-verified EMPTY live: all five commits in HEAD, the seats re-audited, the queue's close standing):** the arming push 4ccded9 — NO code, only the stamp + the arming: the D52 five-place stamp 0.46.3/55/55 + build-all.sh's guards SAYING the pair + the APK copy name + `release-v0.46.3.yml` ARMED (the v0.46.2 trigger retired the same push) + the paste-ready notes carrying the checklist (the star's answer + the highlighter FIRST); the seven gates green on the exact stamped tree BEFORE the push (typecheck ×4 · vitest 972/972 · ESLint · lint:tokens · lint:jsx 43 files · contrast 64 AA + 5 · check:version 0.46.3/55, the pre-tag mode; the frozen-lockfile install a no-change check first — the §172 lesson held). The honest CI note: the §178 session's perf-bench.mjs push had re-fired the still-armed v0.46.2 lane (run 52213156784 completed success, serialized by the concurrency group) — the idempotence held, verified live: the v0.46.2 tag at 31e8383, Release 500227352, the APK bytes 38,196,441/6a4146da…f440a unchanged; the v0.46.2 push trigger is now retired (workflow_dispatch-only). Run 52421374481 ALL GREEN first firing (00:59:39Z → 01:08:10Z): the annotated tag v0.46.3 (tag object 9ecd050) at 4ccded9, Release 501697166 with the notes + the byte-verified APK (38,217,889 bytes, sha256 45e39951…432 — confirmed against GitHub's own asset digest on an independent re-download), releases/latest → v0.46.3; the owner's copy at download/Clavis-v0.46.3.apk.
- **What shipped (the §178 round, the bullets below carry the fix-level detail):** the perf half — P0-A the store's backups-listing cache (the audit's F9: one star tap paid 2×N decrypts of the sealed backup copies on the device port; the everyday tap's State() reads now NOTHING) · P0-B GetState memoized on (Version, osTransparency) · P0-C DispatchLight (the per-mutation full-envelope JSON round-trip dies on the app's seam; the Go-parity default unchanged) · P0-D the optimistic same-frame star flip · P0-E the post-mutation rebuild on startTransition · P1-F the deferred search input. The UI/UX queue — U1 the B/I/U selection-collapse fix · U2 the highlighter + the Eraser · U3 the align stack's one-button fold · U4 the picker 8-across + the pack 142 → 176 · U5 the picker never empty · U6 the trash's red Delete-forever · U7 the Empty-trash confirm · U8 the one edit affordance everywhere.
- **The next event is the owner's:** the device checklist rides the v0.46.3 Release notes, in order — the star's answer (the round's core), the highlighter, the five flags + the Eraser, the align fold, the picker's full rows, the one edit affordance, the trash pair. Clean → the §178 round closes; anything still off → the v0.46.4 patch channel + the §176 recorded follow-ups (F7 the editor keystroke scoping, F5 the expandableIds second walk, the stateMap round-trip, the per-row identity).
- **Perf:** the store's backups-listing cache — a star/copy/save tap no longer decrypts every sealed backup copy per state read (the everyday tap reads nothing; the save's own daily-index check is all that remains).
- **Perf:** the dispatch response's embedded state is skipped on the app's seam (DispatchLight; the Go-parity default unchanged) — the per-mutation full-envelope JSON round-trip dies.
- **Perf:** the favorite star flips in the tap's own frame (the optimistic patch) + the post-mutation model rebuild rides a transition + the search input is deferred (typing echoes instantly).
- **Fix:** the emoji picker can never come back empty — the runtime tofu filter retires (the full dataset always renders; the picker opens faster without the mount-time measuring pass).
- **Fix:** the trash's Delete forever renders as the red button it always should have been (bordered pastel-danger surface, full tap target).
- **Fix:** Empty trash asks first — the confirmation modal, the Clear-recent pattern (en+fa).
- **Fix (U1):** the rich-text toolbar's B/I/U (every run flag) lands on the selected words when the Android toolbar tap blurs the caret — the last non-collapsed selection remembered, bounds-checked against the live block text.
- **Fix (U2):** the highlighter — a fifth run flag on the soft amber well, serialized `<mark>` (the sanitizer's keeplist + the token pair + the AA pairs); the toolbar's row one is the FIVE run flags; clear-formatting draws the lucide Eraser (the trailing ✕ that read as "close" retires, its a11y label unchanged).
- **Fix (U3):** the three align buttons collapse into ONE — the current align's glyph, opening the inline stack of the three full-size aligns; a pick applies + folds.
- **Fix (U4):** the lucide icon picker goes 8-across (the emoji picker's own density) and the pack grows 142 → 176 — +34 everyday names, every category a full row multiple (food and tech 24, the rest 16; the generator's own output, every name validated against the installed dist).
- **Fix (U8):** one edit affordance everywhere — the header Edit + the SAME full-width labeled button under the content card on items and documents; the pencil retires; groups keep the header Edit (no behavior changes).

## 2026-12-28 — v0.46.2/vc54/bn54 FLIES the performance round: the interaction-first write queue + the model cache + keep-alive tabs ship for the owner's device verdict (DECISIONS §177 on §176; run 52203521433 ALL GREEN first firing; the APK byte-verified 38,196,441 bytes sha256 6a4146da…f440a; releases/latest → v0.46.2)


- **The flight (the owner's order "Release it, I will test and respond."):** the arming push 31e8383 — NO code, only the stamp + the arming (the §176 fixes were already pushed and green): the D52 five-place stamp 0.46.2/54/54 + build-all.sh's guards SAYING the pair + the APK copy name + release-v0.46.2.yml ARMED (the v0.46.1 trigger retired the same push) + the paste-ready notes carrying the checklist (the tap response + the tab sweep FIRST); the seven gates green on the exact stamped tree before the push (typecheck ×4 · vitest 923/923 · ESLint · lint:tokens · lint:jsx 43 files · contrast 62 AA + 5 · check:version 0.46.2/54, the pre-tag mode; the frozen-lockfile install a no-change check first — the §172 lesson). The honest CI note: the §176 push's perf-bench.mjs had re-fired the still-armed v0.46.1 lane (run 52202578401 completed success ahead of the lane, serialized by the concurrency group — the idempotence held, the retired v0.46.1 lane byte-identical: tag 7819eaa at 2843da6, Release 499984137, the APK 38,193,097 bytes unchanged). Run 52203521433 ALL GREEN first firing (01:37:19Z → 01:48:57Z): the annotated tag v0.46.2 (tag object cfecc32) at 31e8383, Release 500227352 with the notes + the byte-verified APK, releases/latest → v0.46.2; the owner's copy at download/Clavis-v0.46.2.apk.
- **What shipped (the §176 package, already recorded):** P0-1 the interaction-first write queue (the verb + the version bump stay synchronous — the UI updates in the tap's own frame — while the marshal+seal+write+rename unit rides a coalescing queue drained at idle with a 750 ms bounded backstop; flushed at dispose/background/vault-switch and before every backup read; a double failure goes read-only with the error as the reason) · P0-2 the session model cache (one build per vault change — not 2–3) · P0-3 keep-alive tabs (a switch is a show/hide; the Library's scroll/detail/query survive) · P0-4 the locale value memo · P1-6 windowSize=9 on the four lists. The numbers (the §176 bench battery): the 2,000-entry tap-block 11.3→5.5 ms with the seal+write off the tap entirely; the first-of-day backup off the tap; 10 rapid star taps → ONE write. The honest trade-off, recorded: the bounded crash window between a mutation and its flush (never the seen data, only a just-tapped mutation in a process kill inside the window).
- **The next event is the owner's:** the device checklist rides the v0.46.2 Release notes, in order — the tap response, the tab sweep + state survival, the typing walk, the first-of-day mutation, the rapid taps, Back up now, the crash-window boundary. Clean → the performance round closes; anything still off → the v0.46.3 patch channel + the §176 follow-ups (F7 the editor keystroke scoping, F5 the expandableIds second walk, the stateMap round-trip, the per-row identity).

## 2026-12-28 (late) — THE PERFORMANCE ROUND BUILT: the audit plan + the whole-pipeline investigation + the P0 fix package (DECISIONS §176; NO release — the lane v0.46.2/vc54/bn54 flies only on the owner's order)

- **The audit plan first** (`docs/audits/2026-12-28-performance-audit.md`): the owner's report answered by the full pipeline walk — F1 the synchronous whole-vault seal inside every tap (+ the first-of-day double cost), F2 the 2–3× model rebuild per mutation (each a full GetState walk + a native listBackups) + the row-identity churn defeating the memo, F3 the tab-switch unmount/remount, F4 the locale context (corrected — the strings table was already constant), F5/F6/F7 the minors, F8 the verified not-problems.
- **P0-1 the interaction-first write queue**: the tap's frame commits first; the seal lands at idle (requestIdleCallback + a 750 ms backstop — RN 0.88's own recommendation after removing InteractionManager); coalesced (N rapid mutations → one write); flushed at dispose/background/vault-switch and before every backup read; a double-failure goes read-only with the error as the reason; the default scheduler keeps every pre-existing behavior byte-identical.
- **P0-2 the model cache** (one build per vault change — not 2–3), **P0-3 keep-alive tabs** (a switch is a show/hide; the Library's scroll/detail/query survive; the views memoized), **P0-4 the locale value memo**, **P1-6 windowSize=9** on the four lists.
- **The numbers** (scripts/perf-bench.mjs's §176 battery; the phone is 5–10× the sandbox): the 2,000-entry tap-block 11.3→5.5 ms with the seal+write off the tap entirely; 10 rapid star taps → ONE deferred write; the first-of-day backup off the tap.
- **The gates**: typecheck ×4 · vitest 923/923 (17 new pins) · ESLint · lint:tokens · lint:jsx 43 · contrast 62 AA + 5 · check:version 0.46.1/53; the envelope/service/redaction seams, app.config.ts and modules/ untouched by diff (D3/D6/D7/D12 hold).

## 2026-12-28 — v0.46.1/vc53/bn53 FLIES the device-report round: the nine fixes ship for the owner's own verdict (DECISIONS §175, on the §174 round's order "Release the new version, Then I decide how fixed the problems are."; run 52167067257 ALL GREEN first firing; the APK byte-verified 38,193,097 bytes sha256 bdd56518…0c26f; releases/latest → v0.46.1)

- **The flight (the owner's order):** the arming push 2843da6 — NO code, only the stamp + the arming (the §174 fixes were already pushed and green): the D52 five-place stamp 0.46.1/53/53 + build-all.sh's guards SAYING the pair + the APK copy name + release-v0.46.1.yml ARMED (the v0.46.0 trigger retired the same push) + the paste-ready notes carrying the checklist (the bottom bar and the picker FIRST — the round's two device-half flags); the seven gates green on the exact stamped tree before the push (typecheck ×4 · vitest 906/906 · ESLint · lint:tokens · lint:jsx 43 files · contrast 62 AA + 5 · check:version 0.46.1/53, the pre-tag mode). Run 52167067257 ALL GREEN (20:29:20Z → 20:39:44Z): the ritual + the deploy — the annotated tag v0.46.1 (tag object 7819eaa) at 2843da6, Release 499984137 with the notes + the byte-verified APK, releases/latest → v0.46.1; the retired lane untouched (v0.46.0's tag at f297235, its Release 499889043 + the original APK bytes).
- **What shipped (the §174 nine, already in the v0.46.0 device report):** the performance verdict — NOT the language; four measured paths fixed (the seal's base64 104→38ms/MB byte-identical, the keystroke join O(pool×rows)→Set 22.1→9.1ms at 2000 entries, the model getter identity-stable, EntryRow memoized) · the star FILLS + the favorites staleness fixed (every Library mutation rides the shell's refresh) · the bottom bar's first paint carries the TRUE insets · the toolbar's two full-width rows of five at 48dp · the picker's self-validating probe (an empty grid structurally impossible) + the in-level Emoji|Icon switcher · the section-start margin 6dp · drag-above-the-list = insert-first · the fields-only save gate · the per-field emoji (CustomField.icon, omitempty; the desktop interop caveat recorded).
- **The next event is the owner's:** the device checklist rides the v0.46.1 Release notes, in order — the bottom bar, the picker, the star + its Favorites immediacy, the speed walk, the toolbar, the tree, the fields pair. Clean → the round closes; anything still off → the v0.46.2 patch channel.

## 2026-12-28 — v0.46.0/vc52/bn52 FLIES UX Round 16: the owner's ten-ask round ships (the pre-flight checklist re-verified live — nothing broken; DECISIONS §173; run 52153954410 ALL GREEN first firing; the APK byte-verified 38,188,653 bytes sha256 a9e7196…dd1b5; releases/latest → v0.46.0)

- **The pre-flight (the owner's B):** the seven gates green on a cold frozen-lockfile install (the §172 lesson); the runner's last firing on the final tree verified green (run 52149514335 on 4ae9704); the harness checklist re-verified live — A7 the star (the flip in place, back+reopen persistence, unstar, the group star, the starless Library + Favorites rows), A8 the picker (both levels on the real avatar tap, 9 tabs + the 170-cell grid both themes, emoji + lucide picks landing, the clear), A10 the toolbar (the repo's own ux16-a10 script — one row at both viewports, the four flags over a real selection, the pressed states, both list kinds, the three aligns, clear). Nothing broken; the on-phone halves ride the release notes' checklist (the picker first — A8's honest flag).
- **The flight (the owner's A):** the arming push f297235 — the D52 five-place stamp 0.46.0/52/52 + the guards SAYING the pair + release-v0.46.0.yml armed (the v0.45.0 trigger retired the same push) + the paste-ready notes; the seven gates green on the exact stamped tree before the push. Run 52153954410 ALL GREEN (18:40:20Z → 18:49:14Z): the ritual + the deploy — the annotated tag v0.46.0 at f297235, Release 499889043 with the notes + the byte-verified APK, releases/latest → v0.46.0; the retired lane untouched (v0.45.0's Release 499689098 + its original APK bytes).
- **What shipped:** the ten asks — A1 the flat phone · A2 the key summons + the QuickSheet retired · A3 Clear recent · A4 one paragraph + View full · A5 the reading editor + the item Plain/Rich pair · A6 the detail boundary · A7 the starless rows + the FIXED detail star · A8 the picker's probe fix (flagged honestly — the checklist's first row) · A9 Copy/Share above the text · A10 the toolbar rebuilt (suite 886/886; contrast 67 rows; the four invariants untouched).

## 2026-12-28 — UX Round 16 BUILT: the owner's ten asks live in code (DECISIONS §172; eleven commits, all pushed; NO stamp, NO release — the lane v0.46.0/vc52/bn52 flies only on the owner's order)

- **A1 the shadow-free phone**: `ui/shadow.ts` + its four consumers + the drag chip's elevation retire (the chip floats on zIndex); the shadow tokens die with the module; a source-scan census gate pins the retirement — the recorded platform difference #15.
- **A2 both key summons + the QuickSheet retire**: the tab bar's fifth-slot key + the Library header's key die "visually and functionally"; the sheet goes with them (`onTogglePin` relocated first); KeyGlyph's D18 logo seats untouched; Recent + the Library search are the replacements.
- **A3 Clear recent**: a new `clearRecent` verb (one vault write, lastUsedAt only — useCount/pinned untouched) behind a confirm-first dialog (en+fa); the empty state after.
- **A4 one paragraph + View full**: the blank-line boundary (surrogate-safe, byte-exact) on BOTH content cards — the item detail and the document detail (the 300-char read-only cap retires into the rule); Show less collapses back.
- **A5 the reading editor + rich items**: `contentFontStyle`'s mono dies (Vazirmatn always — the reading face IS the editing face); the item content field gains the document editor's own Plain/Rich pair (the mode derived from the stored string; the sanitized sentinel save; the envelope parity: plain text in state + a valueRich flag, copy pastes plain, search matches plain, getValue stays verbatim; the plain-bytes guarantee pinned byte-exact).
- **A6 the detail header boundary**: pb-3 + a full-width MEASURED canvas-tier hairline (light 1.10:1 / dark 1.13:1, both in the §192 whisper band) + the 12dp gap — one DetailShell, all three variants, both viewports; the contrast family grows to 67 rows (the AA count unchanged at 62).
- **A7 the stars**: the list rows go starless (the Favorites tab keeps working — it IS the filter); the detail star FIXED by the discipline — the root cause was the detail stack's frozen row objects across refresh() (audit candidate (b)); the heal folds into one shared reRead() every mutation speaks; the toggle round-trips vault-side.
- **A8 the picker's device fix, FLAGGED unverified-on-device (the spec's own rule)**: the emoji probe laid the baseline + 1914 candidates as ONE string — RN's onTextLayout reports LINES, so the baseline never isolated and Android keys every width to multi-emoji runs → the empty picker; the fix joins one glyph per line + drops hostile runs. Verified in the harness; the device checklist's first row.
- **A9 Copy/Share above the text**: the item detail joins the group/document order (meta → Copy → Share → Export → the Content card → the rest); only the order moved.
- **A10 the toolbar rebuilt**: the ten controls draw their OWN lucide marks (the dot-cluster, the slash-italic, the "1." numeral die); ONE designed row — the wrap dies, the 28dp compact boxes at the 4dp rhythm fit the 328dp lane at 360 (measured live at both viewports), the D28 44 floor rides hitSlop (the block-row precedent); every control exercised in the harness (the four flags over a real selection, the pressed states, both list kinds, the three aligns, clear) — the device half rides the checklist.
- **The verification**: 133 captures (BEFORE + the per-ask AFTER sets) all non-blank + sized; the gates green on every commit — typecheck ×4 · vitest **886/886** (+37 pins, never weakened) · ESLint · lint:tokens · lint:jsx 43 files · contrast **67 rows (62 AA + 5 decorative)** · check:version 0.45.0/51. **The honest CI note:** the A5/A6 pushes failed the runner's typecheck (the test file's rename mock — the lockfile's TS refused the ungated `Map.get`; the A7 commit fixed all five sites; every later firing green; the idempotence held throughout); the lesson: run the gates against the frozen install, never a warm node_modules.
- **The owner's device checklist (rides the release notes when the lane flies)**: the avatar tap opening a FULL picker grid; the detail star toggling + persisting on their phone; the toolbar's flags on the software keyboard; the flat shadow-free walk; Clear's confirm → empty → relaunch.

## 2026-12-27 — UX Round 16 OPENS: the owner's ten-ask phone round specced (DECISIONS §171; NO code, by the owner's instruction — the build is its own session)

- **The round:** ten asks + six device screenshots (out of git; VLM-read under the no-transcription preamble): A1 the phone goes shadow-free · A2 both key summons + the QuickSheet retire · A3 a Clear button on Recent · A4 one paragraph in the open + View full · A5 the editor speaks the reading font + the item content field gains the Plain/Rich pair · A6 the detail header boundary · A7 list stars die + the detail star FIXED · A8 the icon/emoji picker's device fix · A9 Copy/Share above the text · A10 the rich-doc toolbar's real glyphs + designed layout. The audit maps every ask to its seats; the spec carries the Today/Change/Acceptance per ask + five open-question defaults.
- **Also this session:** the v0.45.0/vc51/bn51 flight independently re-verified live (releases/latest → v0.45.0; Release 499689098; the APK digest `413fa3d7…765f` confirmed against GitHub's own asset record; the desktop SESSION_TRACKER flip 067b433 confirmed) — the Implementation Pack's close stands.
- **The lane:** v0.46.0/vc52/bn52 when the owner orders it.

## 2026-12-27 — v0.45.0/vc51/bn51 FLIES the design programme's completion — the Implementation Pack's final release (the owner's review order DECISIONS §169; the flight record §170; run 52128022303 ALL GREEN first firing; the APK byte-verified 38,192,817 bytes sha256 413fa3d7…765f; releases/latest → v0.45.0)

- **What flew (the programme's three remaining rounds):** M2's list comforts (the section-start breathing margin, the quick-sheet's on-scale gap, the success-green Save family — New/import/copy/vault stay brand) + M3's accessibility floor (the §81 toolbar crash class killed, the disabled dim 0.5→0.7, the 44dp touch floors incl. the vault chip, lint:jsx, the shared chip's name yield) + M4's closeout (the secret switch aligned to the desktop's every-ON-is-green with the one-word revert lever kept, the pastel-danger pair gated 63→65).
- **The verification:** the seven gates green on the exact stamped tree before the push (typecheck ×4 · vitest 849/849 · ESLint · lint:tokens · lint:jsx 43 files · contrast 65 rows · check:version 0.45.0/51); the runner's full build green (aapt versionCode='51'/versionName='0.45.0'; the §73 keystore lineage); the APK re-downloaded and byte-verified against GitHub's own digest; the annotated tag v0.45.0 at the arming commit 8b6511d; Release 499689098 live.
- **The §169 (rc3) note:** the owner-review ledger entry was reconstructed after the third environment loss (the original commit never reached GitHub), grounded in the owner's verbatim prompt — the reconstruction recorded in the ledger's preamble and in §170.
- **The pack closes:** M0–M4 complete (the SESSION_TRACKER flipped in the desktop repo); the next lane is ordinary product work, owner-ordered. The owner's deferred items: the vc51 device smoke test + the §73/§123 keystore (non-blocking; a genuine defect opens a v0.45.1 patch channel).

## 2026-12-27 — M4 the mobile VLM verification, final corrections & cross-platform closeout (the Implementation Pack's FINAL mobile session; DECISIONS §168; NO release — the lane rides v0.45.0/vc51/bn51 when the owner orders it)

- **The full screenshot matrix**: 114 captures — 19 stages × both themes × three walks (390×844 · 360×740 · fa RTL), every row of the pack's required matrix covered; three NEW feedback stages (the real Toast / import-notice banner / ConfirmDialog — the missing-stage gap found and fixed) + the keyboard-approximation seat; 114/114 non-blank; the A/B against the M3 close byte-identical (no regression).
- **The VLM pass (the pack's protocol)**: every capture safety-swept before submission (114/114 ALLOW, 0 flags); 104/114 clean; the 10 finding-carrying captures adjudicated BY MEASUREMENT — the false-positive classes pixel-disproven (the scrim's designed alpha, the exact #175DDC fills, the title insets, the Reveal's 66×44, the descenders, the collapse-all glyph), the boundaries re-confirmed, the house language held, the density trade-offs logged for the owner's eye.
- **The two genuine fixes**: the confirm stage's bodyless dialog (the stage's undefined key — the real dialogs always pass real bodies; re-shot + re-reviewed) and the pastel-danger pair's gate gap (dangerText on dangerSoftBg measured 6.90:1/4.60:1 AA — the two rows added, the gate 63 → 65, the pin re-aimed per §138).
- **The semantic parity matrix**: the M0 §5 map completed with the M1–M4 reality — 30+ roles same/converged; the ONE genuine divergence (the secret switch track — the desktop retired the light-red at its U50, the owner's "every ON toggle is green") aligned class-only, the lever kept for a one-word revert; the 14 intentional platform differences documented.
- **The invariants + the build**: D3/D6/D7/D12 verified by diff against the M3 close (the manifest carries the INTERNET remove line; the prebuild green); the CI firing on M4.a completed ALL GREEN (a runner-side full-build verification); NO stamp, NO release.

## 2026-12-27 — M3 the mobile accessibility, automated gates & regression round (the Implementation Pack's M3; DECISIONS §167; NO release — the lane rides v0.45.0/vc51/bn51 when the owner orders it)

- **The §81 crash class killed**: the RichDocEditor's `toolbar` role (not in Android's ReactAccessibilityDelegate set — the v0.3.0 crash class, a shipped surface) — the label stays, the illegal role goes; the m3Accessibility pin suite now enforces the whole whitelist by source scan.
- **The disabled-state floor (the D4 §189 lesson, ported)**: the five text-bearing 0.5-dim seats measured 2.06–3.13:1 composited (three under even the 2.4:1 filled-shape line) → the raise **0.5→0.7** (class-only, both themes) holds 2.86–4.23:1; the CompactCopy glyph keeps its 0.40 (the non-text knob stance, recorded). scripts/m3-disabled-dim.mjs — true source-over compositing on the phone's own tokens.
- **The D28 touch floors**: the census walks 14 stages at BOTH 390×844 and 360×740 — five undersized classes fixed (the vault chip 94×28→44, the add-member 42×36→44×44, the QuickSheet copy-group 42→44, the rich-doc ToolButtons 40×40→44×44) + three hitSlop seats (the tree chevron, the native switch, the rich-doc block rows); the tab bar clears 56×56 at 360, pinned.
- **lint:jsx** (the desktop's 987.png lesson, ported): the TypeScript-AST bare-JSX-comment scanner over the shipped tree + the harness, wired + vitest-pinned.
- **The VLM pass (the pack's protocol, 8 seats)**: every finding adjudicated by measurement; the one genuine defect FIXED — the shared chip starved the name (the desktop's D5 §190 class): the chip yields at all three seats (EntryRow + both QuickSheet rows), the name recovers 51px→70-83px at 390, 45px at 360.
- **The battery**: 56 captures (the main set with the REAL shared stage — the M2 "shared" shots were the Unknown-stage placeholder, found + fixed; the 360×740 walk; the ?locale=fa walk); the invariants by diff (D3/D6/D7/D12 hold; the generated production manifest carries the INTERNET remove line); the build ran green to the prebuild (the APK steps ride the runner); **the CI finding, honest**: the flown v0.44.0 lane's live scripts/** trigger fired on every scripts/-touching push — the idempotence held every firing (nothing moved), and the M3.b firing completed ALL GREEN (a runner-side full-build verification of the M3 tree).
- **The gates**: vitest 825→849/849 (24 new pins); lint:jsx joins the family; check:contrast 63 rows unchanged (the raise is a consumer class — no new pair); check:version 0.44.0/50.

## 2026-12-27 — §164 M1 the mobile semantic token system: the dark rework onto the desktop's D1 contract + the measured §192 hairline (the pack's token round; no release)

## 2026-12-27 — M2 the mobile spacing/component round (the Implementation Pack's M2; DECISIONS §166; NO release — the lane rides v0.45.0/vc51/bn51 when the owner orders it)

- **The baseline record**: every M2 seat's rendered dimensions measured (docs/audits/2026-12-27-m2-baseline-dimensions.md) + the rerunnable probe scripts/m2-baseline-measure.mjs + the 12-stage capture driver; three new harness stages (newsheet/groupdetail/doceditor).
- **The spacing scale**: the QuickSheet's off-scale {gap:2} → the scale's own 4 — the one true violation normalized; the 4/8/12/16/24/32 scale otherwise untouched.
- **The row comfort (the D2 intent, mobile-voiced)**: the section-start margin — folders, top-level group headers, and the first plain item after a member run carry the 12dp margin; members and in-section rows stay flush; the 56dp rows / 44dp targets / 16dp indent / 8dp list gaps never moved.
- **The success-fill Save family (the §164 deferral)**: the editors' Save CTAs ride the green #00873C/#00732F/white idiom (the desktop's §161 one-Save-voice), role-matched — New/import/copy/vault CTAs stay brand; check:contrast 59→63 rows; the harness mirror regenerated (39/39).
- **The gates**: vitest 811→825/825 (14 new pins); the m3Mirrors AA-count pin re-aimed (§138).
- **The verification**: 24+24 before/after captures both themes + the RTL walk + the small-device walk (360×740); the pixel A/B explains every changed pixel (the section margins' push-down, the gap spread, the exactly-2506px Save flips).

The Implementation Pack's M1, built from the M0 audit's §5 matrix in the audit's own sequence (values → pairs → pins → captures). **The dark theme rework:** the layered slate ramp #0F141C/#1B232F/#252F3D replaces the BW charcoal/navy; the deep #175DDC fills with white on-text; #8FB6F5 the accessible brand foreground; the #4CC98D restrained emerald (the fluorescent #6BF178 gone); the unified deep-red pair (+ the new colorDangerFillStrong #951B2A); the #1E3A65 deep selected fill + #79A1E9 bar; green-600 switches with the white knob both themes; textMuted #A0B2CF; the brand-300 hover wash; the status-subtle trio both themes (gated from birth, no consumer yet). **The light side:** the #FCFCFD near-white card (the desktop's "no pure white" rule) + the three v1.16.0 solid-block cascade artifacts fixed (#F7F9FA raised). **The focus ring:** alpha .25/.35 → .75 both themes (the desktop's D4 visibility bar). **The hairline (measured, never pasted):** scripts/m1-divider-measure.mjs searches the cool-slate family on the phone's own re-based panel — the answer #242C3A = 1.13:1 / ΔL* 4.4, under the raised tier, the ordering panel 13.5 < hairline 17.8 < raised 19.1 restored (the desktop's #222C3A = 1.121:1 on the same ramp — convergence, not a copy); the divider slots live and **15 between-item seats migrate** (incl. two the file-level sweep found beyond the M0 inventory), while the tab bar bound + card/input/control bounds stay structural on `line` (a tree-wide source-scan pin enforces it). brandNight re-points to the accessible #8FB6F5 (the deep fill reads ~2:1 under icon strokes) — the re-point also surfaced + fixed a pre-existing harness-mirror gap (the dark captures' brand strokes had rendered #175DDC since §111.3). **Gates grew, never weakened:** check:contrast 34 → 59 rows (56 AA + the six D4 composite-alpha pins computed this round + 3 decorative §192 hairline rows guarded by the rule); the switch pins + the §111.3 pin re-aimed (§138); the new m1SemanticTokens.test.ts (13 pins); suite **811/811**; the harness mirror regenerated with the FULL slot map (parity-verified 30/30). **Verified:** the 14+14 before/after captures at 390×844 both themes — the colorimetric A/B shows dark 90-99% of pixels moving through the known token transitions only, light 22-68% through the card + hairline seats only, the switch flipping exactly in place; VLM review rides M4 (no image input this window — the census + A/B tables carry the verification). The four fixed invariants (D3/D6/D7/D12) verified by diff: packages/core, the envelope/key-port/import-export seams, app.config.ts and modules untouched.

The flight (§165, the owner's session-wrap order): the D52 five-place stamp 0.44.0/50 + the guards SAYING the pair + the notes at docs/releases/v0.44.0-release-notes.md + release-v0.44.0.yml armed (the v0.43.0 copy's trigger retired the same push). **Run 52039220386 ALL GREEN first firing** — the ritual's six gates + the prebuild + the APK + the aapt/apksigner verification at versionCode 50/versionName 0.44.0, then the deploy: the annotated tag v0.44.0 (64a255ad) at 97755eb, **Release 499067645** live with the notes + the app-release.apk asset (**38,191,245 bytes, sha256 d9cc0321ee1901ca0f1897c643af78ff8c6b431fdf78ccc77de9afee08a85f5c** — byte-verified against GitHub's own digest on an independent re-download), releases/latest → v0.44.0. The M2 lane is v0.45.0/vc51/bn51.

## 2026-12-27 — §163 M0 the design-system mobile programme OPENS: the current-state audit + the desktop-parity map (docs + a read-only measurement script; no app code, no token changes)

The Clavis Design System & UX Implementation Pack's mobile half begins (its M0 session; the desktop's D0–D5 accepted at its §191, the §192 hairline rule inherited per its §193). The audit (`docs/audits/2026-12-27-m0-mobile-audit-parity.md`) maps the flown desktop D1 contract (v1.51.1) onto the phone's token package role by role, both themes, with measured numbers: **the dark theme is the pre-D1 Bitwarden import** (the #65ABFF/#6BF178/#202733 family the desktop reworked in its D1 — the §5 parity matrix carries every pair and the M1 plan per role); **the phone has no between-item hairline token and its separators over-contrast** — dark #3D4756 on #202733 measures **1.60:1 / +209% relative** (the desktop's owner-rejected clutter read was 1.26:1/+59%), the dark well bound 1.29:1/+123%, the light rows 1.37:1/−28% vs the approved ~1.16:1 relationship; focus rings sit at alpha .25/.35 vs the desktop's measured .75 (D4); the light theme is 23/38 roles byte-identical. The four fixed invariants (D3 byte-exact clavis-data.json · D6 AES-256-GCM + OS-keystore-wrapped key · D7 manual import/export only, no INTERNET permission · D12 the redaction envelope) re-verified at their seams and frozen for the programme. Gates re-run green on the audited tree: typecheck ×4, vitest 798/798, ESLint, token lint, AA 34/34, check:version 0.43.0/49 — the M1 baseline. New tooling: `scripts/m0-hairline-audit.mjs` (read-only; prints the §192 trio for every separator seat + the desktop-vs-mobile dark-gap table). No captures (docs-only round; the existing 2026-12-25/26 sets are M1's before-state). No release — the lane is unstamped.

## 2026-12-26 (the same day) — §161 the empty-state upgrade: 2.75x enlargement + the two replacement artworks (the desktop's §181 twin)

The owner's ggg.png/hhh.png follow-up round, both apps, this lane the phone's. The build: every empty seat scales 2.75x (the directive's 2.5-3x mid-range) — the three tab empties (Recent the clock, Favorites the star, Trash the bin) and the searched no-results 96 → 264 px; the quick sheet's two constrained states 72 → 198 px; the firstRun welcome hero 160 → 440 px where the screen allows (a square hero cannot exceed the viewport, so the hero caps at width-32 — 358 px on a 390 pt screen, the honest physical ceiling, §161). The two replacement artworks wire in: the welcome hero rides the CORRECTED vault (the malformed lock/key rendering fixed); the two-keys art (the phone's future shared seat) rides the premium glass pass. The asset set switches to the 1024 px masters (empty-<name>-1024.png; the retired 384 renders delete) — the enlarged seats at 2-3x DPI ask 528-792 device px, past the 384 ceiling, §159's "future large seat" clause now fired. Theme STATE (useColorScheme) picks the variant, no treatments, decorative a11y, every seat's words/layout untouched — the §159 contract. The pack's third artwork (the right-panel no-selection hero) is DESKTOP-ONLY: the phone has no detail column and no "Nothing selected" state (the recorded boundary). Verified: 12 in-situ harness captures at the new sizes both themes at a 390x844 viewport (VLM-passed, docs/assets/2026-12-26-eu-m-*); the artwork's multi-hue gate is the desktop's §181 record (the same PNG bytes). Gates: typecheck x4, vitest 798/798, ESLint, token lint, AA 34/34, the D52 guard.

The flight (§162): the arming push's run died at Set up job — the conductor's bun step carried a one-byte `@2` transcription miss (the house spelling is `@v2`); the fix commit re-armed it and **run 51964168525 ALL GREEN** — the annotated tag v0.43.0, **Release 498546609** live with the notes + the app-release.apk asset (**38,190,657 bytes, sha256 addb1c31…**, byte-verified against GitHub's own digest on an independent re-download), releases/latest → v0.43.0. The desktop's twin (v1.50.0) flew the same day.

# Changelog — Clavis Mobile spec set


## 2026-12-26 — §160 the illustration commission FLOWN: v0.42.0/vc48/bn48 (the desktop's flown v1.49.0 twin)

The §159 round's own release session (the owner's everything-released order — both apps, nothing remaining). The flight per the D52/§129 ritual on the built tree: the five-place stamp 0.42.0/48 + build-all.sh's aapt guards SAYING 48/0.42.0 + the APK copy name Clavis-v0.42.0.apk; release-v0.42.0.yml armed (the v0.41.0 conductor verbatim, the lane story re-voiced; the v0.41.0 copy's push trigger RETIRED the same push — workflow_dispatch-only) + the paste-ready notes at docs/releases/v0.42.0-release-notes.md. The D52 guard green pre-push (0.42.0/48). The arming push (37162f3) AUTO-FIRED **run 51956465879 ALL GREEN first try** (created 13:46:34Z, completed 13:56:45Z): the ritual's six gates + the prebuild + the APK + the aapt/apksigner verification at versionCode 48/versionName 0.42.0, then the deploy — the annotated tag v0.42.0 (tag object e59b29ff) at the arming commit 37162f3; **Release 498470024** live with the notes + the app-release.apk asset (**33,593,357 bytes, sha256 bc661db151b8611d194fd16b930109b24762eb53371f0a576e41916c3b9b6d7c** — byte-verified against GitHub's own asset digest on an independent re-download); releases/latest → v0.42.0. The retired v0.41.0 copy stayed silent. The desktop's twin (v1.49.0) flew the same day — the commission now serves BOTH apps.
## 2026-12-26 — §159 the illustration commission lands: the empty states gain the artist's brand set (the desktop's §179 twin; the phone's FIRST empty-state art)

- **The seven states and their art** (the December 2026 brief's inventory): the first-run welcome gains the **vault hero** at 160 px (the 1024 px master — the one large/high-DPI seat); **Recent** the clock, **Favorites** the star, **Trash** the bin (96 px each); the library's searched no-results + the quick sheet's not-found the **magnifier**; the quick sheet's nothing-yet the **vault** at the sheet-constrained 72 px. The words, layout and spacing of every seat are untouched — the art sits above the hint text.
- **Theme-true, treatment-free**: useColorScheme() — the same theme source every dark: class rides — picks the light/ or dark/ variant; never a background sniff. resizeMode contain (RN's default cover overridden), transparent, no tint/filter/opacity; decorative a11y (hidden from screen readers, the hint line carries the words).
- **The recorded boundaries** (the brief's own): the Shared view keeps its check icon (IL-04 waits for the future shared-entries list); the tree's plain-empty is defensive (firstRun covers the empty vault); the folder art ships with no reachable phone seat.
- **The harness** grows three capture stages (`recentview|favoritesview|trashview`) — the REAL tab views over the fake model.
- **Verified**: 14 in-situ harness captures both themes at the rendered size (VLM-passed) + the theme-seam DOM checks; the multi-hue gate rode the pack as a whole (the desktop lane's 42-cell record). Gates: typecheck ×4, vitest 798/798, ESLint, token lint, AA 34/34.

# Changelog — Clavis Mobile spec set

## 2026-12-26 — §158 Round 15's phone mirrors FLOWN: v0.41.0/vc47/bn47 — the avatar-as-trigger, the delete rule (the folder undo ring), the tofu probe + the pickers' close (the desktop's flown v1.48.0 twin)

- **The avatar-as-trigger:** the editor's header carries the entry's own lg EntryTile — tapping the tile opens the icon/emoji picker (the ACTIVE side's level; the a11y pair unchanged); the §139 A10 switcher + its trigger row retire; the one-mark invariant moves into the picker levels' commits.
- **The un-bold check:** the phone's visibility disclosure already renders regular — N/A-checked, pinned.
- **The delete rule:** every toast carries a leading close ✕ (the shared Close word en+fa) at the 5 s undo window (was 8 s); the folder delete joins the undo ring — DeleteCategory returns an undoToken, the undo restores exactly (the folder, the re-parented children, the unfiled entries); TreeList's deleteFolder rides it; the purge seats stay close-only (the recorded boundary — the trash WAS the undo); the vault delete keeps its confirm.
- **The tofu probe + the picker close:** the dataset measured against the PUA baseline through RN's own text layout, per machine (the honest fallback filters nothing); the emptied tabs sweep; both pickers carry the trailing ✕.
- Suite 798/798 (+18 pins; 6 stale source pins re-aimed per the §138 discipline); the six gates green on the mirror tree + the exact stamped tree; the arming push 12823da AUTO-FIRED run 51936270260.

## 2026-12-26 — §156 UX Round 14's phone mirrors FLOWN: v0.40.0/vc46/bn46 — the copy family, the note pair, the chevron honesty (the desktop's flown v1.47.0 twin)

The §154/§155 build's own release session (the owner's working order — the build session stamped nothing). The flight per the D52/§129 ritual on the built tree: the five-place stamp 0.40.0/46 (root package.json, core APP_VERSION, app.config.ts version + versionCode/buildNumber) + build-all.sh's aapt guards SAYING 46/0.40.0 + the APK copy name Clavis-v0.40.0.apk; release-v0.40.0.yml armed (the v0.39.0 conductor verbatim) with the v0.39.0 copy's push trigger RETIRED the same push — critical this lane: the build session's ux14-driver pushes had re-fired the v0.39.0 workflow three times (the idempotence held, nothing moved; the retirement closes the hazard forward); the notes paste-ready (the UX Round 14 lane, the A6/A7/A8 N/A set honestly worded, the device checklist: the pale shadow on a real screen, the pencil beside the revealed value, the note chip on a noting item, the folder chevron honesty in the tree). The six gates green on the exact stamped tree BEFORE the push (typecheck ×4, vitest 780/780, ESLint, token lint, AA 34/34, check:version 0.40.0/46). The arming push (0d28f62) AUTO-FIRED the workflow first try: **run 51869818004 ALL GREEN** — the annotated tag v0.40.0 (tag object 3a4126de) at 0d28f62; **Release 497868821** live with the notes + the app-release.apk asset (30,782,145 bytes, sha256 59a3969db3e09bbb4ef73ff246402a9cbc66f340a08400a744344b35808e43bb, byte-verified against GitHub's own asset digest on an independent re-download); releases/latest → v0.40.0.

## 2026-12-25 — §154/§155 UX Round 14's phone mirrors BUILT (NO release — the release session's own): the eleven asks in the phone's shapes

The desktop's flown v1.47.0 (its DECISIONS §175–§176) mirrored per the phone's own audit (docs/audits/2026-12-25-ux-round-14.md) + spec (docs/specs/ux-round-14.md). **Built:** A1 the copy family's prominence — the `actionShadow`/`actionShadowDark` tokens (the desktop's `--shadow-action` verbatim: light .06/.08, dark .28/.35) parsed into RN's shadow shape by the new `ui/shadow.ts` (the token the single source), the three row-copy seats + the compact button stepping the glyph to the large form + riding the shadow, the 44dp boxes unchanged; A2 the detail header's identity tile (the lg well + the stronger line + the elevation; the bare-glyph cluster retires); A3 the value card's Edit pencil (revealed-state only, the reveal itself already the no-transformation shape); A4 the note pill's label (the glyph + the existing word — zero new strings); A5 the note chip on the detail's meta row; A10 the custom-fields bordered wrapper; A11 the chevron honesty (the tree's folder rows gate on the already-derived `expandable`; the sheet's `drillsHasContent` truth). **N/A pinned:** A6 (NewSheet has carried folder since §86), A7 (the long-press cards carry the phone's superset — Copy/Edit/Delete+pin), A8 (no editor-footer cluster to relocate; the heading already carries the copy affordance). A9's artist README mirrored (the shared commission list). Suite 780/780 (+28 pins in uxRound14.test.ts); gates green at every checkpoint (typecheck ×4, ESLint, token lint, AA 34/34, check:version 0.39.0/45); BEFORE/AFTER captures + the VLM review both themes (docs/assets/2026-12-25-ux14-*). Three checkpoints pushed: 48be207 (M1) · e0d1f96 (M2) · 72a1e6e (M3).

## 2026-12-25 — §153 the icon-library gap-fill round FLOWN: v0.39.0/vc45/bn45 — the brand pack 43→105, all 62 approved services, the priority-tier order with Gmail first

The desktop's 543392e twin, built per the owner's audit→gap-fill→prioritize directive. The pack: the flown 43 + 62 new services (the AU banks, government, telcos, utilities, loyalty, employment, property, super; the streamers incl. every AU free-to-air; the shopping/travel/productivity/media block), every new mark an OFFICIAL asset traced + VLM-verified in both themes — the CommSec lockup diamond, the Optus yes-app favicon, the PD Network-10 vector, the ING lion, the Kayo App Store icon, the gstatic-mirrored favicons, the archived-si canva. The order: the deterministic priority tiers (Gmail first, identity → social → AI → shopping → productivity → payments → streaming → AU free-to-air → banks → government → telcos → utilities → loyalty/post → employment → property/travel → super → gaming), pinned by the new priority-order test on both repos; the alias search extended with ten AU probes (netbank→CommBank, my gov→myGov, fly buys→Flybuys). The generator: the 105-entry CURATION + the 47-trace VENDORED_GAP table with per-entry provenance, window 60–110, budget 260KB (209.7KB). The pins: 105 unique slugs, the CI literal list, the byte-parity line count, the priority-order pin, the AU alias probes; suite 752/752; gates typecheck ×4, ESLint, token lint, AA 34/34, check:version 0.39.0/45. The sourcing round's traps (the Commons "ING" file is a Japanese CATV network; the Aware Super SVG is fair-use; the VLM's brand recall is noise vs the source-vs-trace sheet) and the pipeline's three potrace bugs (the y-flip transform, the PBM polarity, the fit padding + denoise) are recorded in DECISIONS §153 for the next curation lane.

## 2026-12-24 — §152 the phone's OWN brand icon pack round FLOWN: v0.38.0/vc44/bn44 — the desktop's 43 web-service marks, the brand: namespace, the Brands tab + the alias search (the lane also carries §145's plain Search placeholder)

The desktop's flown v1.45.0/§173 twin, built per docs/specs/brand-icon-pack.md: the 43-mark pack VERBATIM (packages/app/src/ui/brand-pack.ts, grafted by scripts/graft-brand-pack.mjs; #-less fills for the token lint), BrandGlyph (react-native-svg, the dark flip = the ink token through useColorScheme) with the brand branch FIRST at every seat — the rows (EntryTile), the editor's icon trigger (the live preview + the brand label; the Round-12 raw-slug text dead), the picker's cells (label a11y names), and the detail header (DetailShell, the desktop §173's own fourth seat) — the Brands tab LAST in the picker with the both-pack alias search (`chatgpt`→OpenAI, `google mail`→Gmail, `wp`→WordPress) committing `brand:<slug>` through the existing seam, catBrands en/fa. 16 node-pure pins (incl. the byte-parity pin against the desktop's table), suite 751/751. The VLM family review caught the round's real defect (the harness's dark captures rendered the flip's light ink — RNW's Appearance is a read-only matchMedia stub; harness/src/theme-media.ts patches the media query the device never needs) — the dark captures retaken with the truthful flip, the re-review passed. Gates on the stamped tree: typecheck ×4, vitest 751/751, ESLint, token lint, AA 34/34, check:version 0.38.0/44; the D52 stamp + release-v0.38.0.yml (the v0.37.0 trigger retired) + the notes carrying BOTH changes (the brand pack + §145's plain Search placeholder, 4e78e52).

## 2026-12-23 — §145 the round-close answers: the A10 phone mirror — the main search box goes plain Search/«جستجو» (the aria + the scoped siblings keep their words)

The owner's ten answers recorded (the audit trail): nine confirm the flown state; the one actionable — the phone's main search placeholder goes plain too. The mirror: `search.placeholder` "Search Clavis…" → "Search" / «جستجوی Clavis…» → «جستجو» (strings package en+fa + the app mirror), the aria label unchanged (the a11y name keeps "Search Clavis"/«جستجوی Clavis»), the QuickSheet + icon-picker siblings untouched (default #5's shape). Verified live in the harness (both locales). Gates: typecheck ×4, vitest 735/735, ESLint, token lint, AA 34/34. No version bump — rides the next lane (v0.38.0).


## 2026-12-23 — §144 the UX Round 6 phone half FLOWN: v0.37.0/vc43/bn43 — A5 the richHint sentence, A9 Value→Content, A6 the bordered buttons, A8 the 300-char cap (the N/A set recorded; the desktop's v1.37.0 twin)

The ten-ask round's applicable set (DECISIONS §144): the richHint sentence dies at both render seats (keys retired in four string files), every user-facing "Value" → "Content"/«محتوا», the filled labeled buttons join the outline family (the border-line hairline across 14 files), and the document detail caps at 300 plain-text chars + ellipsis (read-only; the Edit document affordance carries the whole document). A1/A2/A3/A7/A10 N/A recorded with reasons — no silent skips. The harness repaired for the round's captures (the deep-import aliases). Gates on the change tree: typecheck ×4, vitest 735/735 (the §139 A9 source-scan pin reworked per §138), ESLint, token lint, AA 34/34; the D52 stamp 0.37.0/43 + the six gates re-run green on the stamped tree; the arming push AUTO-FIRED release-v0.37.0 (run 51357806539).


Newest first. Entries from Sessions 1–3 were reconstructed in Session 4 after the second

## 2026-12-22 — session: §142 the eleven-asks round CLOSED — A9 Farsi numerals + A7 the vault remove repair + the real Delete vault, released as v0.36.0/vc42/bn42 (releases/latest → v0.36.0)

The round's close (DECISIONS §142; the lane reconciliation inside: the prompt's v0.35.0 lane was flown by the parallel §143 session mid-task, so both asks rode v0.36.0/vc42/bn42). **A9** (8d6f450): the fa-locale-only Settings toggle (default ON, the SecureStore item beside clavis.mobile.locale + its own pure mirror), `mapTypedDigits` at the content inputs (EditorSheet value/env/doc/field + DocumentEditorSheet draft — the A8 seats; pure-Latin secrets keep their digits, the rune rule), `shapeDigits` at the content renders (values/notes/fields/documents/snippets; the chrome stays Latin), and the matcher's Latin↔Farsi digit equivalence both directions (core `foldDigits` at ParseQuery/wordTier/tag-cat + searchMatch's per-rune fold) — the stored bytes never rewritten. +25 pins (elevenAsksM4b). **A7** (f395886): the wordless refusal reproduced FIRST in the new harness `?stage=vaults` (BEFORE captures), then fixed — the routed sentence renders inside the remove ConfirmDialog (writeRefusal's one table unchanged); `deleteVaultEntry` (active/last refusals, else the registry entry AND the vault's whole folder go, unrecoverable), the manage row's Delete affordance, the delete confirm's own permanence-naming copy en+fa; +7 pins. **The flight** (84fb0d2): the D52 five at 0.36.0/42 + build-all.sh's expected-pair guards + Clavis-v0.36.0.apk; release-v0.36.0.yml armed, the v0.35.0 copy's trigger retired the same push; the notes paste-ready with the honest parallel-lane record. Gates on the stamped tree: typecheck ×4, vitest **735/735** (703 + 32 new), ESLint, token lint, AA 34/34, check:version 0.36.0/42. Run 51071002350 ALL GREEN first try → Release 492917678 live; the APK 30,568,381 bytes, sha256 afe64246…f77604 — byte-verified against GitHub's server digest on an independent re-download; releases/latest → v0.36.0. The eleven asks are all shipped across v0.34.0/v0.35.0/v0.36.0.

## 2026-12-22 — session: §143 the v0.35.0/vc41/bn41 release flight — the green mirror reaches the phone (releases/latest → v0.35.0; the desktop twin's v1.36.0 the same window)

The flight (DECISIONS §143 is the record): the D52 five-place stamp at 0.35.0/41 (root package.json, core version.ts, app.config.ts version + versionCode 41/buildNumber 41) + build-all.sh's aapt guards (the messages now SAY the expected pair 41/0.35.0) + the APK copy name Clavis-v0.35.0.apk; release-v0.35.0.yml armed (its own path the trigger), the v0.34.0 copy's push trigger RETIRED the same push; the notes paste-ready at docs/releases/v0.35.0-release-notes.md. Gates on the stamped tree before the push: typecheck ×4 clean, vitest 703/703, ESLint, token lint, AA 34/34, check:version v0.35.0/41. The arming push AUTO-FIRED the workflow first try — run 51066831198 ALL GREEN (the six gates + the production prebuild + the §40 memory guards + the APK + the aapt/apksigner verification at versionCode 41/versionName 0.35.0 + the deploy: the annotated tag v0.35.0 at 1a5d718, Release 492882992 live with the notes + the app-release.apk asset, releases/latest → v0.35.0). The APK: 30,561,417 bytes, sha256 45b429a589a362e8dec7e564c020039c403968ffafc93566206d6180a4ff20dc — byte-verified against GitHub's own asset digest on an independent re-download. The honest re-declaration, amended mid-window: A9 (the numeral preference) + A7 (the vault-remove repair) were slated for this lane and were UNBUILT when the flight was cut — this release ships the colour mirror alone, at the owner's release ask (the notes + the tag message both say so). While the workflow flew, the parallel session landed A9 on main (8d6f450, suite 728/728) — AFTER the release's tree was cut at 1a5d718, so it rides the next lane (v0.36.0/vc42/bn42) with the still-unbuilt A7. The desktop twin's v1.36.0 flew the same window (its DECISIONS §162).

## 2026-12-22 — session: §141 the green rebrand mirror — the phone follows the desktop's #00873C/#00732F (colours only; no release; 703/703, AA 34/34)

The owner's colour ask, phone half (DECISIONS §141; the captures ride docs/assets/2026-12-22-greenrebrand-*): `palette.green600` #0C8018 → **#00873C**, `palette.green700` #08510F → **#00732F**, `light.colorSuccessText` → **#00732F** (the "Copied" ✓ family — #00873C is slightly too light on the grey canvas: 4.27:1 on #F3F6F9, below AA; #00732F measures 6.01:1 on the phone's white panels), `light.switchOn` → **#00873C** (the desktop's light --color-switch-on). **The dark theme is untouched** (#6BF178 family — the owner's explicit boundary; the m3Mirrors pins now say so). **Colours only:** zero layout/touch-target changes. The harness's inlined tailwind mirror regenerated (`success` → #00732F); m3Mirrors re-pinned + grown (the green-family/success-text mirror pins; the AA-34 count, the variant wiring and the knob pairs stand). The sweep: no hard-coded greens outside tokens.ts (the android/ tree is prebuild-generated; app.config.ts carries no green) — the history files keep their records. Gates: typecheck ×4, vitest **703/703**, ESLint, token lint, AA **34/34**, check:version 0.34.0/40. Live-harness verified at 390×844: the copied ✓ probes rgb(0,115,47) light (was rgb(12,128,24)) / rgb(107,241,120) dark (unchanged); the Switch ceiling stands (the toggle greens ride the device checklist). No release — the change rides the v0.35.0/vc41/bn41 lane with A9/A7. The desktop twin is its repo's DECISIONS §161, landed the same window.


## 2026-12-22 — session: §137 the clean-slate + keep-my-edit round BUILT + v0.33.0 FLOWN (the round's build session, M1–M4)

The owner's five phone-side asks built in one window, closing in **v0.33.0/versionCode 39/buildNumber 39** (the phone's own track beside the desktop's v1.34.0, which closed the same day). **M1 (f605dd5) the clean slate:** `StarterVault` seeds ZERO categories (the owner's ask 16 — "user must begin with a clean slate for a new vault"), every write site rides unchanged (the first New, the corrupt-recovery fresh start, ResetAllData — every create path opens empty); §22's desktop parity is superseded FOR new-vault content (the divergence recorded both sides in DECISIONS §137); the pins move with the truth (TestStarterVault wants zero, the corrupt/reset/settingsReset pins re-pinned empty, TestIsSecretDefaultPerCategory creates its own categories — the per-name secret-default behavior pin intact), and the NEW sessionCreate suite pins the create paths one level above the core (the REAL session wiring — registry → key → sealed port → New — against faithful RN mocks; both the Welcome first-vault and the switcher's createAdditionalVault asserted EMPTY; the sealed-envelope-bytes pin). Suite 586/586. **M2 (a828ef1) the keep-my-edit (ask 17):** the mask WITHOUT dropping — the AppState listener rewrites onto the pure decision table (`core/appStateModel.ts`: background NEVER drops — mask + capture + grace armed; active-within-grace LIFTS the mask, memory wins; graceExpired after 5 MINUTES is the deliberate re-lock — D18 kept as a bound, the snapshot clears with it) and the root render follows the pure `rootRender` — THE IDENTITY RULE: a masked phase with a LIVE session renders the shell with the mask painted OVER it (`MaskOverlay`), the editor target, the open sheet, the draft and the tab all staying mounted (the pre-§137 swap line is gone; a remount is a failure, not a pass). The process-death safety net: on background the editor state persists to expo-secure-store (`core/uiState.ts` — the serialized target, the full EditorDraft shape, the active tab, the vaultId gate) through live reporters registered by the mounted shell/sheet; on the next cold boot the snapshot loads BEFORE the first boot and the first adopt hands it off ONE-SHOT (same-vault only, spent transiently so a later vault-switch remount never re-seeds); the sheet's states seed from the restored draft with the dirty-close guard comparing against the row-derived initial exactly as if the sheet had just opened; cleared on save/discard/close and on every return-to-foreground. The NEW AppState suite (28 pins): the machine's full table, rootRender's identity answers, the capture→load→clear round-trips, the resolve/restore arms (the fresh-model row re-resolution, the vanished-row refusal, the literal create targets), the cold-start same-vault walk, and the §114-discipline wiring scans. The superseded editorGuard source pins reworked in place; the perf mask-line pin's comment updated honestly. Suite 614/614. **M3 (4b38e35) the three mirrors:** (12/U45) the switch family's OWN tokens — `switchOn` #0C8018 light / #6BF178 dark, `switchSecret` #DB5A6C one value both themes, `switchKnob` #FFFFFF / #121A27 — the desktop's UX Round 4 S4 hexes copied VERBATIM (one language across both clients); TokenSwitch grows `variant` (the editor's SECRET toggle rides the light red; the pinned toggle + every Settings switch speak the conventional green; the off-state stays controlTrack; the harsh brand-blue on-track dies); the AA gate grows the four knob-vs-on-track NON-TEXT pairs (30 → 34, WCAG 1.4.11 3:1, never weakened). (13/U46) the core's `copyText` verb (the desktop twin's shape — the caller's text + secret verdict through the SAME clipboard seam, the empty refusal in the core's own voice, read-only, NO useCount bump) + the node-pure `runCopyText` app half; the detail card's every field row and the editor's every field row gain their own `CompactCopyButton` (the ✓ beat); the SECRET path copies WITHOUT the reveal (the getValue fetch never renders — the value never entered the DOM in the live harness walk; the item's isSecret carries the verdict; the secret-note toast announces the privacy-positive path). (15/U48) the DetailShell header's `nameAction` — the item's NAME beside the title, never secret-class. The strings: `copyFieldValueAria`/`copiedFieldValueAria` + `copyNameAria`/`copiedNameAria` en+fa, the desktop's wording VERBATIM; the fa-seam walk green. +20 pins (copytext.test.ts — the desktop twin's five arms including the privacy PARITY with the entry copy; m3Mirrors.test.ts — the token hexes, the AA 34 count, the variant wiring, runCopyText's four arms, the wiring scans, the strings). Suite 634/634. **M4 the flight:** the v0.33.0/vc39/bn39 stamp in the D52 five + build-all.sh's guards + the APK copy name; release-v0.33.0.yml ARMED (the §129 conductor; the v0.32.0 copy's push trigger retired the same push); the notes paste-ready (the what's-new led by the two behavior changes; the device checklist carries the clean-slate check, the app-switch/restore check, the OS-switcher-mask check, the toggle colors, and the no-reveal field copy). The six gates green on the exact stamped tree: typecheck ×4, vitest 634/634, ESLint, token lint, AA 34/34, check:version 0.33.0/39. **THE FLIGHT: the arming push (6463977) AUTO-FIRED; attempt 1 hit a transient runner-side foojay-resolver network failure; attempt 2's APK built CORRECTLY (badging 0.33.0/vc39) but the versionName guard's GREP was mis-stamped ('0.32.0' left behind — the §130 facts-drift class biting the stamper itself; DECISIONS §138's post-mortem; the failed flight wrote its own STATUS.md, 99767a1); the FIX push (abc068a, a scripts/** change re-arming the conductor) flew run 50929781519 ALL GREEN → v0.33.0 RELEASED — Release 492038416 live, the APK re-downloaded and byte-verified (30549321 bytes, sha256 26a47a0db7b0f5256c82665895b5296a2a08f74e8624160a16fd681705952f01 — GitHub's own asset digest matches), releases/latest → v0.33.0, the annotated tag riding the fix commit.** The round's decisions are DECISIONS §137 + §138.

## 2026-12-21 — session: §137 the clean-slate + keep-my-edit round OPENS (the audit + the spec; no code, by design)

The planning session for the owner's 2026-12-21 five phone-side asks. The audit (`docs/audits/2026-12-21-clean-slate-keep-state.md`) locates every seam on the v0.32.0 tree: the StarterVault seeding (`model.ts:346-371` — three categories written by `store.ts:559`/`:676`/`:2604` on every create path) the owner calls "dead wrong"; the app-switch loss mechanism (`App.tsx:373-400` — background → `dropSession` + mask unmounts the whole TabShell, the editor target and the memory-only draft dying with it — D18's deliberate design); the TokenSwitch's brand-blue on-track; the custom-fields card without per-field copy (and the runCopy/QuickSheet pattern to reuse); and the bare detail header. The spec (`docs/specs/clean-slate-and-keep-state.md`): **M1** the clean slate (zero categories on every path; the §22 desktop-parity pin superseded by the owner's instruction, the divergence recorded both sides) → **M2** the keep-my-edit (mask-without-dropping, the 5-minute background grace bound keeping D18 as a bound, the draft + target + tab persisted to expo-secure-store and restored on cold start after unlock — cleared on save/discard) → **M3** the three mirrors (the desktop's new green/light-red toggle tokens shared verbatim; the per-field copy on the detail card + the editor rows, copying WITHOUT reveal for secrets; the heading copy button) → **M4** the **v0.33.0/vc39/bn39** flight per the standing ritual (release-v0.33.0.yml armed, the v0.32.0 copy's trigger retired the same push). The round's defaults are DECISIONS §137. The desktop's own UX Round 4 (U34–U48, its v1.34.0) opened the same window in its repo. No code this session (the round-opening convention).

## 2026-12-20 — session: §135 the iconName catch-up round BUILT + v0.32.0 armed (the rebuild after the recycle — the round's flight session)
The round's build session began, the sandbox recycled, and the built tree — three local commits (M1's remaining files, M2, M3) that never pushed — died with it; only M1's first landing (e9fe66b docs / 9694a8e the dispatch twin / b09ea72 model+normalize) survived on remote. **This session REBUILT the whole remaining round from the spec + audit on a fresh clone (the §129 precedent), then flew it.** M1-remaining: the store verbs (every input/patch shape, the five create sites, both patches — "" clears, the key drops; Duplicate by struct copy), the service envelope (UIItem/UIGroup omitempty at the icon position, the wire-key order the dispatch twin pins) and all eight dispatch seams; the suite green again at 571/571 (the transient the twin's early landing left, healed). M2: the generated pack (`tools/generate-icon-pack.mjs` — the desktop twin validated against THIS repo's import truth; **the find: lucide-react-native 0.525.0 renamed the desktop's `Home`/`IceCream` files to `house.js`/`ice-cream-cone.js` — a FILE_RENAMES map follows the installed file while the stored name stays the desktop's own, curation parity intact**; `Map as MapIcon` collision-aliased; 142 names, ten categories, the exact desktop sizes), EntryTile's chain (iconName → emoji → type glyph, `resolveIconGlyph` through the ONE cssInterop bridge — `withClasses` now exported from icons.tsx, its first consumer), every row consumer (EntryRow, member rows, ActionCard, QuickSheet, TrashView + the four action-card call sites), the in-sheet `IconPickerLevel` (the EmojiPickerLevel chrome + the desktop's search box, the seeded en+fa `iconPicker` block), the editor's second trigger + draft riding every save path, and 12 app pins (the pack invariants, the gate, the chain's source-scanned order, the consumers' wiring, the picker's rules, the draft/save seams, the seeded strings). M3: **v0.32.0/vc38/bn38** in the D52 five + build-all.sh's guards and the APK copy name, release-v0.32.0.yml armed (the v0.31.1 copy's push trigger retired per the §129 convention), the notes paste-ready at docs/releases/v0.32.0-release-notes.md. **The six gates green on the stamped tree: typecheck ×4, vitest 583/583 (558 baseline + the round's 25 new pins — the original build's 590 died with its sandbox; this rebuild's count is what the gates verified), ESLint, token lint, AA 30/30, check:version 0.32.0/38.** The queued model.ts comment-line repair rode M1 (b09ea72's push had dropped the backticks from the header's `` `"key":null` `` line — restored to the original bytes). **The §135 FLIGHT (2026-12-20, the arming push itself): FLOWN — v0.32.0 RELEASED.** The arming push (ecd563f) AUTO-FIRED release-v0.32.0 exactly as designed (run 50632090060, event: push, head ecd563f — the M1-remaining/M2/M3 commits riding one push, the M3 arming files LAST in the paths filter) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.32.0/vc38, the badging-derived facts pair) → create-release GREEN → **Release 490063902 live** (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.32.0), the APK (app-release.apk, asset 910883134) re-downloaded and byte-verified — **30538085 bytes, sha256 24b9eb6677102001c001c55dc217006096a5db11e17c9c31604f3fd6d98bbb5e** (GitHub's own asset digest matches the re-download) — releases/latest → v0.32.0, the annotated tag v0.32.0 riding create-release.py's own flight; the retired v0.31.1 copy stayed silent (its trigger retired this same push). The desktop's "iconName mobile limitation" known-issue line retires in its own next touch. The round's decisions are DECISIONS §136.

## 2026-12-20 — session: §135 the iconName catch-up round OPENS (the audit + the spec; no code, by design)
The owner's choice B opens the phone's own round for the desktop's v1.32.0 icon pack — the additive `iconName` field this phone currently strips on re-save (the audit's headline finding: `NormalizeVault` rebuilds Items/Groups field-by-field, so a desktop-authored vault loaded AND re-saved by v0.31.1 silently loses every `iconName` — the §116.2 lockstep warning state, live), renders nothing from, and cannot pick. The audit (`docs/audits/2026-12-20-iconname-catchup.md`) locates every seam with file:line — the core's model/normalize/store verbs/service envelope + dispatch, the app's EntryTile + every row consumer + the editor's §88 affordance, the strings seam, the D52/§129 release ritual — against the desktop's re-verified v1.32.0 contract (model.go's `IconName` position, the 142-name ten-category pack, the EntryTile order **iconName → emoji → type glyph**, the 19-key en+fa iconPicker block). The spec (`docs/specs/iconname-catchup.md`) flies the round as **v0.32.0/versionCode 38/buildNumber 38**: M1 the core field (byte-compatible key position, every write verb, the envelope, the round-trip pins) → M2 the render (the generated deep-import pack, the EntryTile chain, every row) + the in-sheet picker + the strings seeded from the desktop's own translations → M3 the arming-push release flight per the standing ritual. The round's defaults are DECISIONS §135. One hygiene finding reported to the owner: `keys/release.jks` + `keys/keystore.properties` are git-tracked in the now-public repo while README's §73 line still says "private repo" — owner-side fix, nothing read or moved. **No code this session (the round-opening convention); the build session starts from the prompt at the end of this session's report.**

## 2026-12-19 — session: §134 S10 the program's final sweep (the unused-key retirement + the 0.31.1/vc37 stamp)
Session 10 of 10 — the UI/UX refinement program's closing half on the phone: the standing cleanup list executed. `customFieldsHint`/`customFieldsEmpty` (the two verbose custom-fields strings S9 orphaned when the empty state compacted to `customFieldsNone`) REMOVED from the app seam (strings.ts + strings-fa.ts, en+fa; zero remaining references; the fa-seam completeness walk green — nothing user-visible changes, the screens are byte-identical to v0.31.0). The vendored desktop-dictionary snapshot (fa-vendored.ts, script-generated, byte-verified at v1.22.0) carries the same keys in its unimported `editorFields` section — left as generated (the vendor is never hand-edited; its next regeneration inherits the desktop's post-sweep state). The full ritual per the §133 precedent: **v0.31.1/vc37/bn37 in the D52 five + build-all.sh's guards and APK name**, release-v0.31.1.yml armed (the v0.31.0 copy's push trigger retired per the §129 convention), the notes paste-ready at docs/releases/v0.31.1-release-notes.md; the six gates green on the stamped tree (typecheck ×4, vitest 558/558, ESLint, token lint, AA 30/30, check:version 0.31.1/37). The lockstep pair with the desktop's v1.31.0 (its own five-key sweep + the `--text-faint` token + the final acceptance) closes the program.
**The §134 FLIGHT (2026-12-19, the arming push itself): FLOWN — v0.31.1 RELEASED (Release 488273716, run 50352576629, the APK 30,452,733 bytes sha256 66b06f8d…a2dc byte-verified against GitHub's own digest, releases/latest → v0.31.1, the retired v0.31.0 copy silent). The program's lockstep pair is CLOSED: the desktop's v1.31.0 + v0.31.1 (closing the v0.31.0 stair-step).**

## 2026-12-19 — session: §133 S9 the UI/UX refinement round's mobile half (the mirrored §134 search repair + the conservative editor polish + the 0.31.0/vc36 stamp)
Session 9 of 10 in the desktop's UI/UX refinement program (the desktop repo's `Clavis-UIUX-Refinement` package), executed here per its MASTER-SPEC "Android — conservative polish only": the phone's visual identity, navigation, layouts and gestures preserved; the Android verified against its OWN pre-change baseline (never the desktop's concept board). **The code, three commits:** (1) M1 the dev capture harness — react-native-web at 390×844 rendering the REAL app components against a FAKE-only vault through the REAL core Store+Service — with 12 baseline captures pinning the pre-change state in both themes; (2) M2 the mirrored search-semantics repair — the desktop S2 §134 guards ported symmetrically into `packages/core/src/search/search.ts` (the short-word guard, the coverage floor, the content token rule; the wordTier re-aim) + 9 new parity pins + 4 pre-S9 pins re-aimed — suite **558/558** (was 549), the graf scatter closed live (4 rows → 1 row); (3) M3 the conservative editor polish — the copy audit found NO genuinely identical duplicate pair anywhere (every surface already carries exactly ONE prominent copy — nothing removed, the audit-first discipline), the Masked/Partial/Full three-way visibility now rides behind a compact disclosure naming the current mode ("Value visibility in the app · Masked", min-h-11 the 44dp floor, three radios never a toggle, zero new strings), and the custom-fields section's verbose hint line retires for ONE muted "No custom fields" line (`customFieldsNone` en+fa, the session's only new string — the old keys stay for the sweep). **The stamp: v0.31.0/vc36/bn36 in the D52 five places + build-all.sh's guards and APK name**, release-v0.31.0.yml armed (the v0.30.3 copy's push trigger retired per the §129 convention), the notes paste-ready at docs/releases/v0.31.0-release-notes.md. The lockstep pair with the desktop's v1.31.0 flies in S10 (the desktop's final-acceptance session). **The §133 FLIGHT (2026-12-18, the arming push itself): FLOWN — v0.31.0 RELEASED.** The arming push (fa6ddb8) AUTO-FIRED release-v0.31.0 exactly as designed (run 50344656068, event: push, head fa6ddb8 — the plain `branches: main` spelling carrying the §131 precedent) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.31.0/vc36 with the badging-derived facts pair) → create-release GREEN → **Release 488221576 live** (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.31.0), the APK (app-release.apk) re-downloaded and byte-verified — **30,452,929 bytes, sha256 1afef580a2ae1004ed10ec091c22e5b79dc0500d2810badfbbf31319d8dce031** (GitHub's own asset digest matches the re-download; the ZIP magic verified) — releases/latest → v0.31.0, the descriptive title ("Clavis Mobile v0.31.0 — The search-and-polish round") carried by the deploy step's own arg, the annotated tag v0.31.0 riding create-release.py's own flight. The retired v0.30.3 copy stayed silent (its last run remains 2026-12-16's 49866047298 — the push evaluated its trigger-less revision).

## 2026-12-16 — session: §132 the persistence round's mobile half (verify-only + the 0.30.3/vc35 stamp — the lockstep pair with the desktop's v1.30.3)
The desktop's persistence round — the tray ghost that survived §131 (the watch window was message-only, and message-only windows never receive Windows' broadcasts — deaf in production; its test had delivered the message by hand) plus the upgrade trap (a second launch from a different build exits before the autostart sync ever runs, so the Run key kept booting the old exe no matter how many times the owner ran a new download) — changes nothing on the phone (no tray, no Run key); this half is the verify-only stamp: **v0.30.3/vc35/bn35 in the D52 five places + build-all.sh's guards and APK name**, the workflow copy release-v0.30.3.yml (the v0.30.2 copy's push trigger retired per the §129 convention), and the badging-derived facts pair intact. **The §132 FLIGHT (2026-12-16, the arming push itself): FLOWN — v0.30.3 RELEASED, the W9 lockstep pair CLOSED with the desktop's v1.30.3.** The arming push (5ac4cc6) AUTO-FIRED the workflow exactly as designed (run 49866047298, event: push — the §131 honest trigger spelling carried forward) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.30.3/vc35 with the badging-derived facts pair) → create-release GREEN → **Release 485247294 live** (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.30.3), the APK (app-release.apk) re-downloaded and byte-verified — **30,451,273 bytes, sha256 3b339a0ea47bd2f61c618dd12fa128a9d37571b9bf77df0669a682b2e11e272f** — releases/latest → v0.30.3, the descriptive title ("Clavis Mobile v0.30.3 — The persistence-round twin") carried by the deploy step's own arg. The retired v0.30.2 copy stayed silent (the push evaluated its trigger-less revision); the desktop half is its repo's §132 record (v1.30.3, Release 485227728).
## 2026-12-16 — session: §131 the boot round's mobile half (verify-only + the 0.30.2/vc34 stamp — the lockstep pair with the desktop's v1.30.2)

The desktop's boot round — the autostart tray ghost on its portable (an icon orphaned by the Windows logon race between the app's tray registration and Explorer's taskbar creation; the desktop's fix is a no-debounce TaskbarCreated watch + a serialized destroy-and-rewire tray rebuild + one self-check 30 s into a quiet boot) — changes nothing on the phone (no tray); this half is the verify-only stamp: **v0.30.2/vc34/bn34 in the D52 five places + build-all.sh's guards and APK name**, the workflow copy release-v0.30.2.yml with the honest trigger comment (the §130 "stray-bracket filter" was the shell display layer eating the list spelling — the bytes were always right; documented, and the v0.30.1 copy's push trigger retired per the §129 convention), and the badging-derived facts pair from §130 intact. **The §131 FLIGHT (2026-12-16, the arming push itself): FLOWN — v0.30.2 RELEASED, the W8 lockstep pair CLOSED with the desktop's v1.30.2.** The arming push (27a8970) AUTO-FIRED the workflow exactly as designed (run 49797840115, event: push — the trigger was always correct; the §130 no-fire was the display layer's ghost, not the file's bytes) — the ritual GREEN (the six gates, the production prebuild, the APK at 0.30.2/vc34 with the badging-derived facts pair) → create-release GREEN → **Release 484787761 live** (https://github.com/assadigit/Clavis-mobile/releases/tag/v0.30.2), the APK (app-release.apk) re-downloaded and byte-verified three ways — **30,451,257 bytes, sha256 0827a96a9911acf30f574b0cdb2903cef25f271e5820af2ac630ae8f5c8f95e8** — releases/latest → v0.30.2, the descriptive title ("Clavis Mobile v0.30.2 — The boot-round twin") carried by the deploy step's own arg. The retired v0.30.1 copy stayed silent (the push evaluated its trigger-less revision); the desktop half is its repo's §131 record (v1.30.2, Release 484767280).
## 2026-12-16 — session: §130 the owner's two-bug round's mobile half (verify-only + the 0.30.1/vc33 stamp — the lockstep pair with the desktop's v1.30.1)

The desktop's two-bug round — the dead New menu (a React 19 real-webview event-ordering defect: the Menu component's portaled panel closed itself from `onClickCapture`, the flush unmounting the panel before the item's own onClick dispatched — every menu in the app was dead in the browser while jsdom stayed green) and the create form's missing full-screen + rich-text affordances (the Full-editor launch ungated from edit mode, flipping the SAME ItemEditor instance so the draft rides the flip; the NOTE now the RichTextEditor) — is entirely desktop-side; the phone verified clean, no change was needed. The stamp: **0.30.1/vc33/bn33** in the D52 five + build-all.sh's guards + the APK copy name. The round's one code-side change on this repo: **the facts-drift fix** — build-all.sh's apk-facts file now DERIVES its versionName/versionCode pair from the aapt badging line (the §129 stamp missed the pair: the shipped v0.30.0 facts said versionCode 31 against a correctly-built vc32 APK); the guards stay the refusal gate, the extracts only carry what the APK itself says. The recorded follow-up: the phone renders a formatted note as the raw stored string until its own rich-notes round (the desktop's plain-stays-plain rule keeps unformatted notes byte-exact plain on both platforms). release-v0.30.1.yml armed (the v0.30.0 copy's push trigger retired per the convention); the notes paste-ready at docs/releases/v0.30.1-release-notes.md. **The flight, FLOWN the same window: the arming pushes stayed silent (the stray-bracket branch filter failed open for §129's pushes but not this round's — the reliability fix rides the graft, the plain main spelling); the Run-button dispatch flew it (run 49711391049 ALL GREEN) — Release 484233642 live, the APK 30,451,265 bytes sha256 de37a04c…8713 three-way verified, releases/latest → v0.30.1. The W7 lockstep pair CLOSED with the desktop's v1.30.1 (Release 484224418, both desktop artifacts byte-verified).**

## 2026-12-15 — session: §129 the PC polish round's mobile half (verify-only + the 0.30.0/vc32 stamp — the lockstep pair with the desktop's v1.30.0)


The desktop's five-finding PC polish audit, verified clean on the phone (the QuickSheet's in-sheet secret-note toast is the very pattern the desktop popup now mirrors; no mobile change was needed) + the 0.30.0/vc32/bn32 stamp in the D52 five, build-all.sh's guards + the APK copy name, release-v0.30.0.yml armed, the v0.29.0 copy's push trigger retired. Gates on the stamped tree: typecheck ×4, vitest 549/549, ESLint, token lint, AA 30/30, check:version 0.30.0/32. **The flight (2026-12-16, the third token's window): v0.30.0 RELEASED in three attempts** — run 49695679975 red on a transient Gradle Plugin Portal miss (foojay-resolver unresolvable; the same tree flew v0.29.0 green the day before), the re-fly 49697647974 red on the stamp's one missed guard (build-all.sh's aapt pin still said versionCode='31' against the correctly-built vc32 APK — fixed 85b400d, the scripts/** push re-arming the flight), then run 49699635209 ALL GREEN: the annotated tag v0.30.0 at 85b400d, **Release 484168616 live**, the APK 30,451,265 bytes sha256 1542b5be…c5f2 byte-verified three ways (build facts → GitHub's own digest → an independent API download), releases/latest → v0.30.0. **The W6 lockstep pair CLOSED: v0.30.0 + the desktop's v1.30.0.**

## Build Session 50 — 2026-12-15 — §128 W5 the parity round: the stair-step's first step (v0.29.0/vc31 + the desktop's v1.29.0 — the §127 package in full, both halves, all surfaces, the REPLAY of the lost flight)

The §127 verdict's whole package, landed in one round: **the twelve unwired verbs get their screens, rich-text editing goes both-platform, and the desktop renders the phone's icons.** The mobile (five commits on w5-replay, all pushed live): the shared scan/merge home (SharedView's twin), folder rename/delete, the group/entry Markdown/TXT/JSON export rows (the read-only `exportEntry` verb — no clipboard, no MarkUsed), the env-paste/doc-paste group creates, the SharedEditSheet/SharedDeleteSheet (Update everywhere / Only for this group; Delete everywhere / Remove from this group only — the split patch keeps isSecret/shared/pinned only, absent = keep, **G3: the shared original's value is never rewritten**, pinned by parityW5.test.ts), Duplicate ("name (copy)"), open-in-browser (http/https-gated), the recovery banner's X, the FilesImportSheet (SAF multi-pick → the conflict dialog → reuse-or-keep-both, per-file override), and the RichDocEditor (a real composer — B/I/U/S, lists, align, clear — saving through the same sanitizer as the desktop, byte-compatible; plain docs keep today's editor; rich→plain asks before stripping). **parityW5.test.ts: 11 cases, suite 538 → 549**; the export-entry flake fixed (the exportedAt clock frozen in the byte-exact test, 6/6 green). Stamps 0.29.0/vc31/bn31 in the D52 five places; **release-v0.29.0.yml armed** (the §125 conductor; v0.28.0's push trigger retired — workflow_dispatch-only). The desktop (D-A's core twins + D-B this round): EntryTile grows `icon?`, **the 12 row sites render the picked emoji**, both editors pick it (the existing EmojiPanel + None; the draft rides every create/update/split save path), the iconNone/icon/iconChangeHint sentences (en+fa, the mobile's verbatim), **the v1.17.0 "renders nothing from it" line RESCINDED** (model.go + types.ts; byte-compat untouched), 1.29.0 in the five desktop places, +10 tests (314 → 324), its DECISIONS §72 + ledgers. Gates both repos all green (mobile: typecheck ×4, vitest 549/549, ESLint, tokens, AA 30/30, D52 ×5; desktop: build, 324/324, tokens, AA, lint:strings, gofmt, go test). **The lockstep tags v0.29.0 + v1.29.0 — the stair-step's first step FLOWN; the owner names the final shape. The desktop's clipboard auto-clear — post-flight correction — never stayed: the engine rode its tagged v1.29.0 commit (autoclear*.go + 9 tests in 464efde, armed on every copy; both repos' ledgers corrected this window). No §127 gap remains on either side.** The §123 count stays TWELVE (the arming push attempts the release; the billing wall stands owner-side). **The lift's window (2026-12-15, later): the owner made the repo public — the wall crossed, the §123 count frozen at FOURTEEN (the arming push 49467574778 + the dispatch re-fly 49549971386 the last billed deaths) — and the runner flew the release in three free attempts: the `oven/setup-bun` lineage defect (never existed; fixed ×8, 0a9456b), the tag's missing committer identity (fixed, 3fec152), then run 49558372213 ALL GREEN — Release 483338889 live, the APK 30,451,269 bytes sha256 f211cdf8…92e42 byte-verified three ways, releases/latest → v0.29.0. v0.29.0 RELEASED; the W5 lockstep pair CLOSED.** The PAT crossed again (the lift's fresh token); rotation remains the standing fix.

## Build Session 49 — 2026-12-14 — §127 the 1:1 parity check: the version-unification condition AUDITED (NOT YET 1:1 — the verdict recorded; the unification + the W5 package PROPOSED, nothing flown)

The owner's mandate: if the two apps are 1:1 in features and settings, unify their version numbers (each new version built for both platforms) — but **only if mobile really has all the desktop's features**. The check, audit-only: both trees inventoried live (the desktop re-cloned read-only at 7a46ba23dd, tag v1.28.0; the mobile at 7c9bd192), every gap re-verified by direct grep before it entered the record. **The verdict: NOT YET 1:1.** The engines are near-twins — both dispatch registries enumerate **43 verbs**, differing by exactly one each way (desktop `contentMatches` vs mobile `applyTreeOrder` — same features, different seams; the "40-action" citation undercounts, `backupNow` is the 43rd) — but the mobile UI wires only 30 of 43: **twelve desktop features ship engine-side on mobile with no screen** (the shared scan/merge home, folder rename/delete, .md/.txt multi-file import, duplicate, split-for-group, the env-paste/doc-paste group creates, copy-all-as-markdown, openUrl, the recovery banner's dismiss, per-entry/group file export), and **rich-text documents are desktop-only to edit** (mobile edits plain docs byte-exact, shows the honest "Edit it in Clavis on your computer"). The desktop owes two back: **it renders no icons** (an emoji picked on the phone is invisible there) and **has no clipboard auto-clear** (mobile clears in 60 s natively). The unification design, PROPOSED: **the stair-step** — one round = one shared trailing number, mobile 0.29.0/vc31 → 0.30.0 → 0.31.0 beside desktop 1.29.0 → 1.30.0 → 1.31.0, meeting at the round where the gap list closes (the owner names the final shape); D52's five places + the desktop's winres stamps; versionCode continues independently, monotonic. The recommended W5 package: the shared scan/merge home + folder rename/delete + duplicate/split/copy-markdown/openUrl/dismiss wiring → **0.29.0/vc31 + 1.29.0** — the stair-step's first step. Zero pushes burned by the audit itself (docs-only: DECISIONS §127 + docs/06-VERSION-UNIFICATION-AUDIT.md + this entry + the HANDOFF pointer — zero signatures; the §123 count stays TWELVE). The PAT's eleventh crossing recorded; rotation remains the standing fix.

## Build Session 48 — 2026-12-14 — §126 W4 the backups round: v0.28.0 RELEASED (the code 91d72cb + the ledgers + the from-zero box-local flight + the release this entry — **the §71/§126 lockstep round CLOSES in full**)

The owner's fourth report answered: Settings → Backups gains a **"Back up now"** row (one tap writes a manual backup through the same store path — `clavis-data-YYYYMMDD-HHMMSS-manual.json`, the same-second 1s collision bump, no vault write, the fresh list rides the response — with the "Backup made." toast; read-only vaults refuse); **retention caps the set at the owner's "up to 30"** (newest 10 daily + newest 20 manual, `ManualKeep` beside `DailyKeep`; the pre-* kinds keep their 30-day rule untouched — a three-split `applyRetentionLocked`); and the list shows the **3 most recent** with a "Show all backups (N)" disclosure expanding the full set inline ("Show recent only" folds back), restore per-row unchanged — the desktop twin v1.28.0's semantics mirrored method-for-method (kindManual/tsNameManual/manualNameRe, BackupNow's version-bump-without-write, the 40th dispatch action `backupNow`). Five new keys en+fa (fa walked: «همین حالا پشتیبان بگیر» / «پشتیبان ساخته شد.» / «نمایش همهٔ پشتیبان‌ها (N)» / «فقط نمایش تازه‌ها»). The vault format: zero change (G3 — the untouched round-trip suites the proof). The workflows: release-v0.28.0.yml armed; the v0.27.0 copy's push trigger retired per convention; **the W2-era release-v0.26.0.yml defect (orphaned paths under workflow_dispatch → GitHub's every-push fallback, the four burned §123 signatures) retired the same way** — workflow_dispatch-only, zero triggers now and forever, still re-flyable from the Run button. Gates: typecheck ×4, vitest **501/501** (18 new W4 tests — the store suite mirroring the twin's Go suites name-for-name, the app suite pinning the dispatch seam + the wiring + the G5 key parity), ESLint, token lint, AA 30/30, D52 ×5 at 0.28.0/30/30. **THE RELEASE (flown 2026-12-14 from a from-zero box — the recycle had eaten every box-side asset again): Path A walled at ZERO steps (run 49315083720, the TWELFTH §123 signature — the arming push itself was the one honest attempt; the FIXED v0.26.0 copy stayed silent on the same push, proving the retirement); Path B in two rounds — round 1 died at 4m20s to the -I miss (the aliyun init script written but never passed; the fix: ~/.gradle/init.d, auto-applied to every build), round 2 **BUILD SUCCESSFUL in 21m52s** (the add-time mirror legs holding — zero 429s; the disk war at df 99%, the dd probe the only honest meter; the bun cache freed live; the NDK freed at the strip window, 2.0G under R8). The APK 30,382,637 bytes, sha256 d1fa162ce58fac18c47ce014b5e6f867b08a099d34ae46879e196bcfbe97dd14; aapt versionCode 30 / 0.28.0 / minSdk 33 / arm64-v8a / INTERNET absent; apksigner V2 the 71c9add3 §73 lineage.** **Release 481870692 live** with `app-release.apk` as asset 880361035, the server-served digest byte-identical, releases/latest → v0.28.0, the annotated tag at 91d72cb. The desktop twin: v1.28.0 (Release 481023559, both artifacts byte-verified) — **the W4 pair CLOSED, and with it the §71/§126 round CLOSED in full: W1–W4, eight halves, all flown.** Nothing is queued in either repo; the next asks start their own audit + spec sessions.

## Build Session 47 — 2026-12-13 — §126 W3 the drag/drop rework round: v0.27.0 RELEASED (the engine a6ad2cf + the ledgers + the from-zero box-local flight + the release this entry)

Reordering the library tree finally feels right — **the drag pipeline rebuilt on content-relative math** (§126 W3, the lockstep pair with the desktop's v1.27.0): rows measured once per row-set change as content offsets with the finger hit-testing against `finger − live scroll` (no more stale rectangles mid-scroll); **the drag preview** (the dragged row becomes the chip that rides the finger, docks with its "Before X"/"After X"/"Into Y" label and springs into place on release); **memoized TreeRowItem rows** (a hover re-renders exactly the old and the new row — zero React renders per finger move); **the 250 ms arm** (the Android beat, the 12 dp slop cancel kept); **smooth autoscroll** (~20 dp per 60 ms frame replacing the 56 dp/180 ms hop; the closed-folder auto-expand and the top-level strip unchanged). The drop verbs and rules are byte-identical; no new strings; nothing about the data changes. Gates: typecheck ×4, vitest **483/483**, ESLint, token lint, AA 30/30, D52 ×5 at 0.27.0/29/29. **THE RELEASE (flown 2026-12-13 from a from-zero box — the recycle had eaten every box-side asset including the clone and the on-disk handoff): Path A walled at ZERO steps (run 49146800174, the ninth §123 signature); Path B in two rounds — round 20's OOM exposed the included builds' orphaned KotlinCompileDaemons (the fix: the kotlin guards hoisted to the global ~/.gradle/gradle.properties), round 21 converged in 16m26s with the NDK freed at the strip window and the dd probe as the only honest space-meter (df lies on this box). The APK 30,380,045 bytes (sha256 b6713d3cd1bd815246a1b8d85cebfb419dda12c6843f08a822f9e9fad5e94281; aapt versionCode 29 / 0.27.0 / minSdk 33 / arm64-v8a / INTERNET absent; apksigner V2 the 71c9add3 §73 lineage), Release 480719932 live with `app-release.apk` as asset 875980226, the server-served digest byte-identical, releases/latest → v0.27.0, the annotated tag at a6ad2cf.** The desktop twin: v1.27.0 (Release 480045555, both artifacts byte-verified) — **the W3 lockstep pair CLOSED. The next round: W4 the backups (v0.28.0/vc30 + the desktop's v1.28.0).**

## Build Session 46 — 2026-12-13 — §126 W2 the full-content search round: v0.26.0 RELEASED (the code 9205bdf verified + the ledgers + the box-local flight + the release this entry)

Search now covers ALL vault content, Obsidian-style — **entry values, custom-field values and whole group documents are searchable** (the §59 amendment, search-only: the content field joins the tier-1 match — a value hit ranks like a note hit, a name match always first; a hit reveals the row's name, never the matched text; the index is memory-only). **The scope setting "Redact content from search" — default OFF** (nothing redacted = the full search, the owner's own off mode as the default); ON restores today's metadata-only index, byte-identically. Device-local (SecureStore, never the vault), en+fa (the fa mirrors byte-identical to the desktop's), the showLast4 row's neighbor in Settings, LIVE re-index on flip (no restart), and the scope hint under both search boxes ("Searches names, notes and content" / "Names, notes and tags only"). The reconciliation: the round's prompt declared a fresh start, but mobile main already carried the prior window's pushed W2 code commit — the tree was walked against the spec and the six gates re-run twice more (vitest **480/480**, typecheck ×4, ESLint, token lint, AA 30/30, D52 at 0.26.0/28/28). **THE FLIGHT (box-local, the §41/§42 recipe): Path A walled twice more (runs 48984072195 + 49000804448: ZERO steps, the fifth and sixth §123 signatures); Path B flew in three gradle rounds — the 429 cascade that exposed the RN template's root `allprojects{}` repositories riding AHEAD of beforeProject (the init script's new fourth leg rewrites every mavenCentral() URL to the aliyun mirror at add time), the modules-2 mid-flight free that bit unpackExpoModulesV2Cpp (frees ride BETWEEN rounds), and the converged 14m59s round (the tiered frees ending with the NDK freed right after the last native task — 1.9G under R8's feet at 99% full; the copy-out watcher fired). The APK 30,378,929 bytes, sha256 d5b843210de90e803b94ee00f048bb062c14d28397c5ef3087feb648a440c3dc; aapt versionCode 28 / 0.26.0 / minSdk 33 / arm64-v8a / INTERNET absent; apksigner V2 the 71c9add3 §73 lineage.** **THE RELEASE (flown 2026-12-13 from the flight tree): Release 479694764 live at the annotated tag v0.26.0 (pushed at the ledgers commit 2d4a572, the D52 guard green with --require-tag), `app-release.apk` as asset 871149941, the server-served digest byte-identical (d5b843210de90e803b94ee00f048bb062c14d28397c5ef3087feb648a440c3dc — GitHub's own asset digest answers the same sha256), releases/latest → v0.26.0. The desktop twin: v1.26.0 in flight in its repo — the lockstep pair closes with the twin.**

## Build Session 45 — 2026-12-12 — §126 W1 the UX-writing round: v0.25.0 RELEASED (the code 5663601 + the ledgers c032dac + the box-local flight this entry)

The owner's first report (the new-folder placeholder "GitHub token") fixed at the root — per-target placeholders for the three editors (`namePlaceholderFolder`/`namePlaceholderGroup` added, `namePlaceholder` reworded "e.g. GitHub token", `valuePlaceholder` "e.g. postal code — or anything"), EditorSheet selects per target — plus the full sentence-level audit of both app-seam tables per the spec's checklist: 13 failure toasts to the recovery-first one-sentence shape ("Try again — the move did not go through." + fa mirrors), empty states that say why+next ("Nothing here yet — add an item.", "Nothing found — try another word.", the trash-empty sentence caught from the desktop), the star concept speaking Favorites everywhere (the Quick sheet's header — the last "Pinned" survivor), and three fa-walk finds («۴ رقم»→«۴ نویسهٔ», «در فضای باز»→«همان‌گونه که هست», the extension dots fixed in the desktop's fa). 23 rows in the glossary riding the Release notes. Keys frozen, wire names stay, the vault format untouched. Gates: typecheck ×4, vitest **454/454** (the new W1 source pin), ESLint, token lint, AA 30/30, D52 ×5 at 0.25.0/27/27. **THE RELEASE (flown 2026-12-12, box-local): v1.25.0's pair — the APK 30,374,585 bytes (sha256 7eaa37c4324fe2603c66ab224cd1a89ffbbe5e0b3e500e095134422a9321664b; aapt versionCode 27 / 0.25.0 / minSdk 33 / arm64-v8a / INTERNET absent; apksigner V2 the 71c9add3 §73 lineage), Release 479106213 live with `app-release.apk` as asset 868326107, the server-served digest byte-identical, releases/latest → v0.25.0, the annotated tag at c032dac.** The flight: Path A down at ZERO steps (run 48915882747 — the FOURTH §123 signature; the billing wall stands, owner-liftable in Settings → Billing and plans); Path B flew in four gradle rounds (the buildscript 429 wall → the init script's third leg; the OOM that exposed `org.gradle.parallel=true` surviving in the prebuild's properties — REPLACE it in place, never append; the ENOSPC at 100%; the converged round producing the signed APK with a straggler failing AFTER the APK existed — the copy-out rule held). The desktop twin: v1.25.0 (Release 479080578, both artifacts byte-verified) — the lockstep pair CLOSED.

## Spec Session 44 — 2026-12-12 (later) — the §126 amendment: the search-scope SETTING (the owner's follow-up; no code)

The owner's follow-up — "add a setting item for search, which user can on and off, in off mode nothing gets redacted from search and it will full search" — folded into W2: the setting is **"Redact content from search", default OFF** (nothing redacted = the full content search — the mandate's intent is the DEFAULT), ON restores today's §59 metadata-only index. Device-local (never vault state — G3), en+fa, one row in Settings' toggles, the engine gates on it LIVE (instant re-index on flip; the search-hint reflects the state); ON simply does not build the content field (today's index, byte-identical behavior). The spec's W2 + G1 + session table updated in place; DECISIONS §126 amended (add-only); the desktop twin's §71 amended + pushed in its repo. W2 ships the engine AND the setting together as v0.26.0/vc28 + v1.26.0. No code this session.

## Spec Session 43 — 2026-12-12 — §126 the UX & reliability round: the owner's four reports → the spec grafted (no code)

The owner's four reports (the "GitHub token" placeholder in the new-folder form; the jagged drag/drop reorder; name-only search vs the Obsidian-style full-content mandate; the backups 3-recent + show-all + manual ask) audited at code level in BOTH apps, the roots found (mobile strings.ts:188 one-string-three-editors; the §59 values-never-matched index; the hand-rolled PanResponder pipeline + the desktop's dnd-kit integration gaps; DailyKeep=10 flat lists, no manual verb) — and the four-workstream spec grafted: docs/specs/ux-reliability-round.md + DECISIONS §126 (the twin of the desktop's §71). Four sessions, four lockstep pairs: W1 writing v0.25.0/vc27, W2 search v0.26.0/vc28, W3 drag v0.27.0/vc29, W4 backups v0.28.0/vc30 — guardrails G1–G6 pinned (§59 envelope untouched, keys frozen, vault format never changes, semantics kept, fa walked, gates green). No code this session; the build sessions execute their own halves.


## Build Session 42 — 2026-12-12 — §125 the folder-word round: v0.24.0 RELEASED (the code 4a0ed18 + the flight this entry)
The round (docs/specs/folder-category-unification.md — the owner's consultation settled): folder and category were always ONE entity; the word unifies to **Folder** everywhere, both languages, keys frozen (wire names `categoryId`/`categories[]` stay forever — G5/D3). Strings-only, five leaves reworded: `editorFields.category` Category→**Folder** / دسته→**پوشه**; `editorFields.noneCategory` None→**No folder** / بدون دسته→**بدون پوشه** (the round's fifth find — the spec's audit had missed the fa mirror); `editorFields.pickCategory` Pick a category→**Pick a folder** / گزینش دسته→**گزینش پوشه**; `library.uncategorized` Uncategorized→**No folder** / بدون دسته→**بدون پوشه**; `dataTools.contains` categories→**folders** / دسته→**پوشه**. The fa header's old-ontology note retired; keys frozen, wire names stay; no schema/store/test-bytes changed (the untouched 453-test suite is the proof). Gates green twice at the flying tree: typecheck ×4 ZERO, vitest **453/453**, ESLint, token lint, AA contrast 30/30, D52 ×5 at 0.24.0/26/26.

**THE RELEASE (flown 2026-12-11, box-local — the §41 fallback): the runner's billing wall stayed up (the dispatch, run 48876829704: completed-failure at ZERO steps, the third §123 signature — the owner must lift the private-repo spending limit in Settings → Billing and plans). The flight: the toolchain from zero, the aliyun beforeSettings init script, the repo outside the GC tree at a byte-identical-length path, and THREE gradle rounds — two OOMs (the daemon's default -Xmx2048m, then the §40 guards' 1536m — clang++ invoked the OOM killer against the daemon) before **-Xmx1152m + org.gradle.parallel=false** converged: BUILD SUCCESSFUL in 13m 37s.** The APK: 30,373,137 bytes, sha256 32b5f7148ab638e60936218a26b6fa037a35ad837b3cbc8924748632c93f06e0 — aapt app.clavis.mobile / versionCode 26 / 0.24.0 / minSdk 33 / arm64-v8a / INTERNET absent (D9); apksigner V2 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359 (the §73 lineage — installs over every prior release). **Release 478872910 live** at github.com/assadigit/Clavis-mobile/releases/tag/v0.24.0 with `app-release.apk` as asset 867389790; the server-served digest byte-identical; releases/latest → v0.24.0; the annotated tag v0.24.0 at 50311d9 (the D52 guard green with --require-tag). The desktop twin: v1.24.0/v1.24.1 in its own repo. The owner's device checklist rides the Release notes (install over v0.23.0, the Folder/picker/«پوشه» surfaces in both languages).


## Build Session 40 — 2026-12-09 — the custom-sort round + the آیتم جدید restructure: v0.22.0 / versionCode 24

The owner's ask (§122, two halves in one message): (a) the sort menu gains **Custom** — "user sort by drag and dropping; if user even used it once, it will be set custom, until user use sort again and override custom sorting with a modal" — and the folder-drag report ("the sorting prevents user to move and sort folders, it shows the guide but it's not applied"); (b) the آیتم جدید form slims to **نام آیتم + محتوای آیتم** as the primary pair with everything else (کلید removed outright; آیکون, دسته, برچسب‌ها behind one Advanced toggle; یادداشت behind a sticky-note icon), علاقه‌مندی → **افزودن به علاقه‌مندی‌ها**, the three-way visibility buttons in the owner's Farsi («پوشانده: مخفی» / «نیمه پوشانده» / «کامل: قابل دیدن»), and generous bottom padding (the buttons "too close to the edge").

THE TRAP, CLOSED (the folder report's root): under a finding sort, a drag's index was computed against the vault's MANUAL ranks while the owner dropped against the rows ON SCREEN — a real visual move could resolve as a silent no-op (or land at the anchor's stale manual slot, jolting everything on the flip). The §122 fix: `planDrop` (libraryTree.ts, pure, 8 new tests) — a committed position drop under a finding sort first FREEZES the displayed order into the ranks (`displayOrderSnapshot` → the new `applyTreeOrder` verb → `store.ApplyTreeOrder`, one atomic save, categories 0..n-1 / entries 1..n), then re-anchors the move's index to the DISPLAYED segment and re-derives the same-slot no-op from the display. The post-drop tree is exactly "the screen plus the drop"; the flip to Custom reveals it with zero jolt. In manual mode the display IS the ranks — `resolveDrop` verbatim, no freeze.

The Custom flow (the owner's spec, verbatim semantics): any committed position/member drop flips the tree to **Custom** and persists `clavis.mobile.treeCustom` (sortPref.ts, the theme item's own pattern) — drag once, the tree is Custom. Picking a finding sort while a Custom order is live opens the **override modal** (ConfirmDialog: «ترتیب دلخواه جایگزین شود؟» / "Override custom sorting?" — مرتب شود / حفظ ترتیب دلخواه); Yes applies the sort and retires the mark, No keeps the custom order. The flip toast says so («به ترتیب دلخواه تغییر کرد — برای جابه‌جایی بکشید.»). The sort menu's "Manual" label became **Custom / ترتیب دلخواه** — same mode, the owner's word. The finding sorts stay live per-device display modes (never in the vault); the ranks are only ever written by drags and their freezes.

The آیتم جدید restructure (EditorSheet, source-scanned in editorGuard.test.ts): `nameItem` («نام آیتم») for item targets (groups/folders keep «نام»), `value` → **محتوای آیتم** with the placeholder **مثال: کدپستی**, the **کلید field removed** (the draft still seeds and saves the stored key verbatim — `key: initial.key` rides every payload, an edit can never lose one; the NAME=value group-copy stays a group-side concept), یادداشت behind one sticky-note icon (IcStickyNote, the lucide sticky-note deep import; an existing note opens expanded), آیکون/دسته/برچسب‌ها behind the **تنظیمات پیشرفته** toggle (collapsed by default), `pinned` → **افزودن به علاقه‌مندی‌ها** ("Add to favorites"), the visibility labels in the owner's wording, and `paddingBottom: 64` on the form's scroll body.

Gates: typecheck ×4 at ZERO, vitest **408/408** (the 395 baseline + 13: 8 §122 core round incl. the trap-closed regression + the freeze round-trip + the store verb's refusals, 5 §122 EditorSheet source pins), ESLint, token lint, AA contrast 30/30, D52 ×5 at 0.22.0/versionCode 24/buildNumber 24. The fa/en tables stay lockstep (the Widen parity + the fa-seam walk — `nameItem`/`advanced`/the sortMenu additions in both, `key`/`keyHint`/`keyPlaceholder` gone from both).

## Build Session 39 — 2026-12-09 — the bilingual round: v0.21.0 / versionCode 23 (the lockstep pair with desktop v1.22.0)

The owner's ask (§120, verbatim): "The app must be bilingual farsi/english, prepare translation which will be applied in desktop and mobile version with vazir font. changeable in settings." THE APP-LEVEL HALF, complete: `strings-fa.ts` (the Farsi table for the app seam's 23 tables, Widen-checked — a missing or extra key is a compile error; the shared voice lifted from the vendored desktop dictionary, the mobile-only surfaces translated fresh — pinned speaks Favorites here («علاقه‌مندی»), category «دسته» so it never collides with folder «پوشه»); `core/locale.ts` (`clavis.mobile.locale` in SecureStore beside the theme item, parsed defensively, default en, never crashing boot — plus the current-locale MIRROR the pure modules resolve through: libraryTree's drag toasts and backupImport's failures, defaulting en so the node-pure suites run unchanged); the LocaleContext in App.tsx beside themePref (`I18nManager.allowRTL(true)` at module scope + `forceRTL(locale === "fa")`, and the bootLocale contract — the restart notice shows only while the live choice differs from the process's boot locale, the honest admission that Android applies RTL at process start); the 20-file screen sweep (`import { library }` → `t = useStrings()` through the context — the tree's copyToastText/a11yLabelOf seam helpers and the import failures resolve through the mirror); the RTL audit (paddingStart at TreeList's depth indent and EntryRow's padLeft, the chevron `scaleX: -1` wrapper under `I18nManager.isRTL`, `ml-1→ms-1` and `left-3→start-3` in the directional sweep — the drag engine untouched); the Settings Language row (زبان / Language, the Appearance section's own picker pattern, each option in its own script, the notice translated not echoed) and the node-pure fa smoke test (fa-seam.test.ts: completeness walk, Farsi digits U+06F3 — the Extended Arabic-Indic set, singular-after-numeral plurals, «» quoting, the notice contract, the mirror). Gates: typecheck ×4 at ZERO, vitest 395/395 (the 375 baseline + 20: 12 fa-seam + 8 locale), ESLint, token lint, AA contrast 30/30, D52 ×5 at 0.21.0/versionCode 23/buildNumber 23. THE RELEASE CHANNEL, RESOLVED: the code half's window had no GitHub credential (the honest record stood: nothing pushed); the owner then supplied a PAT and the deploy ran with it (env-var only, never a file — D48/§7). The push was NON-DESTRUCTIVE: the remote's main carried the full 38-session history with the API-made §120 partials on top (dd46885) — a force-push of the reconstructed lineage would have destroyed it — so the gated release tree was grafted onto the real history as ONE fast-forward commit (eb6ff89, tree byte-identical to the gated tree), the tag v0.21.0 re-pointed there (guard green with --require-tag), and main advanced dd46885→eb6ff89 with no force. **Release 475291004 is LIVE on v0.21.0** with the APK built by the §78 ritual from a from-zero toolchain (30,330,969 bytes) — the server-served asset digest byte-identical to the build (sha256 88289b26…), releases/latest returning v0.21.0 (BUILD_LOG Session 39's entry is the full record).

## Build Session 34 — 2026-12-07 — the reorder-visibility fix: v0.20.1 / versionCode 22

The v0.20.0 device report: "it shows the guiding line now, but when trying to relocate it doesn't work (like changing order)." THE INVESTIGATION: the new full-chain integration test (resolveDrop → Dispatch → real store → GetState → buildTreeRows — the test v0.20.0 shipped without, now permanent) proved the ENTIRE core chain green: the verb lands, sortOrder is written, the manual order changes. THE ROOT CAUSE — THE SORT-MODE TRAP: the tree's sort preference persists per-device (SecureStore); under a finding sort (Name A→Z etc.) the rows re-render in THAT order after the drop — the position is written but invisible, and the drop reads as "didn't work." Into-folder drops kept working in every mode (hierarchy changes visibly in any sort), which is exactly the reported asymmetry. THE FIX: a committed position/member-position drop now IS a manual-order statement — TreeList calls onManualSortNeeded() and LibraryHome switches the tree to Custom order (persisted), so the just-dropped position is what the owner sees. Also fixed: the same-parent folder reorder's toast said "Moved to the top level" (a lie about every top-level reorder — the report's "doesn't work" was half this); it now says "Reordered “X”." The regression test documents the trap in full: the move lands under the hood while name-asc rows render byte-identical before and after. Gates: 370/370 (6 new: the 4-test full-chain integration suite + the sort-trap pair), typecheck 0, ESLint, token lint, D52 ×5 at 0.20.1/versionCode 22.

## Build Session 32 — 2026-12-07 — the reorder round: v0.20.0 / versionCode 21

The owner's report: "it only lets me drag and drop into another folder, but sometimes user need to just change the order of items" — folder reorder EXISTED (v1.21.0's gap drops) but was locked to a 14 dp sliver at each row's top edge: on a 56 dp row the finger almost always reads "body" → "Into", so reorder was practically undiscoverable, and the LAST position was flatly unreachable (no "after the final row" target existed). THE FIX — TRI-ZONE ROWS: every row's top third reads "insert BEFORE me", the bottom third "insert AFTER me", the middle "into me" — reorder is now as reachable as nest. The bottom zone resolves to the NEXT droppable sibling's gap (parentId-scoped: an expanded folder's children are not its siblings and can't steal the "after"), or — when the hovered row is the last of its segment — a NEW append-at-end key ("after:<row>" / "mAfter:<row>") that maps to the verbs' own beforeId-null "append at the end" semantics (moveCategory/moveEntry/reorderGroupItems all already spoke it — no new store verbs). The landing pill learns the fourth label ("After “X”"), the insertion line gains a bottom-edge variant (the 3 dp knobbed bar under the hovered row), and the dock slides to the row's bottom edge. A subtle bug the new tests caught: the after-key prefix slice used "mAfter:".length (7) for plain "after:" keys (6) — landingHint silently returned null for every folder after-gap; fixed in both the pure half and targetOfKey. "Before myself" (the after-gap of my own previous sibling when I'm last) is now a silent no-op in all three position branches (the member branch always had it). Also fixed: two pre-existing TS errors in the test file (un-narrowed TreeRow unions) that had shipped since v0.19.0. Gates: 364/364 vitest (5 new: tri-zone boundaries, bottom-zone sibling scan incl. the child-vs-sibling guard, append-at-end resolve + hint + self-slot no-op), typecheck ×4 at ZERO errors, ESLint, token lint, D52 bumped 0.20.0/versionCode 21.

## Build Session 31 — 2026-12-07 — the landing-hint + snappiness round: v0.19.0 / versionCode 20

The owner's ask: "when user is dragging it must show a hint of where the item will land … also drag and drop is laggy and must be snappy." Two answers, one engine. THE LAG: v0.18.0's move handler called setDragState on every touch-move (60–120 a second), re-rendering the whole list per move. THE FIX: the chip's position became an Animated pair driven on the NATIVE driver (chipX/chipY setValue per move — zero React renders), React state now changes ONLY when the hovered target changes (a handful of renders per drag), and auto-scroll keeps running per-move on refs alone. THE HINT: a new pure landingHint() (tested headlessly, 3 new tests) maps the hovered key + rows + measured rects to a landing descriptor; when one resolves the chip animates (native, 140 ms) into a DOCKED PILL at the landing slot carrying the explicit label — "Before “X”" at a gap, "Into “Y”" over a folder/group body, "To the top level" at the root strip — the insertion line thickened to 3 dp with a grabber knob and the hovered gap slot gains a translucent brand wash (GapShade). The dragged folder's own body never hints "Into itself" (the self-nest refusal, mirrored in the pure half). Gates: 362/362 vitest, typecheck ×4, ESLint, token lint (the InsertLine's px literals moved into a style prop — px lives in tokens only), D52 bumped 0.19.0/versionCode 20.

## Build Session 30 — 2026-12-07 — the drag-and-drop completion round, RELEASED: v0.18.0 / versionCode 19 (the lockstep pair with desktop v1.21.0)

- The owner's word: **"The mobile V17 nested drag and drop doesnt work."** Two causes, both found in the code: (1) the v0.17.0 APK carried **no reorder at all** — the tree's drag round shipped item→folder/group and folder→folder, but the insert-between reorder was **deferred** ("the recipe riding the PR", Session 29's ledger) — so the handle could move entries across folders but never reorder anything, and folder gap-drops had no `moveCategory` verb to dispatch; (2) the completion commit that followed (1e7ef0f) had a gap-drop UX that could not work on a device: the insertion lines mounted only while a drag was live — AFTER the row rectangles had been measured — so they were never in the hit-test set, and their 10 dp layout shift invalidated every measured rect the moment they appeared.
- **The rebuild — edge-zone hit testing (the fix)**: `hitTestRow` (the pure half, `libraryTree.ts`) now reads the finger against each row's top **EDGE_ZONE** (14 dp, or half a short row) and reports `atTopEdge`; `hoveredTargetKey` maps that to the row's `gap:`/`mgap:` gap key **only where a gap resolves** for the drag kind (folders above folders, entries above their own kind's loose rows, item drags above member rows) — anywhere else the edge falls back to the row itself, so an item over a folder's top edge still means "into the folder" (the most common move grows no dead space). The dragged row's own edge never becomes a gap (own slot).
- **The insertion line, remounted as an overlay**: `InsertLine` — a 2 dp brand bar rendered absolutely INSIDE each row's container. No layout shift (the rects measured at drag start stay valid for the whole drag), no extra mounted rows to measure, no measure-then-mount race. It lights only when its gap is hovered.
- **The floating drag preview** (the spec's "dragged preview visible and easy to follow"): the dragged row's name chip rides the finger — a bordered surface chip with the grip mark, translated to the live page coordinates (state-driven; the rows' own render inputs are unchanged between moves, so the reconciliation stays cheap).
- **The self-anchor fix (both repos)**: releasing a member drag on the insertion line above its OWN member row read `beforeId ===` the dragged id — which the siblings-without list excludes — so the index fell through to the segment END, moving the member the user never moved. The anchor now maps to the dragged id's own position in the full `itemIds` (its current slot) → the silent no-op. Desktop mirrored (`feb665c`).
- **The measurement hardening**: both row containers now carry `collapsable={false}` — an Android view optimized away by the RN bridge returns no `measureInWindow` callback, and a row that never measured is a row the hit-test never sees (the "it does nothing" signature on device).
- The verbs the completion commit landed stay: `moveEntry`/`moveCategory` in the TS core (one atomic save each; `sortOrder` omitempty on items and groups — old vaults re-save byte-identical), the manual comparator (explicit order → finding rank), the state envelope carrying `sortOrder`.
- **The gates**: typecheck ×4, **359/359 vitest** (3 new: the edge-zone hit-test, hoveredTargetKey's gap-only-where-it-resolves, the position/member-position resolutions incl. the self-anchor no-op), ESLint, token lint, the D52 guard (v0.18.0 / versionCode 19 in the five places). The desktop's pair: tsc clean, **264/264** (the self-anchor test added).
- Zero vault-format change beyond the optional `sortOrder` (omitempty, §4.2 lenient loading — old builds ignore it; both apps in lockstep). Installs over v0.17.0 (versionCode 19, same signing key).

environment loss (*(rc2)*, see DECISIONS.md header); Session 4's entry is primary source.

## Build Session 29 — 2026-12-07 — the library-UX overhaul round, RELEASED: v0.17.0 / versionCode 18 (the lockstep pair with desktop v1.20.0)

- The owner's word: **"Release the new version, You didn't release yet."** The library-UX overhaul (the owner's 11-point pass over both clients, answered 2026-12-06; PR #1) ships as **v0.17.0 / versionCode 18 / buildNumber 18** in the D52 five places — the lockstep pair with the **desktop's v1.20.0** (its PR #2: the MoveCategory insert-between reorder + the gap insertion line + the sort picker + the Favorites naming + the pastel delete + the faint grip; its Release workflow builds both Windows artifacts on the tag push).
- **The nav bar, reshaped**: Home / Favorites / Settings / Recent — four icon-above-label tabs (house, star, gear, clock — the pack's marks through `ui/icons.tsx`) + the §99 key summon kept as the fifth slot; the Trash tab is retired into Settings' **Trash & recovery** row (the §5.7 entry point, count badge riding the row, back returns to Settings).
- **Favorites + Recent, the two new tabs**: FavoritesView — every starred entry (items, groups AND document notes; folders browse in the tree), A→Z with the category breadcrumb on the meta line; RecentView — everything used or opened (the §5.1 lastUsedAt contract), newest first, grouped **Today / Yesterday / This week / Earlier** on the owner's local clock (the `bucketOf` pure helper). Both: tap opens the entry's detail on Home (the shell's `pendingOpen` hand-off), copy carries the ✓ toast, long-press opens the action card.
- **The tree's touch repairs** (the "barely drags a folder into another folder" report answered on every axis): subfolders indent by depth (`12 + depth · 16`); the grip whispers in the new faint ink (`textFaint`, light `#8D9AAF` / dark `#6E7F9B`); resting the drag on a closed folder ~600 ms auto-expands it; holding the drag at the list's edge auto-scrolls it (56 dp / 180 ms per beat).
- **The sort picker**: the same five modes the desktop's list header gained — Manual · A→Z · Z→A · Recently used · Recently added (folders and entries; folder recency = the subtree's newest stamp) — the ArrowDownUp button beside the search field, a one-sheet picker with the checkmark on the active mode, persisted per-device beside the theme (`clavis.mobile.treeSort` in SecureStore — never the vault). `LibraryRow` gains `createdAt` for the added mode.
- **Copy confirmations, in-app**: every copy path leads with the ✓ mark in the success color on the toast — nothing depends on the Android clipboard hint.
- **Document notes, editable at last** (§40's "later" promise): a document group's detail gains Edit document → the DocumentEditorSheet — the whole content in a tall mono editor, live chars · lines stats, saved byte-exact through `setGroupDocument`, with the §53/§114 dirty-close guard; rich documents (the §57 sentinel) open with the honest desktop notice instead.
- **Favorites everywhere**: the star toggle on the detail headers (brand-filled when favorited), the long-press card and the editor's switch re-voiced to Favorite/Unfavorite, favorited rows wear the star (the drawn pin glyph retired) — one concept, one glyph, both apps.
- **Pastel delete** (the "filled with pastel red" ask): ConfirmDialog's confirm side, the details' two-step delete zone, and Settings' Erase-all-data button rest on the new `dangerSoft` fill (light `#F9E2E4` / dark `#382129` — the desktop's `--danger-soft-bg` verbatim) with the deep `dangerText` voice, both AA (4.60:1 worst case).
- **The gates ran on a full clone before the merge** (the PR's own verification ask): typecheck ×4, **356/356 vitest**, ESLint, token lint, AA contrast 30/30, the D52 guard — green after the round's finds were fixed on the branch: the §89 measured top-pin wired into FavoritesView + RecentView (the topAlign gate's catch), DocumentEditorSheet's dead ScrollView ref removed (RN's new instance typing had rejected it — the typecheck gate's catch), the trash-view wiring scan re-pinned to the four-tab bar, and a stray react-hooks disable dropped.
- **Deferred, with the recipe riding the PR**: the insert-between gap reorder — `moveCategory` mirrored into the TS core (`store.ts`, 101 KB — out of the transfer budget); the desktop's `internal/store/reorder.go` is the reference, and TreeFolderRow's `parentId`/`siblingIndex` anchors are already in.
- Zero vault-format change, zero core change, zero new permissions — an app-UI release that installs over v0.16.0 (versionCode 18, same signing key).

## Build Session 28 — 2026-12-06 — the PAT-gated half closed and the polish line RELEASED: v0.16.0 / versionCode 17 (the lockstep pair with desktop v1.19.0)

- The owner's word: **"Release them as new versions."** The LUCIDE swap (Sessions 26–27, below) ships as **v0.16.0 / versionCode 17 / buildNumber 17** in the D52 five places — the lockstep pair with the **desktop's v1.19.0** (its repo needed zero code: fully Lucide since its v1.11.0; its release is the pair's reference). The roadmap's Phase 3+ relabels +1 (content unchanged); the icon slice is recorded as **Phase 2.7**.
- **The PAT-gated half closed, all of it:** the big docs pushed from a full clone with git (DECISIONS §119, this CHANGELOG's three entries + the interstitial below, BUILD_LOG's Session 28 entry, the HANDOFF rewrite, the roadmap relabel — byte-exact by construction, the a31d1fe API-push precedent retired); the **bun.lock refreshed** by a real `bun install` over the five package.jsons (a clean +30-line diff — exactly `lucide-react-native` + `react-native-svg` and their lock entries, nothing else moved); the **six gates run on the full clone**: typecheck ×4 packages, **356/356** vitest, ESLint, token lint, AA contrast 30/30, the D52 version guard — all green, the same numbers Session 26's per-file passes predicted.
- The release ledger (the §78 APK build, the aapt/apksigner verification, the GitHub Release with the APK) is BUILD_LOG's Session 28 entry and HANDOFF. The v0.16.0 device checklist (the icons) rides the Release notes. The v0.13.0 device-report thread stays the Phase 3 gate (§100/§110) — unchanged by a polish release.
- Zero vault-format change, zero core change, zero envelope change, zero new permissions — an app-UI-only release that installs over v0.15.0.

## Build Session 27 — 2026-12-05 — the six stray restores: Session 26's API-push strays returned to their intended blobs (no release — the polish line holds)

- The Session-26 pushes had gone through the GitHub contents API, and six files had strayed from their intended forms: comment `*` continuation spaces and section-rule dash counts in QuickSheet, LibraryHome, EntryDetail, SettingsScreen, EditorSheet and settingsData.test — plus two REAL defects the strays carried: **LibraryHome's detail-stack closer `)}` had been eaten to `)` (a JSX syntax break on main)** and **EditorSheet's `EditorTarget` union had lost three `readonly` modifiers (type weakening)**. All six files restored to their hash-pinned pre-push blobs + their part-2 commit's icon hunks only — every functional mark of the LUCIDE swap kept, every stray reverted, every push fetch-back-verified (the check caught its own slips twice; SettingsScreen took three attempts).
- Verification: all six files parse clean (a TypeScript syntax-level pass — the `}`-class breakage cannot hide) and the §119 wiring pins re-run green locally. The git log of 2026-12-05 (commits 183b34de → 9ec124ba) is the record; the prior HANDOFF (Session 27's) carried the full ledger. No version bump — v0.15.0 stands, the swap waits for its release (Session 28, above).

## Build Session 26 — 2026-12-05 — THE LUCIDE SWAP: the drawn-View families retire; every mark the desktop's own official pack (no release — the polish line)

- The owner's verdict on the §111.3/§111.4 drawn-View families — **"poorly designed hand-made svg icons"** — retires them. The marks become **Lucide**, the desktop's own official set (lucide-react on its front end since its v1.11.0), rendered on native through **lucide-react-native 0.525.0 + react-native-svg 15.16.0**: **one icon language across both clients.** DECISIONS §119 is the full record.
- **`ui/icons.tsx` (NEW) — the pack seam:** the fifteen marks (Key, AlignLeft, Layers, FileText, Folder, Pin, Search, Copy, Check, ChevronLeft, ChevronRight, ChevronDown, X, Plus, GripVertical) deep-imported per icon (Metro does not tree-shake the 1,600-icon barrel — §3.5's cold-start budget), pinned EXACT, type-shimmed in `lucide-icons.d.ts`, each bridged once through NativeWind `cssInterop` (className → size + stroke color; D26/D61 discipline — classes only, zero hex/px literals).
- **The glyph rewrites:** TypeGlyph's five-kind set and KeyGlyph now render the pack's strokes — the brand pair as the STROKE color (`text-brand dark:text-brandNight`) in BOTH themes (the drawn marks were light-brand-only, barely 2:1 on the dark canvas); the seams (EntryTile, PinGlyph, SearchGlyph, CopyGlyph) and their APIs preserved verbatim.
- **The consumers (part 2, seven slices):** every drawn-character text stand-in — `‹ › × ✓ + ▾ ▸ ≡` — retired: EntryRow, TreeList, QuickSheet, LibraryHome, EntryDetail, SettingsScreen, EditorSheet all import the pack's marks BY NAME. The busy "…" and masked "•••••" stay TEXT by design (state/content, not marks). **The §119 wiring pin** (settingsData.test.ts, the D36 source scan) closes the swap: the seven consumers import from `./icons` BY NAME and none renders a pseudo-glyph text child.
- Gates at the time: iconpack-harness typecheck, the syntax parse pass, the §119 pin — green (the full-clone suite is Session 28's, above). No version bump: the polish line, folded into the next release — which the owner then ordered (Session 28).

## 2026-12-04 (evening) — the repo-structure decision, mirrored (no code, no version) — desktop DECISIONS §63

- The owner asked whether `Clavis` + `Clavis-mobile` should merge into one repository, and after the options were weighed answered **A — keep the two repos, "for now"** (the desktop's DECISIONS §63 is the record of decision). The deciding constraint is repo **visibility**, not layout: the desktop repo must stay public (free Actions minutes) while this repo stays private (its source, full history, and the §73 release keystore) — one repository cannot be both. Revisit triggers and the do-not-propose-merging rule live in §63; the cross-repo read pattern (PAT clone, read-only reference) stands. The mobile mirror had waited for a PAT-enabled session (byte-verification of the private changelog); it rides this entry now — no code, no version, no tag: v0.15.0 stood, v0.16.0 follows above.

## Build Session 25 — 2026-12-04 — Phase 2.6: the Library tree + drag-and-drop, released as v0.15.0 (the lockstep pair with desktop v1.18.0)

- **The Library list is a tree.** With an empty query, folders nest and
  expand (tap toggles; the subtree count line; a folder long-press opens
  "New subfolder in …" — the nested-folder creation gap closed), groups
  open to their member items in the group's own order, and an item
  appears under its folder **and** under every group referencing it
  (reference semantics — the owner's sketch). The category chips are
  retired; uncategorized entries are the root level's loose rows. Any
  search query keeps today's ranked flat list — the query is the toggle.
- **Full drag-and-drop, zero new dependencies:** every row carries a drag
  grip; long-press lifts it (PanResponder + the rows' measured
  rectangles); the hovered target highlights; release moves through the
  existing verbs — item → folder/group, group → folder, folder → folder,
  any → the "top level" strip — with confirm/no-op/refusal toasts (the
  store's exact messages). Read-only hides the grips.
- Zero vault-format change (the model already encoded the tree); the pure
  derivation + drop resolution are pinned node-pure (16 new tests,
  355/355); the gesture is the owner's device checklist.
- Version v0.15.0 / versionCode 16 — the lockstep pair with desktop
  v1.18.0; the roadmap's later phases relabel +1.

## Build Session 24 — 2026-12-03 (night) — Phase 2.5, the mobile slice: custom fields + per-item visibility, released as v0.14.0 (the lockstep pair with desktop v1.17.0)

- **The vault grows (both platforms, one file):** items gain **custom
  fields** — ordered `name → value` pairs (City → Tehran, PIN → 1234, the
  postal-code case) — and a per-item **visibility** level for the value
  (masked / partial / full). `schemaVersion` stays 1; vaults written
  without the new keys load and save byte-identical. This release is the
  **lockstep pair with the desktop's v1.17.0** (also released): both apps
  now know the fields, and the desktop finally stops stripping the
  phone's icons — update both before moving a vault that carries fields.
- **The editor:** a "Custom fields" section under Note (name/value/remove
  rows + "+ Add field") and the three-way visibility control
  (Masked / Partial / Full). Field values are secret-class: they never
  ride the state snapshot — the editor's once-per-mount read carries them
  with the value.
- **Everywhere a value is shown:** a **partial** item shows the dots +
  last-4 hint even when non-secret; a **full** item shows the value
  itself in the open — rows, the Quick sheet, the detail, group member
  rows (the one deliberate envelope exception, the owner's own choice;
  what is COPIED never changes). The detail gains a Custom-fields card
  (names always, values on reveal).
- **Copy & export:** a group copy gains one `FIELDNAME=value` line per
  member field (uppercase, `_2` dedupe, empty name → FIELD); item `.md`
  export gains one `field.<name>: <value>` header line per field
  (round-trips; old exports keep importing). Item Copy unchanged. Search
  matches field **names** — never values.
- Core parity suite **339/339** (+28: the desktop v1.17.0's own tests
  mirrored — byte-identity, the key order, the envelope invariants, the
  copy block, the md round-trip, the search rules; the guard's fields
  comparison). Six gates green. DECISIONS §117; SPEC §4/§5.2/§5.4/§5.8
  amended.

## Build Session 23, continued — 2026-12-03 (late) — the owner's five answers land: §116; the specs collapse, the versions are named, the implementation OPENS (docs only)

- **The owner answered all five questions as recommended**, minutes after
  the empty prompt was dispositioned, in the same conversation: Q1 A
  (additive `omitempty` fields, `schemaVersion` stays 1), Q2 A
  (lockstep: both apps learn the fields — and the desktop learns §88's
  `icon` — before any fields-carrying vault crosses devices), Q3 A
  (vault-stored per-item visibility), Q4 A (the editor sections + the
  three-way control; the postal-code case needs no extra mechanism), Q5 A
  (secret-class field values + the full-visibility envelope exception;
  the copy semantics confirmed, markdown settled as one
  `field.<name>: <value>` line per field). DECISIONS §116 records the
  letter-for-letter mapping — including where the spec's own option
  letters differ from the question letters (custom-fields Decision 5 is
  its option C, folded into the presented Q4-A).
- **Both specs collapsed to one option per decision** (status lines →
  DECIDED; each decision's rejected options kept as one-line "considered
  and not chosen" notes; the first checklist items checked).
- **The phase's version numbers named (§116.6): the desktop v1.17.0 +
  the mobile v0.14.0 / versionCode 15 — a lockstep pair.** Later roadmap
  phases re-label +1 per the roadmap's own shift rule (Phase 3 →
  v0.15.0/16 … Phase 8 → v0.20.0/21; §98's record keeps its v0.19.0-era
  label as history).
- **The sequencing re-checked and confirmed:** the desktop implementation
  runs in the Clavis repo under its own AGENTS.md first (its HANDOFF
  gains an answers-landed block — a docs-only commit there, its own §5/§10
  pattern), then the mobile port + UI here; the parity reference stays
  the desktop's tag `v1.16.0` (`194648b`) until its implementation
  session names the new one. The next-session prompts (the desktop build
  session, then the mobile port session) are in HANDOFF.
- Docs only — no code, no version stamps, no release; v0.13.0 stands.
  The v0.13.0 device-report thread is unchanged; Phase 3 stays gated on
  it (Phase 2.5's implementation is not).

## Build Session 23 — 2026-12-03 (late) — the implementation-opening prompt arrived with its answers slot unfilled: the gate held

- The Phase 2.5 implementation-opening prompt arrived announcing "the
  owner answered the design questions… Record them in DECISIONS, collapse
  each spec's open decisions to one option, name the phase's version
  numbers…" — but its answers paste slot held the literal placeholder
  `<PASTE ANSWERS HERE>`, not answers. Per the phase's own lock (§115 and
  Session 22's close: "NO code before the answers — if they are missing,
  stop and ask"), the placeholder was dispositioned as **answers not
  given**: nothing was recorded in DECISIONS, no spec collapsed to one
  option, no version numbers named, no code opened — and NOT even the
  marked recommendations were assumed.
- State re-verified on fresh re-clones (the PAT — used, not stored): mobile
  `main` at `f637948` (Session 22's close, clean tree), tag `v0.13.0` at
  `01e89a6`; the desktop `main` at `c77cf3b` (the vault-grows direction
  note), tag `v1.16.0` at `194648b` — the read-only parity reference. The
  answers exist nowhere in the record: no commits after Session 22's
  close, no issues or PRs in either repo.
- The five questions were re-presented to the owner (A/B/C/D forms,
  recommendations marked — the same forms Session 22's closing report
  and the two specs carry). They remain the only open input to Phase
  2.5's implementation half; the v0.13.0 device-report thread and Phase
  3's gate are unchanged.
- Docs only — no code, no version bump, no release; v0.13.0 stands.

## Build Session 22 — 2026-12-03 (late) — Phase 2.5 OPENS as a design session: the vault-model audit, the two specs, the owner's five questions (no code)

- **Custom fields + per-item visibility are specced, not built.** The
  Phase 2.5 design session ran under AGENTS §3: both codebases' vault
  models and the D12 redaction envelope were audited at their sources
  (`docs/audits/2026-12-03-phase-2.5-vault-models.md`), and the two
  specs landed — `docs/specs/custom-fields.md` (the postal-code case:
  the name+value field pairs, five open decisions) and
  `docs/specs/per-item-visibility.md` (masked / partial / full in-app
  reveal, three open decisions). No implementation code, by design:
  the roadmap's own lock holds until the owner answers.
- **The audit's headline findings:** BOTH apps strip unknown vault
  fields on re-save (the desktop's Go rebuild and the phone's TS port
  are equally lossy for fields they do not know — import-merge
  included); and the desktop at v1.16.0 has no `icon` field, so it
  silently strips the phone's §88 icons TODAY — the same release
  that learns custom fields should learn `icon` (one sequencing fix,
  not two).
- **What the owner's answers decide:** the schema approach (additive
  `omitempty` field with `schemaVersion` staying 1 vs. a version bump
  and what either means for D3), the release sequencing, where the
  visibility preference lives (vault-stored vs. app-local), the editor
  UI for custom fields, and the D12 envelope's treatment of the new
  secret-bearing fields. The questions are in the closing report and
  the specs; each option's recommendation is marked.
- Docs only this session — no version bump, no release (the v0.13.0
  device-report thread stays open and Phase 3 stays gated on it).

## Build Session 21, continued — 2026-12-03 (late) — a stale re-send, dispositioned: everything re-verified, nothing rebuilt

- Session 21's own opening prompt re-arrived ~6 h after the session
  closed. Everything it asked for was already built, tested, released
  and pushed (the entry below), so nothing was rebuilt or re-released —
  the repo record, not the re-send, is the truth.
- The whole release state was re-verified on a fresh re-clone: the six
  gates green again (suite 311/311), the v0.13.0 tag and Release intact,
  and the APK downloaded back from GitHub a second time — every digest
  exact. Details in BUILD_LOG.md (Build Session 21's appended block).
- No code changed in this continuation; the only commits are these log
  entries. The Android SDK was not reinstalled (there was no build to
  run). Phase 2 stays CLOSED; what opens next is unchanged — the
  v0.13.0 device report, and Phase 2.5's design session.

## Build Session 21 — 2026-12-03 — Phase 2 CLOSES: Start from scratch, the dirty-close guard, release v0.13.0 (instrumented — the §110 debt)

- **Start from scratch** (§114, the desktop D§47 reset card, mobile-shaped):
  Settings grew the danger-zone section between Backups and About —
  "Erase all data…" opens the small centered confirmation: the three
  bullets naming exactly what dies (every item, group and folder; the
  deletion memory; ALL N automatic backups — the count rides the list),
  the "Also reset app settings (Show last 4 characters)" switch, and
  §8.2's exact warning ("This cannot be undone. If you might want
  anything back, export a backup first."). The dispatch is the core's
  own `resetAllData` — backups erased FIRST, then the world; keepSettings
  is the switch's inverse; read-only vaults hide the section; the desktop's
  "Everything was erased. Starting fresh." toast confirms, and every
  surface re-reads through the shell's refresh.
- **The dirty-close guard on EditorSheet** (§114, the desktop §53 guard):
  every close path — the Cancel button and system back — funnels through
  one requestClose: a dirty draft opens the small "Discard changes?"
  confirm (§8.2's `editor.dirtyCloseTitle` finally wired; Keep editing /
  Discard changes, the desktop's sentences), a clean draft closes
  directly. The state machine is node-pure (`core/editorGuard.ts`) and
  tested (the roadmap's own line); the once-per-mount value fetch (T3)
  now also seeds the guard's opening snapshot. **The guard exposed and
  fixed a real bug**: the Pinned switch was seeded only for editGroup —
  editing a pinned item silently unpinned it on save; it now seeds from
  the row for editItem too. One deliberate deviation, recorded: read-only
  editors still ask when dirty (the desktop skips its guard only because
  it disables the fields; this app's read-only is dispatch-refusal, the
  fields stay editable).
- **The two "reported, not fixed" ledger decisions, decided and built**
  (§114): the Quick sheet's action card AND the Library's mirror now
  hide their write rows (Pin / Edit / Delete) in read-only vaults — Copy
  stays (it is a read), and a read-only folder's long-press never opens
  the card; and the dead §88 strings (`detail.shareItem`/`shareGroup`,
  unreferenced since the share consolidation) are retired.
- **Suite 278 → 311** (33 new tests: the reset's real-core round-trips —
  the world empties including EVERY backup, keepSettings both ways, the
  read-only refusal verbatim; the reset + dialog wiring scans; the
  guard's constructors incl. the pinned seed, its state machine's legal
  and illegal transitions, the dirty matrix one field at a time, the
  wiring scans; the ledger wiring scans). **Six gates green**, version
  **v0.13.0 / versionCode 14** in all five places (D52), the §78
  **instrumented** build (EXPO_PUBLIC_CLAVIS_PERF=1 — the Diagnostics
  card ships again per §110's debt), the GitHub Release carries the
  14-item owner checklist as its notes.
- **Phase 2 is CLOSED.** Next: Phase 2.5's cross-platform design session
  (custom fields + per-item visibility — no code before it).

## Build Session 20 — 2026-12-03 — Phase 2 session 2: the in-Settings import, the backups list, the §111 polish pack (no release — mid-phase)

- **Settings → Data tools grew Import backup** (§113): the document
  picker → the preview sheet (the counts, "Replacing discards your
  current N items and N groups. Merging keeps both sides.", and the
  pre-import-backup note) → **Merge** or **Replace everything** → the
  full "Imported — added N, updated N, skipped N." summary. Fragments
  merge only; the core's errors surface verbatim; the picked file lives
  at App level so the picker's background cycle can never drop it (the
  §83 lesson), and the flow reopens the session itself on return.
- **The Backups list** (§113): Settings shows the vault's sealed
  snapshots (name · date · size) with per-backup **Restore** —
  `restoreBackup` by name, "Backup “{name}” restored.", and every
  surface re-reads afterwards. Desktop parity, mobile-shaped (a flat
  column, no nested scroll).
- **The §111 polish pack** (the owner's six requests, sessions 2–3 —
  this is session 2's half): **ONE share affordance** per item/group —
  Android's own share menu (the separate Email / Messaging buttons are
  gone); **Share backup** through the same OS sheet (Save to Drive and
  Telegram Saved Messages arrive as native targets — the no-Internet
  promise intact: the OS sends, Clavis never holds the permission); the
  **stroke type-icon set** in the brand blue (distinct single-item /
  group / document-group / folder marks, dark theme included; the
  owner-picked emoji still wins); the **material Android copy icon**
  replacing the COPY text buttons (the Library rows, the member rows,
  the sheet's group rows); and **long-press row actions in the Library**
  itself — copy / pin / edit / delete, the sheet's action card reused.
- **Suite 258 → 278** (20 new tests: the import wire readers; merge and
  replace summaries over collision fixtures — added/updated/skipped
  exact, the newer side wins, nothing local is lost, the pre-import
  backup lands and restores the phone's world back; the restore-by-name
  round-trip; the wiring scans for every §111 item). **Six gates green**
  (typecheck, ESLint, test:core 278/278, lint:tokens, contrast 30/30,
  check:version v0.12.0/13 — no bump, the version rides the release
  session per the ritual).
- **Remaining for Phase 2's close** (session 3): Start from scratch
  (keepSettings, backups erased first), the dirty-close guard, then the
  full release ritual — v0.13.0 / versionCode 14, instrumented again
  (the §3.5 numbers are still owed), the 14-item owner checklist as the
  release notes.

## Build Session 19 — 2026-12-03 — Phase 2 OPENS: the report processed, the tab bar + the Trash view built (no release — mid-phase)

- **The owner's v0.12.0 device report arrived at last** (DECISIONS §110):
  items 1, 2, 5, 6, 7 confirmed pass; items 3–4 "not sure" (carried to
  the v0.13.0 checklist for re-confirmation — no failure described, so
  no fix cycle); the §3.5 numbers were not taken, and the owner's
  explicit "go next" opened Phase 2 with the measurement debt carried
  (the v0.13.0 build ships instrumented again; its checklist re-requests
  the numbers; a failed budget then re-blocks Phase 3).
- **The six owner requests, each dispositioned** (§111): the consolidated
  share pack (ONE share button → Android's native share menu; the
  Email/Messaging buttons retire), Share backup through the same OS
  sheet (Save to Drive + Telegram Saved Messages as native targets —
  **the no-Internet promise intact: the OS sends, Clavis never holds the
  permission**), the stroke type-icon set in the brand blue, the
  conventional Android copy glyph, and long-press row actions in the
  Library — all in **Phase 2's polish pack** (sessions 2–3); **custom
  fields + per-item visibility** (both platforms, the owner's
  postal-code case) go to the NEW **Phase 2.5** — a cross-platform
  design session first (the vault format is the desktop's; old readers
  strip unknown fields), no code before it. The desktop direction is
  recorded in the Clavis repo.
- **Phase 2 session 1 built** (§112): the bottom tab bar
  (Library/Trash/Settings per SPEC §3.1), the §99 key button in the bar
  (the Quick sheet from ANY tab; the header button stays), and the Trash
  view (Restore / Delete forever / Empty trash, §8.2's exact sentences).
  The editor and the Quick sheet moved to the tab shell (they overlay
  any tab now); Settings is a tab (the old header button + swap-over
  screen are gone); back returns to the Library from the other tabs.
  Suite **247 → 258** (the trash derivation + the real-core
  restore/purge/empty round-trips + the wiring scans); the §89 census
  9→10; a latent time bomb in the §85 fixture defused (its 2026-11-20
  trash dates would have been eaten by the 30-day purge after 2026-12-20
  and broken the gate).
- **Six gates green** (typecheck, ESLint, `test:core` 258/258,
  `lint:tokens`, `check:contrast` 30/30, `check:version` v0.12.0/13 —
  the v0.13.0 bump rides the release session per the ritual). **No
  release this session** — Phase 2 continues: import + the backups list +
  the polish pack (session 2), reset + the dirty-close guard + the
  ritual (session 3).

## Build Session 18, continued — 2026-12-03 (early hours) — the gate opens empty a SECOND time: the report is still awaited

- **The continuation prompt arrived as Session 17's next-session template
  again — the 7-item checklist and the §3.5 protocol restated as literal
  ellipsis placeholders, no verdict, no numbers** (DECISIONS §109). The
  release APK's download count is **still 1** (the §106 verification
  round-trip itself, re-checked live this session), so the v0.12.0
  install — the only place the Diagnostics card exists — has not
  happened yet. The §102/§108 precedent holds: **the gate stays shut,
  Phase 2 stays blocked, nothing builds** — no code, no version bump,
  no release.
- **State re-verified end to end on a second fresh re-clone** (the
  sandbox reset again): both repos re-cloned with the PAT (used
  ephemerally, never printed, never committed); `main` 3d0b817 =
  remote; tag `v0.12.0` live at 81f1678; the GitHub Release + asset
  read back intact; the six gates green at HEAD — typecheck, ESLint,
  `test:core` **247/247**, `lint:tokens`, `check:contrast` 30/30 AA,
  `check:version` (v0.12.0 / versionCode 13).
- **Waiting on the owner (unchanged, the only input that matters):** the
  v0.12.0 report — one line per checklist item or "all pass", plus the
  §3.5 numbers (5 runs; median + worst per budget). A fill-in reply
  template rides the session report; the full protocol rides the
  release notes.

## Build Session 18 — 2026-12-02 (night) — the device gate HOLDS: no report attached, Phase 2 stays blocked

- **The v0.12.0 device-gate session opened with no owner report
  attached** (DECISIONS §108): the session prompt is Session 17's
  next-session template — the 7-item checklist and the §3.5 protocol
  restated, with the branch table for processing a report — not a
  filled-in report. The release APK's download count (1 — the §106
  round-trip itself) says the v0.12.0 install likely hasn't happened
  yet. Per §102's precedent and the roadmap's law (§1's sequencing
  rule, §4's item 1, §100's budget rule), the gate holds: **Phase 2
  does not open**, and nothing builds this session — no code, no
  version bump, no build, no release.
- **State verified end to end on the fresh re-clone** (the sandbox
  reset ate the Android SDK and the local artifact — irrelevant to the
  release channel): `main` 5e2968b = remote; tag `v0.12.0` live at
  81f1678; the GitHub Release and its asset read back intact (notes
  carrying the checklist + protocol); the six gates re-run green at
  HEAD — typecheck, ESLint, `test:core` **247/247**, `lint:tokens`,
  `check:contrast` 30/30 AA, `check:version` (v0.12.0 / versionCode
  13).
- **One AGENTS §8 tidy** (recorded in §108 per the session's scope
  guard): the v0.8.0 device-report screenshot — the repo's only stray
  root file, sitting there since Session 10 — filed into
  `docs/assets/2026-12-01-v0.8.0-device-report-chip-glitch.jpg`.
- **Waiting on the owner (the only input that matters):** the v0.12.0
  report — one line per checklist item, or "all pass", plus the §3.5
  numbers (5 runs; median + worst of: cold start ≤ 800 ms; visible →
  list interactive ≤ 350 ms; quick sheet first frame ≤ 350 ms). ALL
  PASS + green budgets → the §4 checkpoint completes and Phase 2
  (v0.13.0 / versionCode 14: the tab bar, the Trash view, in-Settings
  import, the backups list, Start from scratch, the dirty-close guard)
  opens. Any failure → §81.3 triage (one variable per fix), fix,
  rebuild under §78, re-release, one line of re-verification.

## Build Session 17 — 2026-12-02 (late) — the owner's answer (ALL PASS): the §11.4 gate owner-verified, v0.12.0 TAGGED + RELEASED

- **The Phase-0 checklist answer is in — ALL FIVE PASS** (DECISIONS
  §105): the copy preview never shows the value, the 60-second
  auto-clear pastes nothing, the app-switcher shows only the Clavis mask
  in all three states, the unsaved draft is gone after
  background+return, and the TalkBack golden path (search → copy →
  edit) reads sensible labels top-to-bottom — owner-verified on the
  current v0.11.1 install. The §11.4 security gate is marked
  owner-verified; Phase 0's owner-side items close (only the §3.5
  numbers remain, taken at the v0.12.0 device gate per §100; the D59
  mitmproxy proof stays skipped — the static aapt proof stands).
- **v0.12.0 — the Quick sheet release — is OUT** (the roadmap §3
  ritual, Phase 1's release per §101/§106): the six gates re-run green
  (typecheck, ESLint, `test:core` **247/247**, tokens, contrast 30/30,
  version); the §104 instrumented artifact re-verified intact (aapt:
  versionCode 13 / 0.12.0, VIBRATE-only, NO INTERNET, arm64-v8a only;
  apksigner: the v0.1.0–v0.11.1 lineage cert); tag `v0.12.0` on this
  session's commit; the GitHub Release published per §73 with the APK
  (`clavis-mobile-v0.12.0.apk`) and notes carrying the v0.12.0
  device-gate checklist + the §3.5 measurement protocol.
- **What ships in v0.12.0** (built in Session 16, §102–§103, released
  here): the Quick sheet end to end — Recent-first empty query (M-03
  closed), drill-down (subfolders first, member keys), tap-to-copy with
  the in-row ✓ + 500 ms auto-close + the success haptic (X-08 closed,
  the VIBRATE permission finally wired), long-press row actions with
  the Undo toast, masked previews only, the header key-button summon;
  plus the §100 perf instrument (the Settings → Diagnostics card) and
  the quick-sheet marks.
- **Verification:** gates green at the tag; the artifact
  aapt/apksigner-verified; the release page + asset verified
  post-publish. **NOT VERIFIED (the next session's input):** the sheet
  on a device — the v0.12.0 device-gate checklist (in the release
  notes) + the §3.5 numbers (force-stop, reopen ×5, read Diagnostics;
  median + worst) — a failed budget blocks Phase 2's open (§100).

## Build Session 16 — 2026-12-02 (evening) — Phase 1 builds: the Quick sheet; v0.12.0 artifacts exist, the release is WITHHELD

- **The Quick sheet is BUILT** (Roadmap Phase 1, M-09/M-10/M-03/M-71 + the
  M-12 haptic, X-08 closed; DECISIONS §102–§103): the core's shipped
  `buildTopEntries` finally wired — the sheet's empty query is **Recent
  first** (the audit's M-03 gap: the most-recently-used credential is now
  #1), pinned folders riding, topped to 10 with pinned/most-used; a query
  searches every entry, unpinned folders included; section headers
  "Recent" / "Pinned & frequent". The sheet is a bottom-anchored Modal:
  search on top, single-line rows (masked previews, shared chip, folder
  glyphs), tap = copy (items) / drill (folders + groups, with an explicit
  "Copy group" affordance), long-press = the action card (copy / pin /
  edit / delete — the Undo toast lands on the Library beneath), system
  back pops one drill level then dismisses; inside a folder the subfolders
  list first, inside a group the members carry their dotenv keys
  (AutoKey + DedupeKeys). Copy feedback: in-row ✓ ~1.4 s, sheet
  auto-close 500 ms, **success haptic** (react-native `Vibration` — the
  VIBRATE permission finally wired, no new dependency), the secret-note
  toast in-sheet. The summon is the Library header's key button (one
  summon point, §99; the tab-bar affordance rides Phase 2).
- **The v0.12.0 instrumented APK is BUILT and WITHHELD** (§78 build under
  §100's instrumentation): three rounds (OOM signature, the 10-minute
  foreground reaper, then BUILD SUCCESSFUL in 4m 55s); aapt-verified
  versionCode 13 / 0.12.0, VIBRATE-only (still NO INTERNET, D9),
  arm64-v8a only; apksigner-verified the same cert as v0.1.0–v0.11.1;
  the perf marks + Diagnostics card ride in the bundle. **NO v0.12.0
  tag, NO GitHub Release** — the owner's Phase-0 checklist answer is the
  only key (§101–§102: no answer was attached to the session prompt; the
  prompt-vs-roadmap release attribution discrepancy is recorded, the
  roadmap governs).
- **Tooling:** the LibraryModel gained `searchIndex` (buildSearchEntries
  — folders included; the Library list's Go-shaped index untouched);
  the Diagnostics card gained the quick-sheet rows; `quick`/`perf`
  strings candidates; runCopy/CopyOutcome exported for the sheet.
- **Verification:** typecheck (4 workspaces), ESLint, `test:core`
  **247/247** (227 + 20: Recent-first pins, drill semantics, member-key
  mapping, headers/path/masking, T3 redaction, and the D36 source-scan
  wiring guard — marks, §89 layering, the haptic call, no value fetches,
  the summon, the Diagnostics rows), `lint:tokens`, `check:contrast`
  (30/30 AA), `check:version` (0.12.0 / versionCode 13 — HEAD not the
  tag, expected; the release session tags it). **NOT VERIFIED:** the
  sheet on a device (the v0.12.0 device-gate checklist is its
  verification), and the owner-side Phase-0 checklist on the current
  v0.11.1 install (§11.4 security checks + TalkBack — the gate this
  release waits on).

## Build Session 15 — 2026-12-02 — Phase 0: the owner ratifies, the D53 tool lands (no release)

- **The owner answered the audit's eight open questions** (DECISIONS §95–§99,
  recorded verbatim-intent): the **v0.11.1 device gate is CONFIRMED** ("Yes
  those are fixed" — no v0.11.2 needed); the **roadmap is ratified** ("confirm"
  on the phase sequence and the Library/Shared/Trash/Settings tab shape);
  **X-02 resolved** — the editor shows values plaintext, always ("In editor
  mode, data are always visible"; SPEC §5.4 deviation 5.4-D1, matrix row M-22
  re-marked DEVIATION owner-ratified, Phase 4's masking item removed);
  **X-03 resolved** — the two-step delete stays ("Keep"; SPEC §5.7 deviation
  5.7-D1, M-45 owner-ratified); **the lock is SCHEDULED for BOTH platforms**
  ("No lock, then create a lock for both desktop and mobile" — Roadmap Phase 8,
  M-72 leaves DEFERRED, §80 formally expired, a direction note recorded in the
  desktop repo's docs/HANDOFF.md); Q6/Q8 delegated ("as you wish") — the
  Quick sheet gains a tab-bar summon affordance in Phase 2 (§99) and
  scan/merge stays Phase 3.
- **The D53 measurement tool is BUILT (X-05 closed)** — `core/perf.ts` +
  `perf.test.ts`: lifecycle marks `app-entry` (App-module evaluation),
  `boot-visible` (first content-screen commit), `list-interactive` (the entry
  FlatList's first layout, riding the §89 onLayout), with `quick-sheet-open`/
  `quick-first-frame` name-reserved for Phase 1; first-wins per process; flag
  `CLAVIS_PERF=1` via Expo's `EXPO_PUBLIC_CLAVIS_PERF` inline channel
  (§100 amendments recorded); Settings → **Diagnostics** card (instrumented
  builds only) shows this-launch deltas + the five-run protocol hint; §0.5
  pinned by test (timestamps only, no vault field can reach the module).
- **SPEC amendments:** §3.3 reveal line reworded; §5.4/§5.7 deviation tables
  (5.4-D1, 5.7-D1) + §11.3 mirrors (18 → 20 rows, §12.4 note); §6.1 scheduling
  note (§98); §11.2 tool description rewritten for the built instrument incl.
  the §3.5 budget reinterpretation (boot-visible → list-interactive while no
  lock ships — recorded, not silently edited).
- **Roadmap updates:** Phase 0 status header (entry criteria met, per-item
  DONE markers, exit-gate status); Phase 1 carries the instrumented v0.12.0
  build note; Phase 2 gains the tab-bar Quick-sheet affordance; Phase 4's
  masking item resolved out; **Phase 8 = the lock, both platforms (§98)**;
  P3 board renumbered Phase 9+; session mapping updated.
- **Verification:** typecheck (4 workspaces), ESLint, `test:core` **227/227**
  (215 + 12: the perf unit contract — gating, first-wins, deltas, table
  format — plus the D36 source-scan wiring guard; §89's topAlign guard letter
  widened for the §100 wrapper, invariant unchanged), `lint:tokens`,
  `check:contrast` (30/30 AA), `check:version` (v0.11.1, versionCode 12 —
  unchanged, Phase 0 ships no release). **NOT VERIFIED:** on-device anything —
  the §11.4 security pass + TalkBack golden path run on the owner's current
  v0.11.1 install (HANDOFF checklist), and the §3.5 numbers at the v0.12.0
  gate with the shipped tool.

## Build Session 14 — 2026-12-02 — the parity audit & the phased roadmap (audit session, no code)

- **Scope:** Phase 1 of the multi-session parity program — AUDIT AND PLAN ONLY.
  No app code, no dependency changes, no APK build. Both repos re-cloned fresh
  (sandbox reset): desktop at v1.16.0 (194648b), mobile at v0.11.1 (7a7316d).
- **`docs/03-PARITY-AUDIT.md`** — the evidence-cited gap matrix of Desktop
  v1.16.0 vs Mobile v0.11.1: **103 matrix rows** (C-01…C-13 core, M-01…M-90
  UI) **+ the 15-row N/A-NATIVE shell batch**. Every row cites both sides.
  Counts: **46 SHIPPED · 15 PARTIAL · 27 MISSING** (14 with the core engine
  already green) **· 8 DEFERRED · 1 NON-GOAL · 6 N/A-NATIVE**. Includes
  8 recorded contradictions (X-01…X-08 — the repo vs its own docs, recorded
  not silently fixed), the deferral re-validation (all valid; the §80 no-lock
  posture recommended for promotion once the UI is complete), and the
  top-10-gaps-by-owner-impact list (Trash #1, Quick sheet #2, shared sheets #3).
- **`docs/04-ROADMAP.md`** — the Phase 2+ program: P0–P3 tiers, **Phase 0
  (Ratify & Verify)** + Phases 1–7 (Quick sheet → data safety → shared items →
  groups/editors → findability → rich text → files in/out) + the P3 board,
  each with entry criteria, matrix-row work items, the six exit gates, the
  five-place version ritual, §78 build constraints, the GitHub-release step,
  and a concrete owner device-gate checklist per release; plus the mandatory
  between-phase re-audit checkpoint.
- **DECISIONS §90–§94** (matrix format, tier rules, the X-01 promotion of the
  §5.6 sheets to P0, deferral re-validations incl. the §80 recommendation,
  session rules) + BUILD_LOG Session 14 + this entry + the HANDOFF rewrite.
- **Verification:** none to run beyond docs — the suite is untouched at
  215/215 green at the v0.11.1 tag; working tree carries docs only.

## Build Session 13 — 2026-12-02 — the measured top-pin, release v0.11.1

- **The owner's v0.11.0 report:** "Align from the top, not center, show
  items aligned from top default." — with a screenshot: one live row
  under the Credentials chip floating centered in the scroll frame
  (~790px void above, ~890px below), although §88's flexGrow +
  justifyContent:"flex-start" shipped in that install.
- **Root cause (§89):** a justify can only order children inside a box
  that exists. On the New Architecture the scroll content node grows
  against INDEFINITE main-axis space (scroll-container semantics) — a
  short container stays content-sized and the platform floats it
  mid-frame. §88 pinned the justify but never guaranteed the container
  was tall.
- **The fix (§89):** `useTopAlignedScroll()` — measure the scroll frame
  (onLayout) and return its height as the content container's minHeight:
  a hard Yoga size floor, so the container can never be smaller than its
  frame — no slack to center in, rows stack from the top. Long content
  ignores the floor. Applied to ALL SIX vertical scrollers (library,
  detail shell, Settings, editor body, category pane, emoji grid); the
  two horizontal chip rows are exempt by design. Guarded by
  topAlign.test.ts (source scan: every vertical scroller must wire both
  halves of the hook). Suite 215/215 (211 + 4).
- **Build:** cold ~/.gradle in the twelfth-generation sandbox — three
  OOM/disk-full rounds, then a silent reaper that kills heavy in-daemon
  phases ~8–10 minutes in; beaten by pre-warming the Metro cache OUTSIDE
  the daemon (export:embed with the same args) and letting gradle replay
  — final round 1m 1s. Release v0.11.1: versionCode 12, same signing
  cert, VIBRATE-only permissions, arm64-v8a, Vazirmatn TTFs verified.

## Build Session 12 — 2026-12-02 — Farsi + share + emoji + the theme fix, release v0.11.0

- **The owner's v0.10.0 report:** "It works now." — the §87 carrier fix
  held; the v0.8.0 geometry and the §86 surface both render. Five asks:
  Farsi support with the Vazir font (English numerals), share per group
  and per item (Android share + email + messaging), top-aligned short
  lists, emoji per item/group (the full Android pack), and a good icon
  and logo. Plus: "the dark/light them doesnt work. it always is light."
- **Theme root cause (§88):** NativeWind on native compiles `dark:`
  variants to a prefers-color-scheme query resolved against the
  colorScheme observable — the compiled stylesheet has no `.dark` rule
  at all. The §86 class on the carriers was inert; dark only followed
  the OS. Fix: the stored preference now drives NativeWind's
  setColorScheme (an Appearance override; "system" clears it).
- **Farsi/Vazirmatn (§88):** Vazirmatn (OFL 1.1) embedded via expo-font
  (Android font-family XML, 400/500/600), default family through
  AppText/AppTextInput wrappers (RN 0.88 has no inheritable default).
  Latin digits stay Latin. Rode along: the `text-on-brand` kebab-case
  bug — three screens' button labels had no color since v0.10.0.
- **Share (§88):** ShareRow on every detail screen — Share (the OS
  sheet), Email (mailto:), Messaging (sms:); bodies built on demand
  (items: getValue at share time; groups: getGroupCopyText).
- **Alignment (§88):** the Library FlatList content container grows
  (flexGrow:1) with an EXPLICIT justifyContent:"flex-start" — 1-2-row
  lists pin to the top; empty states keep their own centering.
- **Emoji + icon field (§88):** optional `icon` on Item and Group
  (omitempty, §44-precedent lenient loading; icon.test.ts, 6 cases).
  The picker: an in-sheet level over unicode-emoji-json's by-group set
  (the desktop's own dataset), eight Android categories. The emoji
  replaces the drawn glyph in the EntryTile well and detail headers.
- **Icon/logo (§88):** a generated geometric key (white on brand blue,
  VLM-verified clean) — the full adaptive set + assets/logo.png on the
  Welcome landing. The drawn KeyGlyph stays on the mask (D18).
- **The sandbox saga:** the first build was verified but the environment
  reset BEFORE the push — everything existed only in the sandbox (D48
  bit for real). All §88 changes were re-applied from the conversation
  record; the rebuild needed three rounds, the last two OOMs caused by
  zombie Kotlin compile daemons surviving killed builds (740MB each) —
  kill them between rounds. APK copied out the moment it exists now.
- **Verification:** typecheck (4 workspaces), ESLint, `test:core`
  **211/211** (205 + 6 icon), `lint:tokens`, `check:contrast` (30/30 AA)
  — green before the build. APK: versionCode 11 / 0.11.0, arm64-v8a,
  minSdk 33, permissions exactly VIBRATE — NO INTERNET, same signing
  cert as v0.1.0–v0.10.0, the three Vazirmatn TTFs verified inside.

## Build Session 11 — 2026-12-01 — the v0.9.0 regression fixed, release v0.10.0

- **The owner's v0.9.0 device report:** "It became way worse… a blank
  dark page with offsetted chips and no data showing" — the search bar
  and the four chips pushed into the status bar, the header row absent,
  the body blank. The chip counts matched v0.8.0's working screenshot:
  the DATA was intact; a pure layout regression.
- **Root cause (§87):** the §86 theme carriers shipped WITHOUT flex-1.
  The carrier View became the app's registered root (and each Modal's
  root child); a root element without flex:1 is measured at CONTENT
  height — every flex-1 below it (the screens' SafeAreaViews, the
  Library's FlatList) collapsed. The FlatList took zero height (the
  blank body); the header column shifted the toolbar and chips up under
  the status bar. v0.8.0's Fragment root had each screen as a flex-1
  root child — the carrier broke that geometry.
- **The fix (one variable, §81.3):** all three carriers (App root,
  NewSheet, EditorSheet) now carry `flex-1` in both branches — a carrier
  is the LAYOUT ROOT of its host (the app root or a Modal's full-screen
  native root) and must fill it. The §86 surface (chips fix, + button,
  editor suite, Settings, DNA, Export backup) rides along for its first
  real device gate.
- **New guard (§87):** `carrierLayout.test.ts` — a node-pure structural
  scan that fails the build on any `className={dark ? … : …}` carrier
  missing flex-1 (or losing the `dark` class). 205/205 (202 + 3).
- **Verification:** typecheck (4 workspaces), ESLint, `test:core`
  **205/205**, `lint:tokens`, `check:contrast` (30/30 AA) — all green
  before the build. The APK: versionCode 10 / 0.10.0, arm64-v8a,
  minSdk 33, permissions exactly VIBRATE — NO INTERNET, same signing
  cert as v0.1.0–v0.9.0.

## Build Session 10 — 2026-12-01 — the write surface, release v0.9.0

- **The owner's v0.8.0 device report:** the data shows and works (the §85
  fix held) — but switching tabs makes the chips "over-sized and messed
  up", Settings is empty, there is no + button, and the app "hasn't the
  dna of clavis desktop". Plus the ask: "make option to build on top of an
  import, for example creating new folders, new items, etc."
- **The chip glitch, fixed at the root (§86):** the v0.8.0 chips carried
  only a min-height inside a cross-axis-stretching horizontal ScrollView —
  any re-layout after a filter switch could balloon them into the
  screenshot's tall blocks. Fixed-height pills (`h-11`) in a
  height-bounded scroller cannot blow up, by construction.
- **The editor suite (§86):** the + button (search-row, the desktop's
  toolbar) opens the NewSheet (New item / New group / New folder); the
  EditorSheet carries the desktop's field set (Name, Key + hint, Value
  (mono), Note, Category picker with INLINE folder creation, Tags, Secret,
  Pinned) over six dispatch targets — createItem, updateItem, createGroup,
  updateGroup, createCategory, createItemInGroup (the group view's "Add
  member"). Every detail gains Edit and Delete (two-step confirm); deletes
  carry the core's undoToken with §5.7's 8-second Undo toast. T3 holds:
  the only value in a sheet is the edited item's, fetched on demand.
- **Settings, filled (§86, §80-safe):** Appearance (System / Light / Dark
  over `darkMode: "class"` + the carrier-wrapper invariant — dark:
  variants are descendant-scoped; the choice persists app-locally), Vault
  (the desktop's own "Show last 4 characters", through updateSettings),
  Data tools (**Export backup** — ExportBackupString to the OS share
  sheet via expo-sharing; D7's mobile→desktop half, closing the round
  trip), About (counts + version).
- **The desktop DNA pass (§86):** pill chips with the BW primary-100
  tinted selected state, EntryTile row icons drawn in Views (key / text
  lines / layers / folder), the recessed member well, radius 8 rows and
  controls, the brand pin mark, the drawn search glyph — every value from
  the existing tokens (new tailwind slots only).
- **Verification:** typecheck, ESLint, `test:core` **202/202** (12 new:
  theme + backupExport over faithful native mocks; the round-trip test
  re-validates the shared file through ImportBackupPreview),
  `lint:tokens`, `check:contrast` (30/30). The APK (7m36s over two §78
  rounds): versionCode 9 / 0.9.0, arm64-v8a, minSdk 33, permissions
  exactly VIBRATE (+ DYNAMIC_RECEIVER) — NO INTERNET (expo-sharing adds
  none), same signing cert as v0.1.0–v0.8.0.


## Build Session 9 — 2026-12-01 — the library becomes real, release v0.8.0

- **The owner's v0.7.0 device report: the import was accepted, "but nothing
  appeared — it only imported or exported 10% of my data" + "no option is
  clickable. they just show."** The §85 probe reproduced the exact
  arithmetic against the REAL core: NOTHING was lost — the v0.2.0 library
  counted only categorized live items, hiding every uncategorized item and
  every group (documents included); a 48-entry vault rendered
  "Credentials 1 · Prompts 4 · Notes 0 · Projects 0" = 10%, and nothing in
  the screen was tappable by design (the Phase-1 slice was a static
  summary).
- **The fix:** the Library v2 — `libraryModel.ts` (pure, 12-test regression
  suite pinning the probe's scenario) builds a row for EVERY live entry
  with desktop-parity subtree chip counts (§41, items AND groups) and the
  core's own search engine; `LibraryHome` v2 renders instant search, the
  chip row (All / categories / Uncategorized when non-empty), virtualized
  rows with in-place copy, and a detail stack (system back pops, §3.2);
  `EntryDetail` adds the item detail (masked value, on-demand Reveal via
  getValue, Copy value through the service — values never cross to the UI)
  and the group detail (§40 documents via getGroupDocument, live members,
  Copy all as markdown). A completed import now SHOWS itself: the Library
  banner says "Imported N entries." (DECISIONS §85).
- **modules/clipboard-html implemented (Android)** — the one local native
  module: EXTRA_IS_SENSITIVE writes (API 33 floor), the html flavor, the
  D19 60-second native auto-clear, fail-closed everywhere (SC-10). The
  app-side adapter (clipboardPort.ts, 7-test mocked-seam suite) is the D36
  seam the service receives — copy is REAL now.
- Gates: typecheck (4 workspaces), ESLint, `test:core` 190/190,
  `lint:tokens`, `check:contrast` (30/30 AA) green before the build.
- Version 0.8.0 / versionCode 8 (D52 five-place guard). Editors (create/
  edit/delete) are the next slice — the read/copy surface ships first
  (§85's scope decision).

## Build Session 8 — 2026-12-01 — the moveSync handle mutation fixed, release v0.7.0

- **The owner's v0.6.0 device report: the import died on the landing with
  "cannot replace data file: Call to function 'FileSystemFile.moveSync' has
  been rejected. → Caused by: Destination already exists"** (read from the
  screenshot by OCR/VLM; the report's second screenshot was the §81-era
  `listitem` crash, pre-v0.4.0 — §81's whitelist stands). The backup format
  was still never the problem: expo-file-system's move REWRITES THE MOVED
  OBJECT'S URI to the destination (FileSystemPath.move: `uri = finalUri` —
  the JS File IS the native shared object). The port's park-and-swap parked
  the envelope under `toFile`, which the park itself had just rewritten to
  the KEEP path, and the swap then moved the temp ONTO the parked keep —
  "Destination already exists". Every replace rename (every data-file write
  after the first) failed; the import's pre-import save was simply the first
  second-write (DECISIONS §84).
- **The fix:** persistPort's rename re-resolves every handle per step
  (fileAt()/new File — a mutated handle is never reused), the park is
  idempotent (a post-recovery stale keep is dropped before parking), and the
  rollback uses fresh handles. A v0.6.0 device whose import failed mid-flow
  self-heals — the failed park left the envelope missing, so v0.7.0 boots to
  the landing and the next import's re-key wipe discards the leftovers.
- **A 6-test regression suite** (packages/app/src/core/persistPort.test.ts)
  runs the real port + real core over a faithful in-memory mock of
  expo-file-system/next — uri mutation and the "Destination already exists"
  refusal included: the §84 replace, the full import flow (New →
  ImportBackup(replace) → reopen), crash recovery both ways, the idempotent
  park, and the rollback. Verified both directions: the suite reproduces the
  device's exact error against the pre-fix port; 171/171 green against the
  fix. vitest now includes the app-side node-pure suite (D36 discipline —
  native seams tested through mocks).
- Gates: typecheck (4 workspaces), ESLint, `test:core` 171/171,
  `lint:tokens`, `check:contrast` (30/30 AA) green before the build.
- Version 0.7.0 / versionCode 7 (D52 five-place guard).

## Build Session 7 — 2026-12-01 — the import race fixed, release v0.6.0

- **The owner's v0.5.0 device report: importing a desktop export ended on
  the load-failed panel.** The backup was never the problem — a desktop
  v1.16.0 `clavis-backup-*.json` (nested categories, shared + secret items,
  a rich-text document group) was verified this session to validate and
  import through the mobile core byte-for-byte. The screen was lied to by a
  race: on Android the SAF picker is a separate activity, so picking the
  file fired background→mask→active, and the mask→active handler re-ran
  `boot()` concurrently with the in-flight import — whose commit phase
  wipes the vault, re-keys, and rewrites. The concurrent `openVault()` read
  the pre-wipe key, hit the wiped envelope, and classified the phantom as
  `loadfailed`, overriding the import's `ready` (DECISIONS §83).
- **The fix:** a bootstrap flow in flight owns the state machine — the
  mask→active boot is suppressed while the flow is busy; the import flow
  itself restores its asking screen (landing / key-loss) on every
  non-terminal exit with its error, and both flows route unexpected throws
  to the load-failure panel so the mask can never strand. The disk was
  never corrupted by the race — if the v0.5.0 import completed on the
  device, v0.6.0 opens straight into the imported library.
- **§81's whitelist confirmed:** the report's screenshot was the old
  `listitem` crash (pre-v0.4.0); RN 0.88.1's `AccessibilityRole` enum ships
  `ALERT` (and `LIST`) — the error banners' `accessibilityRole="alert"` is
  safe and unchanged. Only `listitem` was ever the crasher.
- Gates: typecheck (4 workspaces), ESLint, `test:core` 165/165,
  `lint:tokens`, `check:contrast` (30/30 AA) green before the build.
- Version 0.6.0 / versionCode 6 (D52 five-place guard).

## Build Session 6 — 2026-12-01 — the landing is the home until the vault has content, release v0.5.0

- **The owner's v0.4.0 device report: the app opens, no crash — but it opens
  on the empty Library home instead of the landing.** The device holds the
  untouched starter vault the v0.2.0 tap-then-crash wrote, so §80's
  straight-in rule opened it. DECISIONS §82: an EMPTY vault (no items, no
  groups) is pre-setup — boot now opens silently, probes, and shows the
  Welcome landing for it, exactly like no vault at all.
- **The landing labels are the owner's exact new words:** "Create a new
  vault" / "Import from backup" (v0.2.0's "Create new Clavis" / "Import
  from Backup" retired).
- **No re-asking within a process:** after an explicit create/import the app
  stays in the library across background→return cycles (explicitSetupRef);
  a cold start with a still-empty vault lands on the Welcome screen again
  (this slice's only path to content is the landing's import).
- Key-loss and load-failure routes unchanged (D21 / §5.11); no other
  behavior moved (§81.3 scope discipline).
- **Release v0.5.0:** versionCode 5, same signing cert (installs over
  v0.1.0–v0.4.0), permissions still exactly VIBRATE (aapt-verified), still
  NO INTERNET (D9). Built by §78's protocol on a from-zero SDK rebuild
  (see BUILD_LOG saga round five).
- Gates: typecheck/lint/lint:tokens/check:contrast green, test:core
  165/165, check:version green at tag v0.5.0. NOT VERIFIED: the device run
  itself — the owner's v0.5.0 install is it. §3.5 unmeasured; iOS NOT
  VERIFIED (§63).

## Build Session 5 — 2026-12-01 — the real crash found and fixed, release v0.4.0

- **The owner's v0.3.0 report carried the project's first stack trace
  (DECISIONS §81) — and it exonerated biometrics entirely:**
  `JSApplicationIllegalArgumentException: Error while updating property
  'accessibilityRole' of a view managed by: RCTView`. The crasher of all
  three device reports was LibraryHome's category list carrying
  `accessibilityRole="list"`/`"listitem"` — iOS/web-only values that
  Android's ReactAccessibilityDelegate hard-rejects at view mount. v0.1.0
  and v0.2.0 crashed AFTER the biometric prompt succeeded; v0.3.0 (no
  prompt) crashed the moment the list mounted. The §79/§80 crash theories
  were wrong about the mechanism (the removals stand on their own terms).
- **The fix is one prop deletion in one file:** the two role props are gone
  (rows keep `accessibilityLabel`); every remaining role in the app
  (button/header/alert) is inside Android's whitelist. Nothing else moved —
  a crash report gets ONE variable changed per install (§81.3).
- **Release v0.4.0:** versionCode 4, same signing cert as v0.1.0–v0.3.0
  (installs over them), arm64-v8a, ~28 MB, permissions still exactly
  `VIBRATE` (aapt-verified), still NO INTERNET (D9). Built by §78's
  protocol on a from-zero SDK rebuild (see BUILD_LOG saga round four:
  `platforms;android-37.0` is the new package name; the CMake parallelism
  cap is mandatory from round 1).
- Gates: typecheck/lint/lint:tokens/check:contrast green, **test:core
  165/165**, check:version green at tag v0.4.0. NOT VERIFIED: the device
  run itself — the owner's v0.4.0 install is it; expected: straight into
  the vault list, no prompt, no crash. §3.5 unmeasured; iOS NOT VERIFIED
  (§63).

## Build Session 4 — 2026-12-02 — biometric out of Phase 1 (§80), release v0.3.0

- **The owner's v0.2.0 device report drove the removal (DECISIONS §80):**
  with the opt-in lock toggled on, the app still prompted for biometric
  unlock and crashed. **v0.3.0 has NO biometric surface at all — the
  objective is a working MVP; security options return in a later phase,
  designed against a working app.**
- **The removal is total:** expo-local-authentication uninstalled (no
  biometric API exists in the project), the lock screen, the LOCKED phase,
  the settings module and the toggle deleted; `openVault()` opens straight
  in. Settings keeps only the version stamp (D52). A stale v0.2.0
  `settings.json` on the device is inert — nothing reads it.
- **Permissions shrank to exactly `VIBRATE`** (aapt-verified): the
  USE_BIOMETRIC/USE_FINGERPRINT family is no longer requested and is
  hard-blocked in the production manifest; the iOS Face ID usage string is
  gone. **Still NO INTERNET (D9).**
- **Release v0.3.0:** versionCode 3, same signing cert as v0.1.0/v0.2.0
  (installs over them), arm64-v8a, built by §78's protocol (new finding
  in BUILD_LOG: the sandbox reaps every process at shell-call end — only
  repeated foreground rounds can converge a build).
- Gates: typecheck/lint/lint:tokens/check:contrast green, **test:core
  165/165**, check:version green at tag v0.3.0. NOT VERIFIED: the device
  run itself — the owner's v0.3.0 install is it; §3.5 unmeasured; iOS
  NOT VERIFIED (§63).

## Build Session 3 — 2026-12-01 — the lock inversion (§79), first-run landing, release v0.2.0

- **The owner's v0.1.0 device report drove a redesign (DECISIONS §79):** the
  app crashed at the fingerprint prompt on the POCO — v0.1.0's double-gated
  unlock (authenticateAsync + a requireAuthentication keystore item) is gone.
  **v0.2.0 opens normally by default: no PIN, no fingerprint.**
- **The lock is opt-in:** Settings → "Lock with fingerprint" (default off,
  `settings.json`); when on, ONE prompt with device-passcode fallback gates
  the open; the lock screen carries a "Turn off the lock" escape so nobody
  is locked out of the settings. The key item is stored plainly
  (`KeyPort.requiresAuth` relaxed to `boolean`).
- **First run is the owner's exact landing:** "Import from Backup" (desktop
  clavis-backup .json or fragment — validated in memory before any disk
  change, then `ImportBackup(replace)`) | "Create new Clavis" (starter
  vault). The key-loss screen gains the same import exit.
- **Release v0.2.0:** versionCode 2, same signing cert as v0.1.0 (installs
  over it), permissions identical (biometric + vibrate, NO INTERNET —
  aapt-verified; document-picker added none), arm64-v8a, built by §78's
  protocol in the rebuilt sandbox (two new findings recorded in BUILD_LOG:
  lingering Kotlin compile daemons are the OOM source; `~/.gradle/jdks` is
  a 503 MB unused auto-download).
- Gates: typecheck/lint/lint:tokens/check:contrast green, **test:core
  165/165**, check:version green at tag v0.2.0. NOT VERIFIED: the device
  run itself — the owner's v0.2.0 install is it; §3.5 unmeasured; iOS
  NOT VERIFIED (§63).

## Build Session 2 — 2026-12-01 — core complete, app shell, release v0.1.0

- **Release v0.1.0** — the first GitHub Release with the APK (§73): arm64-v8a,
  ~28 MB, signed (V2), minSdk 33/targetSdk 36/versionCode 1; **permissions are
  exactly biometric + vibrate — no INTERNET: D9 enforced at the OS level.**
  Built locally in the sandbox (JDK 21 + Android SDK; §73's protocol, §78's
  constraints and fixes).
- **Core parity complete (§9.4 map):** service.ts (39-action dispatch, D12
  redaction, stateMap memo; 17/17 mirrors) + types.ts; search (Go engine +
  frontend folders/Recent folded; 6 Go + 16 frontend mirrors + 5 mobile pins).
  **Suite 165/165.**
- **Support packages:** tokens.ts (124 tokens, desktop palette verbatim) and
  strings (63/65 §8.2 keys) — both style gates REAL and self-tested (30/30 AA).
- **The app shell:** Expo SDK 58 / React 19.3 / RN 0.88.1 / NativeWind 4.2.7 —
  lock screen (biometric-gated key unwrap, D17/D20), starter vault home (D22),
  key-loss + load-failed screens (D21/§5.11), background mask + session dispose
  (D18), envelope-sealing PersistPort adapter (ARCH §2/D35), dark mode follows OS.
- **Build track:** app.config.ts (D60 floors), eas.json (D49, dormant per D62),
  withAndroidSigning plugin (§73), tools/check-version.mjs (D52 five-place guard).
  DECISIONS §73–§78.
- Not verified (honest): no device run yet — the owner's v0.1.0 install from the
  Release is the first device test; §3.5 gates unmeasured; iOS NOT VERIFIED.

## Pre-build Q&A + Build Session 1 — 2026-11-30 — owner answers; implementation begins

- The owner answered the six pre-build questions (DECISIONS §60–§66): Android 13 floor,
  iOS 17 nominal (§60); styling delegated — NativeWind, optimizing for maintenance and
  iteration (§61); **no store release in v1** — EAS-built release APK sideloaded on the
  owner's single device (§62); fleet = one POCO M2012K11AG, personal use (§63);
  baseline stays desktop v1.16.0, co-development comes after mobile v1 (§64); Expo SDK
  pinned between phases (§65); defaults confirmed (§66).
- **Build Session 1 result (core parity suite — kick-off items 1–3; items 4–5
  deferred to Build Session 2):** the §9.1 skeleton with all five gates green;
  packages/core complete for this slice — model, normalize, store, tombstones,
  import, fragment, shared, richdoc, exchange (dotenv/markdown/safe), the envelope
  (D32–D35, concretized as §69), and the marshal shim with its own pins.
  **121/121 tests: 97 Go test functions mirrored verbatim across five files
  (store 51, fragment 12, shared 13, richdoc 4, exchange 17), zero skipped, zero
  parity bugs; plus 19 envelope pins and 5 marshal pins.** Core port conventions
  recorded as DECISIONS §67–§72 (sync store/port, cross-file method mapping,
  envelope format, Go↔JS fidelity shims, port economy + dead-code policy,
  test-mirror conventions). Not done (honest): the app shell, EAS, any device
  run — Build Session 2 starts there. Full detail in BUILD_LOG.md.

## Session 4 — 2026-11-30 — Build, packaging, testing & the final assembly

- **Recovery #2:** the local spec set (Sessions 1–3) was lost again — the environment was
  wiped and nothing had ever been pushed to GitHub. Reconstructed the full set from the
  v1.16.0 sources (re-verified against the desktop repo, not from memory) and the
  citations embedded in the surviving session prompts; all prior DECISIONS entries now
  carry *(rc2)*. **From this session on, the spec set lives on GitHub
  (`assadigit/clavis-mobile`) and must be pushed at the end of every session** (D48 note).
- **SPEC §10 (build, packaging, deliverables):** EAS as the fixed channel — exact
  `eas.json` profiles (development/preview/production with `autoIncrement: false` and a
  repo-owned five-place version guard), `app.config.ts` (scheme `clavis://`, Face ID usage
  string, `USE_BIOMETRIC`, the no-clipboard-permission statement, production Android
  builds **without INTERNET**), CNG/prebuild policy (no committed `ios/`/`android/`),
  clipboard-html autolinking, generated icons/splash, the versioning lineage and what a
  schema break would mean, **no OTA in v1** (D50), store listings + owner README as
  deliverables, and the concrete definition of done.
- **SPEC §11 (testing & acceptance):** the four layers — the mirrored core parity suite
  (all files, all pins, the 39-action matrix, envelope tests), the §3.5 performance-gate
  protocol (device tiers, timestamp instrumentation D53, 5-run median+worst, results in
  BUILD_LOG), the parity checklist (all 18 deviation rows mirrored + the desktop §10
  checklist adapted with the desktop v1.16.0 export fixture), and the a11y + security
  audit (VoiceOver/TalkBack golden paths, 44 dp, contrast, on-device security checks,
  key-loss simulation, the proxy-capture proof of no-network D59). Ends with the
  all-must-be-true release gate and the kill criteria (D57).
- **SPEC §12 (out of scope & roadmap):** the Phase 1/Phase 2 board (D8 row one; zip
  import/export, screenshot-block toggle, per-locale chunks, RTL mirroring, tablet polish,
  widget/tile as candidates or study candidates), deferred desktop features with one-line
  reasons, permanent non-goals (cloud sync, accounts, autofill, extension, wearables,
  multi-vault, format change), and the **final assembly pass — executed and passed**
  (result recorded in SPEC §12.4).
- **DECISIONS §49–§59:** EAS channel; no-OTA; CNG; versioning ritual; perf tool; generated
  assets; store metadata; owner README; kill criteria; Phase 2 board; the proxy-proof
  protocol.
- **Spec of record:** SPEC v1.0.0, status **Complete** — all authoring-plan rows ✅. This
  closes the four-session spec arc; implementation begins with the Phase 1 kick-off
  prompt (HANDOFF.md carries it).
- **Continuation note (same day, honest correction):** the Session-4 context was lost a
  third time — after every file and the local commit (`30cbaaa`) were complete but
  before the end-of-session push ran. The continuation pass re-verified all files
  intact (git blob SHAs), corrected HANDOFF.md's premature "pushed" claim, and hit a
  new blocker: the GitHub plugin token cannot create repositories (403). Owner action:
  create `assadigit/clavis-mobile` (private) on github.com; the push then runs as the
  next session action. Rule sharpened (D48): push the moment the last file is
  committed — before the wrap-up prose, not after.
- **Continuation note 2 (same day, resolution — the push happened):** the owner created
  `assadigit/Clavis-mobile` (private, empty) on github.com and provided a PAT for the
  push. The full history (`30cbaaa` → `052c173` → `98ef6c5`) was pushed to `main` over
  git HTTPS and verified: `ls-remote` HEAD == local HEAD, fetch-back `diff --stat`
  empty, and a plugin read-back (commit + blob SHAs match) over an independent auth
  path. The PAT was used ephemerally (temporary askpass, never written to any file or
  config); the owner may revoke it. **Spec set v1.0.0 now lives on GitHub — the
  four-session spec arc is fully closed.**

## Session 3 — *(rc2 reconstruction; originally ~2026-11-29)* — Envelope, monorepo & toolchain; first recovery

- **Environment loss #1** occurred late in or after Session 2; Session 3 reconstructed
  Sessions 1–2 grounded in the v1.16.0 sources, marked the entries *(rc)* (D48), and
  recounted the dispatch surface to **39 actions** (D45; the "38" shorthand was wrong).
- Fixed the data architecture: the `clavis-mobile-envelope` (AES-256-GCM via
  `@noble/ciphers`, byte-exact `clavis-data.json` payload, AAD, nonce freshness — D32/D33),
  the wrapped-key hierarchy (D34), the sandbox layout with sealed backups (D35), and the
  key-loss screen semantics (D21).
- Defined the monorepo: Bun workspaces, `tsconfig.base` strict, Vitest, the ports (D36),
  `packages/{core,app,strings,tokens}` + `modules/clipboard-html` (D37), the parity test
  naming (D43), the CI gates (D42), `clavis/no-literal-strings` (D47), and the strings
  policy + §8.2 key table (D38).
- Expanded 02-ARCHITECTURE's trust boundaries to T1–T8 (SPEC §6.5) and wrote SPEC §9.

## Session 2 — *(rc2 reconstruction; originally ~2026-11-28)* — Data & security architecture

- The lock & key model: biometric unlock at cold start (D17), re-lock on background with
  app-switcher mask and state clearing (D18), `requireAuthentication` key wrapping (D20),
  the dedicated key-loss path (D21).
- The mobile clipboard contract: the local `modules/clipboard-html` module concept (D31),
  per-OS sensitivity equivalents, fail-closed, and the mobile-only 60-second auto-clear
  (D19).
- Import/export as the only sync (D7/D23/D24) with SPEC §5.8 and the vault-move flow
  (§5.8.3); performance budgets (D25); token/contrast gate ports (D26); a11y baseline
  (D28); virtualization (D29); the snapshot store (D30).

## Session 1 — *(rc2 reconstruction; originally ~2026-11-27)* — Product & UX body

- Mission, stack (Expo + RN + TS; the Go core ported to TypeScript — D1/D2), the four
  fixed constraints (D3/D6/D7/D9 + the redaction envelope D12), the 41-row inventory
  scope split (D4), the app shape: Library home + Quick sheet (D5), the interaction map
  (D10/D11), editors (D13), search parity (D14), settings adaptation (D15), empty/error
  states (D16), and the Phase 1/2 shared-feature split (D8).
- Wrote SPEC §0–§3 and the §5 body against the desktop's SPEC/DECISIONS.

## [v0.34.0] — §139 the eleven-asks round, part one (2026-12-22; Release 492776215, the tag at cd87af6)

- **A1 (M1): Collapse all / Expand all** beside the sort picker — the desktop's verb, the two-tap snapshot restore.
- **A2 (M1): the search field freed** — the scope sentence retired on both surfaces; the placeholder shows completely.
- **A6 (M1): the search-match snippet rows** — the matched line with the keyword accented; secret/masked hits keep the neutral "Matched in secret value" label, never a snippet.
- **A3 (M2): the detail's always-on set is Copy / Share / Delete** — every export rides behind one "Export…" disclosure; "Copy value" is just "Copy".
- **A5 (M2): the copy/share glyphs** beside their labels.
- **A10 (M2): the Icon | Emoji switcher** — one side active, picking one clears the other.
- **A11 (M2): the name placeholder** suggests "e.g. Postal code".
- **A4 (M3, 2c6aaa3): the visibility default flips to FULL** — absent visibility reads full on the phone ("by default nothing is secret, so show all of it, only redact it when user turned on a toggle"); Masked is now an explicit choice (the spelled level, saved as such — the trap fixed); Partial unchanged; the vault format unchanged; the desktop keeps its own default (the cross-client read asymmetry is §139's flagged record).
- **A8 (M4, 3bb7451): Vazirmatn on every Farsi content** — the rune-wise font rule: Farsi script in any content input renders Vazirmatn (the value, the env/doc paste boxes, the field values, the document editor, the shared-scan lines); Latin keeps the monospace secret voice.
- **The flight:** the D52 five-place stamp + build-all.sh's guards (the stale :152 message fixed, the §130 class) + release-v0.34.0.yml armed + the v0.33.0 copy's push trigger retired the same push; run 51051333715 all green; Release 492776215; releases/latest → v0.34.0; the APK 30,561,413 bytes, sha256 c9020d931821c7d5d3cc62d0a8e0e23e28741bbb1a4f7b5ad745d7d1b373dc9f byte-verified. **Rides the next release (pre-declared in the notes + the tag message): A9 the Farsi-numerals preference, A7 the vault remove/Delete repair.**

## v0.46.0 device report round (DECISIONS §174, 2026-12-27)

- perf: the sealed write's base64 batch (104→38 ms/MB), the search join's Set (O(pool×rows)→O(n)), the stable model getter (no more double rebuilds per unrelated render), the memoized rows.
- the favorited star is FULLY FILLED (the brand pair) and the star tap heals EVERY tab (the favorites-delay staleness fix — the shell model was the stale surface).
- the bottom bar stops shifting: the root provider's synchronous initialWindowMetrics + insets-driven shell padding.
- the rich-doc toolbar: two full-width rows of five, 48dp boxes, the floor in the box itself.
- the emoji probe is self-validating (an empty picker is structurally impossible); both picker levels reachable from either avatar state.
- the tree's section-start margin 6dp; drag-above-the-list = insert first.
- fields-only items save (the desktop's §59 case); the per-field emoji icon (the optional CustomField.icon — old vaults re-save byte-exact).
