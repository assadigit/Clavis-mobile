/**
 * CLAVIS — import & export (SPEC §5.8). One-to-one port of the desktop's
 * `internal/store/import.go` (v1.16.0, commit 194648b — the parity baseline
 * of 01-ANALYSIS.md). Go line numbers cite every non-obvious parity choice.
 *
 * Full backup JSON (Replace everything / Merge) plus Markdown/TXT files with
 * the spec'd duplicate handling (Reuse existing / Keep both / Apply to all).
 * SECURITY: values are never logged; conflicts carry names only.
 *
 * Go's *Store methods become standalone functions taking the store (the
 * SharedMergeStore pattern — see store.ts's module header): the
 * Go-exported ones keep their PascalCase names, the unexported helpers
 * become camelCase functions. Go's sync.Mutex is a no-op in JS's single
 * thread (store.ts's module header).
 *
 * Not ported: sanitizeImportPath (import.go:544) — dead code in the Go
 * package at v1.16.0 (defined, never called, not even by the service); a
 * private TS twin would trip noUnusedLocals, and exporting it would widen
 * the public API beyond the Go package's own exported surface.
 */

import {
  CurrentSchemaVersion,
  type Category,
  type CustomField,
  type EntryKind,
  type Group,
  GroupModeDocument,
  IsDocumentGroup,
  type Item,
  KindGroup,
  KindItem,
  NowISO,
} from "./model";
import {
  ExportGroupMarkdown,
  ExportGroupText,
  ExportItemMarkdown,
  ExportItemText,
  type Field,
  type Imported,
  KindGroup as ExKindGroup,
  KindItem as ExKindItem,
  type MdGroup,
  type MdItem,
  ModeDocument,
  ParseMarkdown,
  ParseText,
  TextProblem,
} from "../exchange/markdown";
import { SafeFilename } from "../exchange/safe";
import type { Member as ExchangeMember } from "../exchange/dotenv";
import {
  notFound,
  type BackupPreview,
  type FilesPreview,
  type ImportConflict,
  type ImportedFile,
  type ImportResolution,
  type ImportSummary,
  type Member,
  type Store,
  kindPreImport,
} from "./store";
import { CurrentFragmentVersion, importFragmentLocked, parseFragment } from "./fragment";
import { enforceTombsLocked } from "./tombstones";

/**
 * ExportBackupString is the "Export everything" payload (§5.8A,
 * import.go:19). Go returns (string, error); the marshal cannot fail on
 * VaultData shapes in TS, so the error arm is gone.
 */
export function ExportBackupString(s: Store): string {
  return s.ReadVaultBytes();
}

/** ExportTarget is a generated file body + suggested file name
 *  (import.go:25). Defined here (its Go home) and type-imported by
 *  fragment.ts, whose export paths return the same shape. */
export interface ExportTarget {
  body: string;
  filename: string;
}

export type ExportEntryResult =
  | { readonly ok: true; readonly target: ExportTarget }
  | { readonly ok: false; readonly error: string };
export type ImportResult =
  | { readonly ok: true; readonly summary: ImportSummary }
  | { readonly ok: false; readonly error: string };
export type ParseImportFileResult =
  | { readonly ok: true; readonly imported: Imported }
  | { readonly ok: false; readonly error: string };

/**
 * mdFields converts the store's custom fields to the markdown-exchange view
 * (desktop v1.17.0 §59, import.go's mdFields).
 */
function mdFields(fields: CustomField[] | undefined): Field[] {
  if (fields === undefined || fields.length === 0) {
    return [];
  }
  return fields.map((f) => ({ name: f.name, value: f.value }));
}

/**
 * customFieldsOf converts parsed markdown field lines back to the store's
 * model (desktop v1.17.0 §59, import.go's customFieldsOf).
 */
function customFieldsOf(imp: Field[]): CustomField[] | undefined {
  if (imp.length === 0) {
    return undefined;
  }
  return imp.map((f) => ({ name: f.name, value: f.value }));
}

/**
 * ExportEntryMarkdown renders an item/group as Clavis Markdown (§5.8B,
 * import.go:31). Document groups (§40) export the pasted file itself,
 * verbatim, with a "mode: document" header so the import round-trips.
 */
