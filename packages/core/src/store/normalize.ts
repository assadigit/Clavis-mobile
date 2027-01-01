/**
 * CLAVIS — lenient loading (mirrors the reference normalizeVault). One-to-one
 * port of the desktop's `internal/store/normalize.go` (v1.16.0).
 *
 * Arbitrary parsed JSON is coerced into a valid VaultData; anything that does
 * not even look like a vault returns ok=false (corrupt-file path, §4.4).
 * SECURITY: values pass through; they are never logged here.
 */

import {
  DefaultSettings,
  GroupModeDocument,
  MaxCategoryDepth,
  NormalizeVisibility,
  type Category,
  type CustomField,
  type Group,
  type Item,
  type VaultData,
} from "./model";

function normStr(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function normBool(v: unknown, def: boolean): boolean {
  return typeof v === "boolean" ? v : def;
}

// Go's *string: a non-string yields nil. Under the marshal discipline
// (model.ts header) nil ⇔ undefined for omitempty fields; assignment sites
// on tag-less pointer fields (categoryId, lastUsedAt, deletedAt) convert to
// null with `?? null` because Go emits "key":null for those.
function normStrPtr(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function normStrArr(v: unknown): string[] {
  if (!Array.isArray(v)) {
    return [];
  }
  const out: string[] = [];
  for (const x of v) {
    if (typeof x === "string") {
      out.push(x);
    }
  }
  return out;
}

/**
 * normCustomFields coerces an item's `fields` array (desktop v1.17.0 §59):
 * each entry keeps its name/value strings (non-strings → ""), order is
 * preserved, duplicates are allowed. A missing or non-array value yields
 * undefined — the omitempty key stays absent, so old vaults re-save
 * byte-exact. (Go normCustomFields, normalize.go.)
 * §174: the optional per-field `icon` emoji survives the coercion (a
 * non-empty string verbatim; anything else → the key stays absent, the
 * pre-§174 byte-exact shape).
 */
function normCustomFields(v: unknown): CustomField[] | undefined {
  if (!Array.isArray(v)) {
    return undefined;
  }
  const out: CustomField[] = [];
  for (const x of v) {
    if (!isRecord(x)) {
      continue; // a junk entry is skipped, not coerced (Go's map-assert)
    }
    const icon = normStr(x["icon"]);
    out.push(icon !== "" ? { name: normStr(x["name"]), value: normStr(x["value"]), icon } : { name: normStr(x["name"]), value: normStr(x["value"]) });
  }
  return out.length > 0 ? out : undefined;
}

// Go map[string]any (parsed JSON) ⇔ a plain object.
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Go's int(float64) conversion: truncation toward zero. Out-of-int64-range
// inputs (reachable only from hand-edited files, e.g. "useCount": 1e300) are
// implementation-defined in Go; the Windows/amd64 parity baseline saturates
// to the "integer indefinite" -2^63, so mirror that to keep the desktop's
// schemaVersion/glassIntensity/useCount decisions identical.
function goInt(f: number): number {
  if (Number.isNaN(f) || f >= 9223372036854775808 || f < -9223372036854775808) {
    return -9223372036854775808;
  }
  return Math.trunc(f);
}

// Go strings.TrimSpace (unicode.IsSpace) — used for the shortcut emptiness
// check (normalize.go:73). Go trims U+0085 (NEL) but NOT U+FEFF; JS trim()
// is the exact inverse on those two characters, so replicate Go's set to
// keep the verdict byte-faithful.
const GO_SPACE_CLASS =
  "\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const LEADING_GO_SPACE = new RegExp(`^[${GO_SPACE_CLASS}]+`);
const TRAILING_GO_SPACE = new RegExp(`[${GO_SPACE_CLASS}]+$`);
function trimSpace(s: string): string {
  return s.replace(LEADING_GO_SPACE, "").replace(TRAILING_GO_SPACE, "");
}

// VaultData{} — Go's zero value, returned alongside ok=false (callers
// discard it). Fresh object per call, matching Go's value semantics.
function zeroVault(): VaultData {
  return {
    schemaVersion: 0,
    appVersion: "",
    encryption: { enabled: false },
    settings: {
      shortcut: "",
      startWithWindows: false,
      solidMode: false,
      glassIntensity: 0,
      showLast4: false,
      managerBounds: null,
    },
    categories: [],
    items: [],
    groups: [],
  };
}

/**
 * NormalizeVault coerces arbitrary parsed JSON into a valid VaultData.
 * Returns Go's (VaultData, bool) pair as a tuple; data is a zero value when
 * ok is false. Object literals insert keys in Go struct-declaration order
 * and leave omitempty keys absent, so the result marshals byte-exactly
 * (fixed constraint D3).
 */
export function NormalizeVault(
  parsed: unknown,
  appVersion: string,
  nowISO: string,
  newID: () => string,
): [data: VaultData, ok: boolean] {
  if (!isRecord(parsed)) {
    return [zeroVault(), false];
  }
  const raw = parsed;
  const sv = raw["schemaVersion"];
  if (typeof sv !== "number") {
    return [zeroVault(), false];
  }
  const rawItems = raw["items"];
  if (!Array.isArray(rawItems)) {
    return [zeroVault(), false];
  }
  const rawGroups = raw["groups"];
  if (!Array.isArray(rawGroups)) {
    return [zeroVault(), false];
  }
  const rawCategories = raw["categories"];
  if (!Array.isArray(rawCategories)) {
    return [zeroVault(), false];
  }

  // Go declares this closure just below the settings block (normalize.go:100);
  // hoisted above it so the managerBounds reader can share it — identical
  // semantics (float64 → int truncation, non-numbers read as 0).
  const num = (v: unknown): number => (typeof v === "number" ? goInt(v) : 0);

  const settings = DefaultSettings();
  const sm = raw["settings"];
  if (isRecord(sm)) {
    const s = normStr(sm["shortcut"]);
    if (trimSpace(s) !== "") {
      settings.shortcut = s;
    }
    settings.startWithWindows = normBool(sm["startWithWindows"], settings.startWithWindows);
    settings.solidMode = normBool(sm["solidMode"], settings.solidMode);
    const gi = sm["glassIntensity"];
    if (typeof gi === "number") {
      let g = goInt(gi);
      if (g < 0) {
        g = 0;
      }
      if (g > 100) {
        g = 100;
      }
      settings.glassIntensity = g;
    }
    settings.showLast4 = normBool(sm["showLast4"], settings.showLast4);
    const mb = sm["managerBounds"];
    if (isRecord(mb)) {
      // Non-number coordinates read as 0 (Go: `x, _ := mb["x"].(float64)`).
      settings.managerBounds = {
        x: num(mb["x"]),
        y: num(mb["y"]),
        w: num(mb["w"]),
        h: num(mb["h"]),
      };
    } else {
      settings.managerBounds = null;
    }
  }

  const items: Item[] = [];
  for (const it of rawItems) {
    if (!isRecord(it)) {
      continue;
    }
    let id = normStr(it["id"]);
    if (id === "") {
      id = newID();
    }
    items.push({
      id,
      name: normStr(it["name"]),
      // Icon (§88): omitempty — absent/"" stays absent.
      icon: normStr(it["icon"]) || undefined,
      // IconName (the desktop's v1.32.0 U21, learned in the mobile catch-up
      // round, DECISIONS §135): the icon position, omitempty — a
      // desktop-authored vault's names now SURVIVE load (stray names ride
      // verbatim, the store never validates).
      iconName: normStr(it["iconName"]) || undefined,
      key: normStr(it["key"]),
      value: normStr(it["value"]),
      note: normStr(it["note"]),
      categoryId: normStrPtr(it["categoryId"]) ?? null,
      tags: normStrArr(it["tags"]),
      isSecret: normBool(it["isSecret"], true),
      // omitempty (model.go:93): absent unless true — Go drops false on
      // marshal; undefined keeps the key out of JSON.stringify output.
      shared: normBool(it["shared"], false) || undefined,
      // v1.17.0 §59: the additive custom fields + the per-item visibility
      // level (Go's struct order — shared < fields < visibility < pinned).
      fields: normCustomFields(it["fields"]),
      visibility: NormalizeVisibility(normStr(it["visibility"])),
      pinned: normBool(it["pinned"], false),
      useCount: num(it["useCount"]),
      lastUsedAt: normStrPtr(it["lastUsedAt"]) ?? null,
      createdAt: orNow(normStr(it["createdAt"]), nowISO),
      updatedAt: orNow(normStr(it["updatedAt"]), nowISO),
      deletedAt: normStrPtr(it["deletedAt"]) ?? null,
      sortOrder: num(it["sortOrder"]) || undefined, // v1.21.0 manual order (omitempty)
    });
  }

  const groups: Group[] = [];
  for (const g of rawGroups) {
    const gr = g;
    if (!isRecord(gr)) {
      continue;
    }
    let id = normStr(gr["id"]);
    if (id === "") {
      id = newID();
    }
    // Mode (v1.5.0 §40): only the exact "document" value switches a group to
    // whole-document mode; everything else — missing, "" or a hand-edited
    // value — is a classic items group. The document text itself passes
    // through untouched (byte-exact, no trimming).
    let mode = normStr(gr["mode"]);
    if (mode !== GroupModeDocument) {
      mode = "";
    }
    groups.push({
      id,
      name: normStr(gr["name"]),
      // Icon (§88): omitempty — absent/"" stays absent.
      icon: normStr(gr["icon"]) || undefined,
      // IconName — the item loop's own rule, at the icon position.
      iconName: normStr(gr["iconName"]) || undefined,
      categoryId: normStrPtr(gr["categoryId"]) ?? null,
      tags: normStrArr(gr["tags"]),
      itemIds: normStrArr(gr["itemIds"]),
      // omitempty (model.go:114/117/122): "" / false stay absent, matching
      // Go's marshal.
      mode: mode || undefined,
      document: normStr(gr["document"]) || undefined,
      isSecret: normBool(gr["isSecret"], false) || undefined,
      pinned: normBool(gr["pinned"], false),
      useCount: num(gr["useCount"]),
      lastUsedAt: normStrPtr(gr["lastUsedAt"]) ?? null,
      createdAt: orNow(normStr(gr["createdAt"]), nowISO),
      updatedAt: orNow(normStr(gr["updatedAt"]), nowISO),
      deletedAt: normStrPtr(gr["deletedAt"]) ?? null,
      sortOrder: num(gr["sortOrder"]) || undefined, // v1.21.0 manual order (omitempty)
    });
  }

  const categories: Category[] = [];
  for (const c of rawCategories) {
    const cat = c;
    if (!isRecord(cat)) {
      continue;
    }
    let id = normStr(cat["id"]);
    if (id === "") {
      id = newID();
    }
    categories.push({
      id,
      name: normStr(cat["name"]),
      sortOrder: num(cat["sortOrder"]),
      parentId: normStrPtr(cat["parentId"]),
      // omitempty (model.go:72): absent unless true.
      pinned: normBool(cat["pinned"], false) || undefined,
      /* UX Round 17 §194 ask 4: the folder's icon pair — the Item/Group
       * rule verbatim ("" stays absent, old vaults re-save byte-exact). */
      icon: normStr(cat["icon"]) || undefined,
      iconName: normStr(cat["iconName"]) || undefined,
    });
  }
  sanitizeCategoryTree(categories);

  return [
    {
      schemaVersion: goInt(sv),
      appVersion: orNow(normStr(raw["appVersion"]), appVersion),
      encryption: { enabled: false },
      settings,
      categories,
      items,
      groups,
    },
    true,
  ];
}

function orNow(s: string, fallback: string): string {
  if (s === "") {
    return fallback;
  }
  return s;
}

/**
 * sanitizeCategoryTree repairs broken nesting that could only come from a
 * hand-edited or third-party file (v1.4.0, DECISIONS.md §41): dangling
 * parent ids, self-parents, cycles, and chains deeper than MaxCategoryDepth
 * all drop to the closest surviving ancestor (or top level). It runs in
 * place on the array loaded by NormalizeVault, before anything else sees it.
 * (Go nil parent ⇔ null or undefined — both are "no parent" here.)
 */
function sanitizeCategoryTree(cats: Category[]): void {
  const byID = new Map<string, number>();
  for (let i = 0; i < cats.length; i++) {
    byID.set(cats[i].id, i);
  }
  // resolved reports whether cat's parent chain is sound, memoized via a
  // tri-state map (absent = unknown) so each node is walked at most once
  // per outcome.
  const BROKEN = 1;
  const SOUND = 2;
  const state = new Map<string, number>();
  const resolve = (i: number, seen: Set<string>): number => {
    const memo = state.get(cats[i].id);
    if (memo === SOUND) {
      return SOUND;
    }
    if (memo === BROKEN) {
      return BROKEN;
    }
    if (seen.has(cats[i].id)) {
      return BROKEN; // cycle
    }
    seen.add(cats[i].id);
    const parent = cats[i].parentId;
    if (parent == null) {
      state.set(cats[i].id, SOUND);
      return SOUND;
    }
    const p = byID.get(parent);
    if (p === undefined || p === i) {
      state.set(cats[i].id, BROKEN);
      return BROKEN;
    }
    if (resolve(p, seen) === BROKEN) {
      state.set(cats[i].id, BROKEN);
      return BROKEN;
    }
    state.set(cats[i].id, SOUND);
    return SOUND;
  };
  for (let i = 0; i < cats.length; i++) {
    if (resolve(i, new Set<string>()) === BROKEN) {
      cats[i].parentId = undefined;
    }
  }
  // Depth pass: sound chains can still be deeper than the cap (e.g. a long
  // hand-written chain). Every over-deep category lifts one level per pass
  // (to its grandparent); repeat until stable — total depth strictly
  // decreases, so this terminates. Cycles/dangles are already gone, so the
  // upward walks are safe.
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < cats.length; i++) {
      const pid = cats[i].parentId;
      if (pid == null) {
        continue;
      }
      let d = 1;
      let cur = i;
      for (;;) {
        const curPid = cats[cur].parentId;
        if (curPid == null || d > MaxCategoryDepth + 1) {
          break;
        }
        // A missing id maps to index 0, exactly like Go's map zero value
        // (unreachable after the pass above — every parent resolves).
        cur = byID.get(curPid) ?? 0;
        d++;
      }
      if (d > MaxCategoryDepth) {
        // lift one level: parent := grandparent
        cats[i].parentId = cats[byID.get(pid) ?? 0].parentId;
        changed = true;
      }
    }
  }
}

/**
 * NewUUID is the ID generator (UUID v4). The Go original used
 * github.com/google/uuid; the Web Crypto global covers it on Node ≥ 19 and
 * Bun with no dependency.
 */
export function NewUUID(): string {
  return crypto.randomUUID();
}
