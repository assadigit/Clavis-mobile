/**
 * CLAVIS — dispatcher characterization tests (SPEC §10). One-to-one port of
 * the desktop's `internal/service/service_test.go` (v1.16.0): every Go test
 * function is a Vitest case with the Go name verbatim, Go fixtures and
 * literals mirrored verbatim (synthetic parity pins, not secrets),
 * assertions one-to-one. FAKE values only; failure messages carry labels,
 * counts, ids and the synthetic fixtures themselves — never a real value.
 *
 * These pin the moved dispatch surface (internal/service) right after the
 * extraction from app.go, so the move is provably behavior-neutral. The
 * copy contract is the backend-copy one (SPEC §5.2).
 *
 * Harness note: service_test.go is its own Go package — its helpers
 * (newTestService, dispatchJSON, mustCreateItem, …) live here, not in the
 * store package's test-utils; the generic node:fs pieces (t.TempDir's
 * cleanup, the PersistPort fake) come from ../store/test-utils, the repo's
 * shared test-infra module. Go's `if err != nil { t.Fatalf(...) }` is a
 * thrown Error (aborts the Vitest case exactly like t.Fatalf) — every
 * assertion in service_test.go is a Fatalf/Fatal, so the mirror is all
 * throws, no expects. The store's Go `(T, error)` returns are the result
 * unions of the house style.
 */
import { afterEach, describe, it } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, tempDir } from "../store/test-utils";
import { Service, swapOSTransparency } from "./service";

/* newTestService (service_test.go:22): a Service over a fresh store on a
   t.TempDir, appVersion "test". */
function newTestService(): Service {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  return new Service(opened.store);
}

/* dispatchJSON (service_test.go:31): dispatch + the Go nil guard. */
function dispatchJSON(s: Service, action: string, payload: string): Record<string, unknown> {
  const res = s.Dispatch(action, payload);
  if (res === null || res === undefined) {
    throw new Error(`dispatch "${action}" returned nil`);
  }
  return res;
}

/* mustCreateItem (service_test.go:40). §139 A4: the optional visibility
   lets a fixture pin the spelled "masked" level — under the flip an
   absent key reads FULL, so redaction fixtures must spell it. */
function mustCreateItem(s: Service, name: string, value: string, isSecret: boolean, visibility?: string): string {
  const payload = JSON.stringify({
    input: visibility === undefined ? { name, value, isSecret } : { name, value, isSecret, visibility },
  });
  const res = dispatchJSON(s, "createItem", payload);
  const id = typeof res["id"] === "string" ? (res["id"] as string) : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createItem "${name}" failed: ${res["error"]}`);
  }
  return id;
}

/* mustCreateGroup (service_test.go:51) — the payload shape is byte-verbatim:
   zero itemIds produce [""] (an unknown id the store filters), exactly like
   the Go strings.Join fixture. */
function mustCreateGroup(s: Service, name: string, ...itemIDs: string[]): string {
  const ids = itemIDs.join('","');
  const payload = `{"input":{"name":${JSON.stringify(name)},"itemIds":["${ids}"]}}`;
  const res = dispatchJSON(s, "createGroup", payload);
  const id = typeof res["id"] === "string" ? res["id"] : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createGroup "${name}" failed: ${res["error"]}`);
  }
  return id;
}

/** clipboardCall records one write through the seam (service_test.go:113). */
interface ClipboardCall {
  text: string;
  secret: boolean;
}

/* recordingService (service_test.go:120): a Service whose clipboard writes
   are recorded through the D36 ClipboardPort fake and succeed; writes fail
   when fail=true. */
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

/* useCountOf (service_test.go:220): an item's useCount out of a dispatch
   response's state map. */
function useCountOf(res: Record<string, unknown>, id: string): number {
  const st = res["state"] as Record<string, unknown> | undefined;
  const data = st?.["data"] as Record<string, unknown> | undefined;
  const items = data?.["items"] as Array<Record<string, unknown>> | undefined;
  for (const it of items ?? []) {
    if (it["id"] === id) {
      return typeof it["useCount"] === "number" ? it["useCount"] : 0;
    }
  }
  throw new Error(`item "${id}" not found in response state`);
}

/* groupUseCountOf (service_test.go:237). */
function groupUseCountOf(res: Record<string, unknown>, id: string): number {
  const st = res["state"] as Record<string, unknown> | undefined;
  const data = st?.["data"] as Record<string, unknown> | undefined;
  const groups = data?.["groups"] as Array<Record<string, unknown>> | undefined;
  for (const g of groups ?? []) {
    if (g["id"] === id) {
      return typeof g["useCount"] === "number" ? g["useCount"] : 0;
    }
  }
  throw new Error(`group "${id}" not found in response state`);
}