export function ExportEntryMarkdown(s: Store, kind: EntryKind, id: string): ExportEntryResult {
  const catName = (cid: string | null): string => {
    if (cid === null) {
      return "";
    }
    for (const c of s.data.categories) {
      if (c.id === cid) {
        return c.name;
      }
    }
    return "";
  };
  if (kind === KindItem) {
    const item = s.findItem(id);
    if (item === undefined || item.deletedAt !== null) {
      return { ok: false, error: notFound("Item", id) };
    }
    return {
      ok: true,
      target: {
        body: ExportItemMarkdown(
          {
            name: item.name,
            key: item.key,
            value: item.value,
            note: item.note,
            categoryId: item.categoryId,
            tags: item.tags,
            isSecret: item.isSecret,
            fields: mdFields(item.fields), // v1.17.0 §59
          } satisfies MdItem,
          catName(item.categoryId),
        ),
        filename: SafeFilename(item.name) + ".md",
      },
    };
  }
  const group = s.findGroup(id);
  if (group === undefined || group.deletedAt !== null) {
    return { ok: false, error: notFound("Group", id) };
  }
  if (IsDocumentGroup(group)) {
    return {
      ok: true,
      target: {
        body: ExportGroupMarkdown(
          {
            name: group.name,
            categoryId: group.categoryId,
            tags: group.tags,
            mode: ModeDocument,
            document: group.document ?? "",
          } satisfies MdGroup,
          [],
          catName(group.categoryId),
        ),
        filename: SafeFilename(group.name) + ".md",
      },
    };
  }
  const members = s.groupMembersLocked(id);
  if (!members.ok) {
    return members;
  }
  return {
    ok: true,
    target: {
      body: ExportGroupMarkdown(
        { name: group.name, categoryId: group.categoryId, tags: group.tags, mode: "", document: "" } satisfies MdGroup,
        membersToPairs(members.members),
        catName(group.categoryId),
      ),
      filename: SafeFilename(group.name) + ".md",
    },
  };
}

/** ExportEntryText renders an item/group as plain text (§5.8B, import.go:77).
 *  Document groups (§40): the .txt body is the verbatim document. */
export function ExportEntryText(s: Store, kind: EntryKind, id: string): ExportEntryResult {
  if (kind === KindItem) {
    const item = s.findItem(id);
    if (item === undefined || item.deletedAt !== null) {
      return { ok: false, error: notFound("Item", id) };
    }
    return { ok: true, target: { body: ExportItemText(item.value), filename: SafeFilename(item.name) + ".txt" } };
  }
  const group = s.findGroup(id);
  if (group === undefined || group.deletedAt !== null) {
    return { ok: false, error: notFound("Group", id) };
  }
  if (group.mode === ModeDocument) {
    return { ok: true, target: { body: group.document ?? "", filename: SafeFilename(group.name) + ".txt" } };
  }
  const members = s.groupMembersLocked(id);
  if (!members.ok) {
    return members;
  }
  return {
    ok: true,
    target: { body: ExportGroupText(membersToPairs(members.members)), filename: SafeFilename(group.name) + ".txt" },
  };
}

/** ExportAllFile is one generated file of the "export everything as
 *  markdown" flow (import.go:104). */
export interface ExportAllFile {
  body: string;
  filename: string;
}

/**
 * ExportAllMarkdown produces one .md per item and per group (§5.8B,
 * import.go:109). Go's signature carries an error that no path can produce
 * (member failures are skipped with `continue`), so the TS function returns
 * the files directly.
 */
