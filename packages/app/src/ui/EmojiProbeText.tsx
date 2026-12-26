/**
 * The tofu probe's measuring surface (UX Round 15, §157 — the desktop's
 * canvas glyph probe, phone-shaped). One hidden row renders the PUA
 * baseline + the candidates through RN's own text layout; onTextLayout
 * reports each run's width; the pure rule (emojiProbe.filterSupported)
 * decides. Mount it with `probe={candidates}` and read `onResult` — the
 * picker keeps its unfiltered dataset until the answer lands (the honest
 * fallback: a probe that never answers filters nothing).
 *
 * The row is `position: absolute` + `opacity: 0` (NOT display:none —
 * hidden text still lays out, which is exactly what the probe needs);
 * one line, no wrapping, no interaction. Dev-only styling stays inline
 * (the probe is chrome-free by design — no tokens, no classes).
 */

import { Text, View } from "react-native";
import { TOFU_BASELINE } from "../core/emojiProbe";

export function EmojiProbeText({
  candidates,
  onResult,
}: {
  /** The emoji to measure (the picker's whole dataset, one row). */
  candidates: ReadonlyArray<string>;
  /** The measured widths — the baseline + every candidate. */
  onResult: (tofuWidth: number, widths: ReadonlyMap<string, number>) => void;
}) {
  return (
    <View style={{ position: "absolute", top: 0, left: 0, opacity: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text
        allowFontScaling={false}
        onTextLayout={(e) => {
          const widths = new Map<string, number>();
          let tofuWidth = 0;
          for (const line of e.nativeEvent.lines) {
            if (line.text === TOFU_BASELINE) {
              tofuWidth = line.width;
              continue;
            }
            widths.set(line.text, line.width);
          }
          onResult(tofuWidth, widths);
        }}
      >
        {TOFU_BASELINE}
        {candidates.join("")}
      </Text>
    </View>
  );
}
