/**
 * The shared-item three-choice sheets (W5 §127 A3 — the desktop's
 * shared-modals.tsx, mobile-shaped; SPEC §5.6 on both apps).
 *
 * The gate lives at the caller: an item used in two or more groups
 * (groupsContaining on the redacted model — the group names are metadata,
 * no value is ever read here, G3). The desktop asks the question INSIDE its
 * editor (Save prepares a patch, the modal routes it); the mobile's editor
 * sheet is a shell-owned Modal (§112 — its save cannot be intercepted), so
 * the sheets ask FIRST, choice-first:
 *
 * - SharedEditSheet — "Update everywhere (N groups)" opens the normal
 *   EditorSheet (its save IS the whole-vault updateItem); "Only for 'X'"
 *   splits a separate copy into the opening group (splitItemForGroup).
 * - SharedDeleteSheet — Delete everywhere runs the caller's existing
 *   delete flow; "Remove from this group only" unjoins the item from the
 *   opening group (removeItemFromGroup — the item itself stays).
 *
 * Props-driven, no dispatch inside — the parent passes the callbacks and
 * gates read-only (the sheets only ever open from write affordances the
 * parent already hides then). The opening group rides in as
 * currentGroupName; null means the item was opened from its OWN row — the
 * sheets still show (the gate is on the item being shared, not the
 * context), and the context-bound rows hide, mirroring the desktop's
 * `currentGroupName ? … : null`.
 *
 * The shape is the house ConfirmDialog pattern (SharedView's merge
 * confirm): the scrim, the centered max-w-sm card, the muted body, the
 * group list as name chips in the model's own order, and the rows stacked
 * — Cancel and the context-bound choice in the quiet voice, Update
 * everywhere in brand, Delete everywhere in the pastel danger fill.
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The shared body's group list (SharedView's chip voice): every group
 *  that uses the item, in the model's own order, name-only. */
function GroupChips({ groups }: { groups: ReadonlyArray<{ id: string; name: string }> }) {
  return (
    <View className="flex-row flex-wrap gap-1">
      {groups.map((g) => (
        <View key={g.id} className="rounded-md bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
          <Text className="text-tab font-medium text-brand dark:text-brandNight">{g.name}</Text>
        </View>
      ))}
    </View>
  );
}

/** One stacked row of the sheets' action list. */
function SheetRow({
  label,
  onPress,
  variant = "quiet",
}: {
  label: string;
  onPress: () => void;
  /** "quiet" = the surface + line outline; "brand" = the brand fill;
   *  "danger" = the pastel danger fill (the destructive voice). */
  variant?: "quiet" | "brand" | "danger";
}) {
  const sc = useSc();
  /* The ui-scale round: the ternary rides sc directly — the sized seat
   * scales with the interface. */
  const labelClass = sc(
    variant === "brand"
      ? "text-button text-onBrand"
      : variant === "danger"
        ? "text-button text-dangerText dark:text-dangerText-night"
        : "text-button text-ink dark:text-ink-night",
  );
  const fillClass =
    variant === "brand"
      ? "bg-brand active:opacity-80"
      : variant === "danger"
        ? "bg-dangerSoft active:opacity-80 dark:bg-dangerSoft-night"
        : "border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={sc(`min-h-toolbar items-center justify-center rounded-control px-screen ${fillClass}`)}
    >
      <Text className={labelClass}>{label}</Text>
    </Pressable>
  );
}

/** The card shell the two sheets share (ConfirmDialog's anatomy: the dark
 *  carrier — an RN Modal is its own native root — the scrim, the centered
 *  max-w-sm card, the title, the body children, the stacked rows). */