export function ExportAllMarkdown(s: Store): ExportAllFile[] {
  const catName = (cid: string | null): string => {
    if (cid === null) {
      return "";
    }
    for (const c of s.data.categories) {
      if (c.id === cid) {
        return c.name;
      }
    }
    return "";
  };
  const used: Record<string, number> = {};
  const uniqueName = (name: string, ext: string): string => {
    const base = SafeFilename(name);
    const key = (base + ext).toLowerCase();
    const n = used[key] ?? 0;
    used[key] = n + 1;
    if (n === 0) {
      return base + ext;
    }
    return base + "_" + String(n + 1) + ext; // Go itoa (import.go:163)
  };
  const out: ExportAllFile[] = [];
  for (const item of s.data.items) {
    if (item.deletedAt !== null) {
      continue;
    }
    const body = ExportItemMarkdown(
      {
        name: item.name,
        key: item.key,
        value: item.value,
        note: item.note,
        categoryId: item.categoryId,
        tags: item.tags,
        isSecret: item.isSecret,
        fields: mdFields(item.fields), // v1.17.0 §59
      } satisfies MdItem,
      catName(item.categoryId),
    );
    out.push({ body, filename: uniqueName(item.name, ".md") });
  }
  for (const group of s.data.groups) {
    if (group.deletedAt !== null) {
      continue;
    }
    if (group.mode === ModeDocument) {
      const body = ExportGroupMarkdown(
        { name: group.name, categoryId: group.categoryId, tags: group.tags, mode: ModeDocument, document: group.document ?? "" } satisfies MdGroup,
        [],
        catName(group.categoryId),
      );
      out.push({ body, filename: uniqueName(group.name, ".md") });
      continue;
    }
    const members = s.groupMembersLocked(group.id);
    if (!members.ok) {
      continue;
    }
    const body = ExportGroupMarkdown(
      { name: group.name, categoryId: group.categoryId, tags: group.tags, mode: "", document: "" } satisfies MdGroup,
      membersToPairs(members.members),
      catName(group.categoryId),
    );
    out.push({ body, filename: uniqueName(group.name, ".md") });
  }
  return out;
}

/**
 * ImportBackupPreview validates a full-backup or fragment JSON and counts it
 * (§5.8A; UI-audit round 1 Phase 4: fragments are detected first — a full
 * backup is never mistaken for one, and vice versa). Pure: no lock, no
 * writes (import.go:188).
 */
export function ImportBackupPreview(s: Store, jsonText: string): BackupPreview {
  const frag = parseFragment(jsonText);
  if (frag.ok) {
    if (frag.fragment.fragmentVersion > CurrentFragmentVersion) {
      return {
        valid: false,
        error: "This partial export was created by a newer version of Clavis. Please update the app.",
        items: 0,
        groups: 0,
        cats: 0,
      };
    }
    return {
      valid: true,
      items: frag.fragment.items.length,
      groups: frag.fragment.groups.length,
      cats: frag.fragment.categories.length,
      fragment: { ...frag.fragment.scope },
    };
  }
  const parsed = s.parseVault(jsonText);
  if (!parsed.ok) {
    return { valid: false, error: "Not a valid Clavis backup file.", items: 0, groups: 0, cats: 0 };
  }
  return { valid: true, items: parsed.data.items.length, groups: parsed.data.groups.length, cats: parsed.data.categories.length };
}

/**
 * ImportBackup applies a full backup (Replace everything / Merge) or merges
 * a clavis-fragment (§5.8A; UI-audit round 1 Phase 4). Fragments always
 * merge — a fragment is not a vault, so the mode is ignored; the pre-import
 * backup is taken either way (import.go:206).
 */
