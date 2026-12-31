/**
 * The small centered confirm (§114, Roadmap Phase 2 session 3 — the
 * desktop's small stacked modals, mobile-shaped). The desktop D§47 reset
 * card and the §53 dirty-close guard are both small confirm modals over
 * their screens; one shape serves both (reuse before creating — the
 * §112.3 Toast extraction's own rule).
 *
 * A transparent RN Modal: the scrim (tap = cancel), then the centered
 * card — title, free-form body children, and the two-button row (ghost
 * Cancel + danger-filled confirm, the EntryDetail confirm's voices).
 * System back dismisses the dialog itself through RN Modal's own back
 * channel (onRequestClose = cancel — "Keep editing"/"Cancel" semantics,
 * never the destructive side).
 *
 * The library-UX round re-voices the confirm side: the destructive button
 * rests on the PASTEL danger fill (dangerSoft + dangerText — the owner's
 * "filled with pastel red" ask; both AA) instead of the solid danger fill.
 *
 * §87: the carrier fills the Modal root and carries the dark class (an
 * RN Modal is its own native root). §81 discipline: button/header/alert
 * roles only. Tokens only. No scroller (the §89 census does not move).
 */

import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { useSc } from "../core/uiScale";

export function ConfirmDialog({
  dark,
  title,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  disabled = false,
  children,
}: {
  /** §86/§87: the carrier carries the dark class (a separate native root). */
  dark: boolean;
  /** The card's header line. */
  title: string;
  /** The cancel side (ghost) — the scrim and system back agree with it. */
  cancelLabel: string;
  /** The confirm side (pastel danger fill). */
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  /** True while the confirm's action runs (both buttons defer). */
  disabled?: boolean;
  /** The body: free-form children between the title and the buttons. */
  children: React.ReactNode;
}) {
  const sc = useSc();
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      {/* §87: the carrier must fill the Modal's root (flex-1, always). */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={cancelLabel}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={onCancel}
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
            <View className="flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={cancelLabel}
                onPress={onCancel}
                disabled={disabled}
                className={sc("min-h-toolbar flex-1 items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
              >
                <Text className={sc("text-button text-ink dark:text-ink-night")}>
                  {cancelLabel}
                </Text>
              </Pressable>
              {/* The pastel danger resting fill (the "filled with pastel red"
                  ask): dangerSoft surface + the deep dangerText voice. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={confirmLabel}
                onPress={onConfirm}
                disabled={disabled}
                className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control border border-dangerSoft bg-dangerSoft px-screen active:opacity-80 dark:border-dangerSoft-night dark:bg-dangerSoft-night ${
                  disabled ? "opacity-70" : ""
                }`)}
              >
                <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
                  {confirmLabel}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
