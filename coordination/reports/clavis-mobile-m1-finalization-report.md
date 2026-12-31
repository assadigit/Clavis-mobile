# The M1 (Markdown import) session's finalization report — 2026-12-31

## The round's state at close: FLOWN

v0.47.0/vc60/bn60 is live (releases/latest → v0.47.0; Release 505259309; the APK byte-verified against GitHub's own digest). The round's record: DECISIONS §185 (the build) + §186 (the flight); the CHANGELOG entries; the M1 close in HANDOFF; the notes at docs/releases/v0.47.0-release-notes.md carrying the honest no-device section + the device checklist.

## The preservation audit (what exists where)

- **On main, green:** the twelve build commits (75feb67 → 99d0a6b) + the arming commit (ec77eca) + the two in-flight lane fixes (1be6cc6, a90e365 — the tag points here) — the tree clean, the seven gates verified on the exact stamped tree before every arming push.
- **The round's evidence:** the mirrored parity suite (1123/1123 — every desktop test case with its mobile twin, the shared fixtures); the independent reviewer's APPROVED WITH FINDINGS + the lead's fixes; the harness walk's nine shots (docs/assets/2026-12-31-m1-folderimport-*.png); the DOM verification of every row vocabulary in en + fa.
- **In the session's download/ folder:** the owner's APK copy (Clavis-v0.47.0.apk) + the closed HANDOFF snapshot + the mid-flight preservation snapshots (historical now).

## The two honest detours (recorded, not hidden)

The first release firing no-op'd on the copied lane's stale v0.46.7 deploy arguments (a clean no-op — nothing published); the second died on a dropped --facts argument; the third flew green. Both fixes are commits on main (1be6cc6, a90e365) with full honesty in their messages; the lesson joins the §184 class: a lane copy is a full-file edit — the arguments AND the tail both need re-aiming, and the first firing proved the idempotence arm works exactly as designed.

## What remains, and whose it is

- **The owner's:** the ~5-minute device walk (the five steps ride the release notes, the status bar of the round: the entry row → a mixed pick's review → the import + toast → Keep both numbering → فارسی). Clean closes the round; anything off opens the v0.47.1 patch channel.
- **The next session's:** M2 — the styled Markdown view (the paste-ready prompt rides HANDOFF's M1 close entry); then the ui-scale round (its spec waits at the repo root).
- **The standing limits carried forward:** release only on the owner's word; retire release-v0.47.0.yml's push trigger at the NEXT release's arming push; keep commits off scripts/** and .github/workflows/** until then.

---

## The post-close finalization audit (the protocol's second pass, 2026-12-31 late)

**The remote verification (fetch-verified):** this session's close commit `008882696c67982ab0c0b2b7f2312928120781d0` (short `0088826`) is an ANCESTOR of the remote main (`fc0eda3c07919f5e64c23ec809a3c4df6d15643d` at the audit) — every one of the round's commits is reachable on origin/main; the tag `v0.47.0` (tag object `4ea35871394f9b98cdbccd17d74ec6e488ff7a62`) points at the flight commit `a90e365`; Release 505259309 live with the byte-verified APK. The tree clean; no stashes; no extra worktrees or branches; no untracked deliverables.

**What the audit found on the remote after this session's close (other active sessions' work — recorded, not touched):** (1) the ui-scale round BUILT and FLEW as **v0.48.0/vc61** (DECISIONS §188 there — its flight explicitly baked this session's §186 lessons in and flew FIRST FIRING with no detours); (2) the M2 round (the styled Markdown view) has **ALREADY OPENED** — the remote's newest commit `fc0eda3` is its opening (the Hermes probe answered, the pinned remark stack, the round's contracts — DECISIONS §189). The M2 handoff prompt lives in the remote HANDOFF's v0.48.0 close entry (refreshed to the v0.48.0 state: the armed lane is now v0.48.0's, every sized seat rides sc()).

**The continuation decision:** this session's assigned work (M1 + the v0.47.0 flight) is COMPLETE and verified. The program's remaining round (M2) is already handed off AND in progress in another active session — issuing a second M2 prompt from here would collide, not help. **No continuation prompt is issued by this session; the live M2 prompt rides the remote HANDOFF and an active session is executing it.**

**The verdict: PRESERVED — SAFE TO CLOSE.** (The program remains incomplete by design: M2 is the remaining round, owned by the session already running it; the owner's device walks of v0.47.0 and v0.48.0 are the two rounds' closing events.)
