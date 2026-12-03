/**
 * The toast surface (§5.4's voice), extracted for reuse (§112, Roadmap
 * Phase 2): the Library home, the tab shell, and the Trash view all show
 * transient feedback — one sentence, and (deletes) an Undo action — with
 * the same hold (2.5 s) and the same dismissal. The component moved here
 * from LibraryHome.tsx unchanged; useToast is the same state + timer the
 * Library used to carry inline.
 *
 * Surfaces compose their own action toasts (the §5.7 Undo pattern) through
 * `show(text, { actionLabel, onAction, duration })`.
 *
 * §81 discipline: alert role only. Tokens only.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";

/** The toast hold (desktop toast voice, §5.4 — 2.5 s on a phone). */
const TOAST_MS = 2500;

/** One toast: a sentence, and (deletes) an Undo action. */
export interface ToastState {
  readonly text: string;
  readonly actionLabel: string | null;
  readonly onAction: (() => void) | null;
  readonly duration: number;
}

/** The transient copy/delete feedback (§5.4's toast voice, bottom-anchored;
 *  deletes carry §5.7's Undo action). */
export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  if (toast === null) {
    return null;
  }
  return (
    <View className="absolute bottom-4 left-4 right-4">
      <View
        accessibilityRole="alert"
        className="flex-row items-center gap-3 rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
      >
        <Text className="flex-1 text-sm text-ink dark:text-ink-night">{toast.text}</Text>
        {toast.actionLabel !== null && toast.onAction !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-sm font-medium text-brand">{toast.actionLabel}</Text>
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

  /** Show a toast — plain, or with an action (§5.7's Undo pattern). */
  const show = useCallback((text: string, opts?: Omit<Partial<ToastState>, "text">) => {
    setToast({ text, actionLabel: null, onAction: null, duration: TOAST_MS, ...opts });
  }, []);

  const dismiss = useCallback(() => {
    setToast(null);
  }, []);

  return { toast, show, dismiss };
}
