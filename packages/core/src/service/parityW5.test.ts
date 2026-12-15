/**
 * CLAVIS — the W5 parity suite (v0.29.0, §128). The backups-w4 template:
 * every case dispatches over the real Service on a real store (SPEC §10)
 * with the Go test's name and fixtures verbatim, so the mobile's envelope
 * contract is pinned the same way the desktop's is. The W5 surfaces:
 * duplicateItem / splitItemForGroup / removeItemFromGroup (A3),
 * exportEntry (A5, pinned byte-exact in export-entry.test.ts), openUrl
 * (A7), importFilesPreview/Apply (A6), plus the G3 red line — a split
 * never rewrites the shared item's stored value. Read assertions go
 * through the store's State() the way the W4 suite does (the app reads
 * these through the model layer, not through service verbs).
 */
import { afterEach, describe, it } from "vitest";
import { expect } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, tempDir } from "../store/test-utils";
import { Service } from "./service";

/* newTestService (service.test.ts:30) — no clipboard port: the W5 verbs
   are read-only or store-mutating, never clipboard-mutating. */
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

function mustCreateItem(s: Service, name: string, value: string, isSecret: boolean): string {
  const payload = JSON.stringify({ input: { name, value, isSecret } });
  const res = dispatchJSON(s, "createItem", payload);
  const id = typeof res["id"] === "string" ? (res["id"] as string) : "";
  if (id === "") {
    throw new Error(`createItem "${name}" returned no id`);
  }
  return id;
}

function mustCreateGroup(s: Service, name: string, itemId: string): string {
  const payload = JSON.stringify({ input: { name, itemIds: [itemId] } });
  const res = dispatchJSON(s, "createGroup", payload);
  const id = typeof res["id"] === "string" ? (res["id"] as string) : "";
  if (id === "") {
    throw new Error(`createGroup "${name}" returned no id`);
  }
  return id;
}

function valueOf(s: Service, id: string): string {
  const res = dispatchJSON(s, "getValue", JSON.stringify({ id }));
  if (res["ok"] !== true || typeof res["value"] !== "string") {
    throw new Error(`getValue "${id}" failed`);
  }
  return res["value"] as string;
}

/** A clavis-markdown item file, the format ParseMarkdown accepts
 *  (markdown.ts:257 — "---" fence, type/name/key/secret header). */
function mdItemFile(fileName: string, name: string, value: string): { name: string; content: string } {
  return {
    name: fileName,
    content: `---\ntype: item\nname: ${name}\nkey:\ncategory:\ntags: []\nsecret: true\n---\n${value}`,
  };
}

/** The live item rows (W4's State() precedent — the app reads these via
 *  the model layer; the parity suite pins the same bytes). */
function liveItems(s: Service): Array<{ id: string; name: string; value: string; deletedAt: string | null }> {
  return s.store
    .State()
    .data.items.map((it) => ({ id: it.id, name: it.name, value: it.value, deletedAt: it.deletedAt }));
}

afterEach(cleanupFixtures);

