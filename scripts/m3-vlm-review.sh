#!/bin/bash
# The M3 VLM review (the pack's TESTS/VLM_VISUAL_VERIFICATION protocol, the
# MOBILE template) — synthetic FAKE fixtures only, inspected before
# submission (the harness is FAKE-only by construction; every name carries
# the FAKE prefix; no real secret is ever near the captures).
# Usage: bash scripts/m3-vlm-review.sh   (writes the log to docs/assets/…vlm/m3-vlm-findings.md)
set -u
OUT="docs/assets/2026-12-27-m3-vlm"
mkdir -p "$OUT"
LOG="$OUT/m3-vlm-findings.md"
echo "# M3 VLM review — the findings log (the pack's protocol, MOBILE template)" > "$LOG"
echo "" >> "$LOG"
echo "- Model: glm-5.3-flash (the window's VLM). Captures: FAKE-only synthetic fixtures (the dev harness)." >> "$LOG"
echo "- Scope: the M3 seats — the raised disabled dim (newitem/doceditor), the D28 fixes (groupdetail's add-member), the RTL walk, the small-device walk." >> "$LOG"
echo "" >> "$LOG"

review () {
  local name="$1"; local theme="$2"; local locale="$3"; local screen="$4"; local file="$5"
  echo "### $name ($theme, $locale — $screen)" >> "$LOG"
  local resp
  resp=$(z-ai vision \
    -p "You are reviewing a Clavis UI implementation screenshot for visual quality and UX defects.
Context: Clavis is a private/offline credentials, prompts and notes manager. Brand blue in light mode is exactly #175DDC. Blue is the primary interaction/brand family. Green is semantic success/enabled state and must not look fluorescent in dark mode. Dark mode should use layered cool slate surfaces with restrained blue undertones, not generic charcoal and not a dominant navy cast. This is MOBILE, ${theme} mode, locale ${locale}, screen: ${screen}. The save buttons' disabled state was just re-dimmed from 50% to 70% opacity for legibility; some touch targets were enlarged to 44dp.
Task: Identify concrete defects, not general compliments. Do not invent unseen functionality. For every finding provide: ID (V1, V2...), Severity (Critical/High/Medium/Low), the screen region, what is wrong and visible evidence, why it harms usability/accessibility/consistency, and a specific correction. Check hierarchy, spacing, alignment, typography, contrast, color roles, component consistency, clipping, truncation, state clarity (especially the disabled Save button's legibility) and platform conventions. If the screen looks correct, say 'NO DEFECTS FOUND' and one sentence on the state legibility." \
    -i "$file" 2>/dev/null | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['choices'][0]['message']['content'])" 2>/dev/null || echo "(VLM call failed — recorded)")
  echo '```' >> "$LOG"
  echo "$resp" >> "$LOG"
  echo '```' >> "$LOG"
  echo "" >> "$LOG"
  echo "reviewed: $name $theme"
}

review "newitem" "LIGHT" "en" "the editor's new-item form — the disabled Save CTA (the raised 0.7 dim)" "docs/assets/2026-12-27-m3-newitem-light.png"
review "newitem" "DARK" "en" "the editor's new-item form — the disabled Save CTA (the raised 0.7 dim)" "docs/assets/2026-12-27-m3-newitem-dark.png"
review "doceditor" "LIGHT" "en" "the document editor sheet — the toolbar (enlarged 44dp tool buttons) + the disabled Save" "docs/assets/2026-12-27-m3-doceditor-light.png"
review "groupdetail" "LIGHT" "en" "the group detail — the add-member CTA (enlarged to 44dp) + the member well" "docs/assets/2026-12-27-m3-groupdetail-light.png"
review "rtl-library" "LIGHT" "fa (RTL)" "the library tree in Farsi — the mirrored indent, the shaped numerals, the vault chip at 44dp" "docs/assets/2026-12-27-m3-rtl-library-light.png"
review "rtl-settings" "LIGHT" "fa (RTL)" "the settings screen in Farsi — the rows, the radio pills, the switches" "docs/assets/2026-12-27-m3-rtl-settings-light.png"
review "rtl-doceditor" "DARK" "fa (RTL)" "the document editor in Farsi dark — the toolbar + the composer" "docs/assets/2026-12-27-m3-rtl-doceditor-dark.png"
review "small-library" "LIGHT" "en" "the library at 360×740 — the small-device walk (the tab bar's 44dp floor)" "docs/assets/2026-12-27-m3-small-library-light.png"

echo "" >> "$LOG"
echo "## The adjudication rides the M3 record (DECISIONS §167) — every critical/high finding is pixel-checked before any fix." >> "$LOG"
echo "done — log at $LOG"
