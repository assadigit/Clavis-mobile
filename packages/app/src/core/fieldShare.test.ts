/**
 * The per-field copy + share seats (the owner's 2027-01-02 ask + report):
 *
 * - THE REGRESSION PIN the report asked for ("hit copy … instead of just
 *   copy'ing that specific row of custom field, all of the items under
 *   custom field gets copied"): an item with FOUR custom fields, the REAL
 *   store + service + a recording clipboard seam — the exact walk
 *   EntryDetail.copyField performs (getValue → fieldCopyText(i) → copyText)
 *   lands row i's value and NOTHING else, for every i; the primary Copy
 *   lands the item's own value and never a field.
 * - fieldCopyText / fieldShareBody — the node-pure shapes (core/fieldShare).
 * - The wiring scans: the share seat beside every copy seat on the detail
 *   card; the copy path addressed through the one extractor.
 * - The strings, en + fa.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, it } from "vitest";
import { New, Service } from "@clavis/core";
import { cleanupFixtures, nodePersistPort, tempDir } from "../../../core/src/store/test-utils";
import { appStringsFor } from "../strings";
import { fieldCopyText, fieldShareBody } from "./fieldShare";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

interface ClipboardCall {
  text: string;
  secret: boolean;
}

/** The real store + service over a recording seam (copytext.test.ts's twin). */
function recordingService(): { s: Service; calls: ClipboardCall[] } {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  const calls: ClipboardCall[] = [];
  const s = new Service(opened.store, {
    clipboard: {
      write(payload) {
        calls.push({ text: payload.text, secret: payload.sensitive === true });
        return true;
      },
      clear() {
        /* the copy flows never clear */
      },
    },
  });
  return { s, calls };
}

function d(s: Service, action: string, payload: unknown): Record<string, unknown> {
  return s.Dispatch(action, JSON.stringify(payload)) as Record<string, unknown>;
}

/** EntryDetail.copyField's exact walk, minus the toast: ONE row's copy. */
function copyFieldLikeDetail(s: Service, id: string, i: number, secret: boolean): void {
  const got = d(s, "getValue", { id });
  const text = fieldCopyText(got["fields"], i);
  const r = d(s, "copyText", { text: text ?? "", secret });
  if (r["ok"] !== true || r["copied"] !== true) {
    throw new Error(`copyText(row ${i}) failed: ${JSON.stringify(r)}`);
  }
}

const FOUR = [
  { name: "City", value: "Tehran" },
  { name: "Postal code", value: "4656757" },
  { name: "Expiry", value: "FAKE-2030-01" },
  { name: "Account", value: "FAKE-IR123" },
];

