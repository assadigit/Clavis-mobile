#!/usr/bin/env bash
# The eleven-asks M3 (§139 A4) captures — light + dark, 390x844, the
# controls bar hidden via eval (the harness's own capture discipline).
# Stages captured:
#   detail (fake-item-1, ABSENT visibility): the value block in the open
#          under the flip — "by default nothing is secret" (no reveal button)
#   detail (fake-item-5 Prod SSH, ABENT visibility + isSecret): the secret
#          item's value ALSO reads open under the flip (the owner's ask:
#          visibility is the display license; isSecret governs copy class)
#   editor (fake-item-4 Postal code): the three-way control seeded FULL
#          for the absent row (the read-preserving mapping)
set -euo pipefail
# Run from the repo root: the OUT path is repo-relative (a previous run
# let a relative path escape the repo — the captures landed outside).
cd "$(dirname "$0")/.."

OUT="docs/assets"
mkdir -p "$OUT"

shot() { # $1=stage-qs $2=name
  local qs="$1" name="$2" theme
  for theme in light dark; do
    agent-browser open "http://127.0.0.1:5183/?${qs}&theme=${theme}" >/dev/null
    sleep 1.2
    agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); Array.from(document.querySelectorAll('div')).filter(d => d.className && String(d.className).includes('fixed')).forEach(() => {}); 'ok'" >/dev/null 2>&1 || true
    agent-browser screenshot "$OUT/${name}-${theme}.png" --full >/dev/null
    echo "shot ${name}-${theme}.png"
  done
}

shot "stage=detail&item=fake-item-1" "2026-12-22-m3-detail-absent-open"
shot "stage=detail&item=fake-item-5" "2026-12-22-m3-detail-absent-secret"
shot "stage=editor&item=fake-item-4" "2026-12-22-m3-editor-absent-full"

echo "done"