/* stateJSON (service_test.go:312): the marshaled GetState envelope. */
function stateJSON(s: Service): string {
  return JSON.stringify(s.GetState());
}

/* withTransparency (service_test.go:399): swaps the osTransparency seam for
   the duration of f. */
function withTransparency(v: boolean, f: () => void): void {
  const old = swapOSTransparency(() => v);
  try {
    f();
  } finally {
    swapOSTransparency(old);
  }
}

describe("service", () => {
  afterEach(cleanupFixtures); /* t.TempDir's cleanup */

  it("TestDispatchInvalidPayload", () => {
    const s = newTestService();
    const bad = dispatchJSON(s, "copy", "{not json");
    if (bad["ok"] !== false) {
      throw new Error(`invalid JSON must fail, got ${JSON.stringify(bad)}`);
    }
    const unknown = dispatchJSON(s, "noSuchAction", `{}`);
    if (unknown["ok"] !== false) {
      throw new Error(`unknown action must fail, got ${JSON.stringify(unknown)}`);
    }
  });

  // TestDispatchPassthroughActions pins the dispatcher's store wiring for the
  // main CRUD path (create → update → delete → undo).
  it("TestDispatchPassthroughActions", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "GitHub token", "v1", true);

    const res = dispatchJSON(s, "updateItem", `{"id":"${id}","patch":{"value":"v2"}}`);
    if (res["ok"] !== true) {
      throw new Error(`updateItem failed: ${res["error"]}`);
    }
    const st = s.store.State();
    if (st.data.items[0]!.value !== "v2") {
      throw new Error(`updateItem did not apply: value = "${st.data.items[0]!.value}"`);
    }

    const del = dispatchJSON(s, "deleteEntry", `{"kind":"item","id":"${id}"}`);
    const token = typeof del["undoToken"] === "string" ? del["undoToken"] : "";
    if (del["ok"] !== true || token === "") {
      throw new Error(`deleteEntry failed: ${del["error"]}`);
    }
    if (s.store.State().data.items[0]!.deletedAt === null) {
      throw new Error("deleteEntry did not soft-delete");
    }

    const undo = dispatchJSON(s, "undoDelete", `{"undoToken":"${token}"}`);
    if (undo["ok"] !== true) {
      throw new Error(`undoDelete failed: ${undo["error"]}`);
    }
    if (s.store.State().data.items[0]!.deletedAt !== null) {
      throw new Error("undoDelete did not restore");
    }

    // The state envelope (GetState) carries the store snapshot + flag.
    const env = s.GetState();
    if (env.data.items[0]!.name !== "GitHub token" || env.appVersion !== "test") {
      throw new Error(`GetState envelope wrong: ${JSON.stringify(env.data.items[0])}`);
    }
  });

  // TestCopyActionWritesClipboardInBackend pins the NEW copy contract
  // (SPEC §5.2): the backend writes the clipboard itself with the store's
  // privacy verdict, and the response carries metadata only — the value must
  // never cross to the UI.
  it("TestCopyActionWritesClipboardInBackend", () => {
    const { s, calls } = recordingService(false);
    const secretID = mustCreateItem(s, "GitHub token", "ghp_supersecret", true);
    const plainID = mustCreateItem(s, "Greeting", "hello world", false);

    const res = dispatchJSON(s, "copy", `{"kind":"item","id":"${secretID}"}`);
    if (res["ok"] !== true || res["copied"] !== true) {
      throw new Error(`secret item copy failed: ok=${res["ok"]} copied=${res["copied"]} err=${res["error"]}`);
    }
    if (res["containsSecret"] !== true) {
      throw new Error(`secret item: containsSecret = ${res["containsSecret"]}, want true`);
    }
    if ("text" in res) {
      throw new Error("copy response must not carry the value to the UI");
    }
    if (
      calls.length !== 1 ||
      calls[0]!.text !== "ghp_supersecret" ||
      !calls[0]!.secret
    ) {
      throw new Error(`clipboard write = ${JSON.stringify(calls)}, want ghp_supersecret with privacy flag`);
    }

    const res2 = dispatchJSON(s, "copy", `{"kind":"item","id":"${plainID}"}`);
    if (res2["copied"] !== true || res2["containsSecret"] !== false) {
      throw new Error(`plain item copy: copied=${res2["copied"]} containsSecret=${res2["containsSecret"]}`);
    }
    const writes: number = calls.length; // snapshot — TS keeps the earlier !== 1 narrowing across the dispatch call
    if (writes !== 2 || calls[1]!.secret) {
      throw new Error(`plain item must not set privacy formats: ${JSON.stringify(calls)}`);
    }
  });

  // TestCopyActionGroupCarriesPrivacyWhenAnyMemberSecret pins §5.2 for
  // groups: the KEY=value block is excluded from clipboard history whenever
  // ANY member is a secret — the rule the group editor used to miss.
  it("TestCopyActionGroupCarriesPrivacyWhenAnyMemberSecret", () => {
    const { s, calls } = recordingService(false);
    const secretID = mustCreateItem(s, "GitHub token", "ghp_supersecret", true);
    const plainID = mustCreateItem(s, "Greeting", "hello world", false);
    const groupID = mustCreateGroup(s, "project", secretID, plainID);

    const res = dispatchJSON(s, "copy", `{"kind":"group","id":"${groupID}"}`);
    if (res["ok"] !== true || res["copied"] !== true) {
      throw new Error(`group copy failed: ${res["error"]}`);
    }
    if (res["containsSecret"] !== true) {
      throw new Error(`group with a secret member: containsSecret = ${res["containsSecret"]}, want true`);
    }
    if (res["lineCount"] !== 2) {
      throw new Error(`group lineCount = ${res["lineCount"]}, want 2`);
    }
    if (calls.length !== 1) {
      throw new Error(`expected exactly one clipboard write, got ${calls.length}`);
    }
    const call = calls[0]!;
    if (!call.secret) {
      throw new Error("group with a secret member must set the privacy formats");
    }
    for (const want of ["GITHUB_TOKEN=ghp_supersecret", "GREETING=hello world"]) {
      if (!call.text.includes(want)) {
        throw new Error(`group block "${call.text}" missing "${want}"`);
      }
    }

    const plainOnly = mustCreateGroup(s, "plain group", plainID);
    const res2 = dispatchJSON(s, "copy", `{"kind":"group","id":"${plainOnly}"}`);
    if (res2["containsSecret"] !== false || calls[1]!.secret) {
      throw new Error(
        `plain group must not set privacy formats: res=${res2["containsSecret"]} calls=${JSON.stringify(calls)}`,
      );
    }
  });

  it("TestCopyActionClipboardFailureIsReported", () => {
    const { s } = recordingService(true);
    const id = mustCreateItem(s, "Token", "value", true);
    const res = dispatchJSON(s, "copy", `{"kind":"item","id":"${id}"}`);
    if (res["ok"] !== true) {
      throw new Error(`copy should still be ok (entry found, payload prepared): ${JSON.stringify(res)}`);
    }
    if (res["copied"] !== false) {
      throw new Error(`failed clipboard write must report copied=false, got ${res["copied"]}`);
    }
  });

  // TestCopyActionMarksUsedOnlyOnClipboardSuccess pins the used-counter fix:
  // useCount/lastUsedAt track SUCCESSFUL copies, not intents — a failed
  // clipboard write must leave them untouched, a successful one bumps exactly
  // once, and the refreshed response state reflects it.
  it("TestCopyActionMarksUsedOnlyOnClipboardSuccess", () => {
    const failing = recordingService(true); // clipboard writes fail
    const id = mustCreateItem(failing.s, "Token", "value", true);
    const gid = mustCreateGroup(failing.s, "g", id);

    const res = dispatchJSON(failing.s, "copy", `{"kind":"item","id":"${id}"}`);
    if (res["copied"] !== false) {
      throw new Error(`failed write must report copied=false, got ${res["copied"]}`);
    }
    if (useCountOf(res, id) !== 0) {
      throw new Error(`failed clipboard write bumped useCount to ${useCountOf(res, id)}, want 0`);
    }
    for (const it of failing.s.store.State().data.items) {
      if (it.id === id && (it.useCount !== 0 || it.lastUsedAt !== null)) {
        throw new Error("failed clipboard write must not touch the store's use stats");
      }
    }

    const res2 = dispatchJSON(failing.s, "copy", `{"kind":"group","id":"${gid}"}`);
    if (res2["copied"] !== false) {
      throw new Error(`failed group write must report copied=false, got ${res2["copied"]}`);
    }
    if (groupUseCountOf(res2, gid) !== 0) {
      throw new Error(`failed group write bumped useCount to ${groupUseCountOf(res2, gid)}, want 0`);
    }

    const okSvc = recordingService(false); // clipboard writes succeed
    const oid = mustCreateItem(okSvc.s, "Token", "value", true);
    const res3 = dispatchJSON(okSvc.s, "copy", `{"kind":"item","id":"${oid}"}`);
    if (res3["copied"] !== true) {
      throw new Error(`copy failed: ${res3["error"]}`);
    }
    if (useCountOf(res3, oid) !== 1) {
      throw new Error(`successful copy useCount = ${useCountOf(res3, oid)}, want 1`);
    }
    for (const it of okSvc.s.store.State().data.items) {
      if (it.id === oid && (it.useCount !== 1 || it.lastUsedAt === null)) {
        throw new Error("successful copy must set useCount=1 and lastUsedAt");
      }
    }
  });

  it("TestCopyActionUnknownEntry", () => {
    const s = newTestService();
    const res = dispatchJSON(s, "copy", `{"kind":"item","id":"missing"}`);
    if (res["ok"] !== false) {
      throw new Error(`unknown entry must fail, got ${JSON.stringify(res)}`);
    }
    if ("state" in res) {
      throw new Error("failed copy should not refresh state");
    }
  });

  // --- state redaction (SPEC §5.2: the UI gets masked previews, not values) ---

  it("TestGetStateRedactsValues", () => {
    const s = newTestService();
    /* §139 A4: these are REDACTION fixtures, so they spell the "masked"
     * level — under the flip an absent key reads FULL (its own test below
     * pins that); masking is the explicit choice now. */
    const long = mustCreateItem(s, "GitHub token", "ghp_supersecretvalue", true, "masked");
    const short = mustCreateItem(s, "Pin", "1234", true, "masked"); // < 12 units: no last4
    const plain = mustCreateItem(s, "Greeting", "hello world", false, "masked");

    void long;
    void short;
    void plain;

    let blob = stateJSON(s);
    for (const secret of ["ghp_supersecretvalue", "hello world", "1234"]) {
      if (blob.includes(secret)) {
        throw new Error(`GetState leaked value "${secret}" to the UI`);
      }
    }
    if (!blob.includes(`"valueLast4":"alue"`)) {
      throw new Error(`long secret should expose last 4 chars (showLast4 default on), got: ${blob}`);
    }

    const env = s.GetState();
    for (const it of env.data.items) {
      if (it.value !== "") {
        throw new Error(`redacted item still carries a value: ${JSON.stringify(it)}`);
      }
    }

    // showLast4 off → no last4 anywhere.
    const res = dispatchJSON(s, "updateSettings", `{"patch":{"showLast4":false}}`);
    if (res["ok"] !== true) {
      throw new Error(`updateSettings failed: ${res["error"]}`);
    }
    blob = stateJSON(s);
    if (blob.includes(`"valueLast4"`)) {
      throw new Error(`showLast4=false must clear valueLast4, got: ${blob}`);
    }
  });

  // TestDispatchResponsesCarryRedactedState: every done() response embeds the
  // state snapshot, so a mutation response must never leak values either.
  // §139 A4: the fixture spells "masked" — the redaction path it pins.
  it("TestDispatchResponsesCarryRedactedState", () => {
    const { s, calls } = recordingService(false);
    const id = mustCreateItem(s, "GitHub token", "ghp_supersecretvalue", true, "masked");
    void id;
    const res = dispatchJSON(s, "copy", `{"kind":"item","id":"${id}"}`);
    if (res["ok"] !== true || res["copied"] !== true) {
      throw new Error(`copy failed: ${JSON.stringify(res)}`);
    }
    const blob = JSON.stringify(res);
    if (blob.includes("ghp_supersecretvalue")) {
      throw new Error("dispatch response leaked the value through the state snapshot");
    }
    if (calls.length === 0 || !calls[0]!.secret) {
      throw new Error(`clipboard seam calls = ${JSON.stringify(calls)}`);
    }
  });

  // TestGetValueAction: the edit form fetches exactly one value on demand.
  it("TestGetValueAction", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "GitHub token", "ghp_thevalue", true);

    const res = dispatchJSON(s, "getValue", `{"id":"${id}"}`);
    if (res["ok"] !== true || res["value"] !== "ghp_thevalue") {
      throw new Error(`getValue = ${res["ok"]} / ${res["value"]}`);
    }
    if ("state" in res) {
      throw new Error("getValue should not refresh state");
    }

    const res2 = dispatchJSON(s, "getValue", `{"id":"missing"}`);
    if (res2["ok"] !== false) {
      throw new Error(`getValue for a missing item must fail, got ${JSON.stringify(res2)}`);
    }
  });

  // TestStateMapMemoizedUntilTheStoreChanges pins the stateMap fix: the full
  // snapshot is re-serialized only when the store version or the OS
  // transparency flag changes — not on every dispatched action — and the
  // memoized path stays redacted.
  it("TestStateMapMemoizedUntilTheStoreChanges", () => {
    const s = newTestService();
    /* §139 A4: redaction fixtures spell "masked" (absent reads full). */
    mustCreateItem(s, "GitHub token", "ghp_secretvalue", true, "masked");

    const m1 = s.stateMap();
    const m2 = s.stateMap();
    if (m1 === null || Object.keys(m1).length === 0) {
      throw new Error("stateMap returned an empty snapshot");
    }
    if (m1 !== m2) {
      throw new Error("stateMap must reuse the memoized snapshot while the store is unchanged");
    }

    // A mutation invalidates the memo; the new snapshot carries the change
    // and still leaks no values.
    mustCreateItem(s, "Pin", "123456789012", true, "masked");
    const m3 = s.stateMap();
    if (m3 === m2) {
      throw new Error("stateMap must re-serialize after a store change");
    }
    const blob = JSON.stringify(m3);
    if (!blob.includes(`"name":"Pin"`)) {
      throw new Error("the refreshed snapshot must include the new item");
    }
    for (const secret of ["ghp_secretvalue", "123456789012"]) {
      if (blob.includes(secret)) {
        throw new Error(`memoized snapshot leaked value "${secret}"`);
      }
    }

    // The OS transparency flag is part of the cache key. (service_test.go:445
    // flips the seam to the opposite of its host default — false there,
    // because the desktop's non-Windows dev stub returns true. The mobile
    // constant is false, so the mirror flips to true — the same pin: any
    // change of the flag invalidates the memo.)
    withTransparency(true, () => {
      const m4 = s.stateMap();
      if (m4 === m3) {
        throw new Error("stateMap must re-serialize when the OS transparency flag changes");
      }
    });
  });

  /* -------- v1.11.0 (DECISIONS.md §51): pinned folders through dispatch -------- */

  it("TestSetCategoryPinnedThroughDispatch", () => {
    const s = newTestService();

    const res = dispatchJSON(s, "createCategory", `{"name":"Prompts"}`);
    if (res["ok"] !== true) {
      throw new Error(`createCategory failed: ${res["error"]}`);
    }
    const id = typeof res["id"] === "string" ? res["id"] : "";
    if (id === "") {
      throw new Error("createCategory returned no id");
    }

    // The action needs an explicit boolean; omitting it is a 400.
    const missing = dispatchJSON(s, "setCategoryPinned", `{"id":"${id}"}`);
    if (missing["ok"] === true) {
      throw new Error("setCategoryPinned without 'pinned' must fail");
    }

    const pin = dispatchJSON(s, "setCategoryPinned", `{"id":"${id}","pinned":true}`);
    if (pin["ok"] !== true) {
      throw new Error(`setCategoryPinned failed: ${pin["error"]}`);
    }

    // The redacted state carries the flag to the app — categories have no
    // secret content, so they pass through verbatim as always.
    const env = s.GetState();
    let found = false;
    for (const c of env.data.categories) {
      if (c.id === id) {
        found = true;
        if (!c.pinned) {
          throw new Error("category should be pinned in the state envelope");
        }
      }
    }
    if (!found) {
      throw new Error("created category missing from the state envelope");
    }

    // Unpin through dispatch, then unknown ids surface the store error.
    const unpin = dispatchJSON(s, "setCategoryPinned", `{"id":"${id}","pinned":false}`);
    if (unpin["ok"] !== true) {
      throw new Error(`unpin failed: ${unpin["error"]}`);
    }
    const unknown = dispatchJSON(s, "setCategoryPinned", `{"id":"missing","pinned":true}`);
    if (unknown["ok"] === true) {
      throw new Error("unknown category id must fail through dispatch");
    }
  });

  /* -------- v1.6.0 (DECISIONS.md §44): shared credentials through dispatch -------- */

  it("TestSharedFlagThroughDispatch", () => {
    const s = newTestService();

    // Create with shared: true — the flag must reach the store and the
    // redacted state alike.
    const res = dispatchJSON(
      s,
      "createItem",
      `{"input":{"name":"GitHub token","value":"ghp_x","isSecret":true,"shared":true}}`,
    );
    const id = typeof res["id"] === "string" ? res["id"] : "";
    if (res["ok"] !== true || id === "") {
      throw new Error(`createItem failed: ${res["error"]}`);
    }
    if (!stateJSON(s).includes(`"shared":true`)) {
      throw new Error("shared=true must be visible in the redacted state (v1.6.0 §44)");
    }

    // Patch it off via updateItem.
    const off = dispatchJSON(s, "updateItem", `{"id":"${id}","patch":{"shared":false}}`);
    if (off["ok"] !== true) {
      throw new Error(`updateItem failed: ${off["error"]}`);
    }
    if (stateJSON(s).includes(`"shared":true`)) {
      throw new Error("shared=false patch must reach the store");
    }

    // And back on.
    const on = dispatchJSON(s, "updateItem", `{"id":"${id}","patch":{"shared":true}}`);
    if (on["ok"] !== true) {
      throw new Error(`updateItem failed: ${on["error"]}`);
    }
    if (!stateJSON(s).includes(`"shared":true`)) {
      throw new Error("shared=true patch must reach the store");
    }

    // createItemInGroup accepts the flag too (the group quick-add form).
    const gid = mustCreateGroup(s, "Repo A");
    const inGroup = dispatchJSON(
      s,
      "createItemInGroup",
      `{"groupId":"${gid}","input":{"name":"NPM token","value":"npm_x","isSecret":true,"shared":true}}`,
    );
    if (inGroup["ok"] !== true) {
      throw new Error(`createItemInGroup failed: ${inGroup["error"]}`);
    }
    const st = s.GetState();
    let sharedCount = 0;
    for (const it of st.data.items) {
      if (it.shared) {
        sharedCount++;
      }
    }
    if (sharedCount !== 2) {
      throw new Error(`shared items in state = ${sharedCount}, want 2`);
    }
  });

  it("TestResetAllDataThroughDispatch", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "GitHub token", "ghp_x", true);
    void mustCreateGroup(s, "Hibana", id);

    // Custom, non-default settings.
    const set = dispatchJSON(
      s,
      "updateSettings",
      `{"patch":{"shortcut":"Ctrl+Alt+K","startWithWindows":false}}`,
    );
    if (set["ok"] !== true) {
      throw new Error(`updateSettings failed: ${set["error"]}`);
    }

    // The shell seams record what the hooks are asked to do.
    const combos: string[] = [];
    const autostarts: boolean[] = [];
    s.registerShortcut = (combo) => {
      combos.push(combo);
      return null;
    };
    s.syncAutostart = (enabled) => {
      autostarts.push(enabled);
      return null;
    };

    // keepSettings: true — the data goes, the preferences stay, no churn.
    const keep = dispatchJSON(s, "resetAllData", `{"keepSettings":true}`);
    if (keep["ok"] !== true) {
      throw new Error(`resetAllData failed: ${keep["error"]}`);
    }
    let st = s.GetState();
    if (st.data.items.length !== 0 || st.data.groups.length !== 0) {
      throw new Error("the reset state must be empty of items and groups");
    }
    if (st.backups.length !== 0) {
      throw new Error("the backups list must be empty after a reset");
    }
    if (st.data.settings.shortcut !== "Ctrl+Alt+K" || st.data.settings.startWithWindows) {
      throw new Error("keepSettings=true must keep the current settings");
    }
    if (autostarts.length !== 0) {
      throw new Error("keepSettings=true must not touch the autostart hook");
    }

    // A hand-written call without the flag → full factory reset: the
    // default combo and the default autostart are pushed through the hooks.
    const full = dispatchJSON(s, "resetAllData", `{}`);
    if (full["ok"] !== true) {
      throw new Error(`resetAllData(full) failed: ${full["error"]}`);
    }
    st = s.GetState();
    if (st.data.settings.shortcut !== "Ctrl+Shift+Space") {
      throw new Error(`full reset shortcut = "${st.data.settings.shortcut}", want the default`);
    }
    if (!st.data.settings.startWithWindows) {
      throw new Error("full reset must restore the default Start with Windows (true)");
    }
    if (combos.length === 0 || combos[combos.length - 1] !== "Ctrl+Shift+Space") {
      throw new Error(`the default combo must be re-registered, got ${JSON.stringify(combos)}`);
    }
    if (autostarts.length === 0 || autostarts[autostarts.length - 1] !== true) {
      throw new Error(`the default autostart must be synced, got ${JSON.stringify(autostarts)}`);
    }
    // The redacted state in the response carries the empty vault (the
    // frontend refreshes from res.state).
    if (!stateJSON(s).includes(`"items":[]`)) {
      throw new Error("the state snapshot must show the empty vault");
    }
  });

  /* -------- v1.8.0: intelligent shared-credential detection (§48) -------- */

  // The scan action: clusters with ids/names/group names and the §5.2 masked
  // hint — but never a value — and no state (nothing changed).
  it("TestDetectSharedDuplicatesThroughDispatch", () => {
    const s = newTestService();
    const a = mustCreateItem(s, "GitHub token", "ghp_shared_secret_1234", true);
    const b = mustCreateItem(s, "GH_PAT", "ghp_shared_secret_1234", true);
    mustCreateGroup(s, "Repo A", a);
    mustCreateGroup(s, "Repo B", b);

    const res = dispatchJSON(s, "detectSharedDuplicates", `{}`);
    if (res["ok"] !== true) {
      throw new Error(`detectSharedDuplicates failed: ${res["error"]}`);
    }
    if ("state" in res) {
      throw new Error("the scan is read-only: the response must not carry a state snapshot");
    }
    const raw = JSON.stringify(res["clusters"]);
    if (!raw.includes(`"itemId":"${a}"`)) {
      throw new Error(`the oldest copy must be the proposed canonical, got ${raw}`);
    }
    if (!raw.includes(`"valueLast4":"1234"`)) {
      throw new Error("the §5.2 hint must ride along (showLast4 on, value ≥ 12 chars)");
    }
    if (raw.includes("ghp_shared_secret_1234")) {
      throw new Error("the value itself must NEVER cross to the webview");
    }
    if (!raw.includes(`"copies":2`) || !raw.includes("Repo A")) {
      throw new Error(`the cluster must report its size and group names, got ${raw}`);
    }
  });

  // v1.11.1 (§52): the scan compares TRIMMED values (the user's report — the
  // same token across all groups, but the copies arrived clipboard-padded),
  // and the §5.2 hint is computed on the TRIMMED value: the credential as
  // the tolerant parser would have stored it, so a padded survivor's card
  // shows the token's tail, never its padding.
  it("TestDetectSharedDuplicatesTrimmedComparisonThroughDispatch", () => {
    const s = newTestService();
    /* The oldest copy (→ canonical) carries padding; strict clock advance
       so the canonical is deterministic, every run (the v1.9.0 lesson). */
    let now = new Date();
    s.store.SetClock(() => now);
    const a = mustCreateItem(s, "GitHub token", "  ghp_trimmed_hint_1234  ", true);
    now = new Date(now.getTime() + 1000); // Go: now.Add(time.Second)
    const b = mustCreateItem(s, "GH_PAT", "ghp_trimmed_hint_1234", true);
    now = new Date(now.getTime() + 1000);
    mustCreateGroup(s, "Repo A", a);
    mustCreateGroup(s, "Repo B", b);

    const res = dispatchJSON(s, "detectSharedDuplicates", `{}`);
    if (res["ok"] !== true) {
      throw new Error(`detectSharedDuplicates failed: ${res["error"]}`);
    }
    const raw = JSON.stringify(res["clusters"]);
    if (!raw.includes(`"copies":2`)) {
      throw new Error(`a padded copy and a clean copy must form ONE cluster (the user's report), got ${raw}`);
    }
    if (!raw.includes(`"valueLast4":"1234"`)) {
      throw new Error(`the hint must come from the TRIMMED value (…1234, not the padding), got ${raw}`);
    }
    if (raw.includes("ghp_trimmed_hint_1234")) {
      throw new Error("the value itself must never cross to the webview");
    }
  });

  // The merge action: one shared canonical, groups re-pointed, redacted state
  // in the response; a stale merge is refused loudly.
  it("TestMergeSharedDuplicatesThroughDispatch", () => {
    const s = newTestService();
    /* The merge picks the OLDEST copy, but three back-to-back creates can
       share one NowISO millisecond and fall to the random uuid tie-break —
       the test was flaky by clock luck. Advance a fake clock between the
       creates so `a` is strictly the oldest, every run. */
    let now = new Date();
    s.store.SetClock(() => now);
    const a = mustCreateItem(s, "GitHub token", "ghp_shared_secret_1234", true, "masked");
    now = new Date(now.getTime() + 1000);
    const b = mustCreateItem(s, "GH_PAT", "ghp_shared_secret_1234", true, "masked");
    now = new Date(now.getTime() + 1000);
    const c = mustCreateItem(s, "repo C token", "ghp_shared_secret_1234", true, "masked");
    now = new Date(now.getTime() + 1000);
    mustCreateGroup(s, "Repo A", a);
    mustCreateGroup(s, "Repo B", b);
    mustCreateGroup(s, "Repo C", c);

    const res = dispatchJSON(s, "mergeSharedDuplicates", `{"itemIds":["${a}","${b}","${c}"]}`);
    if (res["ok"] !== true) {
      throw new Error(`mergeSharedDuplicates failed: ${res["error"]}`);
    }
    if (res["id"] !== a) {
      throw new Error(`the canonical id must come back, got ${res["id"]}`);
    }
    const st = s.GetState();
    let canonical: { shared?: boolean } | undefined;
    let live = 0;
    for (const it of st.data.items) {
      if (it.deletedAt === null && it.value === "" && it.id === a) {
        canonical = it;
      }
      if (it.deletedAt === null) {
        live++;
      }
    }
    if (canonical === undefined || canonical.shared !== true) {
      throw new Error("the canonical must survive as a shared item in the redacted state");
    }
    if (live !== 1) {
      throw new Error(`live items after the merge = ${live}, want exactly the canonical`);
    }
    for (const g of st.data.groups) {
      if (g.itemIds.length !== 1 || g.itemIds[0] !== a) {
        throw new Error(`group ${g.name} must reference the canonical only, got ${JSON.stringify(g.itemIds)}`);
      }
    }
    // The response state is redacted: values never cross even on the merge
    // path.
    if (stateJSON(s).includes("ghp_shared_secret_1234")) {
      throw new Error("values must never appear in the state snapshot");
    }

    // A stale merge is refused with the actionable error: a fresh duplicate
    // pair whose values diverged between the scan and the apply.
    const d = mustCreateItem(s, "NPM token", "npm_shared_secret", true, "masked");
    const e = mustCreateItem(s, "NPM_PAT", "npm_shared_secret", true, "masked");
    mustCreateGroup(s, "Repo D", d);
    mustCreateGroup(s, "Repo E", e);
    const rotate = s.store.UpdateItem(e, { value: "rotated" }); // Go: strpService
    if (!rotate.ok) {
      throw new Error(`rotate: ${rotate.error}`);
    }
    const bad = dispatchJSON(s, "mergeSharedDuplicates", `{"itemIds":["${d}","${e}"]}`);
    if (bad["ok"] !== false || !(bad["error"] as string).includes("scan again")) {
      throw new Error(`a stale merge must fail with the scan-again error, got ${JSON.stringify(bad)}`);
    }
  });
});

