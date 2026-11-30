/**
 * CLAVIS — rich-document plain-text conversion tests (v1.15.0, DECISIONS
 * §57). Port of internal/store/richdoc_test.go (desktop v1.16.0), which
 * mirrors frontend/src/components/clavis/editors/rich-text.test.ts case for
 * case: the core's DocumentPlainText and the editor's richToPlain are
 * rule-identical by contract, so copies, stats and the editor's live numbers
 * can never disagree. Plain documents must come back VERBATIM (§40
 * byte-exact). FAKE data only.
 */
import { describe, expect, it } from "vitest";
import { DocumentPlainText, IsRichDocument, RichSentinel } from "./richdoc";

describe("richdoc", () => {
  it("TestIsRichDocument", () => {
    expect(IsRichDocument(RichSentinel + "<div>x</div>"), "sentinel-prefixed document should be rich").toBe(true);
    expect(IsRichDocument("NAME=value"), "plain document must not be rich").toBe(false);
    /* Only a PREFIX marks rich mode — the comment pasted mid-document (a
       plain paste of a Clavis export, say) stays plain. */
    expect(IsRichDocument("intro\n" + RichSentinel + "\nrest"), "mid-document sentinel must not flip the mode").toBe(false);
  });

  it("TestDocumentPlainTextVerbatimForPlain", () => {
    const docs = [
      "",
      "single line",
      "FAKE credentials\nCLOUDFLARE_API_TOKEN=FAKE-token\n\n# rotate every 90 days\n",
      "emoji 🎉 and <b> literal tags in a plain doc",
    ];
    for (const doc of docs) {
      expect(DocumentPlainText(doc), `plain document changed:\n got ${JSON.stringify(DocumentPlainText(doc))}\nwant ${JSON.stringify(doc)}`).toBe(doc);
    }
  });

  it("TestDocumentPlainTextConversion", () => {
    const cases: Array<{ name: string; in: string; want: string }> = [
      { name: "empty rich", in: RichSentinel, want: "" },
      { name: "one line", in: RichSentinel + "<div>hello</div>", want: "hello" },
      { name: "div per line", in: RichSentinel + "<div>a</div><div>b</div>", want: "a\nb" },
      { name: "blank line round-trip", in: RichSentinel + "<div>a</div><div><br></div><div>b</div>", want: "a\n\nb" },
      { name: "inline formatting stripped", in: RichSentinel + "<div><b>bold</b> and <i>italic</i></div>", want: "bold and italic" },
      { name: "entities unescaped", in: RichSentinel + "<div>a &amp; b &lt;c&gt;</div>", want: "a & b <c>" },
      { name: "alignment dropped", in: RichSentinel + `<div style="text-align: center">title</div>`, want: "title" },
      { name: "lists become lines", in: RichSentinel + "<ul><li>one</li><li>two</li></ul>", want: "one\ntwo" },
      { name: "nested blocks collapse", in: RichSentinel + "<div><div>deep</div></div>", want: "deep" },
      { name: "paragraphs", in: RichSentinel + "<p>one</p><p>two</p>", want: "one\ntwo" },
      { name: "emoji survive", in: RichSentinel + "<div>ship it 🚀</div>", want: "ship it 🚀" },
      { name: "unknown tags dropped, text kept", in: RichSentinel + "<div><span>words</span></div>", want: "words" },
    ];
    for (const c of cases) {
      expect(DocumentPlainText(c.in), `${c.name}:\n got ${JSON.stringify(DocumentPlainText(c.in))}\nwant ${JSON.stringify(c.want)}`).toBe(c.want);
    }
  });

  /*
   * The exact plain → rich → plain round-trip the frontend performs when a
   * plain document is flipped to rich mode and back without edits.
   */
  it("TestDocumentPlainTextRoundTrip", () => {
    const plains = [
      "single line",
      "one\ntwo\nthree",
      "blank\n\nline",
      'symbols < > & " \' done',
      "emoji 🎉 and ✅ characters",
    ];
    for (const plain of plains) {
      const rich = RichSentinel + plainToRichHTML(plain);
      expect(DocumentPlainText(rich), `round-trip changed the document:\n got ${JSON.stringify(DocumentPlainText(rich))}\nwant ${JSON.stringify(plain)}`).toBe(plain);
    }
  });
});

/* plainToRichHTML mirrors the frontend's plainToRich (one div per line,
 * empty line → <br>, HTML-escaped text) — the test's conversion oracle,
 * kept inline so the test explains itself without frontend code
 * (richdoc_test.go:90). */
function plainToRichHTML(text: string): string {
  const b: string[] = [];
  for (const line of text.split("\n")) {
    if (line === "") {
      b.push("<div><br></div>");
      continue;
    }
    b.push("<div>");
    b.push(escapeHTML(line));
    b.push("</div>");
  }
  return b.join("");
}

/* The Go test's replacer (richdoc_test.go:105): note &#39; for the
 * apostrophe and &quot; for the quote — the frontend's escapeHtml forms,
 * NOT Go's html.EscapeString (&#34;) — single pass, & first so the output
 * is never re-escaped. */
function escapeHTML(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
