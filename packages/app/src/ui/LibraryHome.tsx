/**
 * The Library home — this slice's READY surface (SPEC §3.4/§5.11).
 *
 * Settings-free, copy-free, editor-free, search-free: those are later
 * slices (the §3.1 shape grows around this screen). What renders:
 * - the read-only banner (§5.11) when the store is read-only — the store's
 *   `readOnlyReason` is a CORE parity constant, passed through unwrapped
 *   (SPEC §8.2 `banner.readOnly` row: never reworded, never localized);
 * - the recovered banner (§5.11) after corrupt-file recovery — likewise a
 *   core constant;
 * - the first-run state (§5.11): "Welcome to Clavis" + the Add hint, in the
 *   desktop's first-run voice (mobile wording, D16);
 * - the starter categories with live counts (Credentials / Prompts / Notes —
 *   names come from the VAULT data, never hardcoded).
 *
 * The view model arrives from the session (the §9.2 service seam — values
 * never cross the core boundary, T3).
 */

import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { LibraryView } from "../core/session";
import { strings } from "../strings";

export function LibraryHome({ view }: { view: LibraryView }) {
  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 gap-4 px-4 py-4">
        {view.readOnly && view.readOnlyReason !== null ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{view.readOnlyReason}</Text>
          </View>
        ) : null}
        {view.recoveredNotice !== null ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{view.recoveredNotice}</Text>
          </View>
        ) : null}

        <View className="flex-1 items-center justify-center gap-1">
          <Text
            accessibilityRole="header"
            className="text-2xl font-semibold text-center text-ink dark:text-ink-night"
          >
            {view.firstRun ? strings.welcome.title : strings.nothing.selected}
          </Text>
          <Text className="text-sm text-center text-ink-muted dark:text-ink-muted-night">
            {view.firstRun ? strings.welcome.emptyHint : strings.nothing.selectedBody}
          </Text>
        </View>

        <View className="gap-2" accessibilityRole="list">
          {view.categories.map((category) => (
            <View
              key={category.id}
              accessibilityRole="listitem"
              accessibilityLabel={category.name}
              className="min-h-12 flex-row items-center justify-between rounded-xl border border-line bg-surface px-4 dark:border-line-night dark:bg-surface-night"
            >
              <Text className="text-base text-ink dark:text-ink-night">{category.name}</Text>
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {category.itemCount}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