describe("the owner's 2027-01-02 report — one field's copy lands ONE field", () => {
  afterEach(cleanupFixtures);

  it("four fields: pressing copy on row i writes exactly row i's value — never its siblings, never a join", () => {
    const { s, calls } = recordingService();
    const created = d(s, "createItem", { input: { name: "FAKE Bank", value: "FAKE-pw", isSecret: true, fields: FOUR } });
    const id = created["id"] as string;
    if (typeof id !== "string") {
      throw new Error(`createItem: ${JSON.stringify(created)}`);
    }

    for (let i = 0; i < FOUR.length; i++) {
      calls.length = 0;
      copyFieldLikeDetail(s, id, i, true);
      const want = FOUR[i]!.value;
      if (calls.length !== 1) {
        throw new Error(`row ${i}: the seam saw ${calls.length} writes (want exactly one)`);
      }
      if (calls[0]!.text !== want) {
        throw new Error(`row ${i}: the seam saw ${JSON.stringify(calls[0]!.text)}, want ${JSON.stringify(want)}`);
      }
      // the secret verdict rides the ITEM (the desktop's rule).
      if (!calls[0]!.secret) {
        throw new Error(`row ${i}: a secret item's field copy lost the sensitive verdict`);
      }
    }
  });

  it("the primary Copy on the same item lands the item's OWN value — no field rides it", () => {
    const { s, calls } = recordingService();
    const created = d(s, "createItem", { input: { name: "FAKE Bank", value: "FAKE-pw", isSecret: false, fields: FOUR } });
    const id = created["id"] as string;
    calls.length = 0;
    if (d(s, "copy", { kind: "item", id })["ok"] !== true) {
      throw new Error("the entry copy failed");
    }
    if (calls.length !== 1 || calls[0]!.text !== "FAKE-pw") {
      throw new Error(`the primary copy landed ${JSON.stringify(calls)}`);
    }
    for (const f of FOUR) {
      if (calls[0]!.text.includes(f.value)) {
        throw new Error(`the primary copy carried the field "${f.name}"`);
      }
    }
  });

  it("an unwritten row refuses in the core's own voice and writes nothing", () => {
    const { s, calls } = recordingService();
    const created = d(s, "createItem", {
      input: { name: "FAKE Bank", value: "FAKE-pw", isSecret: false, fields: [...FOUR, { name: "Empty", value: "" }] },
    });
    const id = created["id"] as string;
    const got = d(s, "getValue", { id });
    const text = fieldCopyText(got["fields"], 4);
    if (text !== "") {
      throw new Error(`the unwritten row read ${JSON.stringify(text)}, want ""`);
    }
    const r = d(s, "copyText", { text: text ?? "", secret: false });
    if (r["ok"] !== false || r["error"] !== "There is nothing to copy.") {
      throw new Error(`the refusal voice = ${JSON.stringify(r)}`);
    }
    if (calls.length !== 0) {
      throw new Error(`an unwritten row wrote the seam: ${JSON.stringify(calls)}`);
    }
  });
});

describe("fieldCopyText — the one extractor (node-pure)", () => {
  it("addresses row i by index and answers exactly its value", () => {
    for (let i = 0; i < FOUR.length; i++) {
      if (fieldCopyText(FOUR, i) !== FOUR[i]!.value) {
        throw new Error(`row ${i} answered ${JSON.stringify(fieldCopyText(FOUR, i))}`);
      }
    }
  });

  it("a missing row, a non-array payload, a bad index or a non-string value answers null", () => {
    if (fieldCopyText(FOUR, 4) !== null) throw new Error("a missing row must answer null");
    if (fieldCopyText(FOUR, -1) !== null) throw new Error("a negative index must answer null");
    if (fieldCopyText(FOUR, 1.5) !== null) throw new Error("a fractional index must answer null");
    if (fieldCopyText(undefined, 0) !== null) throw new Error("no payload must answer null");
    if (fieldCopyText("City: Tehran", 0) !== null) throw new Error("a non-array payload must answer null");
    if (fieldCopyText([{ name: "N", value: 42 }], 0) !== null) throw new Error("a non-string value must answer null");
    if (fieldCopyText([{ name: "N" }], 0) !== null) throw new Error("a valueless row must answer null");
  });

  it("never joins: a two-field payload answers a single value, not 'a' + 'b' in any shape", () => {
    const two = [{ name: "A", value: "alpha" }, { name: "B", value: "beta" }];
    const answers = [fieldCopyText(two, 0), fieldCopyText(two, 1)];
    if (answers[0] !== "alpha" || answers[1] !== "beta") {
      throw new Error(`the extractor answered ${JSON.stringify(answers)}`);
    }
  });
});

describe("fieldShareBody — one field's share text", () => {
  it("a named row shares `Name: value` (the item share body's readable voice)", () => {
    if (fieldShareBody("Postal code", "4656757") !== "Postal code: 4656757") {
      throw new Error(fieldShareBody("Postal code", "4656757"));
    }
  });

  it("a nameless row shares the bare value; the name is trimmed, the value never is", () => {
    if (fieldShareBody("", "4656757") !== "4656757") throw new Error("a nameless row must share the bare value");
    if (fieldShareBody("   ", "x") !== "x") throw new Error("a blank name must share the bare value");
    if (fieldShareBody("  City ", "  Tehran  ") !== "City:   Tehran  ") throw new Error("the value's bytes must ride verbatim");
  });
});

