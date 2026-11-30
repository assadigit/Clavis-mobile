/**
 * The service seam (SPEC §9.2): the app talks to packages/core through
 * exactly two functions — GetState and Dispatch — plus the ports it
 * injects. Nothing else crosses the boundary (T3: the state envelope is
 * redacted — values "" + hints only, D12).
 *
 * The service class is constructed here over the store the session opened
 * (the desktop's app.go did the same in its shell). The clipboard port is
 * left unset in this slice: no copy action exists yet, and the service is
 * fail-closed by design (an unwired port reports `copied: false`, never a
 * phantom success). The register-shortcut / autostart hooks stay unset
 * (mobile has neither, D15); openURL arrives with the settings slice.
 */

import { Service, type StateEnvelope, type Store } from "@clavis/core";

export type { StateEnvelope };

/** Binds the dispatcher core to an opened store (the app's one Service). */
export function createService(store: Store): Service {
  return new Service(store);
}
