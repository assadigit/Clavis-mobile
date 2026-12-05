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
 * §81 discipline: accessibilityRole button only; every cell is labeled
 * with its emoji's dataset name. Tokens only.
 */

import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { IcCheck, IcChevronLeft } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import dataByGroup from "unicode-emoji-json/data-by-group.json";
import { emojiPicker, editorFields } from "../strings";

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
}: {
  /** The entry's current icon ("" = none) — shown on the "No icon" row. */
  selected: string;
  /** A tap on an emoji — hands it back and closes the level. */
  onPick: (emoji: string) => void;
  /** The "No icon" row — clears back to the type glyph. */
  onClear: () => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState(0);
  /* §89: the measured top-pin — a sparse category (few emojis) must pin
   * to the top of the picker body, same rule as every scroller. */
  const top = useTopAlignedScroll();
  const category = CATEGORIES[tab] ?? CATEGORIES[0]!;

  const cells = useMemo(() => category.emojis, [category]);

  return (
    <View className="flex-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={emojiPicker.title}
        onPress={onBack}
        className="min-h-11 flex-row items-center gap-0.5 self-start rounded-lg px-3 active:opacity-80"
      >
        <IcChevronLeft
          className="h-4 w-4 text-brand dark:text-brandNight"
          accessibilityElementsHidden
        />
        <Text className="text-base font-medium text-brand dark:text-brandNight">
          {emojiPicker.title}
        </Text>
      </Pressable>

      {/* the "No icon" row — back to the entry-type glyph */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={emojiPicker.none}
        onPress={onClear}
        className={`min-h-12 flex-row items-center gap-3 rounded-lg border px-4 active:opacity-80 ${
          selected === ""
            ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
            : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
        }`}
      >
        <Text className="text-base text-ink-muted dark:text-ink-muted-night">·</Text>
        <Text
          className={
            selected === ""
              ? "flex-1 text-base font-medium text-brand"
              : "flex-1 text-base text-ink dark:text-ink-night"
          }
        >
          {emojiPicker.none}
        </Text>
        {selected === "" ? (
          <IcCheck
            className="h-4 w-4 text-brand dark:text-brandNight"
            accessibilityElementsHidden
          />
        ) : null}
      </Pressable>

      {/* the category tabs — Android's own categories, fixed-height pills
       *  (§86's chip rules: a set height beats any cross-axis stretch). */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="h-11 shrink-0"
        contentContainerStyle={{ gap: 8, height: 44 }}
      >
        {CATEGORIES.map((c, index) => {
          const active = index === tab;
          return (
            <Pressable
              key={c.name}
              accessibilityRole="button"
              accessibilityLabel={c.name}
              onPress={() => setTab(index)}
              className={`h-11 items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
                active
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text
                className={active ? "text-sm font-medium text-brand" : "text-sm text-ink dark:text-ink-night"}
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
              className={`h-11 flex-1 items-center justify-center rounded-lg active:opacity-80 ${
                active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
              }`}
            >
              <Text className="text-xl">{item.emoji}</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View className="items-center py-12">
            <Text className="text-base text-ink-muted dark:text-ink-muted-night">
              {editorFields.iconNone}
            </Text>
          </View>
        }
      />
    </View>
  );
}
