/**
 * The entry detail screens (§85, Build Session 9 — the v0.7.0 report's "no
 * option is clickable" answered with the full read surface; §86, Build
 * Session 10 — the write surface: Edit opens the EditorSheet, Delete pops
 * with an Undo toast, classic groups gain members in place).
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
 * §81 discipline: NO accessibilityRole beyond the Android whitelist
 * (button/header/alert only — list/listitem crash at mount).
 */

import { useEffect, useState } from "react";
import { Pressable, ScrollView, Share, View } from "react-native";
import { AppText as Text } from "./AppText";
import { DocumentPlainText, IsRichDocument } from "@clavis/core";
import { membersOf, type LibraryModel, type LibraryRow } from "../core/libraryModel";
import { CopyGlyph, EntryTile } from "./TypeGlyph";
import { IcChevronLeft, IcPlus, IcStar } from "./icons";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { appStringsFor, useStrings } from "../strings";
import { mirrorLocale } from "../core/locale";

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
  onBack,
  action,
  favoriteAction,
  children,
}: {
  title: string;
  /** §88: the entry's emoji, rendered beside the title ("" = none). */
  icon?: string;
  onBack: () => void;
  /** §86: the header's right action (Edit on the details). */
  action?: React.ReactNode;
  /** The library-UX round: the favorite star, beside the Edit action. */
  favoriteAction?: React.ReactNode;
  children: React.ReactNode;
}) {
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
      <View className="flex-row items-center gap-2 px-4 pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.detail.back}
          onPress={onBack}
          className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
        >
          <IcChevronLeft
            className="h-5 w-5 text-brand dark:text-brandNight"
            accessibilityElementsHidden
          />
        </Pressable>
        {icon !== undefined && icon !== "" ? (
          <Text className="text-xl" accessibilityElementsHidden>
            {icon}
          </Text>
        ) : null}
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
      {/* §89: onLayout measures the frame; the minHeight keeps the
       * container frame-tall so short details (one-member groups, sparse
       * items) stack from the top instead of floating mid-screen. */}
      <ScrollView
        className="flex-1"
        onLayout={top.onLayout}
        contentContainerStyle={[
          { gap: 16, paddingHorizontal: 16, paddingBottom: 32, paddingTop: 8 },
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
      <Text className="text-xs text-ink-muted dark:text-ink-muted-night">{label}</Text>
    </View>
  );
}

function StatsLine({ row }: { row: LibraryRow }) {
  const t = useStrings();

  return (
    <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
      {row.useCount > 0 ? t.detail.used(row.useCount) : t.detail.neverUsed}
    </Text>
  );
}

/* ── §86: the header's Edit action + the favorite star ──────────────────── */

function EditAction({ onPress }: { onPress: () => void }) {
  const t = useStrings();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.detail.edit}
      onPress={onPress}
      className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
    >
      <Text className="text-base font-medium text-brand">{t.detail.edit}</Text>
    </Pressable>
  );
}

/** The favorite toggle (the pinned flag — one star, one concept, both
 *  apps): the header's quiet action, brand-filled when favorited. */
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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorite ? `${t.detail.unfavorite} ${name}` : `${t.detail.favorite} ${name}`}
      onPress={onToggle}
      className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
    >
      <IcStar
        className={
          favorite
            ? "h-5 w-5 text-brand dark:text-brandNight"
            : "h-5 w-5 text-ink-muted dark:text-ink-muted-night"
        }
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

/** The delete zone: a quiet destructive row that flips into a two-step
 *  confirm (the desktop's destructive-menu pattern, inline — no modal).
 *  The library-UX round fills BOTH states with the pastel danger surface
 *  (dangerSoft + dangerText — the "filled with pastel red" ask). */
