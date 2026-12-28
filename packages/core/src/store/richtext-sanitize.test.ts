/**
 * CLAVIS — the node-pure rich-text sanitizer test (W5 round, v0.29.0).
 * Ports the applicable cases from the desktop's
 * `frontend/src/components/clavis/editors/rich-text.test.ts` (v1.15.0,
 * DECISIONS §57) — escapeHtml, plainToRich, the sanitize keeplist/drop/
 * unwrap/style rules, richHasFormatting — plus the scanner-fidelity pins
 * the DOM-free port adds (drop-with-content balance, malformed-input
 * recovery, the sentinel reuse). FAKE data only.
 */
import { describe, expect, it } from "vitest";
import { RichSentinel } from "./richdoc";
import {
  escapeHtml,
  htmlFromRichDoc,
  isRichDoc,
  plainToRich,
  richHasFormatting,
  sanitizeRichHtml,
} from "./richtext-sanitize";

describe("escapeHtml", () => {
  it("escapes the five significant characters (rich-text.test.ts:171)", () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  });

  it("is byte-identical for the entity vocabulary the editor produces", () => {
    expect(escapeHtml("< > & \" '")).toBe("&lt; &gt; &amp; &quot; &#39;");
    // & first, so an already-escaped ampersand is not double-hit.
    expect(escapeHtml("a &amp; b")).toBe("a &amp;amp; b");
  });
});

describe("plainToRich", () => {
  it("maps the empty string to empty HTML (rich-text.test.ts:41)", () => {
    expect(plainToRich("")).toBe("");
  });

  it("wraps each line in a div, empty lines get a br (rich-text.test.ts:45)", () => {
    expect(plainToRich("one\ntwo")).toBe("<div>one</div><div>two</div>");
    expect(plainToRich("a\n\nb")).toBe("<div>a</div><div><br></div><div>b</div>");
  });

  it("escapes HTML in the text (rich-text.test.ts:50)", () => {
    expect(plainToRich(`<b> & "q" 'p'`)).toBe(
      `<div>&lt;b&gt; &amp; &quot;q&quot; &#39;p&#39;</div>`,
    );
  });

  it("round-trips through the sanitizer untouched (clean input is its own canonical form)", () => {
    const html = plainToRich("one\ntwo\n\nthree");
    expect(sanitizeRichHtml(html)).toBe(html);
  });

  it("keeps CRLF and lone CR as plain text characters (no split but no loss either)", () => {
    // plainToRich splits on \n only — \r stays inside the line, exactly as
    // the desktop's split("\n") does; the escaped output proves no loss.
    expect(plainToRich("a\r\nb")).toBe(`<div>a\r</div><div>b</div>`);
  });
});

describe("sanitizeRichHtml — the keeplist", () => {
  it("keeps the editor's own vocabulary untouched (rich-text.test.ts:112)", () => {
    const html =
      '<div style="text-align: center">title</div><div><b>bold</b> <i>it</i> <u>un</u> <s>st</s></div><ul><li>one</li></ul>';
    expect(sanitizeRichHtml(html)).toBe(html);
  });

  it("maps the empty string to the empty string and keeps the vocabulary bare (rich-text.test.ts:141)", () => {
    expect(sanitizeRichHtml("")).toBe("");
    expect(sanitizeRichHtml("<p>a</p><ol><li>x</li></ol><strong>y</strong><em>z</em><span>w</span><strike>s</strike>")).toBe(
      "<p>a</p><ol><li>x</li></ol><strong>y</strong><em>z</em><span>w</span><strike>s</strike>",
    );
  });
});

