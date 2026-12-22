#!/usr/bin/env bash
# The eleven-asks A7 (§139/§142) BEFORE captures — the wordless refusal,
# LIGHT + DARK, 390x844. THE RED LINE: these land BEFORE any fix.
#
# The drive (the owner's exact path): ?stage=vaults (the REAL VaultSwitcher
# over the fake two-entry registry, the ACTIVE vault booted) → Manage →
# Remove from list on the ACTIVE vault → the confirm's Remove → the verb
# refuses "active" → THE BUG: the ConfirmDialog stays open, no refusal
# sentence renders anywhere (the remove surface never renders
# refusalText()).
set -euo pipefail
# Run from the repo root: the OUT path is ABSOLUTE (the agent-browser
# daemon's cwd is its own).
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

OUT="$ROOT/docs/assets"
mkdir -p "$OUT"

agent-browser set viewport 390 844 >/dev/null

drive_and_probe() { # $1=theme
  local theme="$1"
  agent-browser open "http://127.0.0.1:5183/?stage=vaults&theme=${theme}" >/dev/null
  sleep 1.5
  # Manage vaults…
  agent-browser eval "document.querySelector('[aria-label=\"Manage vaults…\"]').click(); 'ok'" >/dev/null
  sleep 0.6
  # Remove from list: Main (the ACTIVE vault)
  agent-browser eval "document.querySelector('[aria-label=\"Remove from list: Main\"]').click(); 'ok'" >/dev/null
  sleep 0.6
  # The confirm dialog's own confirm button (aria-label exactly)
  agent-browser eval "Array.from(document.querySelectorAll('[aria-label=\"Remove from list\"]')).pop().click(); 'ok'" >/dev/null
  sleep 0.9
  agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); 'ok'" >/dev/null 2>&1 || true
  agent-browser screenshot "$OUT/2026-12-22-a7-before-refusal-${theme}.png" --full >/dev/null
  echo "shot 2026-12-22-a7-before-refusal-${theme}.png"
  # The probe (the honest record): no refusal sentence, dialog still open.
  agent-browser eval "
    (() => {
      const text = document.body.innerText;
      return JSON.stringify({
        refusalRendered: text.includes('Switch to another vault first.'),
        dialogStillOpen: text.includes('Remove this vault from the list?'),
      });
    })()" 2>&1 | tail -1
}

drive_and_probe light
drive_and_probe dark

echo "done"
