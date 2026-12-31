/**
 * CLAVIS — exchange tests (SPEC §10): dotenv quoting, Markdown/TXT
 * byte-exact round-trips, safe file names. Failure messages never carry
 * values, only lengths and byte offsets.
 *
 * Ported one-to-one from the desktop's internal/exchange/exchange_test.go
 * (v1.16.0): every Go test function is a Vitest case with the Go name
 * verbatim; every fixture is a synthetic parity pin, not a secret. Go's
 * `t.Fatalf` aborts become `throw new Error(...)`; `t.Errorf` checks become
 * `expect(actual, goFailureMessage)`.
 *
 * Not ported: the Go helper `itemMd` (exchange_test.go:129-147) is dead code
 * at v1.16.0 — defined but never called by any test (the round-trip builds
 * its fixtures through ExportItemMarkdown). TypeScript's noUnusedLocals and
 * eslint's no-unused-vars reject unused declarations, so the helper is
 * dropped; both LIVE helpers of the Go file (firstByte, firstDiff) are
 * ported below.
 */
import { describe, expect, it } from "vitest";
import {
  AutoKey,
  DedupeKeys,
  FormatDotenvLine,
  IsSkippablePasteLine,
  LooksLikeDotenv,
  NeedsDotenvQuoting,
  ParseCredentialBlock,
  ParseCredentialLine,
  ParseDotenvLine,
} from "./dotenv";
import type { Member } from "./dotenv";
import {
  ExportGroupMarkdown,
  ExportGroupText,
  ExportItemMarkdown,
  ExportItemText,
  KindGroup,
  KindItem,
  ModeDocument,
  ParseMarkdown,
  ParseText,
} from "./markdown";
import type { MdGroup, MdItem } from "./markdown";
// The M1 (v1.55.0) additions TextProblem and BaseName are exported by the
// desktop's markdown.go:226/205; the mobile port may still be in flight when
// this suite runs, so they are reached through the namespace (a named import
// would not compile until the export lands) and each case fails with a named
// label while it is missing.
import * as markdown from "./markdown";
import { SafeFilename } from "./safe";

