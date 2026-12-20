/**
 * The curated icon picker (§135 — the desktop's v1.32.0 IconPicker twin):
 * the EmojiPickerLevel's own chrome (an in-sheet LEVEL inside the
 * EditorSheet — the CategoryPicker pattern, never a nested Modal): the
 * back row, the "Remove icon" clear row, the ten category tabs, the grid
 * (44dp targets, the picked name highlighted) — plus the one surface the
 * emoji level never had, the SEARCH box (the desktop's own rule: search
 * spans the whole pack; a category tab is the browse view, and tapping a
 * tab clears the query).
 *
 * The icon NAMES are lucide's own export names — data, not localized: the
 * search matches them and the grid's a11y labels read them, in every
 * locale (the desktop's own discipline). Category labels come from the
 * dictionary's iconPicker block (en+fa). The grid buttons pick a NAME (the
 * vault stores `iconName`); EntryTile resolves the render order
 * iconName → emoji → type glyph.
 *
 * §81 discipline: button roles only; tokens only.
 */

import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { useStrings } from "../strings";
import { ICON_CATEGORIES } from "./icon-pack";
import { resolveIconGlyph } from "./TypeGlyph";

/** The cell grid: the emoji picker's own density shape, six across (the
 *  marks are 20px strokes — the tiles keep the 44dp floor between them). */
const COLUMNS = 6;

export function IconPickerLevel({
  selected,
  onPick,
  onClear,
  onBack,
}: {
  /** The entry's current name ("" = none) — the clear row's state. */
  selected: string;
  /** A tap on a mark — hands the name back and closes the level. */
  onPick: (name: string) => void;
  /** The "Remove icon" row — clears back to the emoji/glyph chain. */
  onClear: () => void;
  onBack: () => void;
}) {
  const t = useStrings();

  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  /* §89: the measured top-pin — a short category (12 icons) pins to the
   * top of the picker body, same rule as every scroller. */
  const top = useTopAlignedScroll();

  /* Search spans the whole pack (the desktop's own rule); a category tab
   * is the browse view. */
  const search = query.trim().toLowerCase();
  const cells = useMemo(() => {
    if (search !== "") {
      const all: string[] = [];
      for (const c of ICON_CATEGORIES) for (const n of c.icons) all.push(n);
      return all.filter((n) => n.toLowerCase().includes(search));
    }
    return ICON_CATEGORIES[tab]?.icons ?? [];
  }, [search, tab]);

  return (
    <View className="flex-1" accessibilityLabel={t.iconPicker.pickerAria}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.iconPicker.title}
        onPress={onBack}
        className="min-h-11 items-center justify-center self-start rounded-lg px-3 active:opacity-80"
      >
        <Text className="text-base font-medium text-brand">‹ {t.iconPicker.title}</Text>
      </Pressable>

      {/* the clear row — back to the emoji (§88) / the type glyph */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.iconPicker.clear}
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
          {t.iconPicker.clear}
        </Text>
        {selected === "" ? <Text className="text-base font-medium text-brand">✓</Text> : null}
      </Pressable>

      {/* the search box — spans the whole pack, the desktop's own rule */}
      <TextInput
        accessibilityLabel={t.iconPicker.searchAria}
        placeholder={t.iconPicker.searchPlaceholder}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        className="min-h-11 rounded-lg border border-line bg-surface px-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
      />

      {/* the ten category tabs — dictionary labels, fixed-height pills
       *  (§86's chip rules: a set height beats any cross-axis stretch). */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t.iconPicker.categoriesAria}
        className="h-11 shrink-0"
        contentContainerStyle={{ gap: 8, height: 44 }}
      >
        {ICON_CATEGORIES.map((c, index) => {
          const active = index === tab && search === "";
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={t.iconPicker[c.labelKey]}
              onPress={() => {
                setTab(index);
                setQuery("");
              }}
              className={`h-11 items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
                active
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text
                className={active ? "text-sm font-medium text-brand" : "text-sm text-ink dark:text-ink-night"}
              >
                {t.iconPicker[c.labelKey]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* the grid — one category at a time, or the search's span; the
       *  picked name highlights. */}
      <FlatList
        data={cells}
        keyExtractor={(name) => name}
        keyboardShouldPersistTaps="handled"
        numColumns={COLUMNS}
        /* §89: the measured minHeight keeps short content pinned from the
         * top (a 12-icon category is the short case). */
        onLayout={top.onLayout}
        contentContainerStyle={[{ gap: 4, paddingBottom: 32 }, top.contentContainerStyle]}
        accessibilityLabel={t.iconPicker.resultsAria}
        renderItem={({ item }) => {
          /* TypeGlyph's own bridge — the pack's marks render through the
           *  ONE cssInterop seam, same as every tile. */
          const Mark = resolveIconGlyph(item);
          const active = item === selected;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item}
              onPress={() => onPick(item)}
              className={`h-11 flex-1 items-center justify-center rounded-lg active:opacity-80 ${
                active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
              }`}
            >
              {Mark !== undefined ? (
                <Mark className="h-5 w-5 text-ink dark:text-ink-night" accessibilityElementsHidden />
              ) : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View className="items-center py-12">
            <Text className="text-base text-ink-muted dark:text-ink-muted-night">
              {t.iconPicker.noMatch(query.trim())}
            </Text>
          </View>
        }
      />
    </View>
  );
}
