/**
 * The + menu (§86, Build Session 10 — the desktop manager's "New" menu,
 * mobile-shaped: a compact scrim-backed card with the three creates —
 * item, group, folder — each with the desktop's EntryTypeIcon language).
 *
 * Opened from the Library's + button (and the empty state's buttons); each
 * row hands the chosen EditorTarget back to the caller, which opens the
 * EditorSheet. Read-only vaults never show it (the caller hides the +).
 */

import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { EditorTarget } from "./EditorSheet";
import { EntryTile } from "./TypeGlyph";
import { IcChevronRight } from "./icons";
import { newMenu } from "../strings";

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
  const rows: ReadonlyArray<{ label: string; target: EditorTarget; kind: "item" | "group" | "category" }> = [
    { label: newMenu.item, target: { mode: "newItem" }, kind: "item" },
    { label: newMenu.group, target: { mode: "newGroup" }, kind: "group" },
    { label: newMenu.folder, target: { mode: "newFolder" }, kind: "category" },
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
                className={`min-h-12 flex-row items-center gap-3 px-4 active:opacity-80 ${
                  index > 0 ? "border-t border-line dark:border-line-night" : ""
                }`}
              >
                <EntryTile kind={row.kind} isSecret={false} />
                <Text className="flex-1 text-base text-ink dark:text-ink-night">{row.label}</Text>
                <IcChevronRight
                  className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                  accessibilityElementsHidden
                />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