describe("exchange", () => {
  it("TestNeedsQuoting", () => {
    const cases: { in: string; want: boolean }[] = [
      { in: "", want: false },
      { in: "plain", want: false },
      { in: "with space", want: false },
      { in: " leading", want: true },
      { in: "trailing ", want: true },
      { in: "tab\tat-end", want: false },
      { in: "trailing-tab\t", want: true },
      { in: "\rcr", want: true },
      { in: "multi\nline", want: true },
      { in: 'has "quote"', want: true },
      { in: "back\\slash", want: true },
      { in: "سلام دنیا", want: false },
    ];
    for (const c of cases) {
      expect(
        NeedsDotenvQuoting(c.in),
        `NeedsDotenvQuoting(${JSON.stringify(firstByte(c.in))}-len)`,
      ).toBe(c.want);
    }
  });

  it("TestFormatDotenvLine", () => {
    const cases: { key: string; in: string; want: string }[] = [
      { key: "A", in: "plain", want: "A=plain" },
      { key: "A", in: "two\nlines", want: 'A="two\\nlines"' },
      { key: "A", in: 'say "hi"', want: 'A="say \\"hi\\""' },
      { key: "A", in: "c:\\path", want: 'A="c:\\\\path"' },
      { key: "A", in: " pad ", want: 'A=" pad "' },
      { key: "A", in: "", want: "A=" },
    ];
    for (const c of cases) {
      const got = FormatDotenvLine(c.key, c.in);
      expect(
        got,
        `FormatDotenvLine: got len ${got.length}, want len ${c.want.length} (${c.key})`,
      ).toBe(c.want);
    }
  });

  it("TestParseDotenvValueRoundTrip", () => {
    const values = [
      "plain",
      "two\nlines",
      'quotes "in" value',
      "back\\slash",
      " leading and trailing ",
      "",
      "سلام دنیا",
      "line1\nline2\nline3",
      "tab\tinside",
    ];
    for (const v of values) {
      const line = FormatDotenvLine("KEY", v);
      const parsed = ParseDotenvLine(line);
      expect(parsed.ok, `round-trip failed for value of length ${v.length}`).toBe(true);
      expect(parsed.value, `round-trip failed for value of length ${v.length}`).toBe(v);
    }
  });

  it("TestDedupeKeys", () => {
    const got = DedupeKeys(["A", "B", "A", "", "A", "KEY"]);
    const want = ["A", "B", "A_2", "KEY", "A_3", "KEY_2"];
    for (let i = 0; i < want.length; i++) {
      expect(got[i], `DedupeKeys[${i}]`).toBe(want[i]);
    }
  });

  it("TestAutoKey", () => {
    const cases: { in: string; want: string }[] = [
      { in: "GitHub token", want: "GITHUB_TOKEN" },
      { in: "Cloudflare API-token!", want: "CLOUDFLARE_API_TOKEN" },
      { in: "سلام", want: "KEY" },
      { in: "lower case", want: "LOWER_CASE" },
      { in: "  spaces  ", want: "SPACES" },
    ];
    for (const c of cases) {
      expect(AutoKey(c.in), `AutoKey(${JSON.stringify(c.in)})`).toBe(c.want);
    }
  });

  it("TestLooksLikeDotenv", () => {
    expect(LooksLikeDotenv("A=1\nB=2"), "A=1\\nB=2 should look like dotenv").toBe(true);
    expect(LooksLikeDotenv("A=1\n\nB=2"), "blank lines should be skipped").toBe(true);
    expect(LooksLikeDotenv("just text"), "plain text is not dotenv").toBe(false);
    expect(LooksLikeDotenv(""), "empty is not dotenv").toBe(false);
    expect(LooksLikeDotenv("A=1\nrandom line"), "mixed content is not dotenv").toBe(false);
  });

  /* ------------------------- Markdown ------------------------- */

  it("TestItemMarkdownRoundTrip", () => {
    const values = [
      "simple value",
      "multi\nline\nvalue",
      'value with "quotes" and \\ backslashes',
      " leading and trailing spaces ",
      "سلام دنیا — Farsi",
      "",
      "value\nstarting\nwith newline",
    ];
    for (const v of values) {
      const item: MdItem = {
        name: "Test item",
        key: "TEST_ITEM",
        value: v,
        note: "",
        categoryId: null,
        tags: ["a", "b"],
        isSecret: true,
        fields: [], // v1.17.0 §59
      };
      const body = ExportItemMarkdown(item, "Credentials");
      const res = ParseMarkdown("test-item.md", body);
      if (!res.ok) {
        throw new Error(`ParseMarkdown error for value len ${v.length}: ${res.error}`);
      }
      const imp = res.imported;
      if (imp.kind !== KindItem || imp.name !== "Test item" || imp.key !== "TEST_ITEM") {
        throw new Error(`header mismatch for value len ${v.length}`);
      }
      if (imp.value !== v) {
        throw new Error(
          `value round-trip failed: got len ${imp.value.length}, want len ${v.length} (offset ${firstDiff(imp.value, v)})`,
        );
      }
    }
  });

  it("TestGroupMarkdownRoundTrip", () => {
    const members: Member[] = [
      { key: "GITHUB_TOKEN", value: "gh_value" },
      { key: "CLOUDFLARE_API_TOKEN", value: 'multi\nline "quoted"' },
    ];
    const group: MdGroup = {
      name: "Sedanama credentials",
      categoryId: null,
      tags: ["sedanama"],
      mode: "",
      document: "",
    };
    const body = ExportGroupMarkdown(group, members, "Credentials");
    const wantHead =
      "---\ntype: group\nname: Sedanama credentials\ncategory: Credentials\ntags: [sedanama]\n---\n";
    expect(body.startsWith(wantHead), "group header layout mismatch").toBe(true);
    const res = ParseMarkdown("sedanama.md", body);
    if (!res.ok) {
      throw new Error(`ParseMarkdown: ${res.error}`);
    }
    const imp = res.imported;
    if (imp.kind !== KindGroup || imp.lines.length !== 2) {
      throw new Error(`group parse mismatch (lines=${imp.lines.length})`);
    }
    if (imp.lines[0].key !== "GITHUB_TOKEN" || imp.lines[0].value !== "gh_value") {
      throw new Error("member 0 mismatch");
    }
    if (imp.lines[1].value !== 'multi\nline "quoted"') {
      throw new Error(
        `member 1 value len = ${imp.lines[1].value.length}, want ${'multi\nline "quoted"'.length}`,
      );
    }
  });

  it("TestParseMarkdownEdgeCases", () => {
    // M1 re-aim (v1.55.0): this "no front matter" pin used to expect
    // ErrNotClavisMarkdown (the v1.16.0 port); §4 rule 7 now makes a .md
    // whose first line is not "---" a PLAIN DOCUMENT instead. The pin keeps
    // its name and intent — "a file without a fence is never an item/group"
    // — re-pointed at the new expectation. Go twin: TestParseMarkdownPlainDocument
    // (exchange_test.go:260, mirrored in full below).
    const noFence = ParseMarkdown("x.md", "no front matter");
    if (!noFence.ok) {
      throw new Error(`no front matter: ${noFence.error}`);
    }
    if (noFence.imported.kind !== KindGroup || noFence.imported.mode !== ModeDocument || noFence.imported.name !== "x") {
      throw new Error("no front matter: expected a plain document named after the file");
    }
    // A Clavis header that does not parse is an error — it is never turned
    // into a document (§4 rule 7). Exact messages (Go v1.55.0).
    const noClose = ParseMarkdown("x.md", "---\ntype: item\nname: X\n");
    if (noClose.ok || noClose.error !== "missing closing fence") {
      throw new Error(`missing closing fence: err = ${noClose.ok ? "<nil>" : noClose.error}`);
    }
    const badType = ParseMarkdown("x.md", "---\ntype: widget\n---\n");
    if (badType.ok || badType.error !== "unknown or missing type in header") {
      throw new Error(`unknown type: err = ${badType.ok ? "<nil>" : badType.error}`);
    }
    // A "type:" key with nothing after it is still a type key: same error.
    expect(
      ParseMarkdown("x.md", "---\ntype:\n---\nbody").ok,
      "an empty type should error, not import as a document",
    ).toBe(false);
    // A type key below an unclosed fence is still a broken Clavis header.
    expect(
      ParseMarkdown("x.md", "---\nname: X\ntype: group\nBODY=1\n").ok,
      "an unclosed Clavis header should error",
    ).toBe(false);
    // BOM + CRLF tolerated.
    const bom =
      "\ufeff---\r\ntype: item\r\nname: BOM\r\nkey:\r\ncategory:\r\ntags: []\r\nsecret: true\r\n---\r\nvalue";
    const bomRes = ParseMarkdown("bom.md", bom);
    if (!bomRes.ok) {
      throw new Error(`BOM/CRLF: ${bomRes.error}`);
    }
    if (bomRes.imported.name !== "BOM" || bomRes.imported.value !== "value") {
      throw new Error("BOM/CRLF parse mismatch");
    }
    // Missing name → file base name; missing secret → true.
    const defRes = ParseMarkdown("my-file.md", "---\ntype: item\n---\nval");
    if (
      !defRes.ok ||
      defRes.imported.name !== "my-file" ||
      !defRes.imported.isSecret
    ) {
      throw new Error(
        `defaults: name=${defRes.ok ? defRes.imported.name : ""} secret=${defRes.ok ? defRes.imported.isSecret : false} err=${defRes.ok ? "<nil>" : defRes.error}`,
      );
    }
    // A valid header is unchanged by the plain-document rule (Go v1.55.0).
    const validRes = ParseMarkdown(
      "valid.md",
      "---\ntype: item\nname: Kept\nkey: KEPT\ncategory: Notes\ntags: [a, b]\nsecret: false\nfield.City: Tehran\n---\nvalue\r\nline two",
    );
    if (!validRes.ok) {
      throw new Error(`valid header: ${validRes.error}`);
    }
    const v = validRes.imported;
    if (
      v.kind !== KindItem ||
      v.name !== "Kept" ||
      v.key !== "KEPT" ||
      v.categoryName !== "Notes" ||
      v.isSecret ||
      v.mode !== "" ||
      v.document !== ""
    ) {
      throw new Error("valid header parse mismatch");
    }
    if (v.tags.length !== 2 || v.tags[1] !== "b" || v.fields.length !== 1 || v.fields[0]!.name !== "City") {
      throw new Error("valid header tags/fields mismatch");
    }
    if (v.value !== "value\r\nline two") {
      throw new Error(`valid header body mismatch (len ${v.value.length})`);
    }
  });

  // §4 rules 2, 5 and 7 (Go v1.55.0 twin: TestParseMarkdownPlainDocument,
  // exchange_test.go:260): a .md that is not a Clavis file is a plain
  // document, stored as read — only the leading BOM goes; CRLF, blank
  // lines, trailing newlines and a later "---" all stay byte-exact.
  it("TestParseMarkdownPlainDocument", () => {
    const text = "# Title\r\n\r\nBody with: a colon\r\n\r\n---\r\nA rule, not a header.\r\n";
    const res = ParseMarkdown("C:\\notes\\My Prompt.md", "\ufeff" + text);
    if (!res.ok) {
      throw new Error(`plain document: ${res.error}`);
    }
    const imp = res.imported;
    if (imp.kind !== KindGroup || imp.mode !== ModeDocument) {
      throw new Error(`kind/mode = ${imp.kind}/${imp.mode}, want group/document`);
    }
    expect(imp.name, "name = the file name without folder or extension").toBe("My Prompt");
    expect(imp.isSecret, "a plain document must not be secret").toBe(false);
    if (imp.tags.length !== 0 || imp.key !== "" || imp.value !== "" || imp.lines.length !== 0 || imp.fields.length !== 0) {
      throw new Error("a plain document carries only its text");
    }
    if (imp.document !== text) {
      throw new Error(
        `document text changed: got len ${imp.document.length}, want ${text.length} (first diff at ${firstDiff(imp.document, text)})`,
      );
    }
    // One line, no newline at all.
    const one = ParseMarkdown("one.md", "Just one line");
    if (!one.ok || one.imported.document !== "Just one line" || one.imported.name !== "one") {
      throw new Error("single-line document mismatch");
    }
  });

  // §4 rule 5 (Go v1.55.0 twin: TestParseMarkdownFrontMatterWithoutType,
  // exchange_test.go:291): front matter that is not Clavis's (no "type:"
  // key) is part of the document and is kept — whether or not its fence is
  // ever closed.
  it("TestParseMarkdownFrontMatterWithoutType", () => {
    const closed = "---\ntitle: Weekly review\ntags: [work, js]\n---\n# Weekly review\nBody.\n";
    const closedRes = ParseMarkdown("weekly review.md", closed);
    if (!closedRes.ok) {
      throw new Error(`closed front matter: ${closedRes.error}`);
    }
    if (closedRes.imported.kind !== KindGroup || closedRes.imported.mode !== ModeDocument || closedRes.imported.name !== "weekly review") {
      throw new Error("closed front matter should be a document named after the file");
    }
    if (closedRes.imported.document !== closed || closedRes.imported.tags.length !== 0) {
      throw new Error(
        `closed front matter not kept whole: got len ${closedRes.imported.document.length}, want ${closed.length} (first diff at ${firstDiff(closedRes.imported.document, closed)})`,
      );
    }

    const open = "---\ntitle: Untitled\n# Heading\nBody: with a colon\n";
    const openRes = ParseMarkdown("untitled.md", open);
    if (!openRes.ok) {
      throw new Error(`unclosed front matter: ${openRes.error}`);
    }
    if (openRes.imported.mode !== ModeDocument || openRes.imported.document !== open) {
      throw new Error("unclosed front matter should still be a document kept whole");
    }
  });

  // Go v1.55.0 twin: TestTextProblem (exchange_test.go:315) — why a text
  // cannot become a document entry. The one row NOT mirrored is Go's
  // "a\xffb" (INVALID UTF-8 bytes): a JS string cannot hold invalid UTF-8
  // ("\xff" is U+00FF, valid text), and the mobile's reader decodes invalid
  // bytes to U+FFFD — which the U+FFFD row below already catches (the
  // contract's notText note). Go iterates its case map (order-random); the
  // mirror iterates a deterministic array of the same pairs.
  it("TestTextProblem", () => {
    const fn = (markdown as Record<string, unknown>)["TextProblem"];
    if (typeof fn !== "function") {
      throw new Error("TextProblem is not exported yet (the v1.55.0 markdown.ts port has not landed)");
    }
    const textProblem = fn as (text: string) => string;
    const cases: Array<[string, string]> = [
      ["", "empty"],
      ["\ufeff", "empty"],
      [" \n\t", ""], // whitespace is content
      ["\ufefftext", ""],
      ["سلام دنیا", ""],
      ["a\x00b", "notText"],
      ["\x00", "notText"],
      ["a\ufffdb", "notText"],
      ["\ufeff\x00", "notText"],
    ];
    for (const [text, want] of cases) {
      expect(textProblem(text), `TextProblem(len ${utf8len(text)}) = ${textProblem(text)}, want ${want}`).toBe(want);
    }
  });

  // Go v1.55.0 twin: TestBaseName (exchange_test.go:335) — an entry's name
  // for a file with no "name:" header. Go iterates its case map
  // (order-random); the mirror iterates a deterministic array.
  it("TestBaseName", () => {
    const fn = (markdown as Record<string, unknown>)["BaseName"];
    if (typeof fn !== "function") {
      throw new Error("BaseName is not exported yet (the v1.55.0 markdown.ts port has not landed)");
    }
    const baseName = fn as (fileName: string) => string;
    const cases: Array<[string, string]> = [
      ["prompt.md", "prompt"],
      ["C:\\notes\\My Prompt.md", "My Prompt"],
      ["/home/me/notes.txt", "notes"],
      ["archive.tar.md", "archive.tar"],
      [".md", ".md"],
      ["   .md", "Imported"],
      ["", "Imported"],
      ["   ", "Imported"],
      ["سلام.md", "سلام"],
      ["no-extension", "no-extension"],
    ];
    for (const [inName, want] of cases) {
      expect(baseName(inName), `BaseName(${JSON.stringify(inName)})`).toBe(want);
    }
  });

  // Go v1.55.0 twin: TestPlainDocumentNameIsTrimmed (exchange_test.go:569)
  // — a document's name comes from the file when the file has no header,
  // trimmed like a name typed in the app (the S1 review finding: " Notes.md"
  // used to become an entry with a leading space).
  it("TestPlainDocumentNameIsTrimmed", () => {
    const res = ParseMarkdown(" Notes.md", "# Title\n");
    if (!res.ok) {
      throw new Error(`ParseMarkdown: ${res.error}`);
    }
    expect(res.imported.name, "plain document name").toBe("Notes");
    const fm = ParseMarkdown("Obsidian.md", "---\ntitle: X\n---\nbody");
    if (!fm.ok) {
      throw new Error(`ParseMarkdown (front matter): ${fm.error}`);
    }
    expect(fm.imported.name, "front-matter document name").toBe("Obsidian");
  });

  /* ------------------------- TXT ------------------------- */

  it("TestTextRoundTrip", () => {
    // Item .txt = value only.
    const item = ExportItemText("the value\nsecond line");
    expect(item, "item txt export mismatch").toBe("the value\nsecond line");
    // Group .txt = KEY=value lines.
    const block = ExportGroupText([
      { key: "A", value: "1" },
      { key: "B", value: "two\nlines" },
    ]);
    const want = 'A=1\nB="two\\nlines"';
    if (block !== want) {
      throw new Error(`group txt export mismatch (len ${block.length} vs ${want.length})`);
    }
    // .txt import: dotenv → group, else → item.
    const imp = ParseText("env.txt", block);
    if (imp.kind !== KindGroup || imp.name !== "env" || imp.lines.length !== 2) {
      throw new Error("dotenv txt should import as a group named after the file");
    }
    expect(imp.lines[1].value, "member value round-trip failed").toBe("two\nlines");
    const imp2 = ParseText("note.txt", "just a note\nwith lines");
    if (imp2.kind !== KindItem || imp2.value !== "just a note\nwith lines" || !imp2.isSecret) {
      throw new Error("plain txt should import as a secret item");
    }
  });

  /* ------------------------- SafeFilename ------------------------- */

  it("TestSafeFilename", () => {
    const cases: { in: string; want: string }[] = [
      { in: "normal name", want: "normal name" },
      { in: 'a/b\\c:d*e?f"g<h>i|j', want: "a_b_c_d_e_f_g_h_i_j" },
      { in: "   spaced   ", want: "spaced" },
      { in: "...dots...", want: "dots" },
      { in: "CON", want: "CON_" },
      { in: "com1.txt", want: "com1.txt_" },
      { in: "", want: "export" },
      { in: "سلام", want: "سلام" },
    ];
    for (const c of cases) {
      expect(SafeFilename(c.in), `SafeFilename(${JSON.stringify(c.in)})`).toBe(c.want);
    }
  });

  /* ------------------------- Farsi / unicode ------------------------- */

  it("TestFarsiRoundTrip", () => {
    const v = "این یک متن فارسی است\nبا چند خط";
    const item: MdItem = {
      name: "پرامپت فارسی",
      key: "FARSI_PROMPT",
      value: v,
      note: "",
      categoryId: null,
      tags: ["فارسی"],
      isSecret: true,
      fields: [], // v1.17.0 §59
    };
    const body = ExportItemMarkdown(item, "Prompts");
    const res = ParseMarkdown("farsi.md", body);
    if (!res.ok) {
      throw new Error(`farsi parse: ${res.error}`);
    }
    const imp = res.imported;
    if (imp.value !== v || imp.name !== "پرامپت فارسی") {
      throw new Error(`farsi round-trip mismatch (value len ${imp.value.length} vs ${v.length})`);
    }
    if (imp.tags.length !== 1 || imp.tags[0] !== "فارسی") {
      throw new Error("farsi tag mismatch");
    }
  });

  // TestDedupeKeysCollisionWithExistingSuffix: a key like A_2 that already
  // exists must not be produced again for a later duplicate of A — the old
  // algorithm emitted A_2 twice, producing a group block with duplicate env
  // vars (data loss on round-trip).
  it("TestDedupeKeysCollisionWithExistingSuffix", () => {
    let got = DedupeKeys(["A", "A_2", "A"]);
    let want = ["A", "A_2", "A_3"];
    expect(got, "DedupeKeys").toEqual(want);

    got = DedupeKeys(["KEY", "", "KEY", "", "KEY"]);
    want = ["KEY", "KEY_2", "KEY_3", "KEY_4", "KEY_5"];
    expect(got, "DedupeKeys(empty mix)").toEqual(want);
  });

  /* ------------------- tolerant paste parsing (v1.6.0 §45) ------------------- */

  it("TestIsSkippablePasteLine", () => {
    const cases: Record<string, boolean> = {
      "": true,
      "   ": true,
      "\t": true,
      "# comment": true,
      "  # indented #2": true,
      "#tag not comment": true, // any # prefix is a comment, like .env
      "KEY=value": false,
      "GitHub token: x": false,
      "  - KEY=value": false,
      "line\r": false, // CR-stripped, still text
    };
    for (const [line, want] of Object.entries(cases)) {
      expect(
        IsSkippablePasteLine(line),
        `IsSkippablePasteLine(${JSON.stringify(line)})`,
      ).toBe(want);
    }
  });

  it("TestParseCredentialLine", () => {
    const cases: Record<string, { ok: boolean; name: string; key: string; val: string }> = {
      // Classic dotenv.
      "DATABASE_URL=postgres://db": {
        ok: true,
        name: "DATABASE_URL",
        key: "DATABASE_URL",
        val: "postgres://db",
      },
      // Spaced separator.
      "KEY = value": { ok: true, name: "KEY", key: "KEY", val: "value" },
      // Free-form left side with "=" becomes the name; key is auto.
      "GitHub token = ghp_123": {
        ok: true,
        name: "GitHub token",
        key: "GITHUB_TOKEN",
        val: "ghp_123",
      },
      // Colon lines: valid var name keeps itself…
      "DATABASE_URL: postgres://db": {
        ok: true,
        name: "DATABASE_URL",
        key: "DATABASE_URL",
        val: "postgres://db",
      },
      // …free-form becomes name + AutoKey.
      "GitHub token: ghp_123": {
        ok: true,
        name: "GitHub token",
        key: "GITHUB_TOKEN",
        val: "ghp_123",
      },
      // Markdown bullets and numbered lists.
      "- API_KEY=secret": { ok: true, name: "API_KEY", key: "API_KEY", val: "secret" },
      "* GitHub token: ghp_": {
        ok: true,
        name: "GitHub token",
        key: "GITHUB_TOKEN",
        val: "ghp_",
      },
      "• spacing = loose": { ok: true, name: "spacing", key: "spacing", val: "loose" },
      "3. PORT=8080": { ok: true, name: "PORT", key: "PORT", val: "8080" },
      "1) HOST=localhost": { ok: true, name: "HOST", key: "HOST", val: "localhost" },
      // Quoted values round-trip through the dotenv unescaper.
      'TOKEN="abc def"': { ok: true, name: "TOKEN", key: "TOKEN", val: "abc def" },
      // Not credentials.
      "# comment": { ok: false, name: "", key: "", val: "" },
      "just prose": { ok: false, name: "", key: "", val: "" },
      "My credentials:": { ok: false, name: "", key: "", val: "" }, // empty colon value = prose
      "https://api.example.com": { ok: false, name: "", key: "", val: "" }, // URL scheme is not a separator
      "=value": { ok: false, name: "", key: "", val: "" }, // empty name
      ": value": { ok: false, name: "", key: "", val: "" },
      "no separator": { ok: false, name: "", key: "", val: "" },
      "": { ok: false, name: "", key: "", val: "" },
      "   \t  ": { ok: false, name: "", key: "", val: "" },
    };
    for (const [line, w] of Object.entries(cases)) {
      const { ok, credential: c } = ParseCredentialLine(line);
      expect(ok, `ParseCredentialLine(${JSON.stringify(line)}) ok`).toBe(w.ok);
      if (!ok) {
        continue;
      }
      if (c.name !== w.name || c.key !== w.key || c.value !== w.val) {
        throw new Error(
          `ParseCredentialLine(${JSON.stringify(line)}) = {${c.name} ${c.key} ${c.value}}, want {${w.name} ${w.key} ${w.val}}`,
        );
      }
    }
  });

  it("TestParseCredentialBlock", () => {
    const text =
      "# project credentials\n" +
      "\n" +
      "DATABASE_URL=postgres://localhost/app\n" +
      "GitHub token: ghp_abc123\n" +
      "- STRIPE_KEY = sk_test_456\n" +
      "not a credential line\n" +
      "GitHub token: ghp_dup\n" +
      "1. PORT=8080\n";
    const { creds, bad } = ParseCredentialBlock(text);
    expect(bad, `bad = ${bad}, want 1 (only the prose line)`).toBe(1);
    if (creds.length !== 5) {
      throw new Error(`creds = ${creds.length}, want 5`);
    }
    const want = [
      { name: "DATABASE_URL", key: "DATABASE_URL", val: "postgres://localhost/app" },
      { name: "GitHub token", key: "GITHUB_TOKEN", val: "ghp_abc123" },
      { name: "STRIPE_KEY", key: "STRIPE_KEY", val: "sk_test_456" },
      { name: "GitHub token", key: "GITHUB_TOKEN_2", val: "ghp_dup" }, // deduped
      { name: "PORT", key: "PORT", val: "8080" },
    ];
    for (let i = 0; i < want.length; i++) {
      const w = want[i];
      if (creds[i].name !== w.name || creds[i].key !== w.key || creds[i].value !== w.val) {
        throw new Error(
          `creds[${i}] = {${creds[i].name} ${creds[i].key} ${creds[i].value}}, want {${w.name} ${w.key} ${w.val}}`,
        );
      }
    }
  });

  // The user-reported bug (v1.6.0 §45): a paste of colon-style credentials used
  // to parse to ZERO items — the block parser must never produce an empty group
  // out of non-empty input that carries credentials.
  it("TestParseCredentialBlockNeverEmptyForRealPastes", () => {
    const blocks = [
      "GitHub token: ghp_abc\nOpenAI key: sk-xyz",
      "- GitHub token: ghp_abc\n- Notion token: secret_x",
      "API_KEY = value with spaces\nANOTHER=1",
    ];
    for (const b of blocks) {
      const { creds } = ParseCredentialBlock(b);
      if (creds.length === 0) {
        throw new Error(
          `ParseCredentialBlock(${JSON.stringify(b)}) found no credentials — this is the empty-group bug`,
        );
      }
    }
  });
});

// exchange_test.go:38 — first up to 8 units of a value, for failure messages
// only (Go slices bytes; both forms appear exclusively in error text).
function firstByte(s: string): string {
  if (s.length > 8) {
    return s.slice(0, 8) + "…";
  }
  return s;
}

// exchange_test.go:176 — first differing offset (Go compares bytes, JS code
// units; used exclusively in failure messages).
function firstDiff(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) {
    i++;
  }
  return i;
}

// Go len(string) — UTF-8 BYTES (the M1 parity note: the desktop counts
// bytes, never JS code units). Used in TestTextProblem's labels.
const utf8 = new TextEncoder();
function utf8len(s: string): number {
  return utf8.encode(s).length;
}
