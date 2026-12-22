#!/usr/bin/env bash
# The eleven-asks A7 (§139/§142) AFTER captures — the refusal rendered
# INSIDE the ConfirmDialog (the fix) + the real-Delete confirm's own
# permanence copy, LIGHT + DARK, 390x844.
#
# The drives (the owner's exact path, after the fix):
#   1. Manage → Remove from list: Main (the ACTIVE vault) → the confirm's
#      Remove → the refusal sentence renders INSIDE the dialog (the
#      wordless refusal is dead); the dialog stays open.
#   2. Manage → Delete: Main → the delete confirm renders its own
#      permanence-naming copy ("forever… cannot be undone") → the
#      confirm's Delete forever → the same refusal renders inside.
set -euo pipefail
# Run from the repo root: the OUT path is ABSOLUTE (the agent-browser
# daemon's cwd is its own).
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

OUT="$ROOT/docs/assets"
mkdir -p "$OUT"

agent-browser set viewport 390 844 >/dev/null

drive_remove_refusal() { # $1=theme
  local theme="$1"
  agent-browser open "http://127.0.0.1:5183/?stage=vaults&theme=${theme}" >/dev/null
  sleep 1.5
  agent-browser eval "document.querySelector('[aria-label=\"Manage vaults…\"]').click(); 'ok'" >/dev/null
  sleep 0.6
  agent-browser eval "document.querySelector('[aria-label=\"Remove from list: Main\"]').click(); 'ok'" >/dev/null
  sleep 0.6
  agent-browser eval "Array.from(document.querySelectorAll('[aria-label=\"Remove from list\"]')).pop().click(); 'ok'" >/dev/null
  sleep 0.9
  agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); 'ok'" >/dev/null 2>&1 || true
  agent-browser screenshot "$OUT/2026-12-22-a7-after-refusal-${theme}.png" --full >/dev/null
  echo "shot 2026-12-22-a7-after-refusal-${theme}.png"
  agent-browser eval "
    (() => {
      const text = document.body.innerText;
      return JSON.stringify({
        refusalRendered: text.includes('Switch to another vault first.'),
        dialogStillOpen: text.includes('Remove this vault from the list?'),
      });
    })()" 2>&1 | tail -1
}

drive_delete_confirm() { # $1=theme
  local theme="$1"
  agent-browser open "http://127.0.0.1:5183/?stage=vaults&theme=${theme}" >/dev/null
  sleep 1.5
  agent-browser eval "document.querySelector('[aria-label=\"Manage vaults…\"]').click(); 'ok'" >/dev/null
  sleep 0.6
  agent-browser eval "document.querySelector('[aria-label=\"Delete: Main\"]').click(); 'ok'" >/dev/null
  sleep 0.7
  agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); 'ok'" >/dev/null 2>&1 || true
  agent-browser screenshot "$OUT/2026-12-22-a7-after-delete-confirm-${theme}.png" --full >/dev/null
  echo "shot 2026-12-22-a7-after-delete-confirm-${theme}.png"
  # Then confirm: the ACTIVE vault's delete refuses — the same sentence,
  # rendered inside the delete dialog.
  agent-browser eval "Array.from(document.querySelectorAll('[aria-label=\"Delete forever\"]')).pop().click(); 'ok'" >/dev/null
  sleep 0.9
  agent-browser eval "document.querySelectorAll('[data-harness-controls]')?.forEach?.(el => el.remove()); 'ok'" >/dev/null 2>&1 || true
  agent-browser screenshot "$OUT/2026-12-22-a7-after-delete-refusal-${theme}.png" --full >/dev/null
  echo "shot 2026-12-22-a7-after-delete-refusal-${theme}.png"
  agent-browser eval "
    (() => {
      const text = document.body.innerText;
      return JSON.stringify({
        deleteConfirmBody: text.includes('This cannot be undone.'),
        refusalRendered: text.includes('Switch to another vault first.'),
        dialogStillOpen: text.includes('Delete this vault forever?'),
      });
    })()" 2>&1 | tail -1
}

drive_remove_refusal light
drive_remove_refusal dark
drive_delete_confirm light
drive_delete_confirm dark

echo "done"
