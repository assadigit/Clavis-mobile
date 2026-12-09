## Build Session 40 addendum — round 5 ({{DATE}}, the runner war): v0.22.0 SHIPPED — the release pipeline moved to GitHub-hosted runners

- THE RECYCLE ate the round-4 box mid-flight (the addendum above recorded
  it IN FLIGHT; this round's window audited from the remote: no tag, no
  release, and NO APK ever landed in any download/ — the box's
  `scripts/build-all.sh` (the pkill/1536m/in-process fixes) and
  `create-release.py` died with it, the recipe surviving only as prose —
  the same loss twice).
- THE MOVE (§123, the decision this round): the release half now runs on a
  GitHub-hosted runner, from scripts committed to THIS repo —
  `.github/workflows/release-v0.22.0.yml` + `scripts/build-all.sh`
  (the six gates, the production prebuild, the §40 memory guards embedded,
  aapt/apksigner verification) + `scripts/create-release.py` (the tag, the
  D52 guard with `--require-tag`, the Release, the asset, the
  server-served digest re-check) + `scripts/graft-ledgers.py` (this very
  append) + `scripts/report-status.py` (a failed run writes STATUS.md
  back to the repo — the repo itself is the report channel). The war is
  over structurally: no more per-box toolchain rebuilds, no recipe lost to
  a recycle, the fallback (`bash scripts/build-all.sh` on any capable box)
  reading the same source.
- THE FACTS: the APK {{APK_BYTES}} bytes, sha256 {{APK_SHA256}}; aapt
  versionCode {{VERSION_CODE}} / {{VERSION_NAME}} / minSdk {{MIN_SDK}} /
  {{ABI}} / INTERNET absent (D9's production block held); apksigner V2
  cert {{CERT}}… (the §73 lineage — installs over every prior release).
  **Release {{RELEASE_ID}} live at {{RELEASE_URL}}**, the asset
  `{{ASSET_NAME}}` uploaded and the server-served digest byte-identical
  to the build; releases/latest returning {{TAG}}. The run: {{RUN_URL}};
  the built tree {{HEAD_SHA}}.
- The gates ran on the runner, on the exact release tree, before anything
  shipped: {{GATES}}.
- **NOT VERIFIED, as ever:** anything on a device (the owner's install IS
  the device test — the v0.22.0 notes' checklist: the Custom sort flow,
  the override modal, the folder-drag fix, the آیتم جدید form, both
  languages); iOS (§63).
