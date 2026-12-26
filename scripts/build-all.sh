#!/usr/bin/env bash
# build-all.sh — the §78 ritual, durable in-repo (Session 40, round 5 — §123).
#
# The APK war died with the build boxes TWICE (BUILD_LOG Session 40: rounds
# 1–4 — the disk war, the OOM war; the fixed script itself died with each
# recycle). This file is the recipe's durable home: any capable box — a
# sandbox, a laptop, or the GitHub-hosted runner the release workflow
# (§123) runs — executes the SAME ritual from the SAME source:
#
#   the six gates → the production prebuild (CLAVIS_ENV=production, CNG +
#   the §73 signing injection) → assembleRelease (arm64-v8a, the memory
#   guards the §40 recipe recorded) → aapt + apksigner verification →
#   apk-facts.json (the facts the release + the ledgers ride).
#
# The §40 recipe, embedded:
#   - the toolchain list (cmdline-tools, platforms;android-37.0,
#     build-tools;37.0.0, ndk;27.1.12297006, cmake;3.22.1, a full JDK 21 —
#     the system java-21 is JRE-only on the boxes);
#   - the newline guard before the gradle.properties patch (the "For input
#     string: 33org.gradle…" glue trap);
#   - pkill -f kotlin-daemon hygiene (the orphaned-daemon wedge reads as
#     "alive" in ps — it is not);
#   - phase 2's memory ceiling as ONE phase: org.gradle.jvmargs=-Xmx1536m
#     + org.gradle.workers.max=2 + kotlin.compiler.execution.strategy=
#     in-process + --no-daemon (the two-phase split was the 4 GiB box's
#     workaround; the guards subsume it).
#
# Nothing here handles a credential (D48/§7): the signing keystore is read
# by the prebuild's withAndroidSigning plugin from repo-root keys/ (§73).

set -euo pipefail
exec > >(tee /tmp/clavis-build.log) 2>&1

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

echo "== clavis build-all: the §78 ritual =="

# ── 0. The toolchain (idempotent — a fresh runner or a from-zero box) ──────
ANDROID_HOME="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
if [ ! -d "$ANDROID_HOME" ]; then ANDROID_HOME="$HOME/Android/Sdk"; fi
SDKMANAGER=""
for CAND in "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "$ANDROID_HOME/cmdline-tools/bin/sdkmanager"; do
  if [ -x "$CAND" ]; then SDKMANAGER="$CAND"; break; fi
done
if [ -n "$SDKMANAGER" ]; then
  echo "== sdk components (the §40 list; no-ops when present) =="
  yes | "$SDKMANAGER" --licenses >/dev/null 2>&1 || true
  "$SDKMANAGER" --install \
    "platforms;android-37.0" "build-tools;37.0.0" \
    "ndk;27.1.12297006" "cmake;3.22.1" >/dev/null
else
  echo "NOTE: no sdkmanager found — relying on the environment's Android SDK as-is."
fi
BT="$ANDROID_HOME/build-tools/37.0.0"
[ -x "$BT/aapt" ] || { echo "FATAL: $BT/aapt missing (install build-tools;37.0.0)"; exit 1; }
[ -x "$BT/apksigner" ] || { echo "FATAL: $BT/apksigner missing"; exit 1; }
command -v bun >/dev/null || { echo "FATAL: bun not on PATH"; exit 1; }
command -v node >/dev/null || { echo "FATAL: node not on PATH (the version guard needs it)"; exit 1; }

# ── 1. Deps (frozen — the lockfile is the dependency record) ─────────────
echo "== bun install --frozen-lockfile =="
bun install --frozen-lockfile

# ── 2. The six gates, BEFORE anything ships (the discipline) ───────────────
echo "== gate: typecheck ×4 =="
bun run typecheck
echo "== gate: vitest (the suite's count is the gate — any red fails) =="
bun run test:core
echo "== gate: ESLint =="
bun run lint
echo "== gate: token lint =="
bun run lint:tokens
echo "== gate: AA contrast =="
bun run check:contrast
echo "== gate: version guard (pre-tag: the three in-tree places) =="
node tools/check-version.mjs

