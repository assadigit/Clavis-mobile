/**
 * The + menu (§86, Build Session 10 — the desktop manager's "New" menu,
 * mobile-shaped: a compact scrim-backed card with the four creates —
 * item, group, folder, login (§180 ask 9) — each with the desktop's
 * EntryTypeIcon language).
 *
 * Opened from the Library's + button (and the empty state's buttons); each
 * row hands the chosen EditorTarget back to the caller, which opens the
 * EditorSheet. Read-only vaults never show it (the caller hides the +).
 */

import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { EditorTarget } from "./EditorSheet";
import { EntryTile } from "./TypeGlyph";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

export function NewSheet({
  visible,
  dark,
  onClose,
  onPick,
}: {
  visible: boolean;
  dark: boolean;
  onClose: () => void;
  onPick: (target: EditorTarget) => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const rows: ReadonlyArray<{
    label: string;
    target: EditorTarget;
    kind: "item" | "group" | "category";
    isSecret?: boolean;
  }> = [
    { label: t.newMenu.item, target: { mode: "newItem" }, kind: "item" },
    { label: t.newMenu.group, target: { mode: "newGroup" }, kind: "group" },
    { label: t.newMenu.folder, target: { mode: "newFolder" }, kind: "category" },
    /* §180 ask 9 (the v0.46.3 device report): the fourth create — the
     * desktop's "New → Add Login". The key tile speaks the login (a secret
     * item); the sheet routes it to LoginSheet, not the item editor. */
    { label: t.newMenu.login, target: { mode: "newLogin" }, kind: "item", isSecret: true },
  ];

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      {/* §86: the carrier holds the dark class (descendant-scoped dark:
       *  variants; an RN Modal is its own native root). §87: the carrier
       *  must also fill that root (flex-1) — a content-sized carrier
       *  collapses the scrim and the centering below it. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <View className="flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night">
          <View className="w-full max-w-sm overflow-hidden rounded-xl border border-line bg-surface dark:border-line-night dark:bg-surface-night">
            {rows.map((row, index) => (
              <Pressable
                key={row.label}
                accessibilityRole="button"
                accessibilityLabel={row.label}
                onPress={() => onPick(row.target)}
                className={sc(`min-h-menu flex-row items-center gap-4 px-screen active:opacity-80 ${
                  index > 0 ? "border-t border-divider dark:border-divider-night" : ""
                }`)}
              >
                <EntryTile kind={row.kind} isSecret={row.isSecret === true} />
                <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>{row.label}</Text>
                <Text className={sc("text-body text-ink-muted dark:text-ink-muted-night")}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
