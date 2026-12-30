/**
 * The icon and emoji picker SHEET (docs/picker/SPEC.md — the owner's
 * 2026-12-30 spec): ONE component replacing the two in-sheet picker
 * levels it retired (§88's EmojiPickerLevel and §135's IconPickerLevel).
 *
 * WHERE IT LIVES. An absolute overlay INSIDE the editor's own Modal,
 * drawn over the form — never a nested Modal (the §87/CategoryPicker
 * discipline holds: one native window per editor). The form underneath
 * STAYS MOUNTED, so a typed draft and its scroll position survive the
 * picker (the retired levels swapped the editor's body away, so a scroll
 * position was lost on every pick). `ActionCard.tsx` is the visual
 * reference: the scrim, the `rounded-t-sheet` bottom card, tokens only.
 *
 * SIZE. 75% of the frame, so nothing jumps when the tabs or the search
 * change. With the keyboard open the sheet fills the space between the
 * top safe area and the keyboard: RN 0.88's Modal window resizes with the
 * keyboard (SOFT_INPUT_ADJUST_RESIZE), so the overlay's measured frame
 * already excludes it — the keyboard events only switch the mode (no
 * height arithmetic that could count the keyboard twice).
 *
 * CLOSING. The scrim tap, the ✕ and Android Back close the sheet only,
 * with no change. Back is NOT a JS BackHandler here: while a Modal is up,
 * the Dialog's own key listener routes BACK straight to the Modal's
 * `onRequestClose` (ReactModalHostView.kt) — so each caller's
 * `onRequestClose` checks the sheet first (recorded in PROGRESS.md).
 *
 * THE ONE-MARK RULE (§139 A10, kept): the sheet never writes state — a
 * tap hands the mark back through `onPick(kind, value)` and the caller
 * commits it (an emoji pick clears iconName, an icon pick clears icon).
 * The vault format does not change: the icon NAMES are lucide's own
 * export names (or "brand:<slug>"), the emoji is the glyph itself.
 *
 * §81 discipline: button/radio roles with labels; tabs and the selected
 * cell expose selected state; tokens only.
 */

