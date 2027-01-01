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
 * THE ONE-MARK RULE (§139 A10, kept): the sheet never writes the
 * caller's draft — a tap hands the mark back through `onPick(kind,
 * value)` and the caller commits it (an emoji pick clears iconName, an
 * icon pick clears icon). The vault format does not change: the icon
 * NAMES are lucide's own export names (or "brand:<slug>"), the emoji is
 * the glyph itself.
 *
 * SEARCH (SPEC §5): the icons keep their both-pack span; the emoji side
 * searches the dataset names across every category — case-insensitive,
 * every typed word must match, and a Farsi word stands for its English
 * twins through core/marksAlias.ts. While searching, the Recent row and
 * the chips hide so the results own the body.
 *
 * RECENTLY USED (SPEC §6): the last seven picks, newest first, in
 * core/recentMarks.ts (the secure store — never the vault). The sheet
 * records a pick on the way out and drops values the packs no longer
 * know. The row hides when empty, and the emoji-only seat shows emoji.
 *
 * SUGGESTED (SPEC §7): `core/suggestMarks.ts` reads the NAME the caller
 * passes (never a value, password or note — the sheet is handed the name
 * alone) and returns up to seven marks whose words it holds, offline.
 * The row hides when nothing matches or while searching, and a
 * suggestion is never applied on its own — a tap is the only commit.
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
import { useStrings } from "../strings";
import { searchEmoji, EMOJI_CATEGORIES, EMOJI_BY_GLYPH, isKnownEmoji, type EmojiEntry } from "../core/emojiSearch";
import { loadRecentMarks, pushRecent, saveRecentMarks } from "../core/recentMarks";
import { suggestMarks, type SuggestCatalog } from "../core/suggestMarks";
import { ICON_CATEGORIES, ICON_NAME_SET } from "./icon-pack";
import { BRAND_CATEGORIES, BRAND_LOOKUP, BRAND_NAME_SET, BRAND_PREFIX, brandSearch, resolveBrandIcon } from "./brand-pack";
import {
  IRAN_CATEGORIES,
  IRAN_LOOKUP,
  IRAN_NAME_SET,
  IRAN_PREFIX,
  iranSearch,
  resolveIranIcon,
  type IranIcon,
} from "./iran-pack";
import { BrandGlyph, IranGlyph, resolveIconGlyph } from "./TypeGlyph";
import { useSc } from "../core/uiScale";

export type PickerTab = "icon" | "emoji";

/** `both` — the segmented control shows (the entry and login avatars);
 *  `emoji` — the custom-field seat: emoji only, no control (SPEC §4). */
export type PickerMode = "both" | "emoji";

/* §178 (the v0.46.2 device report): the picker renders the FULL dataset,
 * always — the probe filter that could empty the grid retired; a rare
 * tofu box is the recorded cosmetic trade for a picker that can never
 * come back empty. Component emoji (flags, ZWJ sequences) ride the set.
 * The dataset lives in core/emojiSearch.ts (the search shares it). */
const CATEGORIES = EMOJI_CATEGORIES;

/** The icon side's chip list — the ten lucide categories, the ONE Brands
 *  category (the desktop's own shape, eleventh), then the 2027-01-01
 *  round's "Iran Icons" division riding LAST (the owner's order: the
 *  Iranian banks + the named organizations). */
const TABS = [...ICON_CATEGORIES, ...BRAND_CATEGORIES, ...IRAN_CATEGORIES];

/** The chip indices of the two non-lucide divisions (the browse view's
 *  own gates). */
const BRAND_CHIP = ICON_CATEGORIES.length;
const IRAN_CHIP = ICON_CATEGORIES.length + BRAND_CATEGORIES.length;

/* The Iran catalog's word list (SPEC §7 — the Suggested row): the fa
 * label's DISTINCTIVE words + the en label + the aliases. The generic
 * organization words (بانک، ایران، شرکت، سامانه، مؤسسه، اعتباری،
 * سامانه‌ها) never join the list — they would match half the pack at
 * once («بانک» alone names every bank); the alias table's own bank/
 * بانک group already covers the generic ask. */
const IRAN_GENERIC_WORDS = new Set(["بانک", "ایران", "شرکت", "سامانه", "مؤسسه", "اعتباری", "سازمان"]);
function iranWordsOf(icon: IranIcon): string[] {
  const faWords = icon.labelFa
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w !== "" && !IRAN_GENERIC_WORDS.has(w));
  return [...faWords, ...icon.aliases, icon.labelEn.toLowerCase()];
}

/** The cell grid: SPEC §3 — seven columns, every cell the same fixed
 *  width (the list width ÷ 7, at least 44dp), so a short last row lines
 *  up with the rows above (the retired `flex-1` cells stretched it). */
const COLUMNS = 7;
/** The cell's floor — never under the 44dp mark the spec names. */
const CELL_MIN = 44;
/** The sheet's resting share of the frame (SPEC §3). */
const SHEET_SHARE = 0.75;

/** An icon cell is a plain NAME in either pack's own vocabulary (a lucide
 *  export name, or "brand:<slug>"); an emoji cell is its dataset entry. */
type IconCell = string;
type Cell = IconCell | EmojiEntry;

/** The suggestion catalog (SPEC §7): the brands' labels + aliases, the
 *  Iran pack's own words (the 2027-01-01 round — iranWordsOf above), the
 *  lucide names, the emoji — built once from the packs the sheet already
 *  renders; core/suggestMarks.ts stays free of the component modules. */
const CATALOG: SuggestCatalog = {
  brands: [...BRAND_LOOKUP.values()].map((b) => ({ slug: b.slug, words: [b.label, ...b.aliases] })),
  iran: [...IRAN_LOOKUP.values()].map((m) => ({ slug: m.slug, words: iranWordsOf(m) })),
  lucide: ICON_NAME_SET,
  emoji: EMOJI_BY_GLYPH,
};

/** Does a stored mark value still belong to the packs? (SPEC §6: the
 *  recent list drops unknown values when loading.) */
function isKnownMark(value: string): boolean {
  if (value.startsWith(BRAND_PREFIX)) {
    return BRAND_NAME_SET.has(value.slice(BRAND_PREFIX.length));
  }
  if (value.startsWith(IRAN_PREFIX)) {
    return IRAN_NAME_SET.has(value.slice(IRAN_PREFIX.length));
  }
  return ICON_NAME_SET.has(value) || isKnownEmoji(value);
}

const SELECTED = "border border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night";
const UNSELECTED = "border border-transparent";
const CELL_STYLE = "items-center justify-center rounded-control active:opacity-80";

export function IconPickerSheet({
  mode = "both",
  initialTab,
  name = "",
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
  /** The entry's or the field's NAME — the only input the Suggested row
   *  reads (SPEC §7: never the value, password or notes). */
  name?: string;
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
  const sc = useSc();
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
  /* SPEC §6: the last picks, loaded when the sheet opens (never in the
   * vault; the store is the sort preference's own). */
  const [recent, setRecent] = useState<ReadonlyArray<string>>([]);

  useEffect(() => {
    let alive = true;
    void loadRecentMarks(isKnownMark).then((marks) => {
      if (alive) {
        setRecent(marks);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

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

  /* Search spans ALL THREE packs on the icon side (the brand round
   * v0.38.0's rule — the brand half matches on the LABEL and the
   * ALIASES; the Iran half (2027-01-01) matches on the FA label, the EN
   * label and the ALIASES — «ملت» finds Mellat, "snapp" finds اسنپ);
   * a category chip is the browse view. The emoji side (SPEC §5): the
   * dataset name, across all categories. A hit icon cell is a plain NAME
   * in its pack's own vocabulary — the pick commits it verbatim
   * ("brand:<slug>" / "iran:<slug>" through the same onPick seam). */
  const cells = useMemo<ReadonlyArray<Cell>>(() => {
    if (tab === "emoji") {
      if (searching) {
        return searchEmoji(query);
      }
      return category.emojis;
    }
    if (searching) {
      const lucide: string[] = [];
      for (const c of ICON_CATEGORIES) for (const n of c.icons) lucide.push(n);
      const lucideHits = lucide.filter((n) => n.toLowerCase().includes(search));
      return [
        ...lucideHits,
        ...brandSearch(search).map((slug) => "brand:" + slug),
        ...iranSearch(query).map((slug) => "iran:" + slug),
      ];
    }
    if (chip === BRAND_CHIP) {
      return BRAND_CATEGORIES[0].icons.map((slug) => "brand:" + slug);
    }
    if (chip === IRAN_CHIP) {
      return IRAN_CATEGORIES[0].icons.map((slug) => "iran:" + slug);
    }
    return ICON_CATEGORIES[chip]?.icons ?? [];
  }, [tab, searching, search, query, chip, category]);

  /* SPEC §3: every cell the same fixed width — the list's content width
   * (the 16dp side padding removed) ÷ 7, never under 44dp. */
  const cellW = listW > 0 ? Math.max(CELL_MIN, Math.floor((listW - 32) / COLUMNS)) : CELL_MIN;
  const cellStyle = { width: cellW, minHeight: Math.max(CELL_MIN, cellW) };

  /* 75% of the frame at rest; with the keyboard open, everything between
   * the top safe area and the keyboard. */
  const sheetH = keyboardOpen ? Math.max(0, frameH - insets.top) : Math.round(frameH * SHEET_SHARE);

  /* A tap applies the choice: the mark joins the recent list (SPEC §6)
   * and rides back to the caller, which closes the sheet. Remove is not
   * a pick — it never records. */
  const pick = (kind: PickerTab, value: string) => {
    const next = pushRecent(recent, value);
    setRecent(next);
    void saveRecentMarks(next);
    onPick(kind, value);
  };

  /* ONE cell renderer for the grid AND the Recent row (SPEC §3: the
   * selected mark — brandSoft fill PLUS a brand border, never colour
   * alone — and the selected state). */
  function markCell(cell: Cell) {
    /* An emoji reaches this renderer two ways: as its dataset entry (the
     * grid) or as the bare glyph (the Recent row stores plain strings) —
     * the glyph is looked up so both render through the emoji branch. */
    const emoji = typeof cell === "string" ? EMOJI_BY_GLYPH.get(cell) : cell;
    if (emoji !== undefined) {
      const item = emoji;
      const active = item.emoji === icon;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.name}
          accessibilityState={{ selected: active }}
          onPress={() => pick("emoji", item.emoji)}
          style={cellStyle}
          className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
        >
          <Text className="text-2xl">{item.emoji}</Text>
        </Pressable>
      );
    }
    const item = cell as string;
    /* The 2027-01-01 round: the Iran branch FIRST — an "iran:<slug>"
     * cell renders IranGlyph with the FA LABEL as its a11y name (the
     * pack is FOR the Iranian user — «بانک ملت» is the natural name;
     * never the slug). */
    const iranSlug = resolveIranIcon(item);
    if (iranSlug !== undefined) {
      const active = item === iconName;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={IRAN_LOOKUP.get(iranSlug)?.labelFa ?? iranSlug}
          accessibilityState={{ selected: active }}
          onPress={() => pick("icon", item)}
          style={cellStyle}
          className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
        >
          <IranGlyph slug={iranSlug} large />
        </Pressable>
      );
    }
    /* The brand round (v0.38.0): the brand branch — a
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
          onPress={() => pick("icon", item)}
          style={cellStyle}
          className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
        >
          <BrandGlyph slug={brandSlug} large />
        </Pressable>
      );
    }
    /* TypeGlyph's own bridge — the pack's marks render through the
     * ONE cssInterop seam, same as every tile. UX Round 17 (§194 ask 6):
     * the lucide mark draws at the emoji / brand / Iran lane's own 24
     * (h-6) — h-5 (20) read as "icons look smaller than emoji" on the
     * biggest category. One class; the cell, the COLUMNS math and the
     * SELECTED ring are untouched. */
    const Mark = resolveIconGlyph(item);
    const active = item === iconName;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item}
        accessibilityState={{ selected: active }}
        onPress={() => pick("icon", item)}
        style={cellStyle}
        className={`${CELL_STYLE} ${active ? SELECTED : UNSELECTED}`}
      >
        {Mark !== undefined ? (
          <Mark className="h-6 w-6 text-ink dark:text-ink-night" accessibilityElementsHidden />
        ) : null}
      </Pressable>
    );
          
  }

  /* SPEC §3: switching tabs clears the search (and the chip resets to
   * the first category of the new side). */
  const switchTab = (next: PickerTab) => {
    if (next === tab) return;
    setTab(next);
    setQuery("");
    setChip(0);
  };

  const chipLabels = tab === "emoji" ? CATEGORIES.map((c) => c.name) : TABS.map((c) => t.iconPicker[c.labelKey]);

  /* SPEC §6: the Recent row shows both kinds on the entry and login
   * seats and emoji only on the custom-field seat; hidden while
   * searching (SPEC §5) and when empty. */
  const recentShown = searching ? [] : recent.filter((value) => tabs || isKnownEmoji(value));

  /* SPEC §7: suggestions from the NAME alone, recomputed when it changes
   * (the caller passes the live name); emoji only on the custom-field
   * seat; hidden while searching and when nothing matches. */
  const suggestions = useMemo(() => suggestMarks(name, tabs ? "both" : "emoji", CATALOG), [name, tabs]);
  const suggestedShown = searching ? [] : suggestions;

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
        <View className={sc("flex-row items-center gap-2 px-screen pt-3")}>
          <Text accessibilityRole="header" className={sc("flex-1 text-section text-ink dark:text-ink-night")}>
            {t.iconPicker.title}
          </Text>
          {icon !== "" || iconName !== "" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.iconPicker.clear}
              onPress={onRemove}
              className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
            >
              <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.iconPicker.clear}</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.quick.close}
            onPress={onClose}
            className="h-touch w-touch items-center justify-center rounded-control active:opacity-80"
          >
            <IcX className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")} accessibilityElementsHidden />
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
                  className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${
                    active ? "bg-brandSoft dark:bg-brandSoft-night" : ""
                  }`)}
                >
                  <Text
                    className={sc(active ? "text-button text-brand dark:text-brandNight" : "text-button text-ink dark:text-ink-night")}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* the search box — on BOTH tabs (SPEC §3/§5); typing hides the
         * chips so the results own the body.
         * The 2027-01-01 round (the owner's order: "a small X must
         * appear, so user can click it and search field be deleted"):
         * a live query pads its END edge for the ✕ clear lane (48×48,
         * the D28 floor rides the lane's own geometry) — one tap empties
         * the box; the label is the existing clearSearch sentence. */}
        <View className="mx-4 mt-3 justify-center">
          <IcSearch
            className={sc("absolute start-4 h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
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
            className={sc(`min-h-toolbar rounded-control border border-line bg-surface ps-10 ${
              query !== "" ? "pe-10" : "pe-4"
            } text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night`)}
          />
          {query !== "" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.iconPicker.clearSearch}
              onPress={() => setQuery("")}
              className="absolute end-0 top-0 bottom-0 w-12 items-center justify-center active:opacity-80"
            >
              <IcX
                className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
                accessibilityElementsHidden
              />
            </Pressable>
          ) : null}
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
              <View>
                {/* SPEC §7: Suggested — from the name, one row, the same
                 * cells as the grid; never applied without a tap (the row
                 * hides when nothing matches) */}
                {suggestedShown.length > 0 ? (
                  <View className="mt-3 gap-1">
                    <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.iconPicker.suggested}</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      accessibilityLabel={t.iconPicker.suggested}
                      className="shrink-0"
                      contentContainerStyle={{ height: 48 }}
                    >
                      {suggestedShown.map((value) => (
                        <View key={value}>{markCell(value)}</View>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}
                {/* SPEC §6: Recently used — one row, newest first, the
                 * same cells as the grid (the row hides when empty) */}
                {recentShown.length > 0 ? (
                  <View className="mt-3 gap-1">
                    <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.iconPicker.recent}</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      accessibilityLabel={t.iconPicker.recent}
                      className="shrink-0"
                      contentContainerStyle={{ height: 48 }}
                    >
                      {recentShown.map((value) => (
                        <View key={value}>{markCell(value)}</View>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}
                {/* the category chips — the row scrolls sideways and the
               * SCROLL CONTENT carries the 16dp side padding (the list's
               * own padding is negated so the chips travel edge to edge).
               * §86's chip rules: a set cross-axis height beats any
               * stretch. The icon side reads the dictionary labels; the
               * emoji side the dataset's own group names. */}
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
              </View>
            )
          }
          renderItem={({ item }) => markCell(item)}
          ListEmptyComponent={
            searching ? (
              /* SPEC §5: the empty result names the query and offers the
               * way back. */
              <View className="items-center gap-3 py-12">
                <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>{t.iconPicker.noMatch(query.trim())}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.iconPicker.clearSearch}
                  onPress={() => setQuery("")}
                  className={sc("min-h-touch items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                >
                  <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.iconPicker.clearSearch}</Text>
                </Pressable>
              </View>
            ) : undefined
          }
        />
      </View>
    </View>
  );
}