function DeleteZone({ name, onDelete }: { name: string; onDelete: () => void }) {
  const t = useStrings();

  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <View className="gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
        <Text className="text-sm font-medium text-ink dark:text-ink-night">
          {t.detail.deleteConfirmTitle(name)}
        </Text>
        <View className="flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.editor.cancel}
            onPress={() => setConfirming(false)}
            className="min-h-11 flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-base font-medium text-ink dark:text-ink-night">
              {t.strings.editor.cancel}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.detail.deleteAction}
            onPress={onDelete}
            className="min-h-11 flex-1 items-center justify-center rounded-lg bg-dangerSoft px-4 active:opacity-80 dark:bg-dangerSoft-night"
          >
            <Text className="text-base font-medium text-dangerText dark:text-dangerText-night">
              {t.detail.deleteAction}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.detail.deleteAction}
      onPress={() => setConfirming(true)}
      className="min-h-11 items-center justify-center rounded-lg bg-dangerSoft px-4 active:opacity-80 dark:bg-dangerSoft-night"
    >
      <Text className="text-base font-medium text-dangerText dark:text-dangerText-night">
        {t.detail.deleteAction}
      </Text>
    </Pressable>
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
      className="min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
    >
      <Text className="text-base font-medium text-brand">{busy ? "…" : t.detail.share}</Text>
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
    lines.push(value);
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
}) {
  const t = useStrings();

  // The revealed value lives ONLY here — unmount (back) clears it. The
  // state snapshot never carried it (D12); this is the on-demand read.
  // §59 (Phase 2.5): the same read now carries the item's custom FIELDS —
  // their values are secret-class in state (only the names cross), so the
  // reveal fetch brings them into memory with the value, and they die
  // with the component exactly like it.
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealedFields, setRevealedFields] = useState<ReadonlyArray<{ name: string; value: string }> | null>(null);

  /* §59: a visibility-full item shows its value in the open (the one
     envelope exception — the state carries it); the value block needs no
     reveal button, and the fields card carries its own. */
  const isFull = row.visibility === "full";

  const fetchValueAndFields = (): void => {
    try {
      const r = dispatch("getValue", { id: row.id });
      if (r["ok"] === true && typeof r["value"] === "string") {
        setRevealed(r["value"] as string);
        if (Array.isArray(r["fields"])) {
          setRevealedFields(
            (r["fields"] as Array<{ name?: unknown; value?: unknown }>).map((f) => ({
              name: typeof f.name === "string" ? f.name : "",
              value: typeof f.value === "string" ? f.value : "",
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
     none — the value is already in the open); masked/partial items' field
     values arrive with the value block's reveal (one fetch, both payloads). */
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

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      onBack={onBack}
      favoriteAction={
        readOnly || onToggleFavorite === undefined ? undefined : (
          <StarAction name={row.name} favorite={favorite === true} onToggle={() => onToggleFavorite(!favorite)} />
        )
      }
      action={readOnly ? undefined : <EditAction onPress={onEdit} />}
    >
      {/* meta chips: category · shared · tags */}
      <View className="flex-row flex-wrap gap-2">
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.shared ? <MetaChip label={t.strings.shared.tab} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
      </View>

      {/* the value block: masked by default, reveal on demand — §59: a
       *  visibility-FULL item shows its value in the open (the one envelope
       *  exception — the state carries it; no reveal button), partial and
       *  masked keep today's masked presentation + reveal. */}
      <View className="gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">
            {t.detail.value}
          </Text>
          {isFull ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={revealed !== null ? t.detail.hide : t.detail.reveal}
              onPress={toggleReveal}
              className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
            >
              <Text className="text-sm font-medium text-brand">
                {revealed !== null ? t.detail.hide : t.detail.reveal}
              </Text>
            </Pressable>
          )}
        </View>
        <Text
          selectable={isFull || revealed !== null}
          className="text-base text-ink dark:text-ink-night"
        >
          {isFull
            ? row.value
            : revealed !== null
              ? revealed
              : row.valueLast4 !== ""
                ? `••••• ${row.valueLast4}`
                : "••••••••"}
        </Text>
      </View>

      {/* copy — the primary action (the app's success metric, §1) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.copyValue}
        onPress={copy}
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{t.detail.copyValue}</Text>
      </Pressable>

      {/* §111.1: the share row — ONE affordance, Android's own sheet. The
       *  value is fetched on demand at share time (T3) and never stored. */}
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

      {/* the key label (a name for the value — "password", "api_key", …) */}
      {row.key !== "" ? (
        <View className="gap-1 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">{t.detail.key}</Text>
          <Text className="text-base text-ink dark:text-ink-night">{row.key}</Text>
        </View>
      ) : null}

      {/* the note (metadata — never redacted) */}
      {row.note !== "" ? (
        <View className="gap-1 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">{t.detail.note}</Text>
          <Text className="text-base text-ink dark:text-ink-night">{row.note}</Text>
        </View>
      ) : null}

      {/* §59 (Phase 2.5): the custom-fields card — the NAMES are state
       * metadata (always visible, like the note); the VALUES are
       * secret-class and show only through the on-demand read — with the
       * value block's reveal for masked/partial items, or the card's own
       * Reveal for full items (the value is already in the open there).
       * No per-field last4 hints (the collapsed spec's own rule). */}
      {row.fieldsCount > 0 ? (
        <View className="gap-3 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-sm font-medium text-ink dark:text-ink-night">{t.detail.fields}</Text>
            {isFull ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={revealedFields !== null ? t.detail.hide : t.detail.reveal}
                onPress={toggleFieldReveal}
                className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
              >
                <Text className="text-sm font-medium text-brand">
                  {revealedFields !== null ? t.detail.hide : t.detail.reveal}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {row.fieldNames.map((name, i) => (
            <View key={`${name}-${i}`} className="gap-1">
              <Text className="text-sm font-medium text-ink dark:text-ink-night">{name}</Text>
              <Text
                selectable={revealedFields !== null}
                className="text-base text-ink dark:text-ink-night"
              >
                {revealedFields !== null ? revealedFields?.[i]?.value ?? "" : "••••••••"}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <StatsLine row={row} />

      {/* §86: delete (read-only vaults never see it) */}
      {readOnly ? null : <DeleteZone name={row.name} onDelete={onDelete} />}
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
  const t = useStrings();

  const copy = () => {
    const outcome = runCopy(dispatch, "group", row.id);
    showToast(copyToastText(outcome), { check: outcome.ok });
  };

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
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{t.detail.copyAllMarkdown}</Text>
      </Pressable>

      {/* §111.1: the share row — the exact group copy payload, on demand. */}
      <ShareRow
        sheetTitle={t.detail.shareSheetTitleGroup}
        buildBody={() => groupShareBody(dispatch, row.id) || row.name}
        showToast={showToast}
      />

      {/* members: LIVE only (desktop parity — memberCount counts live),
       *  listed in the desktop's recessed well */}
      <View className="gap-2 rounded-xl border border-wellLine bg-well p-2 dark:border-wellLine-night dark:bg-well-night">
        <View className="flex-row items-center justify-between gap-2 px-2 pt-1">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">
            {t.detail.members}
          </Text>
          {readOnly ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.addMember}
              onPress={onAddMember}
              className="min-h-9 items-center justify-center rounded-lg bg-brand px-3 active:opacity-80"
            >
              <IcPlus className="h-4 w-4 text-onBrand" accessibilityElementsHidden />
            </Pressable>
          )}
        </View>
        {members.map((member) => (
          <Pressable
            key={member.id}
            accessibilityRole="button"
            accessibilityLabel={member.name}
            onPress={() => onOpenItem(member.id)}
            className="min-h-14 flex-row items-center gap-3 rounded-lg border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
          >
            <EntryTile kind={member.kind} isSecret={member.isSecret} icon={member.icon} />
            <View className="min-w-0 flex-1 gap-1">
              <Text numberOfLines={1} className="text-base text-ink dark:text-ink-night">
                {member.name}
              </Text>
              {/* §59: the member row honors the item's visibility level — a
                 full member shows its value (state carries it — the one
                 envelope exception), a partial shows the dots + gated hint,
                 masked keeps today's key · hint meta. */}
              <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
                {member.key !== "" ? `${member.key} · ` : ""}
                {member.visibility === "full"
                  ? member.value
                  : member.valueLast4 !== ""
                    ? `••••• ${member.valueLast4}`
                    : member.visibility === "partial"
                      ? "•••••"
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
              className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5 active:opacity-80 dark:border-line-night"
            >
              <CopyGlyph />
            </Pressable>
          </Pressable>
        ))}
        {members.length === 0 ? (
          <Text className="px-2 pb-2 text-sm text-ink-muted dark:text-ink-muted-night">
            {t.library.noResultsPlain}
          </Text>
        ) : null}
      </View>

      <StatsLine row={row} />

      {/* §86: delete (read-only vaults never see it) */}
      {readOnly ? null : <DeleteZone name={row.name} onDelete={onDelete} />}
    </DetailShell>
  );
}

/* ── the document group detail (§40) ────────────────────────────────────── */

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
  const t = useStrings();

  // The document is fetched ON DEMAND (getGroupDocument — the state snapshot
  // never carries it, D12); it dies with the screen like the item value.
  const [document, setDocument] = useState<string | null>(null);

  useEffect(() => {
    try {
      const r = dispatch("getGroupDocument", { id: row.id });
      if (r["ok"] === true && typeof r["document"] === "string") {
        setDocument(r["document"] as string);
      }
    } catch {
      // A failed fetch leaves the stats hint; nothing leaks.
    }
  }, [dispatch, row.id]);

  const copy = () => {
    const outcome = runCopy(dispatch, "group", row.id);
    showToast(copyToastText(outcome), { check: outcome.ok });
  };

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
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

      <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
        {t.strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0)}
      </Text>
      {row.docRich ? (
        <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
          {t.strings.doc.richHint}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.detail.copyDocument}
        onPress={copy}
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{t.detail.copyDocument}</Text>
      </Pressable>

      {/* The library-UX round: the whole-document editor's entry point
       *  (§40's "later" promise, kept) — plain documents only; the rich
       *  notice rides the editor itself. */}
      {readOnly || onEditDocument === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.detail.editDocument}
          onPress={onEditDocument}
          className="min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
        >
          <Text className="text-base font-medium text-brand dark:text-brandNight">
            {t.detail.editDocument}
          </Text>
        </Pressable>
      )}

      {/* §111.1: the share row — the document's copy payload, on demand. */}
      <ShareRow
        sheetTitle={t.detail.shareSheetTitleGroup}
        buildBody={() => groupShareBody(dispatch, row.id) || row.name}
        showToast={showToast}
      />

      <View className="rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
        {document === null ? (
          <Text className="text-sm text-ink-muted dark:text-ink-muted-night">…</Text>
        ) : (
          <Text selectable className="text-base text-ink dark:text-ink-night">
            {IsRichDocument(document) ? DocumentPlainText(document) : document}
          </Text>
        )}
      </View>

      <StatsLine row={row} />

      {/* §86: delete (read-only vaults never see it) */}
      {readOnly ? null : <DeleteZone name={row.name} onDelete={onDelete} />}
    </DetailShell>
  );
}