describe("sanitizeRichHtml — drop with content", () => {
  it("drops scripts and their content entirely (rich-text.test.ts:118)", () => {
    expect(sanitizeRichHtml("<div>safe</div><script>alert(1)</script>")).toBe("<div>safe</div>");
  });

  it("drops iframes and their content (rich-text.test.ts:119)", () => {
    expect(sanitizeRichHtml('<div>x</div><iframe src="https://evil.example"></iframe>')).toBe("<div>x</div>");
  });

  it("drops style, object, embed, link, meta and title with their content", () => {
    expect(sanitizeRichHtml("<div>a<style>p{color:red}</style>b</div>")).toBe("<div>ab</div>");
    expect(sanitizeRichHtml('<object data="x"><param name="p"></object>')).toBe("");
    expect(sanitizeRichHtml('<embed src="x"/><div>k</div>')).toBe("<div>k</div>");
    expect(sanitizeRichHtml('<link rel="stylesheet" href="x"/><div>k</div>')).toBe("<div>k</div>");
    expect(sanitizeRichHtml("<div><title>t</title>body</div>")).toBe("<div>body</div>");
    expect(sanitizeRichHtml("<meta charset=\"utf-8\"/>keep")).toBe("keep");
  });

  it("swallows nested content inside a dropped container (the balance)", () => {
    // The scanner-fidelity pin: a dropped container swallows even kept
    // markup inside it — children go too (the DOM remove() semantics).
    expect(sanitizeRichHtml("<div><script><div>inner</div></script>kept</div>")).toBe("<div>kept</div>");
  });
});

describe("sanitizeRichHtml — unwrap", () => {
  it("unwraps tags outside the allowlist but keeps their text (rich-text.test.ts:123)", () => {
    expect(sanitizeRichHtml('<div><a href="https://x.example">link</a> tail</div>')).toBe("<div>link tail</div>");
    expect(sanitizeRichHtml("<h1>Heading</h1>")).toBe("Heading");
  });

  it("keeps the children of unwrapped containers as structure (not flattened to text)", () => {
    // <section> is unwrapped; the <div> inside it survives as structure —
    // replaceWith(...childNodes) keeps the subtree, the desktop's rule.
    expect(sanitizeRichHtml("<section><div>a</div><div>b</div></section>")).toBe("<div>a</div><div>b</div>");
  });

  it("drops the closing tag of an unwrapped element (its children were kept)", () => {
    expect(sanitizeRichHtml("<h2>bold <b>words</b></h2>")).toBe("bold <b>words</b>");
  });
});

describe("sanitizeRichHtml — attributes", () => {
  it("removes every attribute except the allowed style properties (rich-text.test.ts:128)", () => {
    expect(sanitizeRichHtml('<div onclick="evil()" class="x" id="y">t</div>')).toBe("<div>t</div>");
    expect(sanitizeRichHtml('<span onmouseover="evil()">t</span>')).toBe("<span>t</span>");
  });

  it("keeps only alignment/weight/style/decoration declarations in style (rich-text.test.ts:133)", () => {
    expect(sanitizeRichHtml('<div style="text-align: right; background: url(x); color: red">t</div>')).toBe(
      '<div style="text-align: right">t</div>',
    );
  });

  it("removes the style attribute entirely when nothing survives the filter", () => {
    expect(sanitizeRichHtml('<div style="background-image: url(https://evil.example/x)">t</div>')).toBe("<div>t</div>");
    expect(sanitizeRichHtml('<b style="text-align: center">t</b>')).toBe("<b>t</b>"); // style only on div/p/span/li
  });

  it("keeps allowed style values on span and li, filtered", () => {
    expect(sanitizeRichHtml('<span style="font-weight: 700">t</span>')).toBe('<span style="font-weight: 700">t</span>');
    expect(sanitizeRichHtml('<li style="text-decoration-line: underline">t</li>')).toBe(
      '<li style="text-decoration-line: underline">t</li>',
    );
  });

  it("rejects non-keyword style values through STYLE_VALUE_RE (urls/expressions never survive)", () => {
    expect(sanitizeRichHtml('<div style="text-align: center;background:url(javascript:1)">t</div>')).toBe(
      '<div style="text-align: center">t</div>',
    );
    expect(sanitizeRichHtml('<div style="font-weight: bold;">t</div>')).toBe('<div style="font-weight: bold">t</div>');
  });

  it("reads single-quoted style exactly like double-quoted (hand-edited vault tolerance)", () => {
    expect(sanitizeRichHtml("<div style='text-align: left'>t</div>")).toBe('<div style="text-align: left">t</div>');
  });
});

