/**
 * The per-field copy + share seats (the owner's 2027-01-02 ask — "when user
 * copies a custom field, we need a share button right next to it, so they
 * can copy and share, without needing to click on share button (the primary
 * one) on top"; and the report that rode it — "hit copy … instead of just
 * copy'ing that specific row of custom field, all of the items under custom
 * field gets copied").
 *
 * Node-pure under the D36 discipline (copyTextRun's own reason): EntryDetail
 * imports React Native, which the suite cannot load, so the two shapes the
 * seats depend on live HERE and are pinned beside the real core below.
 */

/**
 * ONE field's copy text — exactly row `i`'s value, never its siblings. The
 * row is addressed BY INDEX into the store's own fields array (the same
 * order the card renders from `row.fieldNames`), so a press on row 2 can
 * only ever land row 2's value. A missing row, a non-array payload or a
 * non-string value answers null — the caller's empty refusal then speaks
 * (the core's own "There is nothing to copy." for the copy).
 */
export function fieldCopyText(fields: unknown, i: number): string | null {
  if (!Array.isArray(fields) || !Number.isInteger(i) || i < 0) {
    return null;
  }
  const f = fields[i] as { value?: unknown } | undefined;
  return f !== undefined && typeof f.value === "string" ? f.value : null;
}

/**
 * ONE field's share body — `Name: value`, the item share body's readable
 * voice (EntryDetail's itemShareBody writes `Key: …`); a nameless row that
 * still carries a value (the editor keeps those) shares the bare value.
 * The name is trimmed — the stored bytes of the value never are.
 */
export function fieldShareBody(name: string, value: string): string {
  const n = name.trim();
  return n !== "" ? `${n}: ${value}` : value;
}