# ── 3. The production prebuild (CNG — android/ is never committed) ─────────
echo "== CLAVIS_ENV=production expo prebuild =="
(
  cd packages/app
  CLAVIS_ENV=production bunx expo prebuild -p android --no-install
)

# ── 4. The gradle guards (the §40 recipe, newline-safe) ───────────────────
echo "== gradle.properties guards =="
# The round-5 fallback flight's adaptive extension: a ≤4.5 GiB box
# serializes the native/Kotlin task overlap (the first flight's OOM: the
# daemon's 1.45G RSS beside TWO build-logic Kotlin daemons at 845M+948M —
# each Xmx1536m, spawns the in-process strategy does not reach — and a
# clang++ stack; the killer chose the daemon) and caps those daemons at
# 512m with ninja at -j1; runner-class boxes keep the §40 shape unchanged
# (workers 2, the KGP default daemon memory).
MEM_KB="$(awk '/^MemTotal:/{print $2}' /proc/meminfo)"
WORKERS_MAX=2
KOTLIN_DAEMON_ARGS="-Xmx1536m"
if [ "${MEM_KB:-0}" -le 4500000 ]; then
  WORKERS_MAX=1
  KOTLIN_DAEMON_ARGS="-Xmx512m"
  echo "== low-RAM box (${MEM_KB} kB): workers 1, kotlin daemons 512m, ninja -j1 =="
fi
GRADLE_PROPS="packages/app/android/gradle.properties"
if [ -f "$GRADLE_PROPS" ]; then
  # The §40 trap: appending onto a newline-less last line glues entries.
  if [ -n "$(tail -c 1 "$GRADLE_PROPS")" ]; then
    printf '\n' >> "$GRADLE_PROPS"
  fi
  if grep -q '^org.gradle.jvmargs=' "$GRADLE_PROPS"; then
    sed -i 's/^org.gradle.jvmargs=.*/org.gradle.jvmargs=-Xmx1536m/' "$GRADLE_PROPS"
  else
    printf 'org.gradle.jvmargs=-Xmx1536m\n' >> "$GRADLE_PROPS"
  fi
  if grep -q '^org.gradle.workers.max=' "$GRADLE_PROPS"; then
    sed -i "s/^org.gradle.workers.max=.*/org.gradle.workers.max=$WORKERS_MAX/" "$GRADLE_PROPS"
  else
    printf "org.gradle.workers.max=$WORKERS_MAX\n" >> "$GRADLE_PROPS"
  fi
  grep -q '^kotlin.compiler.execution.strategy=' "$GRADLE_PROPS" || printf 'kotlin.compiler.execution.strategy=in-process\n' >> "$GRADLE_PROPS"
  grep -q '^kotlin.daemon.jvmargs=' "$GRADLE_PROPS" || printf "kotlin.daemon.jvmargs=$KOTLIN_DAEMON_ARGS\n" >> "$GRADLE_PROPS"
else
  {
    echo "org.gradle.jvmargs=-Xmx1536m"
    echo "org.gradle.workers.max=$WORKERS_MAX"
    echo "kotlin.compiler.execution.strategy=in-process"
    echo "kotlin.daemon.jvmargs=$KOTLIN_DAEMON_ARGS"
  } > "$GRADLE_PROPS"
fi

# The §40 hygiene: an orphaned kotlin daemon beside the build reads as
# "alive" in ps — kill it before it wedges the memory budget.
pkill -f 'kotlin-daemon|KotlinCompileDaemon' 2>/dev/null || true

# ── 5. The build (arm64-v8a — the §73/§39 lineage's device shape) ──────────
echo "== gradlew assembleRelease (no daemon, in-process kotlin) =="
(
  cd packages/app/android
  chmod +x ./gradlew 2>/dev/null || true
  [ "${MEM_KB:-0}" -le 4500000 ] && export CMAKE_BUILD_PARALLEL_LEVEL=1
  ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a --stacktrace
)

APK="packages/app/android/app/build/outputs/apk/release/app-release.apk"
[ -f "$APK" ] || { echo "FATAL: $APK not produced"; ls -R packages/app/android/app/build/outputs 2>/dev/null || true; exit 1; }

