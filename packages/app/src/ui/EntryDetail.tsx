/**
 * The entry detail screens (§85, Build Session 9 — the v0.7.0 report's "no
 * option is clickable" answered with the full read surface; §86, Build
 * Session 10 — the write surface: Edit opens the EditorSheet, Delete pops
 * with an Undo toast, classic groups gain members in place).
 *
 * W5 §127 A3 lands here: the Duplicate row (duplicateItem — the desktop
 * editor's footer action, the "name (copy)" twin) and the shared-item
 * sheets' SEAM (§5.6). The seam is choice-first: the desktop asks inside
 * its editor (Save prepares a patch, the shared modal routes it), but the
 * mobile's editor sheet is a shell-owned Modal (§112 — its save cannot be
 * intercepted here), so the sheet that asks "update everywhere or only
 * for this group?" opens FIRST (SharedSheets.tsx — the parent owns the
 * dispatches, the toasts, and the read-only gate).
 *
 * Item detail (the desktop editor's read mode, mobile-shaped): the value is
 * masked by default — Reveal fetches ONE value on demand (getValue, the
 * redaction envelope's on-demand read, D12/T3) and the fetched value dies
 * with the screen (unmount on back — nothing survives into the list).
 * Copy goes through the service's `copy` action so the value itself never
 * crosses to the UI and the §5.2 sensitive verdict rides the native write.
 *
 * Group detail: §40 document groups show the whole document (fetched via
 * getGroupDocument, rich docs as their plain text — the copy does the
 * same) and — the library-UX round — an "Edit document" affordance (the
 * DocumentEditorSheet; rich documents stay desktop-editable, the notice
 * says so); classic groups list their LIVE members in a recessed well (the
 * desktop's member list), each copyable inline, each tappable into the
 * item detail (the parent's detail stack), plus §86's "Add member"
 * (createItemInGroup — the desktop quick-add's mobile shape).
 *
 * The library-UX round also lands: the favorite star in the header (the
 * pinned flag — one star, one concept, both apps), the copy toasts' ✓
 * mark (in-app confirmation, never only the OS clipboard hint), and the
 * delete zone's pastel resting fill (dangerSoft — the "filled with pastel
 * red" ask).
 *
 * M2 (docs/specs/markdown-import-and-preview.md §5; DECISIONS §189): a
 * document that IS Markdown (isMarkdownDoc, detected from the content every
 * render — D7: no new stored fields) gains a [Preview | Source] pair in its
 * own row above the content card and OPENS ON PREVIEW (D1): the WHOLE
 * document styled through MarkdownView — no clamp at any length, replacing
 * the one-paragraph rule's card exactly as the desktop's panel words it.
 * Source is today's ClampedPlain card verbatim; an over-limit document
 * (> MARKDOWN_PREVIEW_LIMIT_BYTES) opens on Source with the preview half
 * itself speaking the "Show preview" affordance (ONE control, §6). Rich and
 * plain non-Markdown documents render today's screen byte-identically — no
 * pair, no new controls. Read-only is never a gate: the pair is a view
 * switch, not an edit affordance (the styled Preview IS the read path).
 *
 * §81 discipline: NO accessibilityRole beyond the Android whitelist
 * (button/header/alert only — list/listitem crash at mount; the radio/
 * radiogroup pair follows DocumentEditorSheet's own modeOptions precedent,
 * the family every shipped toggle row rides).
 */

import { useEffect, useState } from "react";
import { Pressable, ScrollView, Share, useColorScheme, View } from "react-native";
import { AppText as Text } from "./AppText";
import { DocumentPlainText, IsRichDocument } from "@clavis/core";
import { tokens } from "@clavis/tokens";
import { groupsContaining, membersOf, type LibraryModel, type LibraryRow } from "../core/libraryModel";
import { CopyGlyph, EntryTile } from "./TypeGlyph";
import { useSharedModule } from "./sharedModule";
import { IcChevronLeft, IcChevronDown, IcChevronRight, IcCopy, IcDownload, IcPencil, IcPlus, IcShare2, IcStar, IcStickyNote, IcTrash2 } from "./icons";
import { EntryExportRows, OpenInBrowserRow } from "./EntryRowsW5";
import { CompactCopyButton } from "./CompactCopyButton";
import { CompactShareButton } from "./CompactShareButton";
import { fieldCopyText, fieldShareBody } from "../core/fieldShare";
import { RichBlocksView } from "./RichBlocksView";
import { firstBlockOf, splitFirstParagraph } from "../core/paragraph";
import { parseRichBlocks, type RichBlock } from "./RichDocEditor";
import { htmlFromRichDoc } from "@clavis/core/src/store/richtext-sanitize";
import { runCopyText } from "../core/copyTextRun";
import { isMarkdownDoc, markdownOverLimit } from "../core/markdownDetect";
import { MarkdownView } from "./MarkdownView";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { appStringsFor, useStrings } from "../strings";
import { mirrorLocale } from "../core/locale";
import { shapeDigits } from "../core/farsiDigits";
import { SharedDeleteSheet, SharedEditSheet } from "./SharedSheets";
import { useSc } from "../core/uiScale";

/** The dispatch seam (session.dispatch — §9.2). */
export type DispatchFn = (action: string, payload: Record<string, unknown>) => Record<string, unknown>;

/** The toast options the detail surfaces pass (the ✓ mark for copies). */
export interface ShowToastOpts {
  readonly check?: boolean;
}

/** What a copy attempt reports back (the service's `copy` response). */
export interface CopyOutcome {
  ok: boolean;
  containsSecret: boolean;
  lineCount: number;
}

export function runCopy(dispatch: DispatchFn, kind: "item" | "group", id: string): CopyOutcome {
  try {
    const r = dispatch("copy", { kind, id });
    return {
      ok: r["ok"] === true && r["copied"] === true,
      containsSecret: r["containsSecret"] === true,
      lineCount: typeof r["lineCount"] === "number" ? (r["lineCount"] as number) : 1,
    };
  } catch {
    return { ok: false, containsSecret: false, lineCount: 1 };
  }
}

/** The copy toast voice (desktop messages.ts, §5.4): sentence by outcome.
 *  §120: a pure helper — resolves through the current-locale mirror, never
 *  the hook (the mirror defaults to en, so callers see today's voice). */
export function copyToastText(outcome: CopyOutcome): string {
  const c = appStringsFor(mirrorLocale()).strings.copy;
  if (!outcome.ok) {
    return c.failed;
  }
  if (outcome.containsSecret) {
    return c.copiedSecretNote;
  }
  if (outcome.lineCount > 1) {
    return c.copiedLines(outcome.lineCount);
  }
  return c.copied;
}

/* ── the shared shell ───────────────────────────────────────────────────── */

