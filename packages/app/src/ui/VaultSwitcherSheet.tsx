/**
 * The vault switcher sheet (§124 — the multi-vault round; the mobile heir
 * of the desktop's sidebar vault-switcher, vault-switcher.tsx at v1.23.0):
 * the Library header chip's dropdown — every vault (the active one carries
 * the Active chip + the check), then "New vault…" and "Manage vaults…".
 * The Settings row opens the same sheet (the spec's Q1=A: the one-tap
 * surface, home header + Settings row).
 *
 * Switching drops the session and reopens the target vault in the shell
 * (App's handler — the mask covers the transition); the sheet closes on
 * the pick, before the switch begins. The create dialog (the desktop's
 * VaultCreateDialog shape): a trimmed non-empty name, Create/Cancel, the
 * blank-name refusal inline (the dialog validates before any verb runs).
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { AppText as Text, AppTextInput } from "./AppText";
import { IcCheck, IcLayers, IcPlus, IcSettings } from "./icons";
import { useStrings } from "../strings";

export function VaultSwitcherSheet({
  visible,
  dark,
  vaults,
  activeVaultId,
  onClose,
  onSwitch,
  onCreate,
  onManage,
}: {
  visible: boolean;
  /** §86: the carrier holds the dark class (an RN Modal is its own root). */
  dark: boolean;
  /** The registry list (vaults.ts — the App's state, refreshed per verb). */
  vaults: ReadonlyArray<{ id: string; name: string }>;
  activeVaultId: string | null;
  onClose: () => void;
  /** Pick a vault — the App drops the session and boots the target. */
  onSwitch: (id: string) => void;
  /** Create a new vault (the dialog's validated name). */
  onCreate: (name: string) => void;
  /** Open the Manage vaults sheet. */
  onManage: () => void;
}) {
  const t = useStrings();
  const [createOpen, setCreateOpen] = useState(false);

  // A fresh dialog state per open (the desktop's useEffect-on-open shape).
  useEffect(() => {
    if (visible) {
      setCreateOpen(false);
    }
  }, [visible]);

  const pick = (id: string): void => {
    if (id === activeVaultId) {
      onClose(); // the active pick just closes (the desktop's no-op)
      return;
    }
    onClose();
    onSwitch(id);
  };

  return (
    <>
      <Modal
        transparent
        animationType="fade"
        visible={visible}
        onRequestClose={onClose}
      >
        {/* §86: the carrier holds the dark class (an RN Modal is its own
         *  native root — descendant-scoped dark variants need it). */}
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <Pressable
            accessibilityLabel={t.strings.editor.cancel}
            className="absolute inset-0 bg-scrim dark:bg-scrim-night"
            onPress={onClose}
          />
          <View className="flex-1 items-center justify-center px-8">
            <View className="w-full max-w-sm gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
              <Text
                accessibilityRole="header"
                className="text-base font-semibold text-ink dark:text-ink-night"
              >
                {t.vaults.label}
              </Text>
              {vaults.map((vault) => {
                const active = vault.id === activeVaultId;
                return (
                  <Pressable
                    key={vault.id}
                    accessibilityRole="button"
                    accessibilityLabel={vault.name}
                    accessibilityState={{ selected: active }}
                    onPress={() => pick(vault.id)}
                    className={`min-h-11 flex-row items-center gap-3 rounded-lg border px-3 active:opacity-80 ${
                      active
                        ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                        : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
                    }`}
                  >
                    <IcLayers
                      className={
                        active
                          ? "h-4 w-4 text-brand dark:text-brandNight"
                          : "h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                      }
                      accessibilityElementsHidden
                    />
                    <Text
                      className="flex-1 text-base text-ink dark:text-ink-night"
                      numberOfLines={1}
                    >
                      {vault.name}
                    </Text>
                    {active ? (
                      <>
                        <View className="rounded-full bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
                          <Text className="text-xs font-medium text-brand dark:text-brandNight">
                            {t.vaults.activeChip}
                          </Text>
                        </View>
                        <IcCheck
                          className="h-4 w-4 text-brand dark:text-brandNight"
                          accessibilityElementsHidden
                        />
                      </>
                    ) : null}
                  </Pressable>
                );
              })}
              <View className="mt-1 gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.new}
                  onPress={() => setCreateOpen(true)}
                  className="min-h-11 flex-row items-center gap-3 rounded-lg border border-dashed border-line px-3 active:opacity-80 dark:border-line-night"
                >
                  <IcPlus
                    className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                    accessibilityElementsHidden
                  />
                  <Text className="flex-1 text-base text-ink dark:text-ink-night">
                    {t.vaults.new}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.vaults.manage}
                  onPress={() => {
                    onClose();
                    onManage();
                  }}
                  className="min-h-11 flex-row items-center gap-3 rounded-lg border border-dashed border-line px-3 active:opacity-80 dark:border-line-night"
                >
                  <IcSettings
                    className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                    accessibilityElementsHidden
                  />
                  <Text className="flex-1 text-base text-ink dark:text-ink-night">
                    {t.vaults.manage}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      {/* The create dialog (the desktop's VaultCreateDialog) — a stacked
       *  Modal over the sheet (the sortConfirm-over-sortMenu precedent). */}
      <VaultCreateDialog
        visible={createOpen}
        dark={dark}
        onClose={() => setCreateOpen(false)}
        onCreate={(name) => {
          setCreateOpen(false);
          onClose();
          onCreate(name);
        }}
      />
    </>
  );
}

