/**
 * The items-mode env-paste live preview (A4, the W5 parity round — desktop
 * group-editor.tsx:419-444, the §45 tolerant parse's live mirror).
 *
 * The desktop renders ONE preview row under the paste box: a Layers glyph,
 * the parsed-credential count, one mono chip per DEDUPED key (the same
 * _2/_3 suffixes the store will write — ParseCredentialBlock dedupes exactly
 * like group copies), and the bad-lines note in the warning color. Mobile
 * mirrors it with the house tokens (§81: tokens only).
 *
 * The zero-credentials case: the desktop shows its short envNoCreds sentence
 * here and keeps the longer refusal for the save gate; the mobile table
 * landed ONE key for both jobs (the previous round's shape), so this preview
 * shows groupPaste.envNoCredsBlocked in the warning color — the very
 * sentence EditorSheet's save() refuses with when the block parses to zero.
 *
 * T3 stays intact: the preview receives only the PARSED keys (names and
 * identifiers), never the pasted values — the block's values cross no seam
 * they did not already cross by being typed in the sheet itself.
 */

import { View } from "react-native";
import type { ParsedCredential } from "@clavis/core";
import { AppText as Text } from "./AppText";
import { IcLayers } from "./icons";
import { useStrings } from "../strings";

/** The mono variant — keys are dotenv identifiers (the editor's MONO_STYLE). */
const MONO_STYLE = { fontFamily: "monospace" } as const;

export function EnvPastePreview({
  creds,
  bad,
}: {
  /** ParseCredentialBlock's creds — keys already deduped like the store. */
  creds: ReadonlyArray<ParsedCredential>;
  /** Non-blank, non-comment lines that did not parse. */
  bad: number;
}) {
  const t = useStrings();
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
    >
      <IcLayers className="h-4 w-4 text-brand dark:text-brandNight" accessibilityElementsHidden />
      {creds.length === 0 ? (
        <Text className="flex-1 text-xs text-dangerText dark:text-dangerText-night">
          {t.groupPaste.envNoCredsBlocked}
        </Text>
      ) : (
        <View className="flex-1 flex-row flex-wrap items-center gap-1">
          <Text className="text-xs font-medium text-ink dark:text-ink-night">
            {t.groupPaste.envPreview(creds.length)}
          </Text>
          {creds.map((c) => (
            <View
              key={c.key}
              className="max-w-full rounded-md border border-line bg-canvas px-2 py-0.5 dark:border-line-night dark:bg-canvas-night"
            >
              <Text
                numberOfLines={1}
                style={MONO_STYLE}
                className="text-xs text-ink dark:text-ink-night"
              >
                {c.key}
              </Text>
            </View>
          ))}
          {bad > 0 ? (
            <Text className="w-full text-xs text-dangerText dark:text-dangerText-night">
              {t.groupPaste.envBadLines(bad)}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}
