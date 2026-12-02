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
 * same); classic groups list their LIVE members in a recessed well (the
 * desktop's member list), each copyable inline, each tappable into the
 * item detail (the parent's detail stack), plus §86's "Add member"
 * (createItemInGroup — the desktop quick-add's mobile shape).
 *
 * §81 discipline: NO accessibilityRole beyond the Android whitelist
 * (button/header/alert only — list/listitem crash at mount).
 */

import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Share, View } from "react-native";
import { AppText as Text } from "./AppText";
import { DocumentPlainText, IsRichDocument } from "@clavis/core";
import { membersOf, type LibraryModel, type LibraryRow } from "../core/libraryModel";
import { EntryTile } from "./TypeGlyph";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { detail, library, strings } from "../strings";

/** The dispatch seam (session.dispatch — §9.2). */
export type DispatchFn = (action: string, payload: Record<string, unknown>) => Record<string, unknown>;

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

/** The copy toast voice (desktop messages.ts, §5.4): sentence by outcome. */
export function copyToastText(outcome: CopyOutcome): string {
  if (!outcome.ok) {
    return strings.copy.failed;
  }
  if (outcome.containsSecret) {
    return strings.copy.copiedSecretNote;
  }
  if (outcome.lineCount > 1) {
    return strings.copy.copiedLines(outcome.lineCount);
  }
  return strings.copy.copied;
}

/* ── the shared shell ───────────────────────────────────────────────────── */

function DetailShell({
  title,
  icon,
  onBack,
  action,
  children,
}: {
  title: string;
  /** §88: the entry's emoji, rendered beside the title ("" = none). */
  icon?: string;
  onBack: () => void;
  /** §86: the header's right action (Edit on the details). */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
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
          accessibilityLabel={detail.back}
          onPress={onBack}
          className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
        >
          <Text className="text-lg text-brand">‹</Text>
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
  return (
    <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
      {row.useCount > 0 ? detail.used(row.useCount) : detail.neverUsed}
    </Text>
  );
}

/* ── §86: the header's Edit action + the delete confirm zone ────────────── */

function EditAction({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail.edit}
      onPress={onPress}
      className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
    >
      <Text className="text-base font-medium text-brand">{detail.edit}</Text>
    </Pressable>
  );
}

/** The delete zone: a quiet destructive row that flips into a two-step
 *  confirm (the desktop's destructive-menu pattern, inline — no modal). */
function DeleteZone({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <View className="gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
        <Text className="text-sm font-medium text-ink dark:text-ink-night">
          {detail.deleteConfirmTitle(name)}
        </Text>
        <View className="flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.editor.cancel}
            onPress={() => setConfirming(false)}
            className="min-h-11 flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-base font-medium text-ink dark:text-ink-night">
              {strings.editor.cancel}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={detail.deleteAction}
            onPress={onDelete}
            className="min-h-11 flex-1 items-center justify-center rounded-lg bg-danger px-4 active:opacity-80"
          >
            <Text className="text-base font-medium text-onBrand">{detail.deleteAction}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail.deleteAction}
      onPress={() => setConfirming(true)}
      className="min-h-11 items-center justify-center rounded-lg border border-line px-4 active:opacity-80 dark:border-line-night"
    >
      <Text className="text-base font-medium text-dangerText dark:text-dangerText-night">
        {detail.deleteAction}
      </Text>
    </Pressable>
  );
}

/* ── §88: the share row (per item and per group) ─────────────────────────── */

/**
 * The share row (§88 — the owner's ask: "it must have share option per
 * group and per item. Share option (usual android share option) + email,
 * messaging"):
 *
 * - Share — the OS share sheet (RN Share.share → Android's system sheet:
 *   every target the phone offers — email apps, SMS, Telegram, WhatsApp,
 *   nearby share…);
 * - Email — mailto: with the subject and body prefilled;
 * - Messaging — sms: with the body prefilled (best-effort: some SMS apps
 *   ignore the body parameter; the text stays short enough to paste).
 *
 * The body is built ON DEMAND (buildBody may fetch a value — the T3
 * discipline: nothing crosses to the UI until the owner asks). A failed
 * OS handoff toasts; a dismissed sheet is silent success.
 */
function ShareRow({
  subject,
  buildBody,
  sheetTitle,
  showToast,
}: {
  /** The mailto subject — the entry's name. */
  subject: string;
  /** Builds the share text on demand (may be async — a value fetch). */
  buildBody: () => string | Promise<string>;
  sheetTitle: string;
  showToast: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  const run = async (transport: "sheet" | "email" | "message"): Promise<void> => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const body = await buildBody();
      if (transport === "sheet") {
        try {
          await Share.share({ message: body, title: sheetTitle });
        } catch {
          showToast(detail.shareFailed);
        }
        return;
      }
      const url =
        transport === "email"
          ? `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
          : `sms:?body=${encodeURIComponent(body)}`;
      try {
        await Linking.openURL(url);
      } catch {
        showToast(transport === "email" ? detail.emailNoApp : detail.messageNoApp);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail.share}
        onPress={() => void run("sheet")}
        disabled={busy}
        className="min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
      >
        <Text className="text-base font-medium text-brand">{detail.share}</Text>
      </Pressable>
      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={detail.shareEmail}
          onPress={() => void run("email")}
          disabled={busy}
          className="min-h-11 flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
        >
          <Text className="text-sm font-medium text-brand">{detail.shareEmail}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={detail.shareMessage}
          onPress={() => void run("message")}
          disabled={busy}
          className="min-h-11 flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
        >
          <Text className="text-sm font-medium text-brand">{detail.shareMessage}</Text>
        </Pressable>
      </View>
    </View>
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
 *  demand (getGroupCopyText — the exact payload a copy would write). */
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
}: {
  row: LibraryRow;
  dispatch: DispatchFn;
  onBack: () => void;
  showToast: (text: string) => void;
  /** §86: read-only vaults hide every write affordance.
   *  @default false */
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  // The revealed value lives ONLY here — unmount (back) clears it. The
  // state snapshot never carried it (D12); this is the on-demand read.
  const [revealed, setRevealed] = useState<string | null>(null);

  const toggleReveal = () => {
    if (revealed !== null) {
      setRevealed(null);
      return;
    }
    try {
      const r = dispatch("getValue", { id: row.id });
      if (r["ok"] === true && typeof r["value"] === "string") {
        setRevealed(r["value"] as string);
      }
    } catch {
      // A failed fetch keeps the mask — nothing to show, nothing leaked.
    }
  };

  const copy = () => {
    showToast(copyToastText(runCopy(dispatch, "item", row.id)));
  };

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      onBack={onBack}
      action={readOnly ? undefined : <EditAction onPress={onEdit} />}
    >
      {/* meta chips: category · shared · tags */}
      <View className="flex-row flex-wrap gap-2">
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.shared ? <MetaChip label={strings.shared.tab} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
      </View>

      {/* the value block: masked by default, reveal on demand */}
      <View className="gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">
            {detail.value}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed !== null ? detail.hide : detail.reveal}
            onPress={toggleReveal}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-sm font-medium text-brand">
              {revealed !== null ? detail.hide : detail.reveal}
            </Text>
          </Pressable>
        </View>
        <Text
          selectable={revealed !== null}
          className="text-base text-ink dark:text-ink-night"
        >
          {revealed !== null
            ? revealed
            : row.valueLast4 !== ""
              ? `••••• ${row.valueLast4}`
              : "••••••••"}
        </Text>
      </View>

      {/* copy — the primary action (the app's success metric, §1) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail.copyValue}
        onPress={copy}
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{detail.copyValue}</Text>
      </Pressable>

      {/* §88: the share row — OS sheet + Email + Messaging. The value is
       *  fetched on demand at share time (T3) and never stored here. */}
      <ShareRow
        subject={row.name}
        sheetTitle={detail.shareSheetTitleItem}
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
          <Text className="text-sm font-medium text-ink dark:text-ink-night">{detail.key}</Text>
          <Text className="text-base text-ink dark:text-ink-night">{row.key}</Text>
        </View>
      ) : null}

      {/* the note (metadata — never redacted) */}
      {row.note !== "" ? (
        <View className="gap-1 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">{detail.note}</Text>
          <Text className="text-base text-ink dark:text-ink-night">{row.note}</Text>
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
}: {
  row: LibraryRow;
  model: LibraryModel;
  dispatch: DispatchFn;
  onBack: () => void;
  onOpenItem: (id: string) => void;
  showToast: (text: string) => void;
  /** §86: read-only vaults hide every write affordance.
   *  @default false */
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** §86: the quick-add (createItemInGroup) — classic groups only. */
  onAddMember: () => void;
}) {
  const copy = () => {
    showToast(copyToastText(runCopy(dispatch, "group", row.id)));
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
      />
    );
  }

  const members = membersOf(model, row);

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      onBack={onBack}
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
        accessibilityLabel={detail.copyAllMarkdown}
        onPress={copy}
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{detail.copyAllMarkdown}</Text>
      </Pressable>

      {/* §88: the share row — the exact group copy payload, on demand. */}
      <ShareRow
        subject={row.name}
        sheetTitle={detail.shareSheetTitleGroup}
        buildBody={() => groupShareBody(dispatch, row.id) || row.name}
        showToast={showToast}
      />

      {/* members: LIVE only (desktop parity — memberCount counts live),
       *  listed in the desktop's recessed well */}
      <View className="gap-2 rounded-xl border border-wellLine bg-well p-2 dark:border-wellLine-night dark:bg-well-night">
        <View className="flex-row items-center justify-between gap-2 px-2 pt-1">
          <Text className="text-sm font-medium text-ink dark:text-ink-night">
            {detail.members}
          </Text>
          {readOnly ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={detail.addMember}
              onPress={onAddMember}
              className="min-h-9 items-center justify-center rounded-lg bg-brand px-3 active:opacity-80"
            >
              <Text className="text-sm font-medium text-onBrand">+</Text>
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
              <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
                {member.key !== "" ? `${member.key} · ` : ""}
                {member.valueLast4 !== "" ? `••••• ${member.valueLast4}` : ""}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={detail.copyAction}
              onPress={() => showToast(copyToastText(runCopy(dispatch, "item", member.id)))}
              className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2 active:opacity-80 dark:border-line-night"
            >
              <Text className="text-sm font-medium text-brand">{detail.copyAction}</Text>
            </Pressable>
          </Pressable>
        ))}
        {members.length === 0 ? (
          <Text className="px-2 pb-2 text-sm text-ink-muted dark:text-ink-muted-night">
            {library.noResultsPlain}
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
}: {
  row: LibraryRow;
  dispatch: DispatchFn;
  onBack: () => void;
  showToast: (text: string) => void;
  readOnly?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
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
    showToast(copyToastText(runCopy(dispatch, "group", row.id)));
  };

  return (
    <DetailShell
      title={row.name}
      icon={row.icon}
      onBack={onBack}
      action={readOnly ? undefined : <EditAction onPress={onEdit} />}
    >
      <View className="flex-row flex-wrap gap-2">
        <MetaChip label={library.kindDocument} />
        {row.categoryName !== "" ? <MetaChip label={row.categoryName} /> : null}
        {row.tags.map((tag) => (
          <MetaChip key={tag} label={`#${tag}`} />
        ))}
      </View>

      <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
        {strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0)}
      </Text>
      {row.docRich ? (
        <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
          {strings.doc.richHint}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail.copyDocument}
        onPress={copy}
        className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
      >
        <Text className="text-base font-medium text-onBrand">{detail.copyDocument}</Text>
      </Pressable>

      {/* §88: the share row — the document's copy payload, on demand. */}
      <ShareRow
        subject={row.name}
        sheetTitle={detail.shareSheetTitleGroup}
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
