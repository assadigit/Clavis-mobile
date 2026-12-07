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
 * D15); openURL arrives with the settings slice.
 */

import { Service, type ClipboardPort, type StateEnvelope, type Store } from "@clavis/core";

export type { StateEnvelope };

/** Binds the dispatcher core to an opened store (the app's one Service).
 *  §85: the clipboard port is now real — the D36 seam over
 *  modules/clipboard-html (fail-closed without it; before this slice no
 *  copy action existed and the port stayed unset by design). */
export function createService(store: Store, clipboard: ClipboardPort): Service {
  return new Service(store, { clipboard });
}