function DetailShell({
  title,
  icon,
  iconName,
  iconKind,
  iconIsSecret,
  iconIsDocument,
  onBack,
  action,
  favoriteAction,
  children,
}: {
  title: string;
  /** §88: the entry's emoji, rendered beside the title ("" = none). */
  icon?: string;
  /** The brand round (v0.38.0): the header's own mark — a `brand:<slug>`
   *  pick renders the BrandGlyph beside the title (the desktop's §173
   *  detail-header seat). Lucide names stay the phone's own §135 header
   *  shape (the emoji + the title — the desktop renders its lucide
   *  header mark inside EntryTile; the phone's header seat predates the
   *  lucide pack and never carried it), so only the brand half widens
   *  here: the desktop's §173 acceptance named "the Gmail row + detail
   *  header", and this is the phone's twin of that seat.
   *  UX Round 14 A2 (§154): the mark now renders inside the header
   *  identity TILE (below) — every identity form joins the one well. */
  iconName?: string;
  /** A2: the entry's kind, for the tile's type glyph (the chain's last
   *  step — a mark-less entry still reads as the identity tile). */
  iconKind?: "item" | "group" | "category";
  /** A2: the entry's secret flag (the tile's glyph choice). */
  iconIsSecret?: boolean;
  /** A2: a document group's glyph distinction (§111.3). */
  iconIsDocument?: boolean;
  onBack: () => void;
  /** §86: the header's right action (Edit on the details). */
  action?: React.ReactNode;
  /** The library-UX round: the favorite star, beside the Edit action. */
  favoriteAction?: React.ReactNode;
  /* The 2027-01-01 round (the owner's order): the heading's own copy
   *  affordance — §137 M3's nameAction — RETIRES. The freed space goes to
   *  the identity tile (the owner: "the icon size in edit mode is too
   *  small, most people do not even see it… to have more space, you're
   *  allowed to delete the copy button icon next to item's name"); the
   *  name still copies from the row list and the editor (the value rows'
   *  copy seats are untouched). */
  children: React.ReactNode;
}) {
  const sc = useSc();
  const t = useStrings();

  /* §89: the measured top-pin — the shell's scroll frame measured and
   * fed back as the content container's minHeight. This is the fix for
   * the ORIGINAL centering report ("when items are low numbers in a
   * group like 1 or 2, it shows in the center"): a group with one or
   * two members is a short content column, and a short column floated
   * mid-frame until the container was made at least as tall as the
   * frame (a justify alone cannot pin rows inside a box that is
   * smaller than the frame). */
  const top = useTopAlignedScroll();
  return (
    <View className="flex-1">
      <View className={sc("flex-row items-center gap-2 px-screen pb-3 pt-screen")}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.detail.back}
          onPress={onBack}
          className="min-h-touch min-w-touch items-center justify-center rounded-control active:opacity-80"
        >
          <IcChevronLeft
            /* §180 ask 5 (the v0.46.3 device report): 24dp + the 2.5 stroke —
             * the 20dp hairline chevron read "too light"; the 48dp hit box
             * (min-h-touch min-w-touch above) is unchanged. */
            className="h-6 w-6 text-brand dark:text-brandNight"
            strokeWidth={2.5}
            accessibilityElementsHidden
          />
        </Pressable>
        {/* UX Round 14 A2 (§154): the header's identity renders inside the
         * EntryTile well with the stronger line, so the header reads
         * "identity tile, quiet actions". The chain inside the well is the
         * family's own (iran → brand → lucide → emoji → the type glyph) —
         * one tile, one identity; the bare-glyph header cluster (the emoji
         * at text-xl / the brand at h-5) retires.
         * The 2027-01-01 round (the owner's order): the identity tile
         * GROWS to the 64dp frame / 56dp well — the owner's "the icon
         * size in edit mode is too small, most people do not even see and
         * find it on the first glance" — and the space it needs comes
         * from the RETIRED name-copy button (the §137 M3 nameAction): the
         * title keeps flex-1, the star + Edit keep their 48dp floors, and
         * the row's height now rides the tile. */}
        <HeaderIdentityTile
          kind={iconKind ?? "item"}
          isSecret={iconIsSecret === true}
          isDocument={iconIsDocument}
          icon={icon}
          iconName={iconName}
        />
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-1 text-xl font-semibold text-ink dark:text-ink-night"
        >
          {title}
        </Text>
        {favoriteAction}
        {action}
      </View>
      {/* UX Round 16 A6 (§171): a REAL boundary closes the header region —
       * the §192-measured between-item hairline (the divider token pair)
       * across the full width, with the D2 §187 section rhythm around it
       * (12dp below the header row, 12dp before the first content line —
       * the gap measured at 390 and 360 so nothing ever crowds the line). */}
      <View className="border-t border-dividerCanvas dark:border-dividerCanvas-night" />
      {/* §89: onLayout measures the frame; the minHeight keeps the
       * container frame-tall so short details (one-member groups, sparse
       * items) stack from the top instead of floating mid-screen. */}
      <ScrollView
        className="flex-1"
        onLayout={top.onLayout}
        contentContainerStyle={[
          { gap: 16, paddingHorizontal: 16, paddingBottom: 32, paddingTop: 12 },
          top.contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function MetaChip({ label }: { label: string }) {
  return (
    <View className="rounded-full border border-line bg-surface px-2.5 py-1 dark:border-line-night dark:bg-surface-night">
      <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{label}</Text>
    </View>
  );
}

/** UX Round 14 A2 (§154): the detail header's identity tile — the lg
 *  EntryTile well (40dp) with the STRONGER line the prominence ladder
 *  speaks (the desktop's --glass-border-strong mirror: the well's border
 *  rides the line token's full strength beside the quiet header
 *  actions). One tile, every identity form: the EntryTile chain renders
 *  brand → lucide → emoji → the type glyph inside the SAME well — the
 *  detail's identity reads as the desktop's "big identity" while the row
 *  tiles stay compact (prominence is a heading-only concept). Decorative:
 *  the title carries the accessible name (the well is
 *  accessibilityElementsHidden, EntryTile's own rule). */
function HeaderIdentityTile({
  kind,
  isSecret,
  isDocument,
  icon,
  iconName,
}: {
  kind: "item" | "group" | "category";
  isSecret: boolean;
  isDocument?: boolean;
  icon?: string;
  iconName?: string;
}) {
  return (
    <View
      className="items-center justify-center rounded-card border border-line bg-well p-1 dark:border-line-night dark:bg-well-night"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      /* UX Round 16 A1 (§171): the phone goes shadow-free — the identity
       * tile keeps its well fill and drops the action-shadow recipe (the
       * module retired with the round). §180 ask 2 (the v0.46.3 device
       * report): the frame is the FULL-STRENGTH line on a rounded-card
       * tile (the whisper wellLine border was invisible on the device —
       * "it only shows a blue key on the header"), the EntryTile well
       * sits inside with 4dp of air, so the header reads as an avatar.
       * The 2027-01-01 round (the owner's order): the tile GROWS to the
       * 64dp frame / 56dp xl well (from 48/40) — "the icon size is too
       * small, most people do not even see and find it on the first
       * glance" — the space paid for by the retired name-copy button. */
    >
      <View className="h-14 w-14 items-center justify-center">
        <EntryTile
          kind={kind}
          isSecret={isSecret}
          isDocument={isDocument}
          xl
          icon={icon}
          iconName={iconName}
        />
      </View>
    </View>
  );
}

/* §180 ask 7 (the v0.46.3 device report): the StatsLine RETIRES — "Used N
 *  times" / "Not used yet" no longer renders on the item, group, or
 *  document page (the use-count data stays in the vault untouched; the
 *  Recent tab's own lastUsedAt contract is a different field and is
 *  unchanged). The strings keys stay (a pin may speak them). */

/* ── §86: the header's Edit action + the favorite star ──────────────────── */

function EditAction({ onPress }: { onPress: () => void }) {
  const sc = useSc();
  const t = useStrings();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.detail.edit}
      onPress={onPress}
      /* The ui-scale round's matrix find (fa × font 1.3): the header row
       * (chevron + tile + title + copy + star + Edit) overflows its end
       * at the extreme font scale — the LAST action escapes the edge in
       * RTL. The button now SHRINKS with its label truncating (the title
       * already flex-1-truncates; the fixed touch boxes keep their floor).
       * The height floor is untouched. */
      className="min-h-touch shrink items-center justify-center rounded-control px-3 active:opacity-80"
    >
      <Text numberOfLines={1} className={sc("shrink text-button text-brand")}>{t.detail.edit}</Text>
    </Pressable>
  );
}

/** The favorite toggle (the pinned flag — one star, one concept, both
 *  apps): the header's quiet action, brand-filled when favorited.
 *  §174 (the v0.46.0 device report's ask 1): a FAVORITED star is FULLY
 *  FILLED, not just outlined — the fill rides the SAME brand pair the
 *  stroke classes resolve to (the token slots via the tokens package —
 *  the BrandGlyph precedent for a non-class color seat; lucide's own
 *  customAttrs spread carries the fill to every path). */
function StarAction({
  name,
  favorite,
  onToggle,
}: {
  name: string;
  favorite: boolean;
  onToggle: () => void;
}) {
  const t = useStrings();
  const dark = useColorScheme() === "dark";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorite ? `${t.detail.unfavorite} ${name}` : `${t.detail.favorite} ${name}`}
      onPress={onToggle}
      className="min-h-touch min-w-touch items-center justify-center rounded-control active:opacity-80"
    >
      <IcStar
        className={
          favorite
            ? "h-5 w-5 text-brand dark:text-brandNight"
            : "h-5 w-5 text-ink-muted dark:text-ink-muted-night"
        }
        /* The filled state's fill == its stroke color (the brand pair);
         * the un-favorited star keeps the pack's hollow default. */
        fill={favorite ? (dark ? tokens.dark.colorAccentText : tokens.light.colorPrimary) : "none"}
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

/** The delete zone: a quiet destructive row that flips into a two-step
 *  confirm (the desktop's destructive-menu pattern, inline — no modal).
 *  The library-UX round fills BOTH states with the pastel danger surface
 *  (dangerSoft + dangerText — the "filled with pastel red" ask).
 *
 *  W5 A3: `confirmInline: false` routes the press straight to onDelete —
 *  the shared-item case, whose confirm is the SharedDeleteSheet (the
 *  desktop's own shape: the shared modal IS the confirm, no double ask). */
function DeleteZone({
  name,
  onDelete,
  confirmInline = true,
  trailing,
}: {
  name: string;
  onDelete: () => void;
  /** False = the parent runs its own confirm (the shared delete sheet). */
  confirmInline?: boolean;
  /** §180 ask 10: the Export button — the row's second half beside Delete.
   *  While the inline confirm card is up the card spans the full width and
   *  the trailing button rides under it (never squeezed into a half). */
  trailing?: React.ReactNode;
}) {
  const sc = useSc();
  const t = useStrings();

  const [confirming, setConfirming] = useState(false);
  if (confirmInline && confirming) {
    return (
      <View className="gap-2">
        <View className={sc("gap-2 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
          <Text className={sc("text-row text-ink dark:text-ink-night")}>
            {t.detail.deleteConfirmTitle(name)}
          </Text>
          <View className="flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.strings.editor.cancel}
              onPress={() => setConfirming(false)}
              className={sc("min-h-toolbar flex-1 items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
            >
              <Text className={sc("text-button text-ink dark:text-ink-night")}>
                {t.strings.editor.cancel}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.deleteAction}
              onPress={onDelete}
              className={sc("min-h-toolbar flex-1 flex-row items-center justify-center gap-2 rounded-control border border-dangerSoft bg-dangerSoft px-screen active:opacity-80 dark:border-dangerSoft-night dark:bg-dangerSoft-night")}
            >
              <IcTrash2 className={sc("h-glyph w-glyph text-dangerText dark:text-dangerText-night")} accessibilityElementsHidden />
              <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
                {t.detail.deleteAction}
              </Text>
            </Pressable>
          </View>
        </View>
        {trailing}
      </View>
    );
  }
  return (
    <View className="flex-row gap-2">
      {/* §180 ask 10: the Delete half — the pastel-danger surface with its
       * glyph; the inline two-step confirm is unchanged. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.deleteAction}
        onPress={() => {
          if (confirmInline) {
            setConfirming(true);
          } else {
            onDelete();
          }
        }}
        className={sc("min-h-toolbar flex-1 flex-row items-center justify-center gap-2 rounded-control border border-dangerSoft bg-dangerSoft px-3 active:opacity-80 dark:border-dangerSoft-night dark:bg-dangerSoft-night")}
      >
        <IcTrash2 className={sc("h-glyph w-glyph text-dangerText dark:text-dangerText-night")} accessibilityElementsHidden />
        <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
          {t.detail.deleteAction}
        </Text>
      </Pressable>
      {trailing}
    </View>
  );
}

/* ── §88 → §111.1: the share row (per item and per group) ──────────────── */

/**
 * The share row (§88 built three transports; §111.1 consolidates to ONE):
 * a single Share button opening Android's OWN share sheet (RN Share.share
 * → the system sheet — every capable app is a target: WhatsApp, Gmail,
 * Bluetooth, Telegram, SMS…). The separate Email (mailto:) and Messaging
 * (sms:) buttons are retired with their strings — the owner asked for the
 * native, familiar pack, and the OS sheet already carries those intents.
 *
 * The body is built ON DEMAND (buildBody may fetch a value — the T3
 * discipline: nothing crosses to the UI until the owner asks). A failed
 * OS handoff toasts; a dismissed sheet is silent success.
 */
function ShareRow({
  buildBody,
  sheetTitle,
  showToast,
}: {
  /** Builds the share text on demand (may be async — a value fetch). */
  buildBody: () => string | Promise<string>;
  sheetTitle: string;
  showToast: (text: string, opts?: ShowToastOpts) => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const [busy, setBusy] = useState(false);

  const run = async (): Promise<void> => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const body = await buildBody();
      try {
        await Share.share({ message: body, title: sheetTitle });
      } catch {
        showToast(t.detail.shareFailed);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.detail.share}
      onPress={() => void run()}
      disabled={busy}
      className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
    >
      {/* §139 A5: the share glyph beside the label — the owner's "add icon,
       * not just pure text"; the mark is chrome, hidden from a11y (the
       * label carries the meaning). */}
      <IcShare2 className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
      <Text numberOfLines={1} className={sc("shrink text-button text-brand")}>{busy ? "…" : t.detail.share}</Text>
    </Pressable>
  );
}


/** The item's share text (§88): a readable block — name, key, value,
 *  note — with the value fetched on demand (T3). */
function itemShareBody(row: LibraryRow, fetchValue: () => string | null): string {
  const lines: string[] = [row.name];
  if (row.key !== "") {
    lines.push(`Key: ${row.key}`);
  }
  const value = fetchValue();
  if (value !== null && value !== "") {
    /* UX Round 16 A5: a rich value shares its PLAIN text (the copy's own
     * rule — the words, never the markup). */
    lines.push(IsRichDocument(value) ? DocumentPlainText(value) : value);
  }
  if (row.note !== "") {
    lines.push("", "Note:", row.note);
  }
  return lines.join("\n");
}

/** The group's share body: the store's own group copy text, fetched on
 * demand (getGroupCopyText — the exact payload a copy would write). */
function groupShareBody(dispatch: DispatchFn, id: string): string {
  try {
    const r = dispatch("getGroupCopyText", { id });
    if (r["ok"] === true && typeof r["text"] === "string") {
      return r["text"] as string;
    }
  } catch {
    // Fall through to the name — never share an error string.
  }
  return "";
}

/* ── §139 A3: the export disclosure — the always-on three (Copy/Share/
 * Delete) plus everything else behind one "Export…" chevron row (the
 * §122/§138 disclosure idiom; the owner's ask: "keep all export options
 * behind a toggle"). Collapsed by default on every mount; the rows ride
 * verbatim when expanded — no behavior change inside the disclosure. */
function ExportDisclosure({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.exportRows.disclosure}
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      /* §180 ask 10: the Export half — the Download glyph beside the word,
       * the chevron speaking the open state; the caller wraps it in the
       * flex-1 half of the bottom row. */
      className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night")}
    >
      <IcDownload className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
      <Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>{t.exportRows.disclosure}</Text>
      {open ? (
        <IcChevronDown className="h-4 w-4 text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
      ) : (
        <IcChevronRight className="h-4 w-4 text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
      )}
    </Pressable>
  );
}

/* ── W5 A3: the Duplicate row + the shared gate ───────────────────────── */

/**
 * The Duplicate row (duplicateItem): the desktop editor's footer action,
 * a full copy born as "name (copy)" — the parent owns the dispatch so the
 * model refresh and the toast ride the house idiom.
 */
function DuplicateRow({ onPress }: { onPress: () => void }) {
  const sc = useSc();
  const t = useStrings();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.duplicate.actionLabel}
      onPress={onPress}
      className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
    >
      <Text className={sc("text-button text-brand dark:text-brandNight")}>
        {t.duplicate.actionLabel}
      </Text>
    </Pressable>
  );
}

/* ── UX Round 16 A4 (§171): the one-paragraph rule's bodies ─────────────── */

/** The A4 buttons' shared shape (the Reveal action's own quiet voice). */
function ClampButton({ label, onPress }: { label: string; onPress: () => void }) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-touch self-start items-center justify-center rounded-control px-3 active:opacity-80"
    >
      <Text className={sc("text-button text-brand dark:text-brandNight")}>{label}</Text>
    </Pressable>
  );
}

/**
 * A plain body under the one-paragraph rule: one paragraph renders as
 * today (no button); a multi-paragraph body renders its FIRST paragraph +
 * View full (expand in place, Show less to collapse; the expanded body
 * renders the ORIGINAL string — head + tail is byte-exact by construction).
 */
function ClampedPlain({ text, viewFull, showLess }: { text: string; viewFull: string; showLess: string }) {
  const sc = useSc();
  const [expanded, setExpanded] = useState(false);
  const split = splitFirstParagraph(text);
  if (split === null) {
    return (
      <Text selectable className={sc("text-body text-ink dark:text-ink-night")}>
        {shapeDigits(text)}
      </Text>
    );
  }
  return (
    <View className="gap-1">
      <Text selectable className={sc("text-body text-ink dark:text-ink-night")}>
        {shapeDigits(expanded ? text : split.head)}
      </Text>
      <ClampButton label={expanded ? showLess : viewFull} onPress={() => setExpanded((v) => !v)} />
    </View>
  );
}

/**
 * A rich body under the one-paragraph rule: one BLOCK renders as today;
 * a multi-block body renders its FIRST block + View full (the blocks
 * render in the composer's own idle voice — RichBlocksView).
 */
function ClampedBlocks({ blocks, viewFull, showLess }: { blocks: RichBlock[]; viewFull: string; showLess: string }) {
  const [expanded, setExpanded] = useState(false);
  const split = firstBlockOf(blocks);
  if (split === null) {
    return <RichBlocksView blocks={blocks} />;
  }
  return (
    <View className="gap-1">
      <RichBlocksView blocks={expanded ? blocks : [split.first]} />
      <ClampButton label={expanded ? showLess : viewFull} onPress={() => setExpanded((v) => !v)} />
    </View>
  );
}

/* ── the item detail ────────────────────────────────────────────────────── */

export function ItemDetail({
  row,
  dispatch,
  onBack,
  showToast,
  readOnly,
  onEdit,
  onDelete,
  favorite,
  onToggleFavorite,
  dark,
  model,
  currentGroupId,
  currentGroupName,
  onModelChanged,
}: {
  row: LibraryRow;
  dispatch: DispatchFn;
  onBack: () => void;
  showToast: (text: string, opts?: ShowToastOpts) => void;
  /** §86: read-only vaults hide every write affordance.
   *  @default false */
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** The library-UX round: the favorite star (the pinned flag). */
  favorite?: boolean;
  onToggleFavorite?: (next: boolean) => void;
  /** W5 A3: the effective theme (the shared sheets are RN Modals — own
   *  native roots that need the dark class carried in). */
  dark?: boolean;
  /** W5 A3: the redacted model — the shared gate reads its group
   *  membership lists (G3: names only; no on-demand value read here). */
  model?: LibraryModel;
  /** W5 A3: the group the detail was opened from (null = the item's own
   *  row — the sheets still show, only the context-bound rows hide). */
  currentGroupId?: string | null;
  /** W5 A3: the opening group's name. */
  currentGroupName?: string | null;
  /** W5 A3: the model re-read after this surface's dispatches (the
   *  TreeList onModelChanged idiom). */
  onModelChanged?: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  /* W5 A3: the shared gate — >= 2 groups hold this item (the desktop's
   * usedIn >= 2, the own-row case included: the gate is on the ITEM, not
   * the opening context — a shared item on its own row still gets the
   * sheets). G3: membership is model metadata — valueLast4 stays masked,
   * nothing is fetched here. */
  const sharedGroups = model !== undefined ? groupsContaining(model, row.id) : [];
  /* §180 ask 4 (the v0.46.3 device report): the Shared-credentials module
   * switch — OFF means the item reads as NOT shared on the phone: no
   * shared chip, no shared edit/delete sheets (the plain paths — the item
   * model's own truth; the vault's membership data is untouched). */
  const sharedOn = useSharedModule();
  const isShared = sharedOn && sharedGroups.length >= 2;
  const hasGroupContext = currentGroupId !== null && currentGroupId !== undefined;
  const contextGroupName = hasGroupContext ? (currentGroupName ?? null) : null;

  /* W5 A3: which shared question is open — "edit" or "delete" (null =
   * closed; the sheets render only while a question is pending). */
  const [sharedSheet, setSharedSheet] = useState<"edit" | "delete" | null>(null);

  /* §139 A3: the export disclosure — collapsed by default (the always-on
   * set is Copy/Share/Delete; the export rows, the browser row and the
   * duplicate row ride behind the "Export…" chevron). */
  const [exportOpen, setExportOpen] = useState(false);

  /* W5 A3: the Duplicate row — duplicateItem, then the duplicate.toast(name)
   * copy on success / duplicate.failed on refusal, then the model re-read
   * (the house dispatch idiom; the copy is born as "name (copy)"). */
  const duplicate = () => {
    try {
      const r = dispatch("duplicateItem", { id: row.id });
      if (r["ok"] === true) {
        showToast(t.duplicate.toast(row.name), { check: true });
        onModelChanged?.();
        return;
      }
      showToast(t.duplicate.failed);
    } catch {
      showToast(t.duplicate.failed);
    }
  };

  /* W5 A3: "Only for 'X'" — splitItemForGroup. The patch carries ONLY the
   * item's boolean flags {isSecret, shared, pinned} per the frozen design:
   * absent keys keep the stored bytes (the split copy inherits everything
   * the user did not explicitly change — G3's minimal write), and the
   * value/name edits ride the split patch's name/value keys only through
   * the EditorSheet's own updateItem (the everywhere route), never here.
   * Toast separateCopySaved(name); failures splitFailed. */
  const onlyForGroup = () => {
    if (!hasGroupContext || currentGroupId === undefined) {
      setSharedSheet(null);
      return;
    }
    try {
      const r = dispatch("splitItemForGroup", {
        id: row.id,
        groupId: currentGroupId,
        patch: { isSecret: row.isSecret, shared: row.shared, pinned: row.pinned },
      });
      setSharedSheet(null);
      if (r["ok"] === true) {
        showToast(t.sharedSheets.separateCopySaved(contextGroupName ?? row.name), { check: true });
        onModelChanged?.();
        return;
      }
      showToast(t.sharedSheets.splitFailed);
    } catch {
      setSharedSheet(null);
      showToast(t.sharedSheets.splitFailed);
    }
  };

  /* W5 A3: "Remove from this group only" — removeItemFromGroup (the item
   * itself stays; the desktop's sheet ends at Delete everywhere, the
   * mobile keeps the item). Toast removedFromGroup(groupName); failures
   * removeFailed. */
  const removeFromGroup = () => {
    if (!hasGroupContext || currentGroupId === undefined) {
      setSharedSheet(null);
      return;
    }
    try {
      const r = dispatch("removeItemFromGroup", { groupId: currentGroupId, itemId: row.id });
      setSharedSheet(null);
      if (r["ok"] === true) {
        showToast(t.sharedSheets.removedFromGroup(contextGroupName ?? row.name), { check: true });
        onModelChanged?.();
        return;
      }
      showToast(t.sharedSheets.removeFailed);
    } catch {
      setSharedSheet(null);
      showToast(t.sharedSheets.removeFailed);
    }
  };

  // The revealed value lives ONLY here — unmount (back) clears it. The
  // state snapshot never carried it (D12); this is the on-demand read.
  // §59 (Phase 2.5): the same read now carries the item's custom FIELDS —
  // their values are secret-class in state (only the names cross), so the
  // reveal fetch brings them into memory with the value, and they die
  // with the component exactly like it.
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealedFields, setRevealedFields] = useState<ReadonlyArray<{ name: string; value: string }> | null>(null);

  /* §59 + §139 A4 (the flip): a visibility-full item shows its value in
     the open (the envelope exception — the state carries it), and under
     the A4 flip ABSENT visibility reads full ("by default nothing is
     secret"); the spelled "masked" level (and "partial") keep the reveal
     button + today's masked presentation. The value block needs no reveal
     button for full items, and the fields card carries its own. */
  const isFull = row.visibility === "full" || row.visibility === "";
  /* UX Round 16 A5 (§171): a visibility-FULL rich value renders its
   * BLOCKS in the Content card — the plain text already crossed (the
   * envelope's own derivation), and the markup rides a mount-time getValue
   * read (the DocumentGroupDetail document-fetch pattern; the value is
   * already in the open for a full item, this adds only the styling). A
   * failed fetch falls back to the plain text — never a blank card. */
  const [richValue, setRichValue] = useState<string | null>(null);
  useEffect(() => {
    if (!isFull || !row.valueRich) {
      return;
    }
    try {
      const r = dispatch("getValue", { id: row.id });
      if (r["ok"] === true && typeof r["value"] === "string") {
        setRichValue(r["value"] as string);
      }
    } catch {
      // the plain text stays — the card renders ClampedPlain on null.
    }
  }, [dispatch, row.id, isFull, row.valueRich]);


  const fetchValueAndFields = (): void => {
    try {
      const r = dispatch("getValue", { id: row.id });
      if (r["ok"] === true && typeof r["value"] === "string") {
        setRevealed(r["value"] as string);
        if (Array.isArray(r["fields"])) {
          setRevealedFields(
            (r["fields"] as Array<{ name?: unknown; value?: unknown }>).map((f) => ({
              name: typeof f.name === "string" ? (f.name as string) : "",
              value: typeof f.value === "string" ? (f.value as string) : "",
            })),
          );
        }
      }
    } catch {
      // A failed fetch keeps the mask — nothing to show, nothing leaked.
    }
  };

  const toggleReveal = () => {
    if (revealed !== null) {
      setRevealed(null);
      setRevealedFields(null);
      return;
    }
    fetchValueAndFields();
  };

  /* §59: the fields card's own reveal for FULL items (the value block has
   * none — the value is already in the open); masked/partial items' field
   * values arrive with the value block's reveal (one fetch, both payloads). */
  const toggleFieldReveal = () => {
    if (revealedFields !== null) {
      setRevealedFields(null);
      return;
    }
    fetchValueAndFields();
  };

  const copy = () => {
    const outcome = runCopy(dispatch, "item", row.id);
    showToast(copyToastText(outcome), { check: outcome.ok });
  };

  /* The 2027-01-01 round (the owner's order): §137 M3's heading copy —
   * copyName — RETIRES with its button (the freed space feeds the bigger
   * identity tile; DetailShell's nameAction is gone). The item's name
   * still copies from the row list and the editor. */

  /* §137 M3 (ask 13 — the U46 mirror): ONE field's value copies without
   * requiring the reveal — the fetch rides the same getValue the reveal
   * uses (the value never displays), the copyText verb writes it with the
   * ITEM's secret verdict (the desktop's rule: the item's isSecret for a
   * field value), and the secret-note toast announces the privacy-positive
   * path (the QuickSheet idiom). NO useCount bump (the verb is read-only).
   * A revealed row copies its visible value.
   *
   * The owner's 2027-01-02 report ("hit copy … all of the items under
   * custom field gets copied"): the row is now addressed THROUGH ONE
   * node-pure extractor — fieldCopyText(fields, i) — that answers row i's
   * value and nothing else (pinned over a four-field item in
   * core/fieldShare.test.ts, against the real store + clipboard seam). */
  /** One field's value for a no-display seat (the copy, the share): the
   * revealed rows when open, else the on-demand getValue (T3) — exactly
   * row i, or null when the fetch fails or the row is unwritten. */
  const fieldTextAt = (i: number): string | null => {
    if (revealedFields !== null) {
      return fieldCopyText(revealedFields, i);
    }
    try {
      const r = dispatch("getValue", { id: row.id });
      if (r["ok"] === true) {
        return fieldCopyText(r["fields"], i);
      }
    } catch {
      // a failed fetch leaves nothing — the caller's refusal speaks
    }
    return null;
  };

  const copyField = (i: number) => {
    const text = fieldTextAt(i);
    /* An unwritten field rides the core's own refusal voice ("There is
     * nothing to copy." — the §8.1 pass-through, never an invented string). */
    const r = runCopyText(dispatch, text ?? "", row.isSecret);
    if (!r.ok) {
      showToast(r.error ?? t.strings.copy.failed);
      return;
    }
    if (row.isSecret) {
      showToast(t.strings.copy.copiedSecretNote, { check: true });
    }
  };

  /* The owner's 2027-01-02 ask ("a share button right next to it, so they
   * can copy and share, without needing to click on share button (the
   * primary one) on top"): ONE field through Android's OWN share sheet —
   * the primary Share above shares the whole item; this seat shares row i
   * alone, as `Name: value` (fieldShareBody). The value rides the same
   * on-demand getValue the copy uses (T3 — fetched at press time, never
   * stored, never displayed for the no-reveal path). An unwritten row
   * refuses with its own sentence; a failed OS handoff toasts; a dismissed
   * sheet is silent success (ShareRow's rule). */
  const shareField = async (i: number) => {
    const value = fieldTextAt(i);
    if (value === null || value === "") {
      showToast(t.detail.shareFieldEmpty);
      return;
    }
    try {
      await Share.share({
        message: fieldShareBody(row.fieldNames[i] ?? "", value),
        title: t.detail.shareSheetTitleField,
      });
    } catch {
      showToast(t.detail.shareFailed);
    }
  };

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      iconName={row.iconName}
      iconKind="item"
      iconIsSecret={row.isSecret}
      onBack={onBack}
      /* The 2027-01-01 round: the §137 M3 heading copy button is RETIRED
       * (the owner's order — the space feeds the bigger identity tile);
       * the name still copies from the row list and the editor. */
      favoriteAction={
        readOnly || onToggleFavorite === undefined ? undefined : (
          <StarAction name={row.name} favorite={favorite === true} onToggle={() => onToggleFavorite(!favorite)} />
        )
      }
      /* W5 A3: a shared item's Edit opens the SharedEditSheet FIRST (the
       * choice routes the save — choice-first, §5.6); every other item
       * opens the EditorSheet as today. Read-only hides the action. */
      action={readOnly ? undefined : <EditAction onPress={isShared ? () => setSharedSheet("edit") : onEdit} />}
    >
      {/* meta chips: category · shared · tags
       * UX Round 14 A5 (§154): the NOTE chip rides LAST — the glyph + the
       * existing detail.note word, rendered only when a note exists
       * (note !== "" — the vault's own truth; a blank note is no note).
       * A signal, not a control: the phone's detail is a read surface
       * (the recorded divergence from the desktop's live affordance —
       * its meta indicator opens the note editor in place). */}
      <View className="flex-row flex-wrap gap-2">
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.shared && sharedOn ? <MetaChip label={t.strings.shared.tab} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
        {row.note !== "" ? (
          <View className="flex-row items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 dark:border-line-night dark:bg-surface-night">
            <IcStickyNote className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
            <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{t.detail.note}</Text>
          </View>
        ) : null}
      </View>


      {/* copy — the primary action (the app's success metric, §1). §139 A3:
       * the label is just "Copy"; §139 A5: the IcCopy glyph rides beside
       * the label (the owner's "add icon, not just pure text"). */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.copyValue}
        onPress={copy}
        className={sc("min-h-cta flex-row items-center justify-center gap-2 rounded-control bg-brand px-screen active:opacity-80")}
      >
        <IcCopy className={sc("h-glyph w-glyph text-onBrand")} accessibilityElementsHidden />
        <Text className={sc("text-button text-onBrand")}>{t.detail.copyValue}</Text>
      </Pressable>

      {/* §178 U8 → §180 ask 10: the uniform edit affordance rides the
       *  action stack (Copy → Edit → Share) with its glyph — ONE shape for
       *  every kind; the header Edit stays (the §86 seat). No behavior
       *  change: the same onEdit the header's EditAction speaks (a shared
       *  item keeps its own sheet flow); read-only vaults never see it. */}
      {/* Redesign "Comfortable" (SPEC §4.4, owner-nod 1): Edit and Share
       * share one 52 row — each button fills its own flex-1 half; when
       * Edit is absent (read-only) Share takes the full row by
       * construction. Share is always mounted (the recorded proposal —
       * no availability gate exists). */}
      <View className="flex-row gap-2">
        {readOnly ? null : (
          <View className="flex-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.edit}
              onPress={isShared ? () => setSharedSheet("edit") : onEdit}
              className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
            >
              <IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
              <Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>{t.detail.edit}</Text>
            </Pressable>
          </View>
        )}

        {/* §111.1: the share row — ONE affordance, Android's own sheet. The
         * value is fetched on demand at share time (T3) and never stored. */}
        <View className="flex-1">
          <ShareRow
            sheetTitle={t.detail.shareSheetTitleItem}
            buildBody={() =>
              itemShareBody(row, () => {
                try {
                  const r = dispatch("getValue", { id: row.id });
                  if (r["ok"] === true && typeof r["value"] === "string") {
                    return r["value"] as string;
                  }
                } catch {
                  // A failed fetch shares everything but the value.
                }
                return null;
              })
            }
            showToast={showToast}
          />
        </View>
      </View>

      {/* the value block: masked by default, reveal on demand — §59: a
       * visibility-FULL item shows its value in the open (the one envelope
       * exception — the state carries it; no reveal button), partial and
       * masked keep today's masked presentation + reveal.
       * UX Round 14 A3 (§154): the reveal is IN-PLACE unmasking (the phone's
       * existing shape — one card, the content swaps, the container never
       * transforms; the audit's verified finding).
       * §178 U8: A3's revealed-state pencil RETIRED — the edit affordance
       * is the ONE rule everywhere now: the header's Edit + the SAME
       * full-width labeled button the document side speaks, riding UNDER
       * this content card (immediately below); read-only vaults never see
       * either (the §86 rule — the header's Edit already hides there). */}
      <View className={sc("gap-2 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
        <View className="flex-row items-center justify-between gap-2">
          <Text className={sc("text-detail text-ink dark:text-ink-night")}>
            {t.detail.value}
          </Text>
          <View className="flex-row items-center gap-1">
            {isFull ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={revealed !== null ? t.detail.hide : t.detail.reveal}
                onPress={toggleReveal}
                className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
              >
                <Text className={sc("text-button text-brand")}>
                  {revealed !== null ? t.detail.hide : t.detail.reveal}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
        {/* UX Round 16 A4 (§171): the one-paragraph rule — a
         * multi-paragraph value renders its first paragraph + View full
         * (expand in place, Show less back); one paragraph renders as
         * today. A9: the DISPLAY shape rides the shown text (the fa
         * numeral preference, never a byte change; the masked last4
         * fragment carries no script and passes the rune gate). */}
        {isFull ? (
          /* UX Round 16 A5: a full RICH value renders its blocks (the
           * composer's idle voice — RichBlocksView) under A4's
           * one-paragraph rule; the plain fallback covers the fetch's
           * null window and plain values alike. */
          row.valueRich && richValue !== null ? (
            <ClampedBlocks
              blocks={parseRichBlocks(htmlFromRichDoc(richValue))}
              viewFull={t.detail.viewFull}
              showLess={t.detail.showLess}
            />
          ) : (
            <ClampedPlain text={row.value} viewFull={t.detail.viewFull} showLess={t.detail.showLess} />
          )
        ) : revealed !== null ? (
          IsRichDocument(revealed) ? (
            <ClampedBlocks
              blocks={parseRichBlocks(htmlFromRichDoc(revealed))}
              viewFull={t.detail.viewFull}
              showLess={t.detail.showLess}
            />
          ) : (
            <ClampedPlain text={revealed} viewFull={t.detail.viewFull} showLess={t.detail.showLess} />
          )
        ) : (
          <Text selectable={false} className={sc("text-body text-ink dark:text-ink-night")}>
            {row.valueLast4 !== "" ? `••••• ${row.valueLast4}` : "••••••••"}
          </Text>
        )}
      </View>

      {/* the key label (a name for the value — "password", "api_key", …) */}
      {row.key !== "" ? (
        <View className={sc("gap-1 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
          <Text className={sc("text-detail text-ink dark:text-ink-night")}>{t.detail.key}</Text>
          <Text className={sc("text-body text-ink dark:text-ink-night")}>{row.key}</Text>
        </View>
      ) : null}

      {/* the note (metadata — never redacted) */}
      {row.note !== "" ? (
        <View className={sc("gap-1 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
          <Text className={sc("text-detail text-ink dark:text-ink-night")}>{t.detail.note}</Text>
          {/* A9: the display shape rides the note (content-bearing). */}
          <Text className={sc("text-body text-ink dark:text-ink-night")}>{shapeDigits(row.note)}</Text>
        </View>
      ) : null}

      {/* §59 (Phase 2.5): the custom-fields card — the NAMES are state
       * metadata (always visible, like the note); the VALUES are
       * secret-class and show only through the on-demand read — with the
       * value block's reveal for masked/partial items, or the card's own
       * Reveal for full items (the value is already in the open there).
       * No per-field last4 hints (the collapsed spec's own rule). */}
      {row.fieldsCount > 0 ? (
        <View className={sc("gap-3 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
          <View className="flex-row items-center justify-between gap-2">
            <Text className={sc("text-detail text-ink dark:text-ink-night")}>{t.detail.fields}</Text>
            {isFull ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={revealedFields !== null ? t.detail.hide : t.detail.reveal}
                onPress={toggleFieldReveal}
                className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
              >
                <Text className={sc("text-button text-brand")}>
                  {revealedFields !== null ? t.detail.hide : t.detail.reveal}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {row.fieldNames.map((name, i) => (
            /* §137 M3 (ask 13 — the U46 mirror): every field row carries
             * its OWN compact copy button — the value copies WITHOUT the
             * reveal (copyField's fetch never displays it). An empty
             * (unwritten or all-dots-unrevealed-with-no-value) field
             * refuses: disabled, the label stays honest. */
            <View key={`${name}-${i}`} className="flex-row items-center gap-2">
              <View className="flex-1 gap-1">
                <Text className={sc("text-detail text-ink dark:text-ink-night")}>
                  {/* §174 (ask 9): the field's own emoji rides beside the
                   *  name when one is set ("" renders nothing — the
                   *  pre-§174 rows are unchanged). */}
                  {row.fieldIcons[i] !== "" ? `${row.fieldIcons[i]} ` : ""}
                  {name}
                </Text>
                <Text
                  selectable={revealedFields !== null}
                  className={sc("text-body text-ink dark:text-ink-night")}
                >
                  {/* A9: the display shape rides the revealed field
                   * values (content-bearing); the dots pass the gate. */}
                  {revealedFields !== null ? shapeDigits(revealedFields?.[i]?.value ?? "") : "••••••••"}
                </Text>
              </View>
              <CompactCopyButton
                ariaLabel={t.editorFields.copyFieldValueAria(name || `#${i + 1}`)}
                copiedAriaLabel={t.editorFields.copiedFieldValueAria(name || `#${i + 1}`)}
                disabled={
                  revealedFields !== null && (revealedFields?.[i]?.value ?? "") === ""
                }
                onPress={() => copyField(i)}
              />
              {/* The owner's 2027-01-02 ask: the share seat right beside the
               * copy — ONE field through Android's own sheet, no trip to the
               * primary Share above. The same empty-row honesty as the copy. */}
              <CompactShareButton
                ariaLabel={t.editorFields.shareFieldValueAria(name || `#${i + 1}`)}
                disabled={
                  revealedFields !== null && (revealedFields?.[i]?.value ?? "") === ""
                }
                onPress={() => void shareField(i)}
              />
            </View>
          ))}
        </View>
      ) : null}
      {/* §180 ask 10 (the v0.46.3 device report): the bottom row — Delete and
       * Export side by side, each with its glyph, under the content; the
       * export rows (the browser row, the md/txt/json rows, the duplicate
       * row) expand UNDER the row while the disclosure is open. §86: a
       * read-only vault never sees Delete (the exports are reads, so the
       * Export half stays). W5 A3: a shared item's delete confirm is the
       * SharedDeleteSheet FIRST (the sheet IS the confirm). */}
      {readOnly ? null : (
        <DeleteZone
          name={row.name}
          onDelete={isShared ? () => setSharedSheet("delete") : onDelete}
          confirmInline={!isShared}
          trailing={
            <View className="flex-1">
              <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
            </View>
          }
        />
      )}
      {readOnly ? (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
          </View>
        </View>
      ) : null}
      {exportOpen ? (
        <>
          {/* W5 A7: the open-in-browser row — only when the revealed value is a
           * link (the component gates http/https itself, service.go:597). */}
          <OpenInBrowserRow
            value={revealed ?? ""}
            onOpen={(url) => {
              dispatch("openUrl", { url });
            }}
          />

          {/* W5 A5: the per-entry export rows — the read-only exportEntry verb
           * (md/txt/json), the body handed to Android's share sheet; no
           * clipboard, no MarkUsed (the verb never touches either). */}
          <EntryExportRows
            kind="item"
            id={row.id}
            name={row.name}
            dispatch={dispatch}
            onToast={showToast}
            isGroup={false}
          />

          {/* W5 A3: the Duplicate row (duplicateItem — the copy is born as
           *  "name (copy)"); a read-only vault never sees it (§114). */}
          {readOnly ? null : <DuplicateRow onPress={duplicate} />}
        </>
      ) : null}
      {/* W5 A3: the shared-item sheets (§5.6) — choice-first over the
       *  shell-owned editor: Update everywhere opens the normal
       *  EditorSheet (its save IS the whole-vault updateItem) / Delete
       *  everywhere runs the caller's existing delete flow. */}
      {isShared && sharedSheet === "edit" ? (
        <SharedEditSheet
          dark={dark === true}
          groups={sharedGroups}
          currentGroupName={contextGroupName}
          onClose={() => setSharedSheet(null)}
          onUpdateEverywhere={() => {
            setSharedSheet(null);
            onEdit();
          }}
          onOnlyForGroup={onlyForGroup}
        />
      ) : null}
      {isShared && sharedSheet === "delete" ? (
        <SharedDeleteSheet
          dark={dark === true}
          name={row.name}
          groups={sharedGroups}
          currentGroupName={contextGroupName}
          onClose={() => setSharedSheet(null)}
          onDeleteEverywhere={() => {
            setSharedSheet(null);
            onDelete();
          }}
          onRemoveOnly={removeFromGroup}
        />
      ) : null}
    </DetailShell>
  );
}

/* ── the group detail ───────────────────────────────────────────────────── */

export function GroupDetail({
  row,
  model,
  dispatch,
  onBack,
  onOpenItem,
  showToast,
  readOnly,
  onEdit,
  onDelete,
  onAddMember,
  favorite,
  onToggleFavorite,
  onEditDocument,
}: {
  row: LibraryRow;
  model: LibraryModel;
  dispatch: DispatchFn;
  onBack: () => void;
  onOpenItem: (id: string) => void;
  showToast: (text: string, opts?: ShowToastOpts) => void;
  /** §86: read-only vaults hide every write affordance.
   *  @default false */
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** §86: the quick-add (createItemInGroup) — classic groups only. */
  onAddMember: () => void;
  /** The library-UX round: the favorite star (the pinned flag). */
  favorite?: boolean;
  onToggleFavorite?: (next: boolean) => void;
  /** The library-UX round: open the whole-document editor (§40 groups). */
  onEditDocument?: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const copy = () => {
    const outcome = runCopy(dispatch, "group", row.id);
    showToast(copyToastText(outcome), { check: outcome.ok });
  };

  /* §139 A3: the group mirror — the export rows ride behind the same
   * "Export…" disclosure (the always-on set stays Copy/Share/Delete). */
  const [exportOpen, setExportOpen] = useState(false);

  if (row.isDocument) {
    return (
      <DocumentGroupDetail
        row={row}
        dispatch={dispatch}
        onBack={onBack}
        showToast={showToast}
        readOnly={readOnly}
        onEdit={onEdit}
        onDelete={onDelete}
        favorite={favorite}
        onToggleFavorite={onToggleFavorite}
        onEditDocument={onEditDocument}
      />
    );
  }

  const members = membersOf(model, row);

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      iconName={row.iconName}
      iconKind="group"
      iconIsSecret={row.isSecret}
      iconIsDocument={row.isDocument}
      onBack={onBack}
      favoriteAction={
        readOnly || onToggleFavorite === undefined ? undefined : (
          <StarAction name={row.name} favorite={favorite === true} onToggle={() => onToggleFavorite(!favorite)} />
        )
      }
      action={readOnly ? undefined : <EditAction onPress={onEdit} />}
    >
      <View className="flex-row flex-wrap gap-2">
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
      </View>

      {/* copy the whole block — the desktop's row copy for groups */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.copyAllMarkdown}
        onPress={copy}
        className={sc("min-h-cta flex-row items-center justify-center gap-2 rounded-control bg-brand px-screen active:opacity-80")}
      >
        <IcCopy className={sc("h-glyph w-glyph text-onBrand")} accessibilityElementsHidden />
        <Text className={sc("text-button text-onBrand")}>{t.detail.copyAllMarkdown}</Text>
      </Pressable>

      {/* §180 ask 10: the group's Edit joins the action stack (Copy → Edit →
       *  Share) with its glyph — the same shape as the item and the
       *  document; the header Edit stays. Read-only never sees it (§86). */}
      {/* Redesign "Comfortable" (SPEC §4.4, owner-nod 1): the same one
       * 52 row — Edit's flex-1 half vanishes in read-only, Share fills. */}
      <View className="flex-row gap-2">
        {readOnly ? null : (
          <View className="flex-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.edit}
              onPress={onEdit}
              className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
            >
              <IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
              <Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>{t.detail.edit}</Text>
            </Pressable>
          </View>
        )}

        {/* §111.1: the share row — the exact group copy payload, on demand. */}
        <View className="flex-1">
          <ShareRow
            sheetTitle={t.detail.shareSheetTitleGroup}
            buildBody={() => groupShareBody(dispatch, row.id) || row.name}
            showToast={showToast}
          />
        </View>
      </View>

      {/* members: LIVE only (desktop parity — memberCount counts live),
       *  listed in the desktop's recessed well */}
      <View className="gap-2 rounded-card border border-wellLine bg-well p-2 dark:border-wellLine-night dark:bg-well-night">
        <View className="flex-row items-center justify-between gap-2 px-2 pt-1">
          <Text className={sc("text-detail text-ink dark:text-ink-night")}>
            {t.detail.members}
          </Text>
          {readOnly ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.addMember}
              onPress={onAddMember}
              /* M3 (D28): the 36dp circle grows to the 44 floor. */
              className="min-h-touch min-w-touch items-center justify-center rounded-control bg-brand px-3 active:opacity-80"
            >
              <IcPlus className={sc("h-glyph w-glyph text-onBrand")} accessibilityElementsHidden />
            </Pressable>
          )}
        </View>
        {members.map((member) => (
          <Pressable
            key={member.id}
            accessibilityRole="button"
            accessibilityLabel={member.name}
            onPress={() => onOpenItem(member.id)}
            className={sc("min-h-row flex-row items-center gap-3 rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night")}
          >
            <EntryTile kind={member.kind} isSecret={member.isSecret} icon={member.icon} iconName={member.iconName} />
            <View className="min-w-0 flex-1 gap-1">
              <Text numberOfLines={1} className={sc("text-row text-ink dark:text-ink-night")}>
                {member.name}
              </Text>
              {/* §59 + §139 A4 (the flip): the member row honors the item's
                 visibility level — a full member shows its value (state
                 carries it), and under the A4 flip ABSENT visibility reads
                 full; a partial shows the dots + gated hint; the spelled
                 "masked" level keeps today's key · hint meta. */}
              <Text numberOfLines={1} className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                {member.key !== "" ? `${member.key} · ` : ""}
                {member.visibility === "masked"
                  ? member.valueLast4 !== ""
                    ? `••••• ${member.valueLast4}`
                    : ""
                  : member.visibility === "partial"
                    ? member.valueLast4 !== ""
                      ? `••••• ${member.valueLast4}`
                      : "•••••"
                    : member.visibility === "full" || member.visibility === ""
                      ? member.value
                      : ""}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.copyAction}
              onPress={() => {
                const outcome = runCopy(dispatch, "item", member.id);
                showToast(copyToastText(outcome), { check: outcome.ok });
              }}
              className="h-touch w-touch items-center justify-center rounded-control bg-brandSoft active:opacity-80 dark:bg-brandSoft-night"
              /* UX Round 16 A1 (§171): the member-row copy box drops the
               * action-shadow recipe with the module — the border stays. */
            >
              <CopyGlyph large />
            </Pressable>
          </Pressable>
        ))}
        {members.length === 0 ? (
          <Text className={sc("px-2 pb-2 text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.library.noResultsPlain}
          </Text>
        ) : null}
      </View>
      {/* §180 ask 10: the bottom row — Delete | Export (each with its glyph)
       * under the members; the group's export rows expand under the row. */}
      {readOnly ? null : (
        <DeleteZone
          name={row.name}
          onDelete={onDelete}
          trailing={
            <View className="flex-1">
              <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
            </View>
          }
        />
      )}
      {readOnly ? (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
          </View>
        </View>
      ) : null}
      {exportOpen ? (
        <>
          {/* W5 A5: the group's export rows (markdown/text — the verb refuses
           * group JSON, so no such row renders). */}
          <EntryExportRows
            kind="group"
            id={row.id}
            name={row.name}
            dispatch={dispatch}
            onToast={showToast}
            isGroup
          />
        </>
      ) : null}
    </DetailShell>
  );
}

/* ── the document group detail (§40) ────────────────────────────────────── */

/** M2 (§5, D1/D2): the document screen's two views of a Markdown document —
 *  the styled Preview (the WHOLE document through MarkdownView) or Source
 *  (today's ClampedPlain card). A view label, never an edit affordance. */
type MdPanelView = "preview" | "source";

/** M2 (§5, D1): the screen's opening view for a freshly landed document —
 *  Preview for a Markdown document under the tested size, Source when it is
 *  over it (the preview half then carries the "Show preview" affordance).
 *  A rich or plain non-Markdown document never asks — the pair is not drawn
 *  for it, so the seed's answer is never read. */
function panelMdView(doc: string): MdPanelView {
  return !IsRichDocument(doc) && isMarkdownDoc(doc) && !markdownOverLimit(doc) ? "preview" : "source";
}

function DocumentGroupDetail({
  row,
  dispatch,
  onBack,
  showToast,
  readOnly,
  onEdit,
  onDelete,
  favorite,
  onToggleFavorite,
  onEditDocument,
}: {
  row: LibraryRow;
  dispatch: DispatchFn;
  onBack: () => void;
  showToast: (text: string, opts?: ShowToastOpts) => void;
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  favorite?: boolean;
  onToggleFavorite?: (next: boolean) => void;
  /** The library-UX round: open the whole-document editor. */
  onEditDocument?: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  // The document is fetched ON DEMAND (getGroupDocument — the state snapshot
  // never carries it, D12); it dies with the screen like the item value.
  const [document, setDocument] = useState<string | null>(null);

  /* M2 (§5, D1): the Markdown view — SEEDED WITH THE DOCUMENT'S ARRIVAL
   * (seed-on-arrival, the chosen shape: the seeding rides the fetch effect's
   * own setDocument moment below, so the pair opens Preview for an
   * under-limit document and Source for an over-limit one exactly once per
   * arrival, and the user's later choice then sticks while the screen lives
   * — the effect never re-runs for the same row, so nothing re-seeds under
   * the user's feet). */
  const [mdView, setMdView] = useState<MdPanelView>("source");

  /* §139 A3: the doc-group mirror of the export disclosure. */
  const [exportOpen, setExportOpen] = useState(false);

  /* M2 (§5, D7): Markdown is detected from the CURRENT document every
   * render — no stored flag (the other app strips unknown fields), so a
   * save that reshapes the text flips the pair in or out of existence on
   * the spot while the chosen view state stays the user's. Over-limit is
   * measured on UTF-8 bytes (markdownOverLimit — the same byte budget the
   * import cap counts). A rich document is never Markdown (the §57 sentinel
   * speaks first); a plain non-Markdown document renders today's cards
   * byte-identically — no pair, no new controls. */
  const md = document !== null && !IsRichDocument(document) && isMarkdownDoc(document);
  const overLimit = md && markdownOverLimit(document);

  /* The view pair's halves (§5): Preview first (D1's default), Source second
   * — the desktop panel's own order. An over-limit document keeps ONE
   * control: the preview half itself speaks the "Show preview" affordance
   * (§6 — no second button beside the switch). */
  const viewOptions: { view: MdPanelView; label: string }[] = [
    { view: "preview", label: overLimit ? t.markdown.showPreview : t.markdown.preview },
    { view: "source", label: t.markdown.source },
  ];

  useEffect(() => {
    try {
      const r = dispatch("getGroupDocument", { id: row.id });
      if (r["ok"] === true && typeof r["document"] === "string") {
        const text = r["document"] as string;
        setDocument(text);
        /* M2: the view seeds with the document's arrival (Preview under the
         * tested size, Source over it — panelMdView above). */
        setMdView(panelMdView(text));
      }
    } catch {
      // A failed fetch leaves the stats hint; nothing leaks.
    }
  }, [dispatch, row.id]);

  const copy = () => {
    const outcome = runCopy(dispatch, "group", row.id);
    showToast(copyToastText(outcome), { check: outcome.ok });
  };

  /* M2 (§6): the fenced code block's own copy affordance — the code's bytes
   * through the copyText verb (never secret-class: a document's code is
   * content, D4's copy-returns-the-original rule), the seat's own toast
   * speaking the copied word with the ✓ mark the detail's copies ride; a
   * refused copy falls to the verb's own error voice. */
  const copyCode = (code: string): void => {
    const r = runCopyText(dispatch, code, false);
    showToast(r.ok ? t.markdown.copiedCode : (r.error ?? t.strings.copy.failed), { check: r.ok });
  };

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      iconName={row.iconName}
      iconKind="group"
      iconIsSecret={row.isSecret}
      iconIsDocument={row.isDocument}
      onBack={onBack}
      favoriteAction={
        readOnly || onToggleFavorite === undefined ? undefined : (
          <StarAction name={row.name} favorite={favorite === true} onToggle={() => onToggleFavorite(!favorite)} />
        )
      }
      action={readOnly ? undefined : <EditAction onPress={onEdit} />}
    >
      <View className="flex-row flex-wrap gap-2">
        <MetaChip label={t.library.kindDocument} />
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
      </View>

      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0)}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.copyDocument}
        onPress={copy}
        className={sc("min-h-cta flex-row items-center justify-center gap-2 rounded-control bg-brand px-screen active:opacity-80")}
      >
        <IcCopy className={sc("h-glyph w-glyph text-onBrand")} accessibilityElementsHidden />
        <Text className={sc("text-button text-onBrand")}>{t.detail.copyDocument}</Text>
      </Pressable>

      {/* The library-UX round: the whole-document editor's entry point
       *  (§40's "later" promise, kept) — plain documents only; the rich
       *  notice rides the editor itself. */}
      {/* Redesign "Comfortable" (SPEC §4.4, owner-nod 1): the same one
       * 52 row — Edit's flex-1 half vanishes when it cannot edit (read-only
       * or no document editor), Share fills. */}
      <View className="flex-row gap-2">
        {readOnly || onEditDocument === undefined ? null : (
          <View className="flex-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.editDocument}
              onPress={onEditDocument}
              className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
            >
              <IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
              <Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>
                {t.detail.editDocument}
              </Text>
            </Pressable>
          </View>
        )}

        {/* §111.1: the share row — the document's copy payload, on demand. */}
        <View className="flex-1">
          <ShareRow
            sheetTitle={t.detail.shareSheetTitleGroup}
            buildBody={() => groupShareBody(dispatch, row.id) || row.name}
            showToast={showToast}
          />
        </View>
      </View>

      {/* M2 (§5, D1/D7): a MARKDOWN document's own view switch — a
       *  [Preview | Source] radiogroup in DocumentEditorSheet's modeOptions
       *  shape (the same radio halves, sc() on the text seat, min-h-touch
       *  raw; the row itself carries no padding of its own — the shell's
       *  scroll already owns the screen padding, unlike the sheet's rows).
       *  It renders for EVERY Markdown document, read-only ones included —
       *  a view switch, not an edit affordance (the styled Preview IS the
       *  read path). Rich and plain non-Markdown documents render nothing
       *  here: today's behavior, byte-identical. */}
      {md ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t.markdown.panelViewAria}
          className="flex-row gap-2"
        >
          {viewOptions.map((opt) => (
            <Pressable
              key={opt.view}
              accessibilityRole="radio"
              accessibilityState={{ selected: mdView === opt.view }}
              accessibilityLabel={opt.label}
              onPress={() => setMdView(opt.view)}
              className={`min-h-touch flex-1 items-center justify-center rounded-control border px-3 active:opacity-80 ${
                mdView === opt.view
                  ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                  : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
              }`}
            >
              <Text
                className={sc(`text-detail font-medium ${
                  mdView === opt.view
                    ? "text-brand dark:text-brandNight"
                    : "text-ink dark:text-ink-night"
                }`)}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className={sc("rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
        {document === null ? (
          <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>…</Text>
        ) : md && mdView === "preview" ? (
          /* M2 (§5, D1): the Markdown PREVIEW — the WHOLE document styled
           * (MarkdownView), NO clamp at any length: it replaces the
           * one-paragraph rule's card entirely for a Markdown document,
           * exactly as the desktop's panel words it. The view never caps
           * its own height — the shell's ScrollView owns the scroll. The
           * fenced code blocks carry their own copy affordance through the
           * copyText seam above. */
          <MarkdownView text={document} onCopyCode={copyCode} />
        ) : IsRichDocument(document) ? (
          /* UX Round 16 A4 (§171): the one-paragraph rule, rich half — the
           * FIRST BLOCK renders (in the composer's own idle voice) + View
           * full; the 300-character read-only cap retires into this rule.
           * A9: the blocks' runs carry the display shape where digits ride
           * (the words are the composer's own). */
          (() => {
            const blocks = parseRichBlocks(htmlFromRichDoc(document));
            return (
              <ClampedBlocks
                blocks={blocks}
                viewFull={t.detail.viewFull}
                showLess={t.detail.showLess}
              />
            );
          })()
        ) : (
          /* the plain half: the blank-line boundary (the owner's
           * paragraph, never a character count). */
          <ClampedPlain
            text={document}
            viewFull={t.detail.viewFull}
            showLess={t.detail.showLess}
          />
        )}
      </View>
      {/* §180 ask 10: the bottom row — Delete | Export (each with its glyph)
       * under the content; the document's export rows expand under the row. */}
      {readOnly ? null : (
        <DeleteZone
          name={row.name}
          onDelete={onDelete}
          trailing={
            <View className="flex-1">
              <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
            </View>
          }
        />
      )}
      {readOnly ? (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <ExportDisclosure open={exportOpen} onToggle={() => setExportOpen((v) => !v)} />
          </View>
        </View>
      ) : null}
      {exportOpen ? (
        <>
          {/* W5 A5: the document group's export rows (markdown/text). */}
          <EntryExportRows
            kind="group"
            id={row.id}
            name={row.name}
            dispatch={dispatch}
            onToast={showToast}
            isGroup
          />
        </>
      ) : null}
    </DetailShell>
  );
}
