/**
 * UX Round 17 (§194 ask 9) — the first hold opens the native menu.
 *
 * The finding: v0.50.0 left every multiline seat's `contextMenuHidden` on
 * (the menu is never suppressed), but an UNFOCUSED TextInput answers its
 * first long-press with nothing on the shipping engine (react/
 * react-native#57470) — the menu appears on the SECOND hold. The owner:
 * "holding on an empty space doesn't let you select all."
 *
 * The pattern (the rich composer's spawn-focus, generalized): a hold that
 * is still down after SPAWN_HOLD_MS — fired BEFORE Android's own 500 ms
 * long-press timeout, so the focus lands while the finger is still on
 * the glass — focuses the field and sets `selection = {0, length}`: on
 * Android a programmatic selection on a just-focused field raises the
 * native selection toolbar (Paste on an empty field; Select All / Copy
 * with text). A FOCUSED field never spawns — its native long-press menu
 * owns the hold. A quick tap cancels the timer (the tap's own focus path).
 *
 * The #33697 discipline holds: `selection` is CONTROLLED only at spawn
 * time — the native selection change clears it (undefined while typing).
 *
 * The honest boundary, recorded at the seat: the native menu is
 * Android's to draw and the harness cannot assert it — the device walk is
 * the closing check; if the first hold still answers nothing on the
 * shipping engine, the second hold remains the guaranteed path.
 */

import { useCallback, useRef, useState, type RefObject } from "react";
import type { TextInputInstance, TextInputSelectionChangeEvent } from "react-native";

/** The hold that counts as a "first hold" — ahead of the platform's own
 *  500 ms long-press timeout (Android's default). */
export const SPAWN_HOLD_MS = 400;

export interface SpawnFocusProps {
  ref: RefObject<TextInputInstance | null>;
  /** Set ONLY at spawn time ({0, length}); undefined otherwise (#33697). */
  selection: { start: number; end: number } | undefined;
  onPressIn: () => void;
  onPressOut: () => void;
  onSelectionChange: (event: TextInputSelectionChangeEvent) => void;
}

/** The props a multiline seat spreads onto its TextInput (after its own
 *  props — the seat's onPressIn/onSelectionChange, if any, precede). */
export function useSpawnFocus(value: string): SpawnFocusProps {
  const ref = useRef<TextInputInstance>(null);
  const [selection, setSelection] = useState<{ start: number; end: number } | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onPressIn = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      const input = ref.current;
      if (input === null || input.isFocused()) {
        return; // already focused — the native long-press menu owns it
      }
      input.focus();
      setSelection({ start: 0, end: value.length });
    }, SPAWN_HOLD_MS);
  }, [value]);

  const onPressOut = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const onSelectionChange = useCallback(() => {
    /* The spawn's selection landed natively — release the controlled
     * selection so typing is never swallowed by a stale range. */
    setSelection((current) => (current === undefined ? current : undefined));
  }, []);

  return { ref, selection, onPressIn, onPressOut, onSelectionChange };
}
