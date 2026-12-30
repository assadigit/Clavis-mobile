/**
 * The emoji picker (§88, Build Session 12 — the owner's ask: "ability to
 * set emoji per item/group. the full emoji pack of android"). One emoji
 * per item or group, picked from the same dataset the desktop's rich-text
 * editor uses (unicode-emoji-json's by-group set — 1,914 emoji in the
 * eight Android categories, Smileys & People through Flags), stored as
 * the vault's optional `icon` field (DECISIONS §88).
 *
 * An in-sheet LEVEL inside the EditorSheet (the CategoryPicker precedent
 * — never a nested Modal): the editor swaps its body for this screen,
 * hands the picked emoji back, and the carrier geometry (§87) stays the
 * editor's own.
 *
 * UX Round 15 (§157, the desktop's j.png tofu find, mirrored): the
 * dataset's Unicode 15.1 codepoints the device's emoji font cannot
 * render draw as tofu boxes — a glyph probe filtered them per machine.
 * §178 (the v0.46.2 device report: the grid "flashes for a blink of an
 * eye, then vanishes"): the probe's verdict was empirically wrong on
 * the owner's own machine — the four §174 gates still let a misjudged
 * measurement empty the picker. The §174 rule itself decides the fix:
 * "a rare tofu box is a minor cosmetic defect; an empty picker is the
 * whole feature gone." THE RUNTIME FILTER RETIRES: the picker renders
 * the full dataset, always (the probe module + its pins stay, pure, for
 * the desktop's parity; only the wiring here retires). The 1,915-line
 * mount-time measuring pass dies with it — the level opens faster too.
 *
 * §81 discipline: accessibilityRole button only; every cell is labeled
 * with its emoji's dataset name. Tokens only.
 */

import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { IcX } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import dataByGroup from "unicode-emoji-json/data-by-group.json";
import { useStrings } from "../strings";

/** One dataset category, pruned to what a phone grid wants. */
interface EmojiCategory {
  readonly name: string;
  readonly emojis: ReadonlyArray<{ emoji: string; name: string }>;
}

/* The dataset's group names are long ("Smileys & Emotion", "People &
 * Body"); the tab chips keep them as-is — they are the names Android's
 * own picker shows. Component emoji (flags, ZWJ sequences) are part of
 * the set; the platform font carries them. */
const CATEGORIES: ReadonlyArray<EmojiCategory> = (dataByGroup as EmojiCategory[]).map((g) => ({
  name: g.name,
  emojis: g.emojis.map((e) => ({ emoji: e.emoji, name: e.name })),
}));

/** The cell grid: Android's own picker density (8 across, 44dp targets). */
const COLUMNS = 8;