describe("sanitizeRichHtml — malformed input recovery", () => {
  it("keeps a stray < that opens no tag as text", () => {
    expect(sanitizeRichHtml("a < b")).toBe("a < b");
  });

  it("drops an unterminated tag whole (nothing after a tag-in-progress renders)", () => {
    expect(sanitizeRichHtml("<div>ok</div><div class=\"x")).toBe("<div>ok</div>");
  });

  it("keeps text and entities verbatim (never rewrites the words)", () => {
    expect(sanitizeRichHtml("<div>a &amp; b &lt;c&gt;</div>")).toBe("<div>a &amp; b &lt;c&gt;</div>");
  });
});

describe("richHasFormatting (rich-text.test.ts:146)", () => {
  it("is false for empty and structure-only HTML", () => {
    expect(richHasFormatting("")).toBe(false);
    expect(richHasFormatting(plainToRich("just\ntext\nlines"))).toBe(false);
  });

  it("is true for inline formatting, lists and alignment", () => {
    expect(richHasFormatting("<div><b>bold</b></div>")).toBe(true);
    expect(richHasFormatting("<ul><li>one</li></ul>")).toBe(true);
    expect(richHasFormatting('<div style="text-align: center">c</div>')).toBe(true);
  });

  it("is false after sanitization strips the formatting away", () => {
    expect(richHasFormatting('<h1 onclick="x()">t</h1>')).toBe(false); // unwrapped to text
    expect(richHasFormatting("<script>alert(1)</script>")).toBe(false); // dropped whole
    expect(richHasFormatting("<div>t</div>")).toBe(false); // structure only
  });
});

describe("the sentinel reuse (./richdoc, never duplicated)", () => {
  it("marks and unwraps rich documents through the shared RichSentinel", () => {
    const doc = RichSentinel + "<div>hello</div>";
    expect(isRichDoc(doc)).toBe(true);
    expect(isRichDoc("plain text")).toBe(false);
    expect(htmlFromRichDoc(doc)).toBe("<div>hello</div>");
    expect(htmlFromRichDoc("plain text")).toBe("plain text");
  });

  it("is not forged by a plain paste of the comment (only a prefix marks rich)", () => {
    expect(isRichDoc(`intro\n${RichSentinel}\nrest`)).toBe(false);
  });
});

describe("§178 U2 — the mark keeplist (the highlighter's serialization)", () => {
  it("keeps <mark> byte-exact (the phone's own round-trip)", () => {
    expect(sanitizeRichHtml("<div><mark>lit</mark> plain</div>")).toBe("<div><mark>lit</mark> plain</div>");
    expect(sanitizeRichHtml("<mark>a</mark>")).toBe("<mark>a</mark>");
    expect(sanitizeRichHtml("<div><b><mark>x</mark></b></div>")).toBe("<div><b><mark>x</mark></b></div>");
    expect(sanitizeRichHtml("<ul><li><mark>one</mark></li></ul>")).toBe("<ul><li><mark>one</mark></li></ul>");
  });

  it("strips mark's attributes (mark renders bare, like the other inline tags)", () => {
    expect(sanitizeRichHtml('<mark class="x">a</mark>')).toBe("<mark>a</mark>");
    expect(sanitizeRichHtml('<mark style="background: yellow">a</mark>')).toBe("<mark>a</mark>");
  });

  it("unwraps unknown tags around a mark; drops scripts with their content as ever", () => {
    expect(sanitizeRichHtml("<div><mark>keep</mark><h1>drop</h1></div>")).toBe("<div><mark>keep</mark>drop</div>");
    expect(sanitizeRichHtml("<div><script>bad()</script><mark>safe</mark></div>")).toBe("<div><mark>safe</mark></div>");
  });

  it("richHasFormatting counts a mark (a highlight IS formatting)", () => {
    expect(richHasFormatting("<div><mark>lit</mark></div>")).toBe(true);
  });
});
