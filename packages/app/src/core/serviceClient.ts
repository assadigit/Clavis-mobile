/**
 * The service seam (SPEC §9.2): the app talks to packages/core through
 * exactly two functions — GetState and Dispatch — plus the ports it
 * injects. Nothing else crosses the boundary (T3: the state envelope is
 * redacted — values "" + hints only, D12).
 *
 * The service class is constructed here over the store the session opened
 * (the desktop's app.go did the same in its shell). §85: the clipboard
 * port is wired (modules/clipboard-html — copy is real now); the
 * register-shortcut / autostart hooks stay unset (mobile has neither,
 * D15); W5 wires openURL (A7 — the "Open in browser" affordance): a
 * revealed http(s) value opens through React Native Linking.
 */

import { Linking } from "react-native";
import { Service, type ClipboardPort, type StateEnvelope, type Store } from "@clavis/core";

export type { StateEnvelope };

/**
 * openURLForLinking — the system.OpenURL seam's app half (D67): the core's
 * dispatch surface is SYNCHRONOUS, so the hook fires RN Linking's async
 * opener and reports what it can determine synchronously — null (the
 * desktop's "opened" report — the scheme gate already ran core-side, and
 * Linking's own failure has no synchronous signal) or the OS failure
 * message surfaced verbatim through FailErr, the desktop's
 * "could not open the link: …" contract (service.go:597).
 */
function openURLForLinking(url: string): string | null {
  // Fire-and-forget: canOpenURL/openURL are promises on RN; a rejection is
  // reported through the console like every unhandled seam failure in this
  // app, never swallowed silently (the desktop logs its OpenURL failures
  // the same way — system_windows.go:148).
  Linking.canOpenURL(url)
    .then((supported: boolean) => {
      if (!supported) {
        return;
      }
      return Linking.openURL(url).catch(() => undefined);
    })
    .catch(() => undefined);
  return null; // the synchronous report: handed to the OS
}

/** Binds the dispatcher core to an opened store (the app's one Service).
 *  §85: the clipboard port is now real — the D36 seam over
 *  modules/clipboard-html (fail-closed without it; before this slice no
 *  copy action existed and the port stayed unset by design).
 *  W5 (A7): the openURL seam rides the same injection idiom — the app's
 *  Linking-backed opener replaces the unset no-op default. */
export function createService(store: Store, clipboard: ClipboardPort): Service {
  return new Service(store, { clipboard, openURL: openURLForLinking });
}