import { useEffect, useMemo, useState } from "react";
import { Keyboard, FlatList, Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { IcSearch, IcX } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import dataByGroup from "unicode-emoji-json/data-by-group.json";
import { useStrings } from "../strings";
import { ICON_CATEGORIES } from "./icon-pack";
import { BRAND_CATEGORIES, BRAND_LOOKUP, brandSearch, resolveBrandIcon } from "./brand-pack";
import { BrandGlyph, resolveIconGlyph } from "./TypeGlyph";

export type PickerTab = "icon" | "emoji";

/** `both` — the segmented control shows (the entry and login avatars);
 *  `emoji` — the custom-field seat: emoji only, no control (SPEC §4). */
export type PickerMode = "both" | "emoji";

/** One dataset category — the emoji side's chips (the dataset's own
 *  group names, Android's picker words; data, never localized). */
interface EmojiCategory {
  readonly name: string;
  readonly emojis: ReadonlyArray<{ emoji: string; name: string }>;
}

/* §178 (the v0.46.2 device report): the picker renders the FULL dataset,
 * always — the probe filter that could empty the grid retired; a rare
 * tofu box is the recorded cosmetic trade for a picker that can never
 * come back empty. Component emoji (flags, ZWJ sequences) ride the set. */
const CATEGORIES: ReadonlyArray<EmojiCategory> = (dataByGroup as EmojiCategory[]).map((g) => ({
  name: g.name,
  emojis: g.emojis.map((e) => ({ emoji: e.emoji, name: e.name })),
}));

/** The icon side's chip list — the ten lucide categories with the ONE
 *  Brands category riding LAST (the desktop's own shape, eleventh). */
const TABS = [...ICON_CATEGORIES, ...BRAND_CATEGORIES];

/** The cell grid: SPEC §3 — seven columns, every cell the same fixed
 *  width (the list width ÷ 7, at least 44dp), so a short last row lines
 *  up with the rows above (the retired `flex-1` cells stretched it). */
const COLUMNS = 7;
/** The cell's floor — never under the 44dp mark the spec names. */
const CELL_MIN = 44;
/** The sheet's resting share of the frame (SPEC §3). */
const SHEET_SHARE = 0.75;

/** An icon cell is a plain NAME in either pack's own vocabulary (a lucide
 *  export name, or "brand:<slug>"); an emoji cell carries the glyph and
 *  its dataset name. */
type IconCell = string;
interface EmojiCell {
  readonly emoji: string;
  readonly name: string;
}
type Cell = IconCell | EmojiCell;

const SELECTED = "border border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night";
const UNSELECTED = "border border-transparent";
const CELL_STYLE = "items-center justify-center rounded-control active:opacity-80";

export function IconPickerSheet({
  mode = "both",
  initialTab,
  icon,
  iconName,
  onPick,
  onRemove,
  onClose,
}: {
  mode?: PickerMode;
  /** The tab the sheet opens on (SPEC §3: Icons if iconName is set,
   *  Emoji if only icon is set, Icons if neither). */
  initialTab: PickerTab;
  /** The current emoji ("" = none). */
  icon: string;
  /** The current lucide/brand name ("" = none). */
  iconName: string;
  /** A tap on a cell — hands the mark back; the caller applies it and
   *  closes the sheet (one tap applies the choice). */
  onPick: (tab: PickerTab, value: string) => void;
  /** The header's Remove — the caller clears BOTH marks and closes. */
  onRemove: () => void;
  /** The scrim, the ✕ and Android Back — close the sheet, no change. */
  onClose: () => void;
}) {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  /* §89: the measured top-pin — a short category pins to the top of the
   * grid body, same rule as every scroller. */
  const top = useTopAlignedScroll();
  const { height: windowH } = useWindowDimensions();

  /* The emoji-only seat (the custom field) has no control and one tab. */
  const tabs = mode === "both";
  const [tab, setTab] = useState<PickerTab>(tabs ? initialTab : "emoji");
  const [query, setQuery] = useState("");
  /* The category chip's index within the active tab's own chip list. */
  const [chip, setChip] = useState(0);
  /* The overlay's frame (the carrier's full height, shrunk by the
   * keyboard under ADJUST_RESIZE — seeded from the window so the first
   * frame already has the sheet's height) and the grid's measured width. */
  const [frameH, setFrameH] = useState(windowH);
  const [listW, setListW] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "android" ? "keyboardDidShow" : "keyboardWillShow", () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener(Platform.OS === "android" ? "keyboardDidHide" : "keyboardWillHide", () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const search = query.trim().toLowerCase();
  const searching = search !== "";

  /* The emoji side's browse view: one dataset category at a time, taken
   * whole — nothing filters the dataset (the §178 rule above). */
  const category = useMemo(() => CATEGORIES[chip] ?? CATEGORIES[0]!, [chip]);

  /* Search spans BOTH packs on the icon side (the brand round v0.38.0,
   * the desktop's own rule — the brand half matches on the LABEL and the
   * ALIASES through the pure helper, so "chatgpt" finds OpenAI); a
   * category chip is the browse view. The emoji side (SPEC §5): the
   * dataset name, across all categories. A hit icon cell is a plain NAME
   * in either pack's own vocabulary — the pick commits it verbatim
   * ("brand:<slug>" through the same onPick seam as ever). */
  const cells = useMemo<ReadonlyArray<Cell>>(() => {
    if (tab === "emoji") {
      if (searching) {
        const hits: EmojiCell[] = [];
        for (const c of CATEGORIES) {
          for (const e of c.emojis) {
            if (e.name.toLowerCase().includes(search)) hits.push(e);
          }
        }
        return hits;
      }
      return category.emojis;
    }
    if (searching) {
      const lucide: string[] = [];
      for (const c of ICON_CATEGORIES) for (const n of c.icons) lucide.push(n);
      const lucideHits = lucide.filter((n) => n.toLowerCase().includes(search));
      return [...lucideHits, ...brandSearch(search).map((slug) => "brand:" + slug)];
    }
    if (chip === ICON_CATEGORIES.length) {
      return BRAND_CATEGORIES[0].icons.map((slug) => "brand:" + slug);
    }
    return ICON_CATEGORIES[chip]?.icons ?? [];
  }, [tab, searching, search, chip, category]);

  /* SPEC §3: every cell the same fixed width — the list's content width
   * (the 16dp side padding removed) ÷ 7, never under 44dp. */
  const cellW = listW > 0 ? Math.max(CELL_MIN, Math.floor((listW - 32) / COLUMNS)) : CELL_MIN;
  const cellStyle = { width: cellW, minHeight: Math.max(CELL_MIN, cellW) };

  /* 75% of the frame at rest; with the keyboard open, everything between
   * the top safe area and the keyboard. */
  const sheetH = keyboardOpen ? Math.max(0, frameH - insets.top) : Math.round(frameH * SHEET_SHARE);

  /* SPEC §3: switching tabs clears the search (and the chip resets to
   * the first category of the new side). */
  const switchTab = (next: PickerTab) => {
    if (next === tab) return;
    setTab(next);
    setQuery("");
    setChip(0);
  };

  const chipLabels = tab === "emoji" ? CATEGORIES.map((c) => c.name) : TABS.map((c) => t.iconPicker[c.labelKey]);

  return (
    <View
      className="absolute inset-0"
      accessibilityViewIsModal
      onLayout={(event) => setFrameH(event.nativeEvent.layout.height)}
    >
      {/* the scrim — a tap closes the sheet only. Hidden from assistive
       * tech: the ✕ below is the ONE close control a screen reader hears
       * (a second "Close" on the scrim would read as a duplicate). */}
      <Pressable
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={onClose}
        className="absolute inset-0 bg-scrim dark:bg-scrim-night"
      />
      <View
        style={{ height: sheetH, paddingBottom: insets.bottom }}
        className="absolute bottom-0 left-0 right-0 rounded-t-sheet border border-line bg-surface dark:border-line-night dark:bg-surface-night"
      >
        {/* the header: title | Remove (only when a mark is set) | ✕ */}
        <View className="flex-row items-center gap-2 px-4 pt-3">
          <Text accessibilityRole="header" className="flex-1 text-section text-ink dark:text-ink-night">
            {t.iconPicker.title}
          </Text>
          {icon !== "" || iconName !== "" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.iconPicker.clear}
              onPress={onRemove}
              className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
            >
              <Text className="text-button text-brand dark:text-brandNight">{t.iconPicker.clear}</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.quick.close}
            onPress={onClose}
            className="h-touch w-touch items-center justify-center rounded-control active:opacity-80"
          >
            <IcX className="h-glyph w-glyph text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
          </Pressable>
        </View>

        {/* ONE segmented control: Icons | Emoji (SPEC §3 — the retired
         * levels swapped the switcher and the back row between views; the
         * sheet keeps one order). §81: radios with selected state. The
         * emoji-only seat (the custom field) renders no control. */}
        {tabs ? (
          <View
            className="mx-4 mt-3 flex-row gap-1 rounded-control border border-line bg-canvas p-1 dark:border-line-night dark:bg-canvas-night"
            accessibilityRole="radiogroup"
            accessibilityLabel={t.iconPicker.tabsAria}
          >
            {(
              [
                ["icon", t.iconPicker.tabIcons],
                ["emoji", t.iconPicker.tabEmoji],
              ] as const
            ).map(([kind, label]) => {
              const active = kind === tab;
              return (
                <Pressable
                  key={kind}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                  onPress={() => switchTab(kind)}
                  className={`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${
                    active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                  }`}
                >
                  <Text
                    className={
                      active ? "text-button text-brand dark:text-brandNight" : "text-button text-ink dark:text-ink-night"
                    }
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* the search box — on BOTH tabs (SPEC §3/§5); typing hides the
         * chips so the results own the body */}
        <View className="mx-4 mt-3 justify-center">
          <IcSearch
            className="absolute start-4 h-glyph w-glyph text-ink-muted dark:text-ink-muted-night"
            accessibilityElementsHidden
          />
          <TextInput
            accessibilityLabel={tab === "icon" ? t.iconPicker.searchAria : t.iconPicker.searchEmojiAria}
            placeholder={tab === "icon" ? t.iconPicker.searchPlaceholder : t.iconPicker.searchEmojiPlaceholder}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            className="min-h-toolbar rounded-control border border-line bg-surface ps-10 pe-4 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
          />
        </View>

        {/* the grid — the chips ride the list header and scroll away with
         * the cells (SPEC §3: the header, search and tabs stay fixed) */}
        <FlatList
          data={cells}
          keyExtractor={(cell) => (typeof cell === "string" ? cell : cell.emoji)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          numColumns={COLUMNS}
          /* §89: the measured minHeight keeps short content pinned from the
           * top; the same layout event measures the list's width for the
           * fixed-width cells. */
          onLayout={(event) => {
            top.onLayout(event);
            setListW(event.nativeEvent.layout.width);
          }}
          contentContainerStyle={[{ paddingHorizontal: 16, paddingBottom: 16 }, top.contentContainerStyle]}
          accessibilityLabel={tab === "icon" ? t.iconPicker.resultsAria : t.iconPicker.pickerAria}
          ListHeaderComponent={
            searching ? undefined : (
              /* the category chips — the row scrolls sideways and the
               * SCROLL CONTENT carries the 16dp side padding (the list's
               * own padding is negated so the chips travel edge to edge).
               * §86's chip rules: a set cross-axis height beats any
               * stretch. The icon side reads the dictionary labels; the
               * emoji side the dataset's own group names. */
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                accessibilityLabel={t.iconPicker.categoriesAria}
                className="h-touch shrink-0"
                style={{ marginHorizontal: -16, marginTop: 12, marginBottom: 4 }}
                contentContainerStyle={{ gap: 8, height: 48, paddingHorizontal: 16 }}
              >
                {chipLabels.map((label, index) => {
                  const active = index === chip;
                  return (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        setChip(index);
                        setQuery("");
                      }}
                      className={`min-h-touch items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
                        active ? SELECTED : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                      }`}
                    >
                      <Text className={active ? "text-tab font-medium text-brand" : "text-tab text-ink dark:text-ink-night"}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )
          }
          renderItem={({ item: cell }) => {
            /* SPEC §3: the selected mark — brandSoft fill PLUS a brand
             * border (never colour alone) and the selected state. */
            if (tab === "emoji") {
              const item = cell as EmojiCell;
              const active = item.emoji === icon;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  accessibilityState={{ selected: active }}
                  onPress={() => onPick("emoji", item.emoji)}
                  style={cellStyle}
                  className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
                >
                  <Text className="text-2xl">{item.emoji}</Text>
                </Pressable>
              );
            }
            const item = cell as string;
            /* The brand round (v0.38.0): the brand branch FIRST — a
             * "brand:<slug>" cell renders BrandGlyph with the LABEL as its
             * a11y name (never the slug); the lucide cells keep their own
             * bridge + export-name labels (data, in every locale). */
            const brandSlug = resolveBrandIcon(item);
            if (brandSlug !== undefined) {
              const active = item === iconName;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={BRAND_LOOKUP.get(brandSlug)?.label ?? brandSlug}
                  accessibilityState={{ selected: active }}
                  onPress={() => onPick("icon", item)}
                  style={cellStyle}
                  className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
                >
                  <BrandGlyph slug={brandSlug} large />
                </Pressable>
              );
            }
            /* TypeGlyph's own bridge — the pack's marks render through the
             * ONE cssInterop seam, same as every tile. */
            const Mark = resolveIconGlyph(item);
            const active = item === iconName;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item}
                accessibilityState={{ selected: active }}
                onPress={() => onPick("icon", item)}
                style={cellStyle}
                className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
              >
                {Mark !== undefined ? (
                  <Mark className="h-5 w-5 text-ink dark:text-ink-night" accessibilityElementsHidden />
                ) : null}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            searching ? (
              /* SPEC §5: the empty result names the query and offers the
               * way back. */
              <View className="items-center gap-3 py-12">
                <Text className="text-body text-ink-muted dark:text-ink-muted-night">{t.iconPicker.noMatch(query.trim())}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.iconPicker.clearSearch}
                  onPress={() => setQuery("")}
                  className="min-h-touch items-center justify-center rounded-control border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
                >
                  <Text className="text-button text-brand dark:text-brandNight">{t.iconPicker.clearSearch}</Text>
                </Pressable>
              </View>
            ) : undefined
          }
        />
      </View>
    </View>
  );
}
