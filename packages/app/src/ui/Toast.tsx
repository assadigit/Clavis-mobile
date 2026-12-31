/**
 * The toast surface (§5.4's voice), extracted for reuse (§112, Roadmap
 * Phase 2): the Library home, the tab shell, and the Trash view all show
 * transient feedback — one sentence, and (deletes) an Undo action — with
 * the same hold and the same dismissal. The component moved here from
 * LibraryHome.tsx unchanged; useToast is the same state + timer the
 * Library used to carry inline.
 *
 * Surfaces compose their own action toasts (the §5.7 Undo pattern) through
 * `show(text, { actionLabel, onAction, duration })`.
 *
 * The library-UX round adds the `check` mark: copy confirmations pass
 * `{ check: true }` and the toast leads with the ✓ glyph in the success
 * color — the in-app confirmation the owner asked for (never only the OS
 * clipboard hint).
 *
 * UX Round 15 (§157, the desktop's j.png delete rule mirror): every
 * toast carries a leading close ✕ — the desktop's own ask (the toast
 * could not be dismissed before it timed out). The ✕ rides the shared
 * Close word as its a11y label (quick.close, en+fa — no new string), a
 * compact icon-only affordance (the toast is a two-line surface — the
 * 44dp floor rule would read as a THIRD column on it; the ✕ keeps the
 * family's token idiom at the toast's own compact rhythm).
 *
 * §81 discipline: alert role only. Tokens only.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { IcCheck, IcX } from "./icons";
import { useSc } from "../core/uiScale";

/** The toast hold (desktop toast voice, §5.4 — 2.5 s on a phone). */
const TOAST_MS = 2500;

/** One toast: a sentence, an optional leading ✓ (copies), and (deletes) an
 *  Undo action. */
export interface ToastState {
  readonly text: string;
  /** The copy-confirmation mark: a leading ✓ glyph in the success color. */
  readonly check?: boolean;
  readonly actionLabel: string | null;
  readonly onAction: (() => void) | null;
  readonly duration: number;
}

/** The close ✕'s a11y label — set once by the surface that owns the toast
 *  (the app's own shared Close word; injected so this module never imports
 *  the strings seam). */
let toastCloseLabel = "Close";

/** UX Round 15: the shared Close word for the toast's own ✕ — every
 *  surface calls this once (the app's boot already wires the strings'
 *  locale; a surface that never set it keeps the English word — the
 *  honest fallback, never a crash). */
export function setToastCloseLabel(label: string): void {
  toastCloseLabel = label;
}

/** The transient copy/delete feedback (§5.4's toast voice, bottom-anchored;
 *  deletes carry §5.7's Undo action). */
export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  const sc = useSc();
  if (toast === null) {
    return null;
  }
  return (
    <View className="absolute bottom-4 left-4 right-4">
      <View
        accessibilityRole="alert"
        className="flex-row items-center gap-3 rounded-card border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
      >
        {/* UX Round 15: the close ✕ — dismisses the toast on tap (the
         *  desktop's own ask: no deletion toast should outlive its welcome). */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={toastCloseLabel}
          onPress={onDismiss}
          /* Redesign Phase 1 (the 48 floor, the compact seat's judged route):
           * the toast stays compact (a 36dp ✕ keeps the banner's own
           * density) while the TOUCH area grows to 48×48 around it — the
           * hit box rides hitSlop, the visual box rides h-9 w-9. */
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          className="h-9 w-9 items-center justify-center rounded-lg active:opacity-80"
        >
          <IcX
            className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")}
            accessibilityElementsHidden
          />
        </Pressable>
        {toast.check === true ? (
          <IcCheck
            className={sc("h-glyph w-glyph text-success dark:text-success-night")}
            accessibilityElementsHidden
          />
        ) : null}
        <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>{toast.text}</Text>
        {toast.actionLabel !== null && toast.onAction !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
          >
            <Text className={sc("text-button text-brand dark:text-brandNight")}>{toast.actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** The toast state + its timer (auto-hide at `duration`, manual dismiss). */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (toast === null) {
      return;
    }
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => setToast(null), toast.duration);
    return () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, [toast]);

  useEffect(() => {
    return () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  /** Show a toast — plain, with the ✓ mark, or with an action (§5.7's Undo
   *  pattern). */
  const show = useCallback((text: string, opts?: Omit<Partial<ToastState>, "text">) => {
    setToast({ text, check: false, actionLabel: null, onAction: null, duration: TOAST_MS, ...opts });
  }, []);

  const dismiss = useCallback(() => {
    setToast(null);
  }, []);

  return { toast, show, dismiss };
}