export function ImportBackup(s: Store, mode: string, jsonText: string): ImportResult {
  const werr = s.assertWritable();
  if (werr !== null) {
    return { ok: false, error: werr };
  }
  const frag = parseFragment(jsonText);
  if (frag.ok) {
    const serr = s.saveLocked(kindPreImport);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    return importFragmentLocked(s, frag.fragment);
  }
  const parsed = s.parseVault(jsonText);
  if (!parsed.ok) {
    return { ok: false, error: "Not a valid Clavis backup file." };
  }
  if (parsed.data.schemaVersion > CurrentSchemaVersion) {
    return { ok: false, error: "This backup was created by a newer version of Clavis. Please update the app." };
  }
  const serr = s.saveLocked(kindPreImport);
  if (serr !== null) {
    return { ok: false, error: serr };
  }
  if (mode === "replace") {
    s.data = parsed.data;
    s.data.appVersion = s.appVersion;
    // v1.6.0 (DECISIONS.md §46): an imported backup is not an intentional
    // un-delete — anything it brings back that the user had deleted goes
    // straight to the Trash, in this same action, banner included.
    enforceTombsLocked(s);
    const werr2 = s.writeAtomicLocked();
    if (werr2 !== null) {
      return { ok: false, error: werr2 };
    }
    return { ok: true, summary: { added: parsed.data.items.length + parsed.data.groups.length, updated: 0, skipped: 0 } };
  }
  // Merge: add missing ids; when an id exists on both sides keep the one
  // with the newer updatedAt (lexicographic — NowISO strings sort
  // chronologically).
  const summary: ImportSummary = { added: 0, updated: 0, skipped: 0 };
  for (const inc of parsed.data.categories) {
    if (s.findCategoryLocked(inc.id) === undefined) {
      s.data.categories.push(inc);
    }
  }
  for (const inc of parsed.data.items) {
    const idx = s.data.items.findIndex((it) => it.id === inc.id);
    if (idx < 0) {
      s.data.items.push(inc);
      summary.added++;
    } else if (inc.updatedAt > s.data.items[idx]!.updatedAt) {
      s.data.items[idx] = inc; // Go: *existing = inc
      summary.updated++;
    } else {
      summary.skipped++;
    }
  }
  for (const inc of parsed.data.groups) {
    const idx = s.data.groups.findIndex((g) => g.id === inc.id);
    if (idx < 0) {
      s.data.groups.push(inc);
      summary.added++;
    } else if (inc.updatedAt > s.data.groups[idx]!.updatedAt) {
      s.data.groups[idx] = inc; // Go: *existing = inc
      summary.updated++;
    } else {
      summary.skipped++;
    }
  }
  // v1.6.0: same guarantee on merge — a purged entry the backup still
  // carries comes back to the Trash, not to the live list.
  enforceTombsLocked(s);
  const werr2 = s.writeAtomicLocked();
  return werr2 === null ? { ok: true, summary } : { ok: false, error: werr2 };
}

/** parseImportFile (import.go:316): .json is refused with the pinned
 *  message (curly quotes), .md goes through the markdown parser, everything
 *  else is .txt. */
function parseImportFile(name: string, content: string): ParseImportFileResult {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json")) {
    return { ok: false, error: "JSON files are imported with “Import backup”." };
  }
  if (lower.endsWith(".md")) {
    const imp = ParseMarkdown(name, content);
    if (!imp.ok) {
      return imp;
    }
    // A .md that is a document but holds no text (empty, NUL, U+FFFD) is
    // skipped like any file that does not parse (§4 rule 7) — it must not
    // land as an empty or corrupted document. The message carries no file
    // text on purpose. (import.go:326-332, the desktop v1.55.0 refusal.)
    if (imp.imported.mode === ModeDocument && TextProblem(imp.imported.document) !== "") {
      return { ok: false, error: "the Markdown file is empty or not text" };
    }
    return imp;
  }
  return { ok: true, imported: ParseText(name, content) };
}

/** conflictInfo (import.go:296). */
interface ConflictInfo {
  kind: EntryKind;
  name: string;
  existingName: string;
  reason: string;
}

/** findConflictLocked (import.go:303): a LIVE same-name (or same-key) item,
 *  or a live same-name group. Names only — never values. */
function findConflictLocked(s: Store, imp: Imported): ConflictInfo | undefined {
  if (imp.kind === ExKindItem) {
    for (const it of s.data.items) {
      if (it.deletedAt === null && it.name === imp.name) {
        return { kind: KindItem, name: imp.name, existingName: it.name, reason: "name" };
      }
    }
    if (imp.key !== "") {
      for (const it of s.data.items) {
        if (it.deletedAt === null && it.key !== "" && it.key === imp.key) {
          return { kind: KindItem, name: imp.name, existingName: it.name, reason: "key" };
        }
      }
    }
    return undefined;
  }
  for (const g of s.data.groups) {
    if (g.deletedAt === null && g.name === imp.name) {
      return { kind: KindGroup, name: imp.name, existingName: g.name, reason: "name" };
    }
  }
  return undefined;
}

/**
 * ImportFilesPreview parses import files and lists conflicts (names only,
 * import.go:331). Unparseable files are skipped; the preview never fails.
 */
