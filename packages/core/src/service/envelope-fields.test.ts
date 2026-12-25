/**
 * CLAVIS — the v1.17.0 envelope tests (desktop DECISIONS §59, Phase 2.5 —
 * the mobile port, §116). One-to-one mirror of the desktop's
 * `internal/service/envelope_fields_test.go` at tag v1.17.0: custom field
 * values are secret-class (state carries names + fieldsCount only, never
 * values), and the one owner-chosen exception — visibility-full items carry
 * their value in state. Failure messages carry labels only — never values.
 */
import { afterEach, describe, expect, it } from "vitest";
import { New } from "../store/store";
import type { Store } from "../store/store";
import type { CustomField } from "../store/model";
import { cleanupFixtures, nodePersistPort, tempDir, writeDataFile } from "../store/test-utils";
import { Service } from "./service";

afterEach(cleanupFixtures);

/* newTestService (service_test.go:22): a Service over a fresh store. */
function newTestService(): Service {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  return new Service(opened.store);
}

function dispatchJSON(s: Service, action: string, payload: string): Record<string, unknown> {
  const res = s.Dispatch(action, payload);
  if (res === null || res === undefined) {
    throw new Error(`dispatch "${action}" returned nil`);
  }
  return res;
}

/* mustCreateItemWithFields (envelope_fields_test.go:24). */
function mustCreateItemWithFields(
  s: Service,
  name: string,
  value: string,
  isSecret: boolean,
  fieldsJSON: string,
  visibility: string,
): string {
  const payload = `{"input":{"name":${JSON.stringify(name)},"value":${JSON.stringify(value)},"isSecret":${isSecret},"fields":${fieldsJSON},"visibility":${JSON.stringify(visibility)}}}`;
  const res = dispatchJSON(s, "createItem", payload);
  const id = typeof res["id"] === "string" ? res["id"] : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createItem "${name}" failed: ${res["error"]}`);
  }
  return id;
}

/* stateJSON (service_test.go:312): the marshaled GetState envelope. */
function stateJSON(s: Service): string {
  return JSON.stringify(s.GetState());
}

/** clipState keeps failure output small (and value-free by construction). */
function clipState(blob: string): string {
  return blob.length > 400 ? blob.slice(0, 400) + "…" : blob;
}

describe("envelope fields (§59)", () => {
  it("TestFieldsNeverCrossInState", () => {
    const s = newTestService();
    mustCreateItemWithFields(s, "Postal code", "4656757", false, `[{"name":"City","value":"Tehran"},{"name":"PIN","value":"1234"}]`, "");

    const blob = stateJSON(s);
    expect(blob).not.toContain("Tehran");
    expect(blob).not.toContain("1234");
    // The name-only view + the count companion.
    expect(blob).toContain(`"fields":[{"name":"City"},{"name":"PIN"}]`);
    expect(blob).toContain(`"fieldsCount":2`);

    const env = s.GetState();
    const it = env.data.items[0]!;
    expect(it.fields?.length).toBe(2);
    expect(it.fields?.[0]?.name).toBe("City");
    expect(it.fields?.[1]?.name).toBe("PIN");
    expect(it.fieldsCount).toBe(2);
  });

  it("TestVisibilityEnvelopeLevels", () => {
    const s = newTestService();
    /* §139 A4: the redaction path is now the SPELLED level — the masked
     * fixture writes "masked"; the absent key reads FULL (its own pin
     * below). partial keeps the hint; full keeps the open value. */
    const masked = mustCreateItemWithFields(s, "Masked", "ghp_maskedsecret00", true, `[]`, "masked");
    const partial = mustCreateItemWithFields(s, "Partial", "ghp_partialhint99", true, `[]`, "partial");
    const full = mustCreateItemWithFields(s, "Full", "ghp_fullvisible77", true, `[]`, "full");

    const env = s.GetState();
    for (const it of env.data.items) {
      switch (it.id) {
        case masked:
          expect(it.value).toBe("");
          expect(it.valueLast4).toBe("et00");
          break;
        case partial:
          expect(it.value).toBe("");
          expect(it.valueLast4).toBe("nt99");
          break;
        case full:
          expect(it.value).toBe("ghp_fullvisible77");
          expect(it.valueLast4 ?? "").toBe("");
          break;
      }
    }

    // showLast4 off → no hints anywhere; full keeps its value (the exception
    // is not gated by the master gate — the gate governs HINTS only).
    const res = dispatchJSON(s, "updateSettings", `{"patch":{"showLast4":false}}`);
    if (res["ok"] !== true) {
      throw new Error(`updateSettings failed: ${res["error"]}`);
    }
    const env2 = s.GetState();
    for (const it of env2.data.items) {
      expect(it.valueLast4 ?? "").toBe("");
      if (it.id === full && it.value === "") {
        throw new Error("full-visibility value must survive showLast4=false");
      }
      if (it.id === masked && it.value !== "") {
        throw new Error("the spelled masked level must keep the value redacted under showLast4=false");
      }
    }
  });

  /* §139 A4 — the FLIP itself: absent visibility reads FULL on the phone
   * ("by default nothing is secret, so show all of it, only redact it when
   * user turned on a toggle"); the spelled "masked" level is the way back.
   * The vault bytes keep today's shapes (no migration); the SERVICE read
   * is the only flip site. */
  it("TestVisibilityAbsentReadsFullA4", () => {
    const s = newTestService();
    const absent = mustCreateItemWithFields(s, "Absent default", "ghp_absentdefault55", true, `[]`, "");
    const spelled = mustCreateItemWithFields(s, "Spelled masked", "ghp_spelledmasked66", true, `[]`, "masked");

    const env = s.GetState();
    for (const it of env.data.items) {
      switch (it.id) {
        case absent:
          // THE FLIP: the absent key reads FULL — the value crosses.
          expect(it.visibility ?? "").toBe("");
          expect(it.value).toBe("ghp_absentdefault55");
          expect(it.valueLast4 ?? "").toBe("");
          break;
        case spelled:
          // The spelled level keeps today's redacted read + the hint.
          expect(it.visibility).toBe("masked");
          expect(it.value).toBe("");
          expect(it.valueLast4).toBe("ed66");
          break;
      }
    }

    // The store's BYTES are unchanged by the flip: the absent item's
    // visibility key stays absent (no migration, no rewrite).
    const st = (s as unknown as { store: Store }).store.State();
    const storedAbsent = st.data.items.find((i) => i.id === absent)!;
    expect(storedAbsent.visibility).toBeUndefined();
    const storedSpelled = st.data.items.find((i) => i.id === spelled)!;
    expect(storedSpelled.visibility).toBe("masked");
  });

  it("TestEnvelopeInvariantAllResponses", () => {
    const s = newTestService();
    /* §139 A4: "A" is the redaction fixture — spelled "masked"; the
     * absent-key-flip read (full) is pinned in its own test. */
    mustCreateItemWithFields(s, "A", "value-a-long-enough", true, `[{"name":"Keep","value":"field-secret-a"}]`, "masked");
    mustCreateItemWithFields(s, "B", "value-b-long-enough", true, `[]`, "full");
    mustCreateItemWithFields(s, "C", "value-c-long-enough", true, `[]`, "partial");
    const idA = (s as unknown as { store: Store }).store.State().data.items[0]!.id;
    const res = dispatchJSON(s, "updateItem", `{"id":"${idA}","patch":{"name":"A2"}}`);
    const blob = JSON.stringify(res);
    const state = res["state"] as { data: { items: Array<{ value: string; visibility?: string; fields?: Array<{ value?: string }> }> } };
    if (!state || state.data.items.length !== 3) {
      throw new Error(`expected 3 items in the response state, got ${state?.data.items.length}`);
    }
    for (const it of state.data.items) {
      /* §139 A4: the open read is full|absent; the redacted read is the
       * spelled masked/partial. Everything else is an invariant break. */
      if (it.value !== "" && it.visibility !== "full" && it.visibility !== undefined) {
        throw new Error("envelope invariant broken: a redacted item carries a value");
      }
      for (const f of it.fields ?? []) {
        if (f.value !== undefined && f.value !== "") {
          throw new Error("envelope invariant broken: a field value crossed in state");
        }
      }
    }
    if (blob.includes("field-secret-a")) {
      throw new Error("a field value leaked inside a dispatch response");
    }
    void clipState;
  });

  it("TestGetValueReturnsValueAndFields", () => {
    const s = newTestService();
    const id = mustCreateItemWithFields(s, "Postal code", "4656757", false, `[{"name":"City","value":"Tehran"}]`, "partial");

    const res = dispatchJSON(s, "getValue", `{"id":"${id}"}`);
    if (res["ok"] !== true) {
      throw new Error(`getValue failed: ${res["error"]}`);
    }
    expect(res["value"]).toBe("4656757");
    const fields = res["fields"] as CustomField[] | undefined;
    expect(fields?.length).toBe(1);
    expect(fields?.[0]?.name).toBe("City");
    expect(fields?.[0]?.value).toBe("Tehran");
  });

  it("TestDispatchPatchFieldsAndVisibility", () => {
    const s = newTestService();
    const id = mustCreateItemWithFields(s, "Item", "v", false, `[{"name":"A","value":"1"}]`, "partial");

    // Absent keys keep both.
    const keep = dispatchJSON(s, "updateItem", `{"id":"${id}","patch":{"name":"Item 2"}}`);
    if (keep["ok"] !== true) {
      throw new Error(`updateItem failed: ${keep["error"]}`);
    }
    const store = (s as unknown as { store: Store }).store;
    let st = store.State();
    if (st.data.items[0]?.fields?.length !== 1 || st.data.items[0]?.visibility !== "partial") {
      throw new Error("absent patch keys must keep fields/visibility");
    }

    // Replace the fields; clear the visibility.
    const replace = dispatchJSON(
      s,
      "updateItem",
      `{"id":"${id}","patch":{"fields":[{"name":"B","value":"2"}],"visibility":""}}`,
    );
    if (replace["ok"] !== true) {
      throw new Error(`updateItem replace failed: ${replace["error"]}`);
    }
    st = store.State();
    if (st.data.items[0]?.fields?.length !== 1 || st.data.items[0]?.fields[0]?.name !== "B") {
      throw new Error("fields replace through the dispatcher failed");
    }
    if (st.data.items[0]?.visibility !== undefined) {
      throw new Error("visibility clear through the dispatcher failed");
    }

    // [] clears the fields.
    const clear = dispatchJSON(s, "updateItem", `{"id":"${id}","patch":{"fields":[]}}`);
    if (clear["ok"] !== true) {
      throw new Error(`updateItem clear failed: ${clear["error"]}`);
    }
    st = store.State();
    if (st.data.items[0]?.fields !== undefined) {
      throw new Error("fields clear through the dispatcher failed");
    }
  });

  it("TestIconCrossesInState", () => {
    // §88/§59: the icon from a phone-written vault is carried into the state
    // envelope unredacted (the desktop stops stripping the phone's icons;
    // this side already carried them — the test pins the parity).
    const dir = tempDir();
    const phoneVault = `{"schemaVersion":1,"appVersion":"0.13.0","encryption":{"enabled":false},"settings":{"shortcut":"Ctrl+Shift+Space","startWithWindows":true,"solidMode":false,"glassIntensity":100,"showLast4":true,"managerBounds":null},"categories":[],"items":[{"id":"pi","name":"Phone item","icon":"🔐","key":"","value":"v","note":"","categoryId":null,"tags":[],"isSecret":false,"pinned":false,"useCount":0,"lastUsedAt":null,"createdAt":"2026-12-01T10:00:00.000Z","updatedAt":"2026-12-01T10:00:00.000Z","deletedAt":null}],"groups":[{"id":"pg","name":"Phone group","icon":"🗂️","categoryId":null,"tags":[],"itemIds":[],"pinned":false,"useCount":0,"lastUsedAt":null,"createdAt":"2026-12-01T10:00:00.000Z","updatedAt":"2026-12-01T10:00:00.000Z","deletedAt":null}]}`;
    writeDataFile(dir, phoneVault);
    const opened = New(dir, "0.14.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s = new Service(opened.store);
    const env = s.GetState();
    expect(env.data.items[0]?.icon).toBe("🔐");
    expect(env.data.groups[0]?.icon).toBe("🗂️");
    const blob = stateJSON(s);
    expect(blob).toContain("🔐");
    expect(blob).toContain("🗂️");
  });
});
