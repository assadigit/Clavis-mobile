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
 * render draw as tofu boxes — a glyph probe filters them per machine
 * (EmojiProbeText measures each candidate against the PUA baseline
 * through RN's own text layout; the pure rule lives in
 * core/emojiProbe.ts). The filter runs ONCE per mount over the whole
 * dataset (one layout pass, not per cell); until the answer lands the
 * dataset stands unfiltered — a probe that cannot measure filters
 * nothing (the honest fallback, the desktop's own discipline). The same
 * round adds the header's trailing close ✕ (the owner's ask — the Back
 * row keeps its own verb; the ✕ is the visible icon affordance).
 *
 * §81 discipline: accessibilityRole button only; every cell is labeled
 * with its emoji's dataset name. Tokens only.
 */

import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import { EmojiProbeText } from "./EmojiProbeText";
import { IcX } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { EMOJI_PROBE_CONTROLS, filterSupported } from "../core/emojiProbe";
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
  /* UX Round 15 (§157): the tofu probe's answer — the set of dataset
   * emoji THIS device renders (null = the probe has not answered; the
   * dataset stands unfiltered until it does, and an empty probe answer
   * that means "measured, none missing" filters nothing either way —
   * the honest per-machine answer). */
  const [supported, setSupported] = useState<ReadonlySet<string> | null>(null);
  const allEmojis = useMemo(() => CATEGORIES.flatMap((c) => c.emojis.map((e) => e.emoji)), []);
  /* §174: the probe's candidate list carries the CONTROL glyphs beside the
   * dataset (the pre-Unicode-6 set every font carries — a control that
   * reads tofu-equal disqualifies the machine's whole measurement, and
   * the filter falls back to the unfiltered dataset rather than emptying
   * the picker). */
  const probeCandidates = useMemo(() => [...EMOJI_PROBE_CONTROLS, ...allEmojis], [allEmojis]);
  /* §89: the measured top-pin — a sparse category (few emojis) must pin
   * to the top of the picker body, same rule as every scroller. */
  const top = useTopAlignedScroll();

  /* The probe runs ONCE per mount over the whole dataset (one layout
   * pass, never per cell / per tab switch). */
  useEffect(() => {
    setSupported(null);
  }, []);

  const category = useMemo(() => {
    const base = CATEGORIES[tab] ?? CATEGORIES[0]!;
    if (supported === null) {
      return base;
    }
    const emojis = base.emojis.filter((e) => supported.has(e.emoji));
    return { name: base.name, emojis };
  }, [tab, supported]);

  const cells = useMemo(() => category.emojis, [category]);

  return (
    <View className="flex-1">
      {/* UX Round 15 (§157): the probe's measuring row — hidden, one
       * layout pass, the PUA baseline + every dataset emoji (§174: the
       * controls ride first; the handed count feeds the truncation gate). */}
      <EmojiProbeText
        candidates={probeCandidates}
        onResult={(tofuWidth, widths) => setSupported(filterSupported(tofuWidth, widths, probeCandidates.length))}
      />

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
            className="min-h-9 flex-1 items-center justify-center rounded-full border border-brand bg-brandSoft px-3 dark:border-brand dark:bg-brandSoft-night"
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
            className="min-h-9 flex-1 items-center justify-center rounded-full border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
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
          className="min-h-11 items-center justify-center self-start rounded-lg px-3 active:opacity-80"
        >
          <Text className="text-base font-medium text-brand">‹ {t.emojiPicker.title}</Text>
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
          className="ml-auto h-11 w-11 items-center justify-center rounded-lg active:opacity-80"
        >
          <IcX
            className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
            accessibilityElementsHidden
          />
        </Pressable>
      </View>

      {/* the "No icon" row — back to the entry-type glyph */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.emojiPicker.none}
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
          {t.emojiPicker.none}
        </Text>
        {selected === "" ? <Text className="text-base font-medium text-brand">✓</Text> : null}
      </Pressable>

      {/* the category tabs — Android's own categories, fixed-height pills
       *  (§86's chip rules: a set height beats any cross-axis stretch).
       *  UX Round 15 (§157): a probe-emptied category drops its tab too
       *  (the desktop's empty-group sweep — no tab whose grid is all
       *  tofu); unprobed, every tab stands. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="h-11 shrink-0"
        contentContainerStyle={{ gap: 8, height: 44 }}
      >
        {CATEGORIES.map((c, index) => {
          const active = index === tab;
          const emptied = supported !== null && !c.emojis.some((e) => supported.has(e.emoji));
          if (emptied) {
            return null;
          }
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
              {t.editorFields.iconNone}
            </Text>
          </View>
        }
      />
    </View>
  );
}