function SharedSheetCard({
  dark,
  title,
  children,
  rows,
  onClose,
}: {
  /** §86/§87: the carrier carries the dark class (a separate native root). */
  dark: boolean;
  title: string;
  children: React.ReactNode;
  rows: React.ReactNode;
  onClose: () => void;
}) {
  const sc = useSc();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* §87: the carrier must fill the Modal's root (flex-1, always). */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={title}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={onClose}
        />
        <View className="flex-1 items-center justify-center px-6">
          <View
            accessibilityRole="alert"
            className="w-full max-w-sm gap-4 rounded-card border border-line bg-surface p-6 dark:border-line-night dark:bg-surface-night"
          >
            <Text
              accessibilityRole="header"
              className={sc("text-section text-ink dark:text-ink-night")}
            >
              {title}
            </Text>
            {children}
            <View className="gap-2">{rows}</View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** The shared EDIT sheet (desktop SharedEditModal, choice-first): the
 *  editTitle(n) header, the editBody sentence, the group chips, then
 *  Cancel / Only for "X" (hidden when there is no opening group — the
 *  own-row case) / Update everywhere (N groups). */
export function SharedEditSheet({
  dark,
  groups,
  currentGroupName,
  onClose,
  onUpdateEverywhere,
  onOnlyForGroup,
}: {
  dark: boolean;
  /** The groups using the item (groupsContaining order). */
  groups: ReadonlyArray<{ id: string; name: string }>;
  /** The opening group's name (null = the item's own row — no Only-for). */
  currentGroupName: string | null;
  onClose: () => void;
  onUpdateEverywhere: () => void;
  onOnlyForGroup: () => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <SharedSheetCard
      dark={dark}
      title={t.sharedSheets.editTitle(groups.length)}
      onClose={onClose}
      rows={
        <>
          <SheetRow label={t.strings.editor.cancel} onPress={onClose} />
          {currentGroupName !== null ? (
            <SheetRow
              label={t.sharedSheets.onlyFor(currentGroupName)}
              onPress={onOnlyForGroup}
            />
          ) : null}
          <SheetRow
            label={t.sharedSheets.updateEverywhere(groups.length)}
            onPress={onUpdateEverywhere}
            variant="brand"
          />
        </>
      }
    >
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedSheets.editBody}
      </Text>
      <GroupChips groups={groups} />
    </SharedSheetCard>
  );
}

/** The shared DELETE sheet (desktop SharedDeleteModal + the mobile's
 *  third row): the deleteTitle(n) header, deleteBodyLead(name), the group
 *  chips, deleteBodyTail (the mobile's lead/tail split — the list renders
 *  between them), then Cancel / Remove from this group only (hidden with
 *  no opening group — nothing to unjoin) / Delete everywhere. */
export function SharedDeleteSheet({
  dark,
  name,
  groups,
  currentGroupName,
  onClose,
  onDeleteEverywhere,
  onRemoveOnly,
}: {
  dark: boolean;
  /** The shared item's name. */
  name: string;
  /** The groups using the item (groupsContaining order). */
  groups: ReadonlyArray<{ id: string; name: string }>;
  /** The opening group's name (null = the item's own row — the item is
   *  not a member here, so there is nothing to unjoin). */
  currentGroupName: string | null;
  onClose: () => void;
  onDeleteEverywhere: () => void;
  onRemoveOnly: () => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <SharedSheetCard
      dark={dark}
      title={t.sharedSheets.deleteTitle(groups.length)}
      onClose={onClose}
      rows={
        <>
          <SheetRow label={t.strings.editor.cancel} onPress={onClose} />
          {currentGroupName !== null ? (
            <SheetRow label={t.sharedSheets.removeOnly} onPress={onRemoveOnly} />
          ) : null}
          <SheetRow
            label={t.sharedSheets.deleteEverywhere}
            onPress={onDeleteEverywhere}
            variant="danger"
          />
        </>
      }
    >
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedSheets.deleteBodyLead(name)}
      </Text>
      <GroupChips groups={groups} />
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedSheets.deleteBodyTail}
      </Text>
    </SharedSheetCard>
  );
}