describe("the wiring — the share seat beside every copy seat", () => {
  it("the detail card: every field row carries the copy AND the share button, the same empty-row honesty", () => {
    const detail = src("../ui/EntryDetail.tsx");
    if (!detail.includes("<CompactShareButton")) throw new Error("the share seat is not mounted");
    if (!detail.includes("t.editorFields.shareFieldValueAria(name || `#${i + 1}`)")) throw new Error("the share seat's a11y label");
    if (!detail.includes("onPress={() => void shareField(i)}")) throw new Error("the share seat's press");
    // the seat sits INSIDE the row, right after the copy seat.
    const row = detail.slice(detail.indexOf("<CompactCopyButton"), detail.indexOf("</View>", detail.indexOf("<CompactCopyButton")));
    if (!row.includes("<CompactShareButton")) throw new Error("the share seat must sit inside the field row, after the copy seat");
    // the share rides Android's own sheet with the one-field body.
    if (!detail.includes("message: fieldShareBody(row.fieldNames[i] ?? \"\", value)")) throw new Error("the share body");
    if (!detail.includes("title: t.detail.shareSheetTitleField")) throw new Error("the share sheet title");
    if (!detail.includes("showToast(t.detail.shareFieldEmpty)")) throw new Error("the unwritten row's refusal");
  });

  it("the copy path is addressed through the one extractor, on both branches", () => {
    const detail = src("../ui/EntryDetail.tsx");
    if (!detail.includes("return fieldCopyText(revealedFields, i);")) throw new Error("the revealed branch");
    if (!detail.includes('dispatch("getValue", { id: row.id })')) throw new Error("the no-display fetch");
    if (!detail.includes("return fieldCopyText(r[\"fields\"], i);")) throw new Error("the fetched branch");
    if (!detail.includes('runCopyText(dispatch, text ?? "", row.isSecret)')) throw new Error("the verb + the item's verdict");
    // the OLD inline reads are gone — one extractor, no second shape.
    if (detail.includes("revealedFields?.[i]?.value ?? null")) throw new Error("the old revealed read survives");
    if (detail.includes("(r[\"fields\"] as Array<{ name?: unknown; value?: unknown }>)[i]")) throw new Error("the old fetched read survives");
  });

  it("the CompactShareButton: the twin's square, the share glyph, no beat", () => {
    const btn = src("../ui/CompactShareButton.tsx");
    for (const needle of ["IcShare2", "accessibilityLabel={ariaLabel}", "disabled={disabled}", "min-h-touch min-w-touch", "opacity-40"]) {
      if (!btn.includes(needle)) throw new Error(`the share button lacks ${needle}`);
    }
    if (btn.includes("IcCheck") || btn.includes("setCopied")) throw new Error("the share seat carries no ✓ beat — the sheet is the feedback");
  });

  it("the strings, en + fa", () => {
    const en = appStringsFor("en");
    if (en.editorFields.shareFieldValueAria("City") !== "Share City value") throw new Error("en aria");
    if (en.detail.shareSheetTitleField !== "Share custom field") throw new Error("en title");
    if (en.detail.shareFieldEmpty !== "There is nothing to share.") throw new Error("en empty");
    const fa = appStringsFor("fa");
    if (fa.editorFields.shareFieldValueAria("City") !== "اشتراک‌گذاری مقدار City") throw new Error("fa aria");
    if (fa.detail.shareSheetTitleField !== "اشتراک‌گذاری فیلد سفارشی") throw new Error("fa title");
    if (fa.detail.shareFieldEmpty !== "چیزی برای اشتراک‌گذاری نیست.") throw new Error("fa empty");
  });
});