describe("§128 W5 parity verbs", () => {
  /* ── A3: duplicateItem (store.go:1028 — the copy is born "name (copy)") ── */
  it("TestDuplicateItemDispatch", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "GitHub token", "ghp_fake", true);

    const res = dispatchJSON(s, "duplicateItem", JSON.stringify({ id }));
    if (res["ok"] !== true) {
      throw new Error(`duplicateItem failed: ${res["error"]}`);
    }
    if (typeof res["id"] !== "string" || res["id"] === id) {
      throw new Error("duplicateItem must return a NEW id");
    }
    // The copy's name is the desktop's rule verbatim: "name (copy)".
    const items = liveItems(s);
    const names = items.map((x) => x.name);
    if (!names.includes("GitHub token (copy)")) {
      throw new Error(`the copy must be born "GitHub token (copy)": ${JSON.stringify(names)}`);
    }
    if (names.filter((n) => n === "GitHub token").length !== 1) {
      throw new Error("the original must survive exactly once");
    }
  });

  it("TestDuplicateItemMissingFails", () => {
    const s = newTestService();
    const res = dispatchJSON(s, "duplicateItem", JSON.stringify({ id: "no-such-id" }));
    expect(res["ok"]).toBe(false);
    expect(res["status"]).toBe(400);
  });

  /* ── A3: splitItemForGroup (the separate-copy flow, store.go's
   *  SplitItemForGroup — absent patch keys keep the stored bytes, G3) ── */
  it("TestSplitItemForGroupSeparateCopy", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "AWS key", "sk-original", true);
    const g1 = mustCreateGroup(s, "Team A", id);
    const g2 = mustCreateGroup(s, "Team B", id);

    // Split g2's copy, changing ONLY the value (absent = keep, §88-style).
    const res = dispatchJSON(s, "splitItemForGroup", JSON.stringify({
      id,
      groupId: g2,
      patch: { value: "sk-team-b" },
    }));
    if (res["ok"] !== true) {
      throw new Error(`splitItemForGroup failed: ${res["error"]}`);
    }
    const newId = res["id"];
    if (typeof newId !== "string" || newId === id) {
      throw new Error("splitItemForGroup must return a NEW id");
    }
    // G3 RED LINE: the shared original's stored value is untouched.
    if (valueOf(s, id) !== "sk-original") {
      throw new Error("the split must NOT rewrite the shared item's value");
    }
    // The new copy carries the patch's value.
    if (valueOf(s, newId) !== "sk-team-b") {
      throw new Error("the separate copy must carry the patched value");
    }
    // g1 still holds the original; g2 holds the copy (W4's State() reads).
    const groups = s.store.State().data.groups;
    const g1row = groups.find((g) => g.id === g1);
    const g2row = groups.find((g) => g.id === g2);
    if (!g1row || !g1row.itemIds.includes(id) || g1row.itemIds.includes(newId)) {
      throw new Error("Team A must still hold the original only");
    }
    if (!g2row || !g2row.itemIds.includes(newId) || g2row.itemIds.includes(id)) {
      throw new Error("Team B must hold the separate copy only");
    }
  });

  it("TestSplitItemForGroupUnknownGroupFails", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "AWS key", "sk-original", true);
    const res = dispatchJSON(s, "splitItemForGroup", JSON.stringify({
      id,
      groupId: "no-such-group",
      patch: { value: "x" },
    }));
    expect(res["ok"]).toBe(false);
    expect(res["status"]).toBe(400);
  });

  /* ── A3: removeItemFromGroup (unjoin ONLY — the shared-delete sheet's
   *  "Remove from this group only" row) ── */
  it("TestRemoveItemFromGroupUnjoinOnly", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "Stripe key", "sk-live-fake", true);
    const g1 = mustCreateGroup(s, "Team A", id);
    const g2 = mustCreateGroup(s, "Team B", id);

    const res = dispatchJSON(s, "removeItemFromGroup", JSON.stringify({ groupId: g2, itemId: id }));
    if (res["ok"] !== true) {
      throw new Error(`removeItemFromGroup failed: ${res["error"]}`);
    }
    // The item survives the unjoin (a reference removal, never a delete).
    if (valueOf(s, id) !== "sk-live-fake") {
      throw new Error("removeItemFromGroup must never delete the item");
    }
    const groups = s.store.State().data.groups;
    const g2row = groups.find((g) => g.id === g2);
    const g1row = groups.find((g) => g.id === g1);
    if (!g2row || g2row.itemIds.includes(id)) {
      throw new Error("Team B must no longer reference the item");
    }
    if (!g1row || !g1row.itemIds.includes(id)) {
      throw new Error("Team A must still reference the item");
    }
  });

  it("TestRemoveItemFromGroupMissingFails", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "Stripe key", "sk-live-fake", true);
    const res = dispatchJSON(s, "removeItemFromGroup", JSON.stringify({ groupId: "no-such-group", itemId: id }));
    expect(res["ok"]).toBe(false);
    expect(res["status"]).toBe(400);
  });

  /* ── A7: openUrl (service.go:597 — http/https only, the hook seam) ── */
  it("TestOpenUrlSchemeGate", () => {
    const s = newTestService();
    // No hook wired: the unset seam is a no-op success (the shell's design).
    const ok = dispatchJSON(s, "openUrl", JSON.stringify({ url: "https://example.com" }));
    expect(ok["ok"]).toBe(true);
    // The scheme gate: non-http(s) never reaches the shell.
    const bad = dispatchJSON(s, "openUrl", JSON.stringify({ url: "javascript:alert(1)" }));
    expect(bad["ok"]).toBe(false);
    expect(bad["status"]).toBe(400);
    const bad2 = dispatchJSON(s, "openUrl", JSON.stringify({ url: "ftp://example.com" }));
    expect(bad2["ok"]).toBe(false);
    expect(bad2["status"]).toBe(400);
  });

  it("TestOpenUrlHookSeam", () => {
    const opened: string[] = [];
    const res = New(tempDir(), "test", nodePersistPort());
    if (!res.ok) {
      throw new Error("New failed");
    }
    const svc = new Service(res.store, { openURL: (u) => { opened.push(u); return null; } });
    const ok = svc.Dispatch("openUrl", JSON.stringify({ url: "https://example.com" }));
    if (ok === null || ok["ok"] !== true) {
      throw new Error("openUrl with hook must succeed");
    }
    if (opened.length !== 1 || opened[0] !== "https://example.com") {
      throw new Error(`the hook must see the url exactly once: ${JSON.stringify(opened)}`);
    }
  });

  /* ── A6: importFilesPreview/Apply (import.go:331 — names only, never
   *  values; the conflict dialog's contract) ── */
  it("TestImportFilesPreviewConflicts", () => {
    const s = newTestService();
    mustCreateItem(s, "GitHub token", "ghp_existing", true);
    const files = [
      mdItemFile("a.md", "GitHub token", "ghp_new"),
      mdItemFile("fresh.md", "Fresh key", "v1"),
      { name: "junk.txt", content: "no dotenv lines here at all??=broken" },
    ];
    const res = dispatchJSON(s, "importFilesPreview", JSON.stringify({ files }));
    if (res["ok"] !== true) {
      throw new Error("importFilesPreview must never fail");
    }
    const preview = res["preview"] as Record<string, unknown>;
    // All 3 parse (markdown.ts:446 — a .txt that is not dotenv becomes an
    // item named for the file; nothing is ever skipped at parse); a.md is
    // the one conflict (a live same-name item — reason "name").
    if (preview["parsedCount"] !== 3) {
      throw new Error(`parsedCount = ${preview["parsedCount"]}, want 3`);
    }
    const conflicts = preview["conflicts"];
    if (!Array.isArray(conflicts) || conflicts.length !== 1) {
      throw new Error(`conflicts = ${JSON.stringify(conflicts)}, want the one name conflict`);
    }
    const c = conflicts[0] as Record<string, unknown>;
    if (c["name"] !== "GitHub token" || c["reason"] !== "name") {
      throw new Error(`the conflict must name "GitHub token" by name: ${JSON.stringify(c)}`);
    }
    // G3: the preview carries names only — no value ever rides it.
    const raw = JSON.stringify(preview);
    if (raw.includes("ghp_new") || raw.includes("ghp_existing")) {
      throw new Error("the preview must never carry values (G3)");
    }
  });

  it("TestImportFilesApplyReuseAndKeepBoth", () => {
    const s = newTestService();
    const original = mustCreateItem(s, "GitHub token", "ghp_existing", true);
    const files = [
      mdItemFile("a.md", "GitHub token", "ghp_new"),
      mdItemFile("fresh.md", "Fresh key", "v1"),
    ];
    // reuse: a.md matches the existing item (no-op join, skipped++ per
    // reuseOrCreateItem), fresh.md adds its item.
    const reuse = dispatchJSON(s, "importFilesApply", JSON.stringify({
      files,
      resolution: { choice: "reuse", applyAll: true, perFile: [] },
    }));
    if (reuse["ok"] !== true) {
      throw new Error(`importFilesApply(reuse) failed: ${reuse["error"]}`);
    }
    const rs = reuse["summary"] as Record<string, unknown>;
    if (rs["added"] !== 1 || rs["skipped"] !== 1 || rs["updated"] !== 0) {
      throw new Error(`reuse summary = ${JSON.stringify(rs)}, want added=1 skipped=1`);
    }
    // keepBoth: the SAME file re-imported lands a second same-name item
    // (keepBoth never renames standalone items — import.go's rule).
    const keep = dispatchJSON(s, "importFilesApply", JSON.stringify({
      files,
      resolution: { choice: "keepBoth", applyAll: true, perFile: [] },
    }));
    if (keep["ok"] !== true) {
      throw new Error(`importFilesApply(keepBoth) failed: ${keep["error"]}`);
    }
    const ks = keep["summary"] as Record<string, unknown>;
    if (ks["added"] !== 2 || ks["skipped"] !== 0) {
      throw new Error(`keepBoth summary = ${JSON.stringify(ks)}, want added=2`);
    }
    const names = liveItems(s).map((x) => x.name);
    if (names.filter((n) => n === "GitHub token").length !== 2) {
      throw new Error(`keepBoth must land a second same-name item: ${JSON.stringify(names)}`);
    }
    // The original's value is untouched by either import (reuse joins the
    // existing id; keepBoth's new copy carries only the file's value).
    if (valueOf(s, original) !== "ghp_existing") {
      throw new Error("neither resolution may rewrite the existing item's value");
    }
  });

  /* ── A5's G3 companion: exportEntry never marks a use (pinned fully in
   *  export-entry.test.ts; this pins the item-row side of the red line) ── */
  it("TestExportEntryIsNotAUse", () => {
    const s = newTestService();
    const id = mustCreateItem(s, "GitHub token", "ghp_fake", true);
    const before = liveItems(s).find((it) => it.id === id);
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "txt" }));
    if (res["ok"] !== true) {
      throw new Error(`exportEntry failed: ${res["error"]}`);
    }
    const after = s.store
      .State()
      .data.items.map((it) => ({ id: it.id, useCount: it.useCount, lastUsedAt: it.lastUsedAt }))
      .find((it) => it.id === id);
    if (!before || !after) {
      throw new Error("the item row must exist before and after the export");
    }
    // An export is not a use: useCount and lastUsedAt ride the item row.
    if (before.value === "" || after.useCount !== 0 || after.lastUsedAt !== null) {
      throw new Error(`exportEntry must not mark a use: useCount=${after.useCount}, lastUsedAt=${String(after.lastUsedAt)}`);
    }
  });
});
