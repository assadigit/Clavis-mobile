/**
 * CLAVIS-mobile — the Markdown detection test (docs/specs/
 * markdown-import-and-preview.md §6, session M2 — the MIRROR of the
 * desktop's editors/markdown-detect.test.ts, its DECISIONS §217/§218
 * there; this round's probe record is DECISIONS §189 here). Every case of
 * the desktop suite is ported with the same intent and the same fixtures:
 * the §6 "Is Markdown" rule order (rich → KEY=value block → heading →
 * fence → two-of-five signs), the .env carve-out, the image/setext
 * non-signs, and the byte-exact front-matter split. The ONE adaptation:
 * the desktop's isRichDoc rule is the mobile's IsRichDocument from
 * @clavis/core (the same sentinel check the stub imports), so the rich
 * fixture is BUILT from the real RichSentinel — never a hand-typed copy
 * that could drift from the stored shape.
 *
 * Beyond the mirror: markdownByteLength/markdownOverLimit — the limit
 * seam the desktop computes inline in its consumers (document-panel.tsx:79
 * / document-full-editor.tsx) and the mobile contract exposes as two pure
 * functions (§189); their byte readings (Persian UTF-8, the lone
 * surrogate) are the §189 Hermes probe's own numbers. Pure synthetic
 * strings only — no fixtures, no secrets, node-pure under the D36
 * discipline.
 */

import { describe, expect, it } from "vitest";

import { RichSentinel } from "@clavis/core";

import {
  MARKDOWN_PREVIEW_LIMIT_BYTES,
  isEnvStyleBlock,
  isMarkdownDoc,
  markdownByteLength,
  markdownOverLimit,
  splitFrontMatter,
} from "./markdownDetect";

describe("MARKDOWN_PREVIEW_LIMIT_BYTES", () => {
  it("is the tested 100 KB size mirrored from the desktop's §217 (102_400 bytes)", () => {
    expect(MARKDOWN_PREVIEW_LIMIT_BYTES).toBe(100 * 1024);
  });
});

describe("isMarkdownDoc — headings (§6 rule 3)", () => {
  it("one ATX heading is enough", () => {
    expect(isMarkdownDoc("# T")).toBe(true);
    expect(isMarkdownDoc("###### t")).toBe(true);
    expect(isMarkdownDoc("   # T")).toBe(true); // up to 3 leading spaces
  });

  it("a hash without a space, or seven hashes, is not a heading", () => {
    expect(isMarkdownDoc("#nospace")).toBe(false);
    expect(isMarkdownDoc("####### seven")).toBe(false);
    expect(isMarkdownDoc("    # four spaces")).toBe(false); // 4 spaces: beyond the allowance
  });

  it("a setext underline is not a heading (only ATX counts, per §6)", () => {
    expect(isMarkdownDoc("Title\n=====")).toBe(false);
  });
});

describe("isMarkdownDoc — fenced code (§6 rule 4)", () => {
  it("a fenced code block is Markdown, backticks or tildes", () => {
    expect(isMarkdownDoc("```js\nconst x = 1;\n```")).toBe(true);
    expect(isMarkdownDoc("~~~\nplain code\n~~~")).toBe(true);
  });

  it("KEY=value lines inside a fence are still Markdown (the fence wins)", () => {
    expect(isMarkdownDoc("```env\nKEY=value\nOTHER=2\n```")).toBe(true);
    expect(isMarkdownDoc("# Config\n\n```env\nKEY=value\n```")).toBe(true);
  });
});

describe("isMarkdownDoc — two different signs are enough (§6 rule 5)", () => {
  it("list + bold", () => {
    expect(isMarkdownDoc("- item with **bold**\n- plain item")).toBe(true);
  });

  it("quote + table", () => {
    expect(isMarkdownDoc("> a quoted line\n\n| a | b |\n| - | - |")).toBe(true);
  });

  it("link + quote", () => {
    expect(isMarkdownDoc("> see the [docs](https://example.com)")).toBe(true);
  });

  it("bold + table", () => {
    expect(isMarkdownDoc("**note**: see the table\n\n| a | b |\n| --- | --- |")).toBe(true);
  });

  it("ordered markers count as the list sign", () => {
    expect(isMarkdownDoc("1. first step\n2. second step")).toBe(false); // still one sign
    expect(isMarkdownDoc("1) first step\n\n> a quote")).toBe(true); // list + quote
  });
});

describe("isMarkdownDoc — one sign alone is not enough", () => {
  it("each of the five signs alone is not Markdown", () => {
    expect(isMarkdownDoc("- one\n- two\n- three")).toBe(false); // list only
    expect(isMarkdownDoc("A line with **bold** words.")).toBe(false); // bold only
    expect(isMarkdownDoc("> first quoted line\n> second quoted line")).toBe(false); // quote only
    expect(isMarkdownDoc("| a | b |\n| --- | --- |\n| 1 | 2 |")).toBe(false); // table only
    expect(isMarkdownDoc("Please read the [docs](https://example.com).")).toBe(false); // link only
  });

  it("an image is not a link sign — it carries no styling weight", () => {
    expect(isMarkdownDoc("![alt text](https://example.com/img.png)")).toBe(false);
    /* A text link beside an image is still ONE sign (link), not two. */
    expect(
      isMarkdownDoc("![img](https://example.com/a.png) and [text](https://example.com/b.png)"),
    ).toBe(false);
  });
});