export function EmojiPickerLevel({
  selected,
  onPick,
  onClear,
  onBack,
  onSwitchToIcons,
}: {
  /** The entry's current icon ("" = none) — shown on the "No icon" row. */
  selected: string;
  /** A tap on an emoji — hands it back and closes the level. */
  onPick: (emoji: string) => void;
  /** The "No icon" row — clears back to the type glyph. */
  onClear: () => void;
  onBack: () => void;
  /** §174 (the report's "neither loads emojies nor icons"): the level
   *  switcher's other side — the emoji level and the icon level are BOTH
   *  reachable from either avatar state now (the retired §139 switcher's
   *  one-mark invariant untouched: a pick commits through the same
   *  seams as ever). */
  onSwitchToIcons?: () => void;
}) {
  const t = useStrings();

  const [tab, setTab] = useState(0);
  /* §178: the probe state DIES with the filter — the dataset always
   * stands (the flash-then-vanish the owner's device saw was the probe's
   * late, misjudged answer emptying the grid). */
  /* §89: the measured top-pin — a sparse category (few emojis) must pin
   * to the top of the picker body, same rule as every scroller. */
  const top = useTopAlignedScroll();

  const category = useMemo(() => CATEGORIES[tab] ?? CATEGORIES[0]!, [tab]);

  const cells = useMemo(() => category.emojis, [category]);

  return (
    <View className="flex-1">
      {/* §174: the level switcher — the emoji side (active) beside the icon
       * side, the two existing pickTitle words; both levels reachable from
       * either avatar state (the report's "neither loads" answered on the
       * reachability axis too). §81: buttons with selected state. */}
      {onSwitchToIcons !== undefined ? (
        <View className="flex-row gap-2 py-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.editorFields.iconTriggerEmoji}
            accessibilityState={{ selected: true }}
            className="min-h-touch flex-1 items-center justify-center rounded-full border border-brand bg-brandSoft px-3 dark:border-brand dark:bg-brandSoft-night"
          >
            <Text className="text-sm font-medium text-brand dark:text-brandNight">
              {t.editorFields.iconTriggerEmoji}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.iconPicker.pickTitle}
            accessibilityState={{ selected: false }}
            onPress={onSwitchToIcons}
            className="min-h-touch flex-1 items-center justify-center rounded-full border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{t.iconPicker.pickTitle}</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="flex-row items-center gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.emojiPicker.title}
          onPress={onBack}
          className="min-h-touch items-center justify-center self-start rounded-control px-3 active:opacity-80"
        >
          <Text className="text-button text-brand">‹ {t.emojiPicker.title}</Text>
        </Pressable>
        {/* UX Round 15 (§157, the owner's j.png ask): the level's trailing
         * close ✕ — the visible icon affordance for the same
         * back-without-commit the Back row carries (the phone's pickers
         * are in-sheet LEVELS; ✕ = the level's own dismiss). The shared
         * Close word rides its a11y label (quick.close, en+fa — no new
         * string). */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.quick.close}
          onPress={onBack}
          className="ms-auto h-touch w-touch items-center justify-center rounded-control active:opacity-80"
        >
          <IcX
            className="h-glyph w-glyph text-ink-muted dark:text-ink-muted-night"
            accessibilityElementsHidden
          />
        </Pressable>
      </View>

      {/* the "No icon" row — back to the entry-type glyph */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.emojiPicker.none}
        onPress={onClear}
        className={`min-h-menu flex-row items-center gap-3 rounded-control border px-4 active:opacity-80 ${
          selected === ""
            ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
            : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
        }`}
      >
        <Text className="text-body text-ink-muted dark:text-ink-muted-night">·</Text>
        <Text
          className={
            selected === ""
              ? "flex-1 text-button text-brand"
              : "flex-1 text-body text-ink dark:text-ink-night"
          }
        >
          {t.emojiPicker.none}
        </Text>
        {selected === "" ? <Text className="text-button text-brand">✓</Text> : null}
      </Pressable>

      {/* the category tabs — Android's own categories, fixed-height pills
       *  (§86's chip rules: a set height beats any cross-axis stretch).
       * §178: the probe-emptied tab sweep retires with the filter — every
       * tab stands (a tofu box, if a machine ever draws one, is the
       * recorded cosmetic trade for a picker that can never come back
       * empty). */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="h-touch shrink-0"
        contentContainerStyle={{ gap: 8, height: 48 }}
      >
        {CATEGORIES.map((c, index) => {
          const active = index === tab;
          return (
            <Pressable
              key={c.name}
              accessibilityRole="button"
              accessibilityLabel={c.name}
              onPress={() => setTab(index)}
              className={`min-h-touch items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
                active
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text
                className={active ? "text-tab font-medium text-brand" : "text-tab text-ink dark:text-ink-night"}
              >
                {c.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* the grid — one category at a time; the picked emoji highlights. */}
      <FlatList
        data={cells}
        keyExtractor={(cell) => cell.emoji}
        keyboardShouldPersistTaps="handled"
        numColumns={COLUMNS}
        /* §89: the §88 justify alone did not survive the New Architecture's
         * scroll-content semantics — the measured minHeight replaces the
         * hope that flexGrow stretches the container. */
        onLayout={top.onLayout}
        contentContainerStyle={[{ gap: 4, paddingBottom: 32 }, top.contentContainerStyle]}
        renderItem={({ item }) => {
          const active = item.emoji === selected;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => onPick(item.emoji)}
              className={`h-11 flex-1 items-center justify-center rounded-control active:opacity-80 ${
                active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
              }`}
            >
              <Text className="text-2xl">{item.emoji}</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View className="items-center py-12">
            <Text className="text-base text-ink-muted dark:text-ink-muted-night">
              {t.editorFields.iconNone}
            </Text>
          </View>
        }
      />
    </View>
  );
}
