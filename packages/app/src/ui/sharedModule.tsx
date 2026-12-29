/**
 * The Shared-credentials module flag (§180 ask 4, the v0.46.3 device
 * report): ONE device-wide boolean the item surfaces read — "is the module
 * on?" The owner's switch lives in Settings (the shell owns the persisted
 * preference, core/sharedModulePref.ts); the detail pages read the flag
 * here instead of threading a prop through every host (Home, Favorites,
 * Recent all open the same detail). OFF means: no shared chip on an item,
 * no shared edit/delete sheets (a shared item takes the plain paths — the
 * item model's own truth), no scan/merge page row in Settings. The vault's
 * shared data is never touched by the flag.
 */

import { createContext, useContext, type ReactNode } from "react";

const SharedModuleContext = createContext<boolean>(true);

export function SharedModuleProvider({ on, children }: { on: boolean; children: ReactNode }) {
  return <SharedModuleContext.Provider value={on}>{children}</SharedModuleContext.Provider>;
}

/** True while the Shared-credentials module is on (the default). */
export function useSharedModule(): boolean {
  return useContext(SharedModuleContext);
}