/* ── §126 W4 (v0.28.0) — the backups round's dispatch tests (the desktop
   twin's backupnow_test.go, mirrored): the "backupNow" action creates a
   `manual` kind backup, returns the FRESH list beside the state, refuses
   on a read-only store, and never touches the vault's data. ─────────── */

describe("§126 W4 backupNow dispatch", () => {
  it("TestBackupNowDispatch", () => {
    const s = newTestService();
    mustCreateItem(s, "A", "v1", true); // today's daily backup

    const res = dispatchJSON(s, "backupNow", "");
    if (res["ok"] !== true) {
      throw new Error(`backupNow failed: ${res["error"]}`);
    }
    // The response carries the FRESH backups list (daily + the new manual).
    const rawList = res["backups"];
    if (!Array.isArray(rawList)) {
      throw new Error(`backups must be a plain list: ${typeof rawList}`);
    }
    if (rawList.length !== 2) {
      throw new Error(`backups after backupNow = ${rawList.length}, want 2 (daily + manual)`);
    }
    let hasManual = false;
    for (const b of rawList as Array<{ name: string; takenAt: string }>) {
      if (/-manual\.json$/.test(b.name)) {
        hasManual = true;
        if (b.takenAt === "") {
          throw new Error(`the manual backup ${b.name} must list its timestamp`);
        }
      }
    }
    if (!hasManual) {
      throw new Error(`no -manual backup in the returned list: ${JSON.stringify(rawList)}`);
    }
    // The embedded state carries the SAME fresh list (the UI re-renders
    // from done()'s state embed).
    const state = res["state"] as Record<string, unknown>;
    const stateBackups = state["backups"];
    if (!Array.isArray(stateBackups) || stateBackups.length !== 2) {
      throw new Error(`state.backups = ${JSON.stringify(state["backups"])}, want 2 entries`);
    }
    // The response's keys: ok + backups + state (the done() shape).
    if (!("ok" in res) || !("backups" in res) || !("state" in res)) {
      throw new Error(`response keys = ${Object.keys(res)}, want ok/backups/state`);
    }
    // Doing it again in the same second: the collision bump, list grows.
    const res2 = dispatchJSON(s, "backupNow", "");
    const rawList2 = res2["backups"];
    if (!Array.isArray(rawList2) || rawList2.length !== 3) {
      throw new Error(`backups after a second same-second backupNow = ${JSON.stringify(rawList2)}, want 3`);
    }
  });

  it("TestBackupNowLeavesVaultDataUnchanged", () => {
    const s = newTestService();
    mustCreateItem(s, "A", "v1", true);
    const res = dispatchJSON(s, "backupNow", "");
    if (res["ok"] !== true) {
      throw new Error(`backupNow failed: ${res["error"]}`);
    }
    // The vault itself is untouched: same items, same settings, same ids.
    const state = res["state"] as Record<string, unknown>;
    const data = state["data"] as Record<string, unknown>;
    const items = data["items"];
    if (!Array.isArray(items) || items.length !== 1) {
      throw new Error(`items = ${JSON.stringify(items)}, want 1 (backupNow changes no vault data)`);
    }
    const st = s.store.State();
    if (st.data.items.length !== 1 || st.data.items[0]!.name !== "A") {
      throw new Error("the vault's items must be exactly what they were");
    }
  });

  it("TestBackupNowRefusesReadOnly", () => {
    const s = newTestService();
    mustCreateItem(s, "A", "v1", true);
    s.store.readOnly = true; // the Go test's fixture reach, mirrored
    const res = dispatchJSON(s, "backupNow", "");
    if (res["ok"] !== false) {
      throw new Error("backupNow on a read-only store must refuse");
    }
    if (typeof res["error"] !== "string" || res["error"] === "") {
      throw new Error("the refusal must carry the core's verbatim sentence");
    }
  });
});
