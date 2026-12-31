/**
 * The vault switcher (§124, the multi-vault round's UI half — docs/specs/
 * multi-vault.md §5, the Q1=A recommendation: the one-tap dropdown on the
 * home surface + the Manage vaults page; the desktop's sidebar-top-row
 * feel, mobile-shaped).
 *
 * Two exports:
 *
 * - `VaultChip` — the Library header's title: the ACTIVE vault's name +
 *   a chevron (the Obsidian vault-profile position; the app name lives on
 *   the Welcome screen and Settings). One tap opens the sheet.
 *
 * - `VaultSwitcher` — ONE RN Modal whose card carries the surfaces
 *     (§3.2's one-level-back rule, sheet-shaped — see vaultSwitcherModel):
 *     list    the vaults + "New vault…" + "Manage vaults…" rows;
 *     create  the name dialog (New vault…);
 *     manage  the Manage vaults page (rename / remove / delete per vault,
 *             Done);
 *     rename  the rename dialog (asked from Manage);
 *     remove  the remove confirm (the Obsidian wording — files stay) —
 *             a nested ConfirmDialog, the EditorSheet's own pattern for
 *             confirms inside Modals;
 *     delete  the §139 A7 real-Delete confirm (the permanence wording —
 *             the folder and every file go, unrecoverable), asked from
 *             Manage beside the remove confirm.
 *
 * The verbs are the caller's (App.tsx): switching drops the session and
 * boots the chosen vault through the existing state machine (the sheet
 * closes; the mask owns the in-between); create/rename/remove/delete
 * operate on the registry only (Q2=A: instant, no file moves — the
 * delete's folder removal beside it), their refusals routed by
 * vaultSwitcherModel.writeRefusal to the sheet's inline line. THE A7
 * FIX: the remove and delete CONFIRM surfaces render the routed
 * sentence INSIDE the ConfirmDialog themselves — the owner's bug (the
 * wordless refusal on the ACTIVE vault's remove) dies; the dialog stays
 * open until Done/back. The success notices (switched/created/renamed/
 * removed/deleted) are the parent's — they ride the Library's one-shot
 * notice banner (§85's channel), not a toast: a switch remounts the
 * tree and a shell-local toast would die with it.
 *
 * §81 discipline: button/header/alert roles only. Tokens only. §86/§87:
 * the carrier fills the Modal root and carries the dark class (an RN
 * Modal is its own native root).
 */

import { useState } from "react";
import { Modal, Pressable, TextInput, View } from "react-native";
import { AppText as Text } from "./AppText";
import { ConfirmDialog } from "./ConfirmDialog";
import { IcChevronDown } from "./icons";
import type { VaultEntry } from "../core/vaults";
import { switcherNext, writeRefusal, type SwitcherSurface, type WriteError } from "../core/vaultSwitcherModel";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The verbs' sync outcome (vaults.ts's VaultWriteOutcome, structural —
 *  the sheet never imports the expo-wired registry module for values). */
export type VerbOutcome = { readonly ok: true } | { readonly ok: false; readonly error: WriteError };

/* ── the chip (the Library header's title) ──────────────────────────── */

