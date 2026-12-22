#!/usr/bin/env bash
# The eleven-asks A9 (§139) captures — the fa Settings numeral row, light +
# dark, 390x844, the controls bar hidden via eval (the harness's own capture
# discipline). The stage is the REAL SettingsScreen over the FAKE vault in
# the fa provider (?locale=fa): the numeral row rides beside the language
# picker (label + note + TokenSwitch), default ON.
# The live toggle probe rides after the shots: flipping the switch must
# flip the real mirror (the DOM state follows).
set -euo pipefail
# Run from the repo root: the OUT path is ABSOLUTE (the agent-browser
# daemon's cwd is its own — a relative path escapes it).
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

OUT="$ROOT/docs/assets"
mkdir -p "$OUT"

agent-browser set viewport 390 844 >/dev/null

shot() { # $1=name
  local name="$1" theme
  for theme in light dark; do
    agent-browser open "http://127.0.0.1:5183/?stage=settings&locale=fa&theme=${theme}" >/dev/null
    sleep 1.5
    agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); 'ok'" >/dev/null 2>&1 || true
    agent-browser screenshot "$OUT/${name}-${theme}.png" --full >/dev/null
    echo "shot ${name}-${theme}.png"
  done
}

shot "2026-12-22-a9-settings-fa"

# The live toggle probe: the numeral switch flips the faNumerals context
# state (the TokenSwitch rides a native checkbox on the web — probe the
# checked state before/after the click).
agent-browser open "http://127.0.0.1:5183/?stage=settings&locale=fa" >/dev/null
sleep 1.5
echo "toggle probe:"
agent-browser eval "
(() => {
  const boxes = Array.from(document.querySelectorAll('input[type=checkbox]'));
  const target = boxes.find(b => b.closest('div') && b.closest('div').textContent.includes('عددهای فارسی'));
  if (!target) return 'SWITCH-NOT-FOUND';
  const before = target.checked;
  target.click();
  return 'before=' + before + ' after=' + target.checked;
})()" 2>&1 | tail -1

echo "done"