export function ImportFilesPreview(s: Store, files: ImportedFile[]): FilesPreview {
  const conflicts: ImportConflict[] = [];
  let parsedCount = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i]!;
    const imp = parseImportFile(f.name, f.content);
    if (!imp.ok) {
      continue;
    }
    parsedCount++;
    const c = findConflictLocked(s, imp.imported);
    if (c !== undefined) {
      conflicts.push({
        fileIndex: i,
        fileName: f.name,
        kind: c.kind,
        name: c.name,
        existingName: c.existingName,
        reason: c.reason,
      });
    }
    if (imp.imported.kind === ExKindGroup) {
      for (const line of imp.imported.lines) {
        for (const it of s.data.items) {
          if (it.deletedAt === null && it.key !== "" && it.key === line.key) {
            conflicts.push({
              fileIndex: i,
              fileName: f.name,
              kind: KindItem,
              name: line.key,
              existingName: it.name,
              reason: "key",
            });
            break;
          }
        }
      }
    }
  }
  return { conflicts, parsedCount };
}

/**
 * ImportFilesApply applies an .md/.txt import with the spec'd resolution
 * (§5.8B duplicate handling, import.go:371).
 */
export function ImportFilesApply(s: Store, files: ImportedFile[], res: ImportResolution): ImportResult {
  const werr = s.assertWritable();
  if (werr !== null) {
    return { ok: false, error: werr };
  }
  const serr = s.saveLocked(kindPreImport);
  if (serr !== null) {
    return { ok: false, error: serr };
  }
  const summary: ImportSummary = { added: 0, updated: 0, skipped: 0 };

  const reuseOrCreateItem = (
    name: string,
    key: string,
    value: string,
    categoryID: string | null,
    tags: string[],
    isSecret: boolean,
    fields: CustomField[] | undefined, // v1.17.0 §59
    reuse: boolean,
  ): string => {
    if (reuse) {
      let existing: Item | undefined;
      for (const it of s.data.items) {
        if (it.deletedAt === null && it.name === name) {
          existing = it;
          break;
        }
      }
      if (existing === undefined && key !== "") {
        for (const it of s.data.items) {
          if (it.deletedAt === null && it.key !== "" && it.key === key) {
            existing = it;
            break;
          }
        }
      }
      if (existing !== undefined) {
        summary.skipped++;
        return existing.id;
      }
    }
    const now = NowISO(s.now());
    // v1.17.0 §59: own slice, never alias the parsed file (Go's
    // `itemFields = append([]CustomField{}, fields...)`).
    const itemFields =
      fields !== undefined && fields.length > 0 ? fields.map((f) => ({ name: f.name, value: f.value })) : undefined;
    const item: Item = {
      id: s.newID(),
      name,
      key,
      value,
      note: "",
      categoryId: categoryID,
      tags,
      isSecret,
      fields: itemFields,
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    s.data.items.push(item);
    summary.added++;
    return item.id;
  };
  const resolveCategory = (categoryName: string): string | null => {
    if (categoryName === "") {
      return null;
    }
    for (const c of s.data.categories) {
      // strings.EqualFold: full Unicode case folding — toLowerCase matches
      // it for every real category name (the markdown.ts header documents
      // the same accepted approximation for ASCII keys).
      if (c.name.toLowerCase() === categoryName.toLowerCase()) {
        return c.id;
      }
    }
    let sortOrder = -1;
    for (const c of s.data.categories) {
      if (c.sortOrder > sortOrder) {
        sortOrder = c.sortOrder;
      }
    }
    const cat: Category = { id: s.newID(), name: categoryName, sortOrder: sortOrder + 1 };
    s.data.categories.push(cat);
    return cat.id;
  };

  for (let fi = 0; fi < files.length; fi++) {
    const f = files[fi]!;
    const imp = parseImportFile(f.name, f.content);
    if (!imp.ok) {
      continue;
    }
    const conflict = findConflictLocked(s, imp.imported);
    const hasConflict = conflict !== undefined;
    let fileChoice = res.choice;
    for (const pf of res.perFile) {
      if (pf.fileIndex === fi) {
        fileChoice = pf.choice;
        break;
      }
    }
    let choice = "create";
    if (hasConflict && fileChoice === "reuse") {
      choice = "reuse";
    }
    let memberChoice = "create";
    if (fileChoice === "reuse") {
      memberChoice = "reuse";
    }

    if (imp.imported.kind === ExKindItem) {
      reuseOrCreateItem(
        imp.imported.name,
        imp.imported.key,
        imp.imported.value,
        resolveCategory(imp.imported.categoryName),
        imp.imported.tags,
        imp.imported.isSecret,
        customFieldsOf(imp.imported.fields), // v1.17.0 §59
        choice === "reuse",
      );
      continue;
    }

    const categoryID = resolveCategory(imp.imported.categoryName);

    // Whole-document group import (§40): the body IS the document.
    if (imp.imported.mode === ModeDocument) {
      /* DECISIONS §214 (S1b): "Reuse existing" SKIPS a document file
         whose name matches a live group and counts it as skipped —
         exactly as the item branch does. (It used to fall through and
         create a same-named copy.) "Keep both" is unchanged below.
         (import.go:515-521, the desktop v1.55.0 rule.) */
      if (choice === "reuse") {
        summary.skipped++;
        continue;
      }
      let groupName = imp.imported.name;
      if (hasConflict && choice === "create") {
        groupName = uniqueGroupName(s, imp.imported.name);
      }
      const now = NowISO(s.now());
      s.data.groups.push({
        id: s.newID(),
        name: groupName,
        categoryId: categoryID,
        tags: imp.imported.tags,
        itemIds: [],
        mode: GroupModeDocument,
        document: imp.imported.document === "" ? undefined : imp.imported.document, // omitempty
        isSecret: imp.imported.isSecret || undefined, // omitempty
        pinned: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });
      summary.added++;
      continue;
    }

    if (hasConflict && choice === "reuse") {
      let existing: Group | undefined;
      for (const g of s.data.groups) {
        if (g.deletedAt === null && g.name === imp.imported.name) {
          existing = g;
          break;
        }
      }
      if (existing !== undefined) {
        for (const line of imp.imported.lines) {
          const itemID = reuseOrCreateItem(
            line.key,
            line.key,
            line.value,
            categoryID,
            imp.imported.tags,
            imp.imported.isSecret,
            undefined, // v1.17.0 §59: dotenv member lines carry no fields
            memberChoice === "reuse",
          );
          if (!containsStr(existing.itemIds, itemID)) {
            existing.itemIds.push(itemID);
          }
        }
        existing.updatedAt = NowISO(s.now());
        continue;
      }
    }
    let groupName = imp.imported.name;
    if (hasConflict && choice === "create") {
      groupName = uniqueGroupName(s, imp.imported.name);
    }
    const now = NowISO(s.now());
    const group: Group = {
      id: s.newID(),
      name: groupName,
      categoryId: categoryID,
      tags: imp.imported.tags,
      itemIds: [],
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    for (const line of imp.imported.lines) {
      const itemID = reuseOrCreateItem(
        line.key,
        line.key,
        line.value,
        categoryID,
        imp.imported.tags,
        imp.imported.isSecret,
        undefined, // v1.17.0 §59: dotenv member lines carry no fields
        memberChoice === "reuse",
      );
      if (!containsStr(group.itemIds, itemID)) {
        group.itemIds.push(itemID);
      }
    }
    s.data.groups.push(group);
    summary.added++;
  }
  const werr2 = s.writeAtomicLocked();
  return werr2 === null ? { ok: true, summary } : { ok: false, error: werr2 };
}

/**
 * uniqueGroupName finds the first free "Name", "Name (2)", "Name (3)"…
 * among live groups (§5.8B keep-both naming, import.go:527).
 */
function uniqueGroupName(s: Store, base: string): string {
  let name = base;
  for (let n = 2; ; n++) {
    let taken = false;
    for (const g of s.data.groups) {
      if (g.deletedAt === null && g.name === name) {
        taken = true;
        break;
      }
    }
    if (!taken) {
      return name;
    }
    name = base + " (" + String(n) + ")"; // Go itoa (import.go:163)
  }
}

/* ─────────────────── Go package helpers (private twins) ─────────────────── */

// membersToPairs (store.go:1974) — Go shares it across the package's files;
// exporting it from store.ts would widen that module's public API beyond
// the Go package's exported surface.
function membersToPairs(members: Member[]): ExchangeMember[] {
  return members.map((m) => ({ key: m.key, value: m.item.value }));
}

// containsStr (store.go:1270).
function containsStr(a: string[], x: string): boolean {
  for (const v of a) {
    if (v === x) {
      return true;
    }
  }
  return false;
}
