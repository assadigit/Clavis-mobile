/**
 * The tofu probe's measuring surface (UX Round 15, §157 — the desktop's
 * canvas glyph probe, phone-shaped; REWORKED by UX Round 16 A8, §171).
 *
 * THE A8 FINDING (the owner's report: the picker "does not work" on the
 * device, while the harness rendered fine): RN's onTextLayout reports
 * LINES — and the probe's first draft laid the baseline and every
 * candidate out as ONE CONTINUOUS string, so each reported line was a RUN
 * of many emoji glued together (the baseline itself could never be
 * isolated: line.text === TOFU_BASELINE never matched, tofuWidth stayed 0,
 * and the filter was a silent no-op everywhere). Worse on Android, where
 * the line breaker may sit BETWEEN the PUA baseline and the first emoji:
 * the baseline then measures alone (the probe "succeeds"), every width
 * keys to a MULTI-EMOJI RUN, `supported` holds run-strings — and because
 * no individual emoji is ever a key, every category tab empties and the
 * grid renders NOTHING: the empty picker the owner saw.
 *
 * THE FIX: one emoji PER LINE — the candidates join with "\n" and the
 * baseline rides its OWN first line. Every platform's onTextLayout then
 * reports exactly one line per emoji (the width attribution the rule
 * always wanted), the baseline always measures, and the §157 tofu filter
 * works for the first time on the phone too. The honest fallback holds:
 * a probe that cannot measure (tofuWidth ≤ 0) filters nothing.
 *
 * The row stays `position: absolute` + `opacity: 0` (NOT display:none —
 * hidden text still lays out, which is exactly what the probe needs);
 * no wrapping (a line per glyph can never wrap), no interaction.
 * Dev-only styling stays inline (the probe is chrome-free by design).
 */

import { Text, View } from "react-native";
import { TOFU_BASELINE } from "../core/emojiProbe";

export function EmojiProbeText({
  candidates,
  onResult,
}: {
  /** The emoji to measure (the picker's whole dataset, one line each). */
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
            /* One glyph per line — but a hostile layout may still wrap a
             * long line (or hand back a run); a key that is not exactly
             * one candidate is DROPPED (never mis-attributed to an
             * emoji it does not name — the A8 lesson). */
            const single = candidates.find((c) => c === line.text);
            if (single !== undefined) {
              widths.set(single, line.width);
            }
          }
          onResult(tofuWidth, widths);
        }}
      >
        {TOFU_BASELINE + "\n" + candidates.join("\n")}
      </Text>
    </View>
  );
}