# ── 6. The verification (§78's honest facts; a mismatch refuses) ───────────
echo "== aapt + apksigner verification =="
BADGING="$($BT/aapt dump badging "$APK")"
echo "$BADGING" | grep "^package:" || true
NAME_LINE="$(echo "$BADGING" | grep "^package:")"
echo "$NAME_LINE" | grep -q "package: name='app.clavis.mobile'" || { echo "FATAL: wrong package id"; exit 1; }
# §139 (the §130 class, fixed at the stamp): the guards below bump WITH
# the stamp and the error messages SAY the expected pair — the v0.33.0
# stamp left "versionCode != 38" behind a '39' pattern (facts drift in
# the refusal message is its own failure mode).
echo "$NAME_LINE" | grep -q "versionCode='46'" || { echo "FATAL: versionCode != 46"; exit 1; }
echo "$NAME_LINE" | grep -q "versionName='0.40.0'" || { echo "FATAL: versionName != 0.40.0"; exit 1; }
# §130 (the facts-drift fix): the facts file's version pair is DERIVED from
# the badging line — never hardcoded again. The §129 stamp missed the pair;
# the shipped v0.30.0 facts said versionCode 31 against a correctly-built
# vc32 APK. The guards above stay the refusal gate; these two extracts only
# carry what the APK itself says.
VC="$(echo "$NAME_LINE" | sed -n "s/.*versionCode='\([0-9][0-9]*\)'.*/\1/p")"
VN="$(echo "$NAME_LINE" | sed -n "s/.*versionName='\([^']*\)'.*/\1/p")"
[ -n "$VC" ] && [ -n "$VN" ] || { echo "FATAL: could not extract the version pair from the badging line"; exit 1; }
echo "$BADGING" | grep -q "sdkVersion:'33'" || { echo "FATAL: minSdk != 33 (D60)"; exit 1; }
if echo "$BADGING" | grep -q "android.permission.INTERNET"; then
  echo "FATAL: the INTERNET permission leaked into a production build (D9)"; exit 1
fi
echo "$BADGING" | grep "native-code" || true   # arm64-v8a expected — logged, not fatal
CERTS="$($BT/apksigner verify --print-certs "$APK")"
echo "$CERTS" | grep -i "71c9add3" || { echo "FATAL: the signer is not the §73 release keystore (the lineage must continue)"; exit 1; }
APK_BYTES="$(stat -c%s "$APK")"
APK_SHA256="$(sha256sum "$APK" | cut -d' ' -f1)"
CERT_PREFIX="$(echo "$CERTS" | grep -io '71c9add3[0-9a-f]*' | head -1)"
echo "APK: $APK_BYTES bytes; sha256 $APK_SHA256; signer $CERT_PREFIX"

# ── 7. The facts file (the release + the ledgers ride these) ────────────────
FACTS="packages/app/android/app/build/outputs/apk/apk-facts.json"
mkdir -p "$(dirname "$FACTS")"
python3 - "$APK" "$APK_BYTES" "$APK_SHA256" "$CERT_PREFIX" "$VC" "$VN" "$FACTS" <<'PY'
import json, sys
apk, size, sha, cert, vc, vn, out = sys.argv[1:8]
facts = {
  "path": apk,
  "bytes": int(size),
  "sha256": sha,
  "versionName": vn,
  "versionCode": int(vc),
  "minSdk": 33,
  "abi": "arm64-v8a",
  "package": "app.clavis.mobile",
  "cert": cert,
}
with open(out, "w") as f:
    json.dump(facts, f, indent=2)
print(f"wrote {out}")
PY

# ── 8. The owner's copy (local-box nicety; untracked, never committed) ─────
OUT_DIR="${CLAVIS_OUT_DIR:-$REPO_ROOT/download}"
if mkdir -p "$OUT_DIR" 2>/dev/null; then
  cp "$APK" "$OUT_DIR/Clavis-v0.40.0.apk" || true
  cp "$FACTS" "$OUT_DIR/apk-facts.json" || true
fi

echo "== build-all COMPLETE: the ritual's build half is green =="