describe("isMarkdownDoc — the .env case (§6 rule 2)", () => {
  it("a dotenv block (keys, comments, blanks) is not Markdown", () => {
    expect(isMarkdownDoc("# database settings\nHOST=localhost\n\nPORT=5432")).toBe(false);
  });

  it("a dotenv with indented keys is still env-style", () => {
    expect(isMarkdownDoc("  # indented comment\n  HOST=localhost\n  PORT=5432")).toBe(false);
  });

  it("a CRLF dotenv is still env-style", () => {
    expect(isMarkdownDoc("# note\r\nHOST=localhost\r\nPORT=5432\r\n")).toBe(false);
  });

  it("a single KEY=value line, alone or with prose, is not a block", () => {
    expect(isMarkdownDoc("KEY=value")).toBe(false); // needs at least 2 key lines
    expect(isMarkdownDoc("KEY=value\njust some prose here")).toBe(false);
  });
});

describe("isMarkdownDoc — never Markdown", () => {
  it("rich documents (the real RichSentinel shape), plain prose and the empty string", () => {
    expect(isMarkdownDoc(RichSentinel + "<div>x</div>")).toBe(false);
    expect(isMarkdownDoc("This is just a plain sentence.\nAnother plain line.")).toBe(false);
    expect(isMarkdownDoc("")).toBe(false);
  });
});

describe("isEnvStyleBlock — the §6 KEY=value block", () => {
  it("keys + comments + blanks form an env block", () => {
    expect(isEnvStyleBlock("# database\nHOST=localhost\n\nPORT=5432")).toBe(true);
    expect(isEnvStyleBlock("HOST=localhost\nPORT=5432")).toBe(true);
  });

  it("leading whitespace before keys is allowed", () => {
    expect(isEnvStyleBlock("  KEY=value\n\tOTHER=2")).toBe(true);
  });

  it("a prose line breaks the block", () => {
    expect(isEnvStyleBlock("KEY=value\njust some prose\nOTHER=2")).toBe(false);
  });

  it("a fence line breaks the block (so embedded KEY=value stays Markdown)", () => {
    expect(isEnvStyleBlock("```env\nKEY=value\nOTHER=2\n```")).toBe(false);
  });

  it("fewer than two key lines is not a block", () => {
    expect(isEnvStyleBlock("KEY=value")).toBe(false);
  });

  it("comments alone are not a block (no key lines)", () => {
    expect(isEnvStyleBlock("# just comments\n# no keys at all")).toBe(false);
  });
});

describe("splitFrontMatter", () => {
  it("splits a simple block: front between the fences, body after them", () => {
    expect(splitFrontMatter("---\ntitle: x\n---\n\n# H")).toEqual({
      front: "title: x",
      body: "\n# H",
    });
  });

  it("no opening fence: null + the whole text", () => {
    const text = "# Just a doc\n\nSome text.";
    expect(splitFrontMatter(text)).toEqual({ front: null, body: text });
  });

  it("an unclosed --- block is not front matter: null + the whole text", () => {
    const text = "---\ntitle: x\nnever closes";
    expect(splitFrontMatter(text)).toEqual({ front: null, body: text });
  });

  it("empty front (fences directly on each other) reads as null", () => {
    expect(splitFrontMatter("---\n---\n# H")).toEqual({ front: null, body: "# H" });
  });

  it("preserves a CRLF body byte-exact (\\r inside lines survives)", () => {
    expect(splitFrontMatter("---\r\ntitle: x\r\n---\r\nline one\r\nline two\r")).toEqual({
      front: "title: x\r",
      body: "line one\r\nline two\r",
    });
  });

  it("a --- line after a paragraph is not an opening fence", () => {
    const text = "Some intro\n---\nmore text";
    expect(splitFrontMatter(text)).toEqual({ front: null, body: text });
  });

  it("the closing fence may be padded (a line that trims to ---)", () => {
    expect(splitFrontMatter("---\ntitle: x\n  ---  \nbody")).toEqual({
      front: "title: x",
      body: "body",
    });
  });
});

/* ── the mobile-only limit seam — markdownByteLength/markdownOverLimit.
   The desktop's detect module stops at the constant and its consumers
   compute the bytes inline; the mobile contract (§189) exposes the seam
   pure so the renderer, the document screen and the editor sheet all
   share ONE reading. ──────────────────────────────────────────────────── */

describe("markdownByteLength — the UTF-8 byte size the limit counts", () => {
  it("empty is 0; ASCII is one byte per character", () => {
    expect(markdownByteLength("")).toBe(0);
    expect(markdownByteLength("abcdef")).toBe(6);
  });

  it("Persian text counts its UTF-8 bytes («سلام» = 8 — the §189 Hermes probe's own number)", () => {
    expect(markdownByteLength("سلام")).toBe(8);
  });

  it("a lone surrogate encodes to 3 bytes (Go len() parity, the textEncoder precedent)", () => {
    expect(markdownByteLength("\uD800")).toBe(3);
  });
});

describe("markdownOverLimit — §6's tested size", () => {
  it("a document AT the limit is not over it; one byte more is", () => {
    expect(markdownOverLimit("x".repeat(MARKDOWN_PREVIEW_LIMIT_BYTES))).toBe(false);
    expect(markdownOverLimit("x".repeat(MARKDOWN_PREVIEW_LIMIT_BYTES + 1))).toBe(true);
  });

  it("counts UTF-8 bytes, not characters — a 51,200-character Persian document sits exactly at 100 KB", () => {
    expect(markdownOverLimit("س".repeat(51200))).toBe(false); // 51,200 × 2 bytes = 102_400
    expect(markdownOverLimit("س".repeat(51201))).toBe(true);
  });
});
