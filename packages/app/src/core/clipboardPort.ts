/**
 * The clipboard port adapter (§85 — copy becomes real in Build Session 9).
 *
 * The core's ClipboardPort (the D36 seam) over the one local native module
 * (modules/clipboard-html, D31/D41). The service writes THROUGH this port
 * so real values never cross to the UI (T3) and secret payloads always
 * carry the §5.2 exclusion (EXTRA_IS_SENSITIVE on Android 13+).
 *
 * Fail-closed discipline (SC-10): a missing native module, a throwing
 * write, ANY failure reports copied=false — never a phantom success with
 * an unprotected secret. In node tests (vitest) the native module is
 * absent and this port is the fail-closed one by construction; the mock
 * suite pins the contract over a fake seam instead.
 *
 * D19 (the 60-second auto-clear) is scheduled NATIVELY by the module's
 * write — JS timers die with backgrounding; the clear must not.
 */

import { requireOptionalNativeModule } from "expo";
import type { ClipboardPort } from "@clavis/core";
import {
  AUTO_CLEAR_MS,
  type NativeClipboardModule,
  CLIPBOARD_MODULE_NAME,
} from "@clavis/clipboard-html";

/** Resolved once — the native module or null when absent (fail-closed). */
let native: NativeClipboardModule | null | undefined;

function nativeModule(): NativeClipboardModule | null {
  if (native === undefined) {
    try {
      native = requireOptionalNativeModule<NativeClipboardModule>(CLIPBOARD_MODULE_NAME);
    } catch {
      native = null;
    }
  }
  return native;
}

/** The app's single ClipboardPort (injected into every Service). */
export function createClipboardPort(): ClipboardPort {
  return {
    write(payload: { text: string; html?: string; sensitive?: boolean }): boolean {
      const module = nativeModule();
      if (module === null) {
        return false; // fail-closed: no native writer, no copy
      }
      try {
        return module.write(
          payload.text,
          payload.html ?? null,
          payload.sensitive === true,
          AUTO_CLEAR_MS,
        );
      } catch {
        return false; // fail-closed: a throwing write is a failed write
      }
    },
    clear(): void {
      const module = nativeModule();
      if (module === null) {
        return;
      }
      try {
        module.clear();
      } catch {
        // Best-effort clear.
      }
    },
  };
}
