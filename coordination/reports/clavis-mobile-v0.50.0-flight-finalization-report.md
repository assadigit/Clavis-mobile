# The v0.50.0 flight — Finalization Report (the release session + the desktop half)

**Session identity:** the owner's orders — "Release." (the mobile's v0.50.0 lane) and "Then after release, make sure both clavis mobile, pc will benefit from them. For Clavis Desktop, the only needed changes, would be adding this new pack of logos/icons" (the desktop port + release). Executed per both repos' conventions.

**Repo / branch / HEAD (mobile):** assadigit/clavis-mobile · `main` · **fb5e75c** (the flight close; fetch-verified origin/main parity).

## The commits this session produced (all pushed, all verified on the remote)

| Repo | SHA | What |
|---|---|---|
| mobile | `f29439c` | The arming push — the D52 five-place stamp 0.50.0/63/63 + build-all.sh's guards SAYING the pair + the APK copy name + release-v0.50.0.yml ARMED (the v0.49.0 trigger retired) + the notes + **THE §192 KEYSTORE DEFERRAL** (keys/ untracked; the workflow restores the SAME key from the repo's four GitHub Actions secrets; the withAndroidSigning doctrine comment rewritten; the plugin itself untouched) |
| mobile | `fb5e75c` | The flight close — DECISIONS §193 + the CHANGELOG flight entry + the HANDOFF FLOWN record with the next-session prompt (the device verdict + the desktop half) |
| desktop | `418d93e` | The Iran Icons division, ported whole (70 marks, the generator + vendored sources, IranGlyph + the chain, the picker's twelfth tab, the both-script search, the ink flips, the 8 rasters, +8 pins, the five-place stamp → 1.57.0) |
| desktop | `v1.57.0` (tag) | The annotated tag carrying the round record — the fifth version seat; the tag-driven release.yml builds + publishes |

## The flight evidence (mobile v0.50.0)

- Run **53065206861 ALL GREEN FIRST FIRING** (created 00:53:16Z at f29439c; the Release published 01:01:45Z).
- The keystore-restore step's own log: "keys/ restored from the repo secrets (same key material — the 71c9add3 lineage continues)"; the guards: versionCode='63' / versionName='0.50.0'; **V2 Signer SHA-256 71c9add3…1359 — the SAME key as every previous release** (existing installs update normally).
- The annotated tag **v0.50.0** (tag object fa3b141) at f29439c; **Release 505995064** live with the notes + the APK asset.
- The APK independently re-downloaded: **39,633,497 bytes, sha256 80696226e538155e6f802ed6a4dd2c29cf71d95e1df4a2e1434287c58bb411ee, byte-identical to GitHub's own asset digest (True)**; the container sanity-checked (670 entries, AndroidManifest.xml + classes.dex); releases/latest → v0.50.0; the owner's copy at download/Clavis-v0.50.0.apk.
- The lane did NOT re-fire on the docs-only close push (fb5e75c); exactly one live push trigger (release-v0.50.0.yml).
- The four secrets set and verified BEFORE the arming push (Secrets:write via the API, never logged in any tracked file).

## The desktop port evidence (v1.57.0)

- All six frontend gates on the final tree: build (tsc + vite) · vitest **944/944 (76 files)** · lint:tokens clean · lint:strings 128 files zero literals · lint:jsx OK · contrast 87/87 AA. Go untouched.
- Verified live in the dev harness through the REAL app: the twelfth tab «نمادهای ایرانی» LAST, 70 cells (62 svg + 8 raster img), the «ملت» search → the بانک ملت pick → the editor's tile carries the IranGlyph; light + dark + فارسی/RTL (dir=rtl, the fa labels); both grids judged **RENDER OK** by a vision model. Four captures in the desktop's docs/assets/2027-01-01-iran-*.png.
- The port's own find, recorded (§228): the research agent's late delivery had re-added two unreadable wordmark SVGs into the vendor dir after the mobile's last generation — deleted on the desktop side.
- The release: the annotated tag v1.57.0 pushed → the tag-driven release.yml builds BOTH Windows artifacts (Clavis-Portable-1.57.0.exe + Clavis-Setup-1.57.0.exe) and publishes to the Release. **The workflow's known limit: the human smoke test on a clean Windows machine — the owner's update-and-open walk is the final acceptance.**

## Preservation audit (both repos)

- Mobile: fetch-verified parity at fb5e75c; the tree clean; no stashes; no local-only commits; no token in any tracked file (the `github_pat_` match is the repo's own pre-existing detection regex in scripts/m4-safety-sweep.py); zero armed paths touched outside the arming commit (which is the one authorized touch).
- Desktop: fetch-verified parity at 418d93e + the tag; the tree clean; no stashes; credentials used, not stored.
- Outside the repos, intentional: the /tmp render iterations (VLM contact sheets; their content of value is summarized in the records + the four committed captures) and the /iran-icons-research workspace (its MANIFEST.md provenance summarized in both repos' vendor READMEs). The owner's APK copy at download/Clavis-v0.50.0.apk (sha256-verified).
- **Unpreserved work: NONE.**

## Remaining tasks, dependencies, blockers

- The owner's device walks: **v0.50.0 mobile** (the checklist rides its Release notes: the search ✕ → the editor hold → the bigger tile → فارسی → «نمادهای ایرانی») — one walk covers the open v0.47.0/v0.48.0/v0.49.0/v0.50.0 verdicts cumulatively; **v1.57.0 desktop** (update + open the picker + the «نمادهای ایرانی» tab + a pick).
- The deferred keystore decisions (the owner's, explicitly deferred): the git-history purge + the key rotation. The passwords must be treated as public knowledge until rotated.
- سامانه ثنا's icon returns the day a source lands (one manifest line + one file, both repos).
- No blockers.

## Continuation decision

**No continuation session is required for the shipped work.** Both releases are flown and verified; the only remaining events are the owner's own device walks and the deferred keystore decisions (owner-side). The next session is whatever the owner orders — the paste-ready prompts ride both HANDOFFs.

**Verdict: PRESERVED — SAFE TO CLOSE.**