/** The active vault's name + chevron — the header's one-tap surface. */
export function VaultChip({ name, onOpen }: { name: string; onOpen: () => void }) {
  const sc = useSc();
  const t = useStrings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.vaults.switcherAria}: ${name}`}
      onPress={onOpen}
      /* Redesign "Comfortable" (SPEC §4.1): the vault switcher title —
       * screen-title size, a 48dp touch height (D28's raised floor). */
      className="min-h-touch flex-row items-center gap-1.5 active:opacity-80"
    >
      <Text
        accessibilityRole="header"
        className={sc("max-w-64 text-title text-ink dark:text-ink-night")}
        numberOfLines={1}
      >
        {name}
      </Text>
      <IcChevronDown
        className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

/* ── the sheet ─────────────────────────────────────────────────────── */

export function VaultSwitcher({
  visible,
  onClose,
  dark,
  entries,
  activeId,
  busy,
  onSwitch,
  onCreate,
  onRename,
  onRemove,
  onDelete,
}: {
  visible: boolean;
  onClose: () => void;
  /** §86/§87: the carrier carries the dark class (a separate native root). */
  dark: boolean;
  /** The registry's entries (App's state — refreshed after every verb). */
  entries: ReadonlyArray<VaultEntry>;
  /** The active vault's id (the chip row + the remove refusals' rule). */
  activeId: string;
  /** True while a switch/create is in flight (the rows defer). */
  busy: boolean;
  /** Switch to a vault — the sheet closes; the mask owns the boot. */
  onSwitch: (id: string) => void;
  /** Create a vault (the parent owns the boot + the created notice). */
  onCreate: (name: string) => void;
  /** Rename — registry-only, instant (Q2=A). */
  onRename: (id: string, name: string) => VerbOutcome;
  /** Remove FROM LIST — the Obsidian wording: the files stay. */
  onRemove: (id: string) => VerbOutcome;
  /** §139 A7 — the real Delete: the registry entry AND the folder go
   *  (unrecoverable); refuses the active and the last vault. */
  onDelete: (id: string) => VerbOutcome;
}) {
  const sc = useSc();
  const t = useStrings();
  /* The sheet's own back-stack (vaultSwitcherModel's seam). A fresh mount
   * per open (the parent conditionally mounts), so the state never leaks
   * across openings. */
  const [surface, setSurface] = useState<SwitcherSurface>("list");
  /** The rename/remove target's id (the manage list's row). */
  const [targetId, setTargetId] = useState<string | null>(null);
  /** The create/rename dialog's input. */
  const [draftName, setDraftName] = useState("");
  /** The inline refusal (the sheet's own blank check or the verb's) —
   *  cleared on every new ask and every input keystroke. */
  const [refusal, setRefusal] = useState<WriteError | null>(null);

  /** A move to a surface (the model's back rule: rename returns to
   *  manage; the list's back closes the sheet). */
  const go = (next: SwitcherSurface, target: string | null = null): void => {
    setRefusal(null);
    setTargetId(target);
    setSurface(next);
  };

  /** The sheet's own close (the caller unmounts it). */
  const close = (): void => {
    setRefusal(null);
    setTargetId(null);
    onClose();
  };

  /** Back from a surface: the model's rule (§3.2 one level). */
  const back = (): void => {
    const next = switcherNext(surface, { to: "list" });
    if (next === null) {
      close();
      return;
    }
    go(next);
  };

  /** A verb's refusal routed to the inline line. */
  const refuse = (error: WriteError): void => {
    setRefusal(error);
  };

  /** The inline refusal's sentence (null = no line) — the one table. */
  const refusalText = (): string | null => {
    if (refusal === null) {
      return null;
    }
    switch (writeRefusal(refusal)) {
      case "nameRequired":
        return t.vaults.nameRequired;
      case "lastOneRefusal":
        return t.vaults.lastOneRefusal;
      case "switchAwayFirst":
        return t.vaults.switchAwayFirst;
      default:
        return null;
    }
  };

  /** The create/rename submit: the blank name refuses locally (the verb
   *  would refuse it too — the dialog saves the round trip); a good name
   *  hands the verb over. Create's outcome owns the close (a session
   *  arrives); rename's refusal stays inline, its success returns to the
   *  manage page (the refreshed entry list answers). */
  const submitName = (existing: string | null): void => {
    const trimmed = draftName.trim();
    if (trimmed === "") {
      setRefusal("empty-name");
      return;
    }
    if (surface === "create") {
      onCreate(trimmed);
      return;
    }
    if (surface === "rename" && existing !== null) {
      const outcome = onRename(existing, trimmed);
      if (outcome.ok) {
        setDraftName("");
        go("manage");
        return;
      }
      refuse(outcome.error);
    }
  };

  const removeTarget = entries.find((e) => e.id === targetId) ?? null;
  /* The same lookup answers the delete confirm's target (the §139 A7
   * surface shares the targetId state — one dialog target seam). */
  const deleteTarget = removeTarget;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={back}>
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night">
          {/* ── the LIST: vaults + New vault… + Manage vaults… ── */}
          {surface === "list" ? (
            <View className="w-full max-w-sm overflow-hidden rounded-xl border border-line bg-surface dark:border-line-night dark:bg-surface-night">
              <View className={sc("border-b border-divider px-screen py-3 dark:border-divider-night")}>
                <Text
                  accessibilityRole="header"
                  className={sc("text-body font-semibold text-ink dark:text-ink-night")}
                >
                  {t.vaults.label}
                </Text>
              </View>
              {entries.map((entry) => {
                const active = entry.id === activeId;
                return (
                  <Pressable
                    key={entry.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.vaults.switcherAria}: ${entry.name}`}
                    accessibilityState={{ disabled: busy || active }}
                    disabled={busy || active}
                    onPress={() => {
                      if (active) {
                        close();
                        return;
                      }
                      onSwitch(entry.id);
                    }}
                    className={sc("min-h-12 flex-row items-center gap-3 border-b border-divider px-screen active:opacity-80 dark:border-divider-night")}
                  >
                    <Text
                      className={sc("flex-1 text-body text-ink dark:text-ink-night")}
                      numberOfLines={1}
                    >
                      {entry.name}
                    </Text>
                    {active ? (
                      <View className="rounded-full bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
                        <Text className="text-tab font-medium text-brand dark:text-brandNight">
                          {t.vaults.activeChip}
                        </Text>
                      </View>
                    ) : (
                      <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>›</Text>
                    )}
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.vaults.new}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => {
                  setDraftName("");
                  go("create");
                }}
                className={sc("min-h-12 flex-row items-center gap-3 border-b border-divider px-screen active:opacity-80 dark:border-divider-night")}
              >
                <Text className={sc("flex-1 text-body font-medium text-brand dark:text-brandNight")}>
                  {t.vaults.new}
                </Text>
                <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.vaults.manage}
                onPress={() => go("manage")}
                className={sc("min-h-12 flex-row items-center gap-3 px-screen active:opacity-80")}
              >
                <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>{t.vaults.manage}</Text>
                <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>›</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ── the CREATE dialog (New vault…) ── */}
          {surface === "create" ? (
            <View className={sc("w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
              <Text
                accessibilityRole="header"
                className="text-lg font-semibold text-ink dark:text-ink-night"
              >
                {t.vaults.createTitle}
              </Text>
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {t.vaults.createName}
              </Text>
              <TextInput
                accessibilityLabel={t.vaults.createName}
                placeholder={t.vaults.createPlaceholder}
                value={draftName}
                onChangeText={(next) => {
                  setDraftName(next);
                  setRefusal(null);
                }}
                autoCorrect={false}
                className={sc("min-h-12 rounded-lg border border-line bg-canvas px-3 text-body text-ink dark:border-line-night dark:bg-canvas-night dark:text-ink-night")}
              />
              {refusalText() !== null ? (
                <Text
                  accessibilityRole="alert"
                  className="text-sm text-dangerText dark:text-dangerText-night"
                >
                  {refusalText()}
                </Text>
              ) : null}
              <View className="flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.done}
                  onPress={back}
                  className={sc("min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                >
                  <Text className={sc("text-body font-medium text-ink dark:text-ink-night")}>
                    {t.vaults.done}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.createButton}
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={() => submitName(null)}
                  className={sc(`min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-brand px-screen active:opacity-80 dark:border-line-night ${busy ? "opacity-70" : ""}`)}
                >
                  <Text className={sc("text-body font-medium text-onBrand")}>{t.vaults.createButton}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* ── the MANAGE page (rename / remove per vault, Done) ── */}
          {surface === "manage" ? (
            <View className={sc("w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  accessibilityRole="header"
                  className="text-lg font-semibold text-ink dark:text-ink-night"
                >
                  {t.vaults.manageTitle}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.done}
                  onPress={close}
                  className={sc("min-h-touch items-center justify-center rounded-lg px-screen active:opacity-80")}
                >
                  <Text className={sc("text-body font-medium text-brand dark:text-brandNight")}>
                    {t.vaults.done}
                  </Text>
                </Pressable>
              </View>
              {refusalText() !== null ? (
                <Text
                  accessibilityRole="alert"
                  className="text-sm text-dangerText dark:text-dangerText-night"
                >
                  {refusalText()}
                </Text>
              ) : null}
              {entries.map((entry) => {
                const active = entry.id === activeId;
                return (
                  <View key={entry.id} className="gap-2 border-t border-divider pt-2 dark:border-divider-night">
                    <View className="flex-row items-center gap-2">
                      <Text
                        className={sc("flex-1 text-body text-ink dark:text-ink-night")}
                        numberOfLines={1}
                      >
                        {entry.name}
                      </Text>
                      {active ? (
                        <View className="rounded-full bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
                          <Text className="text-tab font-medium text-brand dark:text-brandNight">
                            {t.vaults.activeChip}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <View className="flex-row gap-2">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t.vaults.renameTitle}: ${entry.name}`}
                        onPress={() => {
                          setDraftName(entry.name);
                          go("rename", entry.id);
                        }}
                        className="min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
                      >
                        <Text className="text-sm font-medium text-ink dark:text-ink-night">
                          {t.vaults.renameButton}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t.vaults.remove}: ${entry.name}`}
                        onPress={() => go("remove", entry.id)}
                        className="min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-dangerSoft px-3 active:opacity-80 dark:border-line-night dark:bg-dangerSoft-night"
                      >
                        <Text className="text-sm font-medium text-dangerText dark:text-dangerText-night">
                          {t.vaults.remove}
                        </Text>
                      </Pressable>
                      {/* §139 A7: the real Delete affordance — beside the
                       *  files-stay Remove, its own confirm naming the
                       *  permanence (the folder and every file go). */}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t.vaults.delete}: ${entry.name}`}
                        onPress={() => go("delete", entry.id)}
                        className="min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-dangerSoft px-3 active:opacity-80 dark:border-line-night dark:bg-dangerSoft-night"
                      >
                        <Text className="text-sm font-medium text-dangerText dark:text-dangerText-night">
                          {t.vaults.delete}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* ── the RENAME dialog (asked from Manage) ── */}
          {surface === "rename" && targetId !== null ? (
            <View className={sc("w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
              <Text
                accessibilityRole="header"
                className="text-lg font-semibold text-ink dark:text-ink-night"
              >
                {t.vaults.renameTitle}
              </Text>
              <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                {t.vaults.createName}
              </Text>
              <TextInput
                accessibilityLabel={t.vaults.createName}
                value={draftName}
                onChangeText={(next) => {
                  setDraftName(next);
                  setRefusal(null);
                }}
                autoCorrect={false}
                className={sc("min-h-12 rounded-lg border border-line bg-canvas px-3 text-body text-ink dark:border-line-night dark:bg-canvas-night dark:text-ink-night")}
              />
              {refusalText() !== null ? (
                <Text
                  accessibilityRole="alert"
                  className="text-sm text-dangerText dark:text-dangerText-night"
                >
                  {refusalText()}
                </Text>
              ) : null}
              <View className="flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.done}
                  onPress={back}
                  className={sc("min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
                >
                  <Text className={sc("text-body font-medium text-ink dark:text-ink-night")}>
                    {t.vaults.done}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.renameButton}
                  onPress={() => submitName(targetId)}
                  className={sc("min-h-touch flex-1 items-center justify-center rounded-lg border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
                >
                  <Text className={sc("text-body font-medium text-onBrand")}>{t.vaults.renameButton}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* ── the REMOVE confirm (the Obsidian wording — a nested
                ConfirmDialog, the EditorSheet's own pattern for confirms
                inside a Modal). THE §139 A7 FIX: the refusal renders
                INSIDE the dialog — the one-table writeRefusal routing
                unchanged; the dialog stays open until Done/back (the
                wordless refusal on the ACTIVE vault's remove dies). ── */}
          {surface === "remove" && removeTarget !== null ? (
            <ConfirmDialog
              dark={dark}
              title={t.vaults.removeConfirmTitle}
              cancelLabel={t.vaults.done}
              confirmLabel={t.vaults.remove}
              onCancel={back}
              onConfirm={() => {
                if (targetId === null) {
                  back();
                  return;
                }
                const outcome = onRemove(targetId);
                if (outcome.ok) {
                  go("manage");
                  return;
                }
                refuse(outcome.error);
              }}
            >
              <Text className="text-sm text-ink dark:text-ink-night">
                {t.vaults.removeConfirmBody}
              </Text>
              {refusalText() !== null ? (
                <Text
                  accessibilityRole="alert"
                  className="text-sm text-dangerText dark:text-dangerText-night"
                >
                  {refusalText()}
                </Text>
              ) : null}
            </ConfirmDialog>
          ) : null}

          {/* ── the §139 A7 DELETE confirm (the real Delete vault — its own
                permanence-naming copy, distinct from the remove's "nothing
                is deleted"; the same inline refusal line; asked from
                Manage, back returns there) ── */}
          {surface === "delete" && deleteTarget !== null ? (
            <ConfirmDialog
              dark={dark}
              title={t.vaults.deleteConfirmTitle}
              cancelLabel={t.vaults.done}
              confirmLabel={t.vaults.deleteButton}
              onCancel={back}
              onConfirm={() => {
                if (targetId === null) {
                  back();
                  return;
                }
                const outcome = onDelete(targetId);
                if (outcome.ok) {
                  go("manage");
                  return;
                }
                refuse(outcome.error);
              }}
            >
              <Text className="text-sm text-ink dark:text-ink-night">
                {t.vaults.deleteConfirmBody}
              </Text>
              {refusalText() !== null ? (
                <Text
                  accessibilityRole="alert"
                  className="text-sm text-dangerText dark:text-dangerText-night"
                >
                  {refusalText()}
                </Text>
              ) : null}
            </ConfirmDialog>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
