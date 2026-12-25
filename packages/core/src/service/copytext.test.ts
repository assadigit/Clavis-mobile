/**
 * The §137 M3 copyText dispatch twin (the desktop's
 * internal/service/copytext_test.go, its UX Round 4 S4/U46 verb — ported
 * name-for-name): the raw-STRING copy verb a custom field's value and an
 * item's name ride.
 *
 * Pins:
 * - the dispatch writes the caller's text VERBATIM through the clipboard
 *   seam with the caller's secret verdict (the desktop's contract: the
 *   caller carries the verdict the entry copy derives);
 * - the privacy PARITY with the entry copy: both land the same boolean on
 *   the same seam for the same secret value (the one-voice rule);
 * - the envelope carries metadata only (no "text"/"value" key — the
 *   payload never rides the response);
 * - the empty refusal in the core's own voice;
 * - read-only: no useCount bump (a draft copy is not the entry's use).
 */

import { afterEach, describe, it } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, tempDir } from "../store/test-utils";
import { Service } from "./service";

/* The local twins of service.test.ts's helpers (the convention: each
   service test file carries its own dispatchJSON/recordingService —
   service.test.ts:14's own note). */
function dispatchJSON(s: Service, action: string, payload: string): Record<string, unknown> {
  const res = s.Dispatch(action, payload);
  if (res === null || typeof res !== "object") {
    throw new Error(`dispatch ${action} returned ${String(res)}`);
  }
  return res as Record<string, unknown>;
}

interface ClipboardCall {
  text: string;
  secret: boolean;
}

function recordingService(fail: boolean): { s: Service; calls: ClipboardCall[] } {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  const calls: ClipboardCall[] = [];
  const s = new Service(opened.store, {
    clipboard: {
      write(payload) {
        calls.push({ text: payload.text, secret: payload.sensitive === true });
        return !fail;
      },
      clear() {
        /* the copy flows never clear */
      },
    },
  });
  return { s, calls };
}

function mustCreateItem(s: Service, name: string, value: string, isSecret: boolean): string {
  const r = s.Dispatch("createItem", JSON.stringify({ input: { name, value, isSecret } }));
  const res = r as Record<string, unknown>;
  if (res["ok"] !== true || typeof res["id"] !== "string") {
    throw new Error(`createItem ${name}: ${JSON.stringify(res)}`);
  }
  return res["id"] as string;
}

/** useCount out of the live (redacted) state — the read the tests need. */
function useCountOf(s: Service, id: string): number {
  const data = (s.GetState() as unknown as Record<string, unknown>)["data"] as
    | Record<string, unknown>
    | undefined;
  const items = data?.["items"] as Array<Record<string, unknown>> | undefined;
  for (const it of items ?? []) {
    if (it["id"] === id) {
      return typeof it["useCount"] === "number" ? it["useCount"] : 0;
    }
  }
  throw new Error(`item "${id}" not found in state`);
}

describe("§137 M3 copyText (the desktop's copytext_test.go twin)", () => {
  afterEach(cleanupFixtures); /* t.TempDir's cleanup */

  it("TestCopyTextDispatch — the text verbatim, the caller's verdict, metadata only", () => {
    const { s, calls } = recordingService(false);

    const res = dispatchJSON(s, "copyText", `{"text":"ghp_FAKE118944","secret":true}`);
    if (res["ok"] !== true || res["copied"] !== true) {
      throw new Error(`copyText failed: ${JSON.stringify(res)}`);
    }
    if (calls.length !== 1 || calls[0]!.text !== "ghp_FAKE118944" || !calls[0]!.secret) {
      throw new Error(`the seam saw ${JSON.stringify(calls)} (want one write, text verbatim, secret verdict on)`);
    }

    const res2 = dispatchJSON(s, "copyText", `{"text":"FAKE name","secret":false}`);
    if (res2["ok"] !== true || res2["copied"] !== true) {
      throw new Error(`copyText (name copy) failed: ${JSON.stringify(res2)}`);
    }
    const writes: number = calls.length; // snapshot — TS keeps the earlier !== 1 narrowing across the dispatch call
    if (writes !== 2 || calls[1]!.secret) {
      throw new Error(`the non-secret verdict lost: ${JSON.stringify(calls)}`);
    }

    /* The envelope carries metadata only — the payload never rides the
       response (the map has exactly the ok/copied shape of the verb). */
    for (const k of ["value", "text"]) {
      if (k in res2) {
        throw new Error(`the envelope carries "${k}" — metadata only`);
      }
    }
  });

  it("TestCopyTextPrivacyParityWithEntryCopy — both land the same boolean on the same seam", () => {
    const { s, calls } = recordingService(false);
    const id = mustCreateItem(s, "FAKE GitHub token", "ghp_FAKE118944", true);

    if (dispatchJSON(s, "copy", `{"kind":"item","id":"${id}"}`)["ok"] !== true) {
      throw new Error("entry copy failed");
    }
    if (dispatchJSON(s, "copyText", `{"text":"ghp_FAKE118944","secret":true}`)["ok"] !== true) {
      throw new Error("copyText failed");
    }
    if (calls.length !== 2) {
      throw new Error(`expected the entry copy + the draft copy, saw ${calls.length} writes`);
    }
    if (calls[0]!.secret !== true || calls[1]!.secret !== true) {
      throw new Error(`the privacy verdicts diverged: ${JSON.stringify(calls)}`);
    }
  });

  it("TestCopyTextEmptyRefusal — the core's own voice, no seam write", () => {
    const { s, calls } = recordingService(false);
    const res = dispatchJSON(s, "copyText", `{"text":"","secret":false}`);
    if (res["ok"] !== false) {
      throw new Error(`an empty copy must refuse: ${JSON.stringify(res)}`);
    }
    if (res["error"] !== "There is nothing to copy.") {
      throw new Error(`the refusal voice = ${JSON.stringify(res["error"])}, want the desktop twin's own`);
    }
    if (calls.length !== 0) {
      throw new Error(`an empty copy must not write the seam: ${JSON.stringify(calls)}`);
    }
  });

  it("TestCopyTextMarksNothingUsed — a draft copy never bumps useCount", () => {
    const { s, calls } = recordingService(false);
    const id = mustCreateItem(s, "FAKE GitHub token", "ghp_FAKE118944", true);
    const before = useCountOf(s, id);

    const res = dispatchJSON(s, "copyText", `{"text":"ghp_FAKE118944","secret":true}`);
    if (res["ok"] !== true || calls.length !== 1) {
      throw new Error(`copyText failed: ${JSON.stringify(res)} / ${JSON.stringify(calls)}`);
    }
    const after = useCountOf(s, id);
    if (after !== before) {
      throw new Error(`useCount moved ${before} → ${after}: a draft copy is not the entry's use`);
    }
  });

  it("TestCopyTextClipboardFailureIsReported — fail-closed, never a phantom success", () => {
    const { s } = recordingService(true);
    const res = dispatchJSON(s, "copyText", `{"text":"ghp_FAKE118944","secret":true}`);
    if (res["ok"] !== true || res["copied"] !== false) {
      throw new Error(`a failed write must answer copied=false: ${JSON.stringify(res)}`);
    }
  });
});
