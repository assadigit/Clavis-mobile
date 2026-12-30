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
import { IcX } from "./icons";
import { useStrings } from "../strings";
import { ICON_CATEGORIES } from "./icon-pack";
import { BRAND_CATEGORIES, BRAND_LOOKUP, brandSearch, resolveBrandIcon } from "./brand-pack";
import { BrandGlyph, resolveIconGlyph } from "./TypeGlyph";

/** The cell grid: the emoji picker's own density shape, eight across
 *  (§178 U4: the emoji picker's own COLUMNS=8 — the six-across rows were
 *  ragged 6/6/4; the marks are 20px strokes — the tiles keep the 44dp
 *  floor between them). */
const COLUMNS = 8;

export function IconPickerLevel({
  selected,
  onPick,
  onClear,
  onBack,
  onSwitchToEmoji,
}: {
  /** The entry's current name ("" = none — the clear row's state). */
  selected: string;
  /** A tap on a mark — hands the name back and closes the level. */
  onPick: (name: string) => void;
  /** The "Remove icon" clear row — back to the emoji/glyph chain. */
  onClear: () => void;
  onBack: () => void;
  /** §174: the level switcher's other side (the emoji picker's twin —
   *  both levels reachable from either avatar state). */
  onSwitchToEmoji: () => void;
}) {
  const t = useStrings();

  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  /* §89: the measured top-pin — a short category (12 icons) pins to the
   * top of the picker body, same rule as every scroller. */
  const top = useTopAlignedScroll();

  /* The brand round (v0.38.0): the composed tab list — the ten lucide
   * categories with the ONE Brands category riding LAST (the desktop's
   * own shape, eleventh). A brand tab's cells are slugs; a lucide tab's
   * cells are lucide export names — one grid, two packs, one picker. */
  const TABS = [...ICON_CATEGORIES, ...BRAND_CATEGORIES];

  /* Search spans BOTH packs (the desktop's own rule — the brand half
   * matches on the LABEL and the ALIASES through the pure helper, so
   * "chatgpt" finds OpenAI and "google mail" finds Gmail); a category
   * tab is the browse view. A hit cell is a plain NAME in either pack's
   * own vocabulary — the grid renders it through the per-pack gates and
   * the pick commits it verbatim ("brand:<slug>" through the existing
   * onPick — the §135 commit seam, unchanged). */
  const search = query.trim().toLowerCase();
  const cells = useMemo(() => {
    if (search !== "") {
      const lucide: string[] = [];
      for (const c of ICON_CATEGORIES) for (const n of c.icons) lucide.push(n);
      const lucideHits = lucide.filter((n) => n.toLowerCase().includes(search));
      return [...lucideHits, ...brandSearch(search).map((slug) => "brand:" + slug)];
    }
    if (tab === ICON_CATEGORIES.length) {
      return BRAND_CATEGORIES[0].icons.map((slug) => "brand:" + slug);
    }
    return ICON_CATEGORIES[tab]?.icons ?? [];
  }, [search, tab]);

  return (
    <View className="flex-1" accessibilityLabel={t.iconPicker.pickerAria}>
      <View className="flex-row items-center gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.iconPicker.title}
          onPress={onBack}
          className="min-h-touch items-center justify-center self-start rounded-control px-3 active:opacity-80"
        >
          <Text className="text-button text-brand">‹ {t.iconPicker.title}</Text>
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
            className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
            accessibilityElementsHidden
          />
        </Pressable>
      </View>

      {/* §174: the level switcher — the icon side (active) beside the emoji
       * side, the two existing pickTitle words; the emoji level's twin
       * pill pair, mirrored. §81: buttons with selected state. */}
      <View className="flex-row gap-2 py-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.editorFields.iconTriggerEmoji}
          accessibilityState={{ selected: false }}
          onPress={onSwitchToEmoji}
          className="min-h-touch flex-1 items-center justify-center rounded-full border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
        >
          <Text className="text-detail text-ink dark:text-ink-night">
            {t.editorFields.iconTriggerEmoji}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.iconPicker.pickTitle}
          accessibilityState={{ selected: true }}
          className="min-h-touch flex-1 items-center justify-center rounded-full border border-brand bg-brandSoft px-3 dark:border-brand dark:bg-brandSoft-night"
        >
          <Text className="text-detail font-medium text-brand dark:text-brandNight">
            {t.iconPicker.pickTitle}
          </Text>
        </Pressable>
      </View>

      {/* the clear row — back to the emoji (§88) / the type glyph */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.iconPicker.clear}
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
          {t.iconPicker.clear}
        </Text>
        {selected === "" ? <Text className="text-button text-brand">✓</Text> : null}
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
        className="min-h-toolbar rounded-control border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
      />

      {/* the category tabs — dictionary labels, fixed-height pills (§86's
       *  chip rules: a set height beats any cross-axis stretch). The brand
       *  round (v0.38.0): the Brands tab rides LAST (eleventh) — the
       *  desktop's own shape. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t.iconPicker.categoriesAria}
        className="h-touch shrink-0"
        contentContainerStyle={{ gap: 8, height: 48 }}
      >
        {TABS.map((c, index) => {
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
              className={`min-h-touch items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
                active
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text
                className={active ? "text-tab font-medium text-brand" : "text-tab text-ink dark:text-ink-night"}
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
          /* The brand round (v0.38.0): the brand branch FIRST — a
           * "brand:<slug>" cell renders BrandGlyph with the LABEL as its
           * a11y name (never the slug); the lucide cells keep their own
           * bridge + export-name labels (data, in every locale). The
           * pick commits the cell's own value verbatim through the
           * existing onPick — "brand:<slug>" rides the §135 commit seam
           * unchanged. */
          const brandSlug = resolveBrandIcon(item);
          if (brandSlug !== undefined) {
            const active = item === selected;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={BRAND_LOOKUP.get(brandSlug)?.label ?? brandSlug}
                onPress={() => onPick(item)}
                className={`h-11 flex-1 items-center justify-center rounded-control active:opacity-80 ${
                  active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                }`}
              >
                <BrandGlyph slug={brandSlug} large />
              </Pressable>
            );
          }
          /* TypeGlyph's own bridge — the pack's marks render through the
           * ONE cssInterop seam, same as every tile. */
          const Mark = resolveIconGlyph(item);
          const active = item === selected;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item}
              onPress={() => onPick(item)}
              className={`h-11 flex-1 items-center justify-center rounded-control active:opacity-80 ${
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