/** The create dialog (the desktop's VaultCreateDialog shape): name input,
 *  Create/Cancel, the trimmed-name refusal inline. The submit is enabled
 *  only on a non-blank name (a blank submit can never fire). */
export function VaultCreateDialog({
  visible,
  dark,
  onClose,
  onCreate,
}: {
  visible: boolean;
  dark: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
}) {
  const t = useStrings();
  const [name, setName] = useState("");

  useEffect(() => {
    if (visible) {
      setName("");
    }
  }, [visible]);

  const trimmed = name.trim();
  const submit = (): void => {
    if (trimmed === "") {
      return;
    }
    onCreate(trimmed);
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={t.strings.editor.cancel}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={onClose}
        />
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-full max-w-sm gap-3 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
            <Text
              accessibilityRole="header"
              className="text-base font-semibold text-ink dark:text-ink-night"
            >
              {t.vaults.createTitle}
            </Text>
            <View>
              <Text className="mb-1 text-xs text-ink-muted dark:text-ink-muted-night">
                {t.vaults.createName}
              </Text>
              <AppTextInput
                accessibilityLabel={t.vaults.createName}
                placeholder={t.vaults.createPlaceholder}
                value={name}
                onChangeText={setName}
                autoCorrect={false}
                autoCapitalize="sentences"
                returnKeyType="done"
                onSubmitEditing={submit}
                className="min-h-12 rounded-lg border border-line bg-surface px-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
              />
            </View>
            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.strings.editor.cancel}
                onPress={onClose}
                className="min-h-11 items-center justify-center rounded-lg border border-line px-4 active:opacity-80 dark:border-line-night"
              >
                <Text className="text-base font-medium text-ink dark:text-ink-night">
                  {t.strings.editor.cancel}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.vaults.createButton}
                accessibilityState={{ disabled: trimmed === "" }}
                disabled={trimmed === ""}
                onPress={submit}
                className={`min-h-11 items-center justify-center rounded-lg px-4 active:opacity-80 ${
                  trimmed === "" ? "opacity-40" : "bg-brand"
                }`}
              >
                <Text className="text-base font-medium text-onBrand">
                  {t.vaults.createButton}
                </Text>
              </Pressable>
            </View>
            {trimmed === "" && name !== "" ? (
              <Text className="text-xs text-dangerText dark:text-dangerText-night">
                {t.vaults.nameRequired}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
