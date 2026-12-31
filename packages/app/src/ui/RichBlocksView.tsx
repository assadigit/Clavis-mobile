/**
 * UX Round 16 A4/A5 (§171) — the read-only rich blocks view: the styled
 * rendering the RichDocEditor composer paints for IDLE blocks, extracted
 * so the detail cards can render rich content (item values from A5,
 * document bodies from A4) in the same voice — b/i/u/s/h runs (§178 U2:
 * h is the highlighter's amber well), the list
 * prefixes, the align classes. Non-interactive: the composer's focused
 * TextInput, caret, and toolbar stay in RichDocEditor; this is the read
 * surface only.
 *
 * Tokens only; the carrier's dark class reaches it (the cards render inside
 * the theme root).
 */
import { View } from "react-native";
import { AppText as Text } from "./AppText";
import type { RichBlock } from "./RichDocEditor";
import { useSc } from "../core/uiScale";

const ALIGN_CLASS: Record<RichBlock["align"], string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/** The per-run inline classes (the composer's own mapping — §178 U2: the
 *  highlighter's run rides the soft amber well here too, so the detail
 *  cards render the marked words the same amber). */
function runClasses(f: { b: boolean; i: boolean; u: boolean; s: boolean; h: boolean }): string {
  const c = [];
  if (f.b) c.push("font-bold");
  if (f.i) c.push("italic");
  if (f.u) c.push("underline");
  if (f.s) c.push("line-through");
  if (f.h) c.push("bg-highlight dark:bg-highlight-night");
  return c.join(" ");
}

/** The ordered-list position: the 1-based place in the consecutive
 *  same-kind run (the composer's flat lists). */
function listPrefix(blocks: readonly RichBlock[], i: number): string {
  const b = blocks[i]!;
  if (b.list === "none") return "";
  if (b.list === "ul") return "•";
  let n = 1;
  let k = i - 1;
  while (k >= 0 && blocks[k] !== undefined && blocks[k].list === b.list) {
    n++;
    k--;
  }
  return `${n}.`;
}

export function RichBlocksView({ blocks }: { blocks: readonly RichBlock[] }) {
  const sc = useSc();
  return (
    <View className="gap-1">
      {blocks.map((b, i) => {
        const prefix = listPrefix(blocks, i);
        return (
          <View key={b.id} className={`min-h-7 flex-row items-start ${b.list === "none" ? "pl-0" : "pl-6"}`}>
            {prefix === "" ? null : (
              <Text className={sc("min-h-7 pr-2 text-body text-ink dark:text-ink-night")}>{prefix}</Text>
            )}
            <Text className={sc(`min-h-7 flex-1 text-body text-ink dark:text-ink-night ${ALIGN_CLASS[b.align]}`)}>
              {b.runs.map((r, k) => (
                <Text key={k} className={runClasses(r.flags)}>
                  {r.text}
                </Text>
              ))}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
