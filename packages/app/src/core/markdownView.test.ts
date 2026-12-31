/**
 * M2 (the markdown-import spec's mobile round) — the styled Markdown
 * view's source pins: the pinned parse stack and its parse → runSync
 * order, the two safety rules (raw XML prints verbatim; nothing
 * navigates), the fenced code's fixed LTR seat + its caller-gated copy
 * affordance, the per-block first-strong direction with the web-only
 * `dir` prop, the front-matter split, every t.markdown key, and the
 * sc() discipline. The desktop pinned its view with component tests; the
 * mobile's suite pins the same contract surfaces through source scans
 * (the loginSheet.test.ts / folderImportSheet.test.ts pattern) because
 * the component's import graph carries React Native, which the node test
 * environment cannot load — the live render is the harness's half (the
 * lead's react-native-web capture walk).
 *
 * The negative pins (no rehype-raw, no Linking, …) run over the
 * COMMENT-STRIPPED text: the header's own safety documentation names the
 * banned things, and only a CODE occurrence is a violation.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appStringsFor } from "../strings";

const here = dirname(fileURLToPath(import.meta.url));
const src = (rel: string) => readFileSync(join(here, rel), "utf8");

const view = src("../ui/MarkdownView.tsx");

/** Strips // and /* … *​/ comments (check-tokens.mjs's own per-line state
 *  machine — the negative pins police code, not documentation). */
function stripComments(text: string): string {
  let inBlock = false;
  return text
    .split("\n")
    .map((rawLine) => {
      let code = "";
      let rest = rawLine;
      while (rest.length > 0) {
        if (inBlock) {
          const end = rest.indexOf("*/");
          if (end === -1) {
            rest = "";
          } else {
            inBlock = false;
            rest = rest.slice(end + 2);
          }
        } else {
          const start = rest.search(/\/\*|\/\//);
          if (start === -1) {
            code += rest;
            rest = "";
          } else if (rest[start] === "/" && rest[start + 1] === "/") {
            rest = "";
          } else {
            code += rest.slice(0, start);
            inBlock = true;
            rest = rest.slice(start + 2);
          }
        }
      }
      return code;
    })
    .join("\n");
}

/** Strips every name(...) call's ARGUMENT (balanced parens, whole text) —
 *  check-tokens.mjs's stripCalls, so the sc() discipline check agrees
 *  with the gate the build runs. */
function stripCallArgs(text: string, name: string): string {
  let out = text;
  let from = 0;
  for (;;) {
    const idx = out.indexOf(`${name}(`, from);
    if (idx === -1) break;
    let depth = 0;
    let end = -1;
    for (let i = idx + name.length; i < out.length; i++) {
      const ch = out[i];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    out = out.slice(0, idx) + `${name}()` + out.slice(end + 1);
    from = idx + name.length + 2;
  }
  return out;
}

const codeText = stripComments(view);
const codeArm = view.slice(view.indexOf("function renderCode"), view.indexOf("function renderTable"));
const tableArm = view.slice(view.indexOf("function renderTable"), view.indexOf("/* ── The component"));
const linkArm = view.slice(view.indexOf('case "link": {'), view.indexOf('case "linkReference":'));
const blockHtmlArm = view.slice(view.indexOf("Flow-level raw HTML"), view.indexOf('case "table":'));

describe("M2 — the styled Markdown view (the desktop's markdown-view.tsx twin)", () => {
  it("the pinned parse stack: unified + remark-parse + remark-gfm + remark-breaks, exact pins, and NO react-markdown (§7 M2: the RN arm draws its own seats)", () => {
    /* The same family the desktop's react-markdown 10.1.0 drives internally,
       at exactly the versions it resolves (DECISIONS §189 — no carets, every
       release ≥14 days old). Pinning the imports by name keeps the renderer
       on the probed pipeline; pinning package.json keeps the pins pinned. */
    expect(view).toContain('import { unified } from "unified";');
    expect(view).toContain('import remarkParse from "remark-parse";');
    expect(view).toContain('import remarkGfm from "remark-gfm";');
    expect(view).toContain('import remarkBreaks from "remark-breaks";');
    const pkg = JSON.parse(src("../../package.json")) as { dependencies: Record<string, string> };
    expect(pkg.dependencies["unified"], "the probed unified pin").toBe("11.0.5");
    expect(pkg.dependencies["remark-parse"], "the probed remark-parse pin").toBe("11.0.0");
    expect(pkg.dependencies["remark-gfm"], "the probed remark-gfm pin").toBe("4.0.1");
    expect(pkg.dependencies["remark-breaks"], "the probed remark-breaks pin").toBe("4.0.0");
    /* react-markdown renders DOM components — the mobile arm never carries it. */
    expect(pkg.dependencies["react-markdown"]).toBeUndefined();
  });

  it("the pipeline is parse → runSync, memoized on the text — remark-breaks is a TRANSFORM: parse alone leaves soft breaks unpromoted (DECISIONS §189)", () => {
    /* The load-bearing order the probe found: remark-breaks 4.0.0 walks the
       mdast at run time, so .parse() alone would swallow every soft break;
       runSync is the desktop's react-markdown order, verbatim. */
    expect(view).toContain("const processor = unified().use(remarkParse).use(remarkGfm).use(remarkBreaks);");
    expect(view).toContain("const tree = processor.runSync(processor.parse(body)) as MdNode;");
    /* The parse is memoized on the text ALONE — the editor re-renders per
       keystroke, and an unchanged document never re-parses. */
    expect(view).toContain("const parsed = useMemo(() => {");
    expect(view).toContain("}, [text]);");
  });

  it("the two safety rules: raw XML-style tags print their value verbatim (no rehype-raw, no dangerouslySetInnerHTML) and nothing navigates (no Image, no Linking, no anchor)", () => {
    /* Rule 1 — the §217/§189 raw-XML posture: an mdast `html` node's value is
       RAW TEXT; both arms (the flow-level block and the inline run inside a
       paragraph) print node.value and never interpret it. */
    expect(view).toContain("function htmlRun(node: MdNode, key: Key): ReactNode {");
    expect(view).toContain('return <AppText key={key}>{node.value ?? ""}</AppText>;');
    expect(blockHtmlArm, "the flow-level html arm prints its own value").toContain("{node.value}");
    expect(codeText, "no rehype-raw anywhere in code").not.toContain("rehype-raw");
    expect(codeText, "no dangerouslySetInnerHTML anywhere in code").not.toContain("dangerouslySetInnerHTML");
    /* Rule 2 — NO network, NO navigation: no Image element (images show
       their alt words), no Linking, no openURL, and the link arm carries no
       press at all — the ONE onPress the whole view holds is the code copy
       below, which goes to the caller's seam, never a URL. */
    expect(codeText).not.toContain("<Image");
    expect(codeText).not.toContain("Linking");
    expect(codeText).not.toContain("openURL");
    expect(linkArm, "the link renders words + address, never a press").not.toContain("onPress");
    const presses = codeText.match(/onPress/g) ?? [];
    expect(presses.length, "the view's only press is the code copy affordance").toBe(1);
  });

  it("fenced code: ALWAYS ltr (the fixed seat — never per-block), monospace, sideways scroll, and the copy affordance only when the caller passed onCopyCode — the payload the code node's value, byte-exact", () => {
    /* Code is machine syntax: a Persian document still renders its fences
       left-to-right. The fixed seat is the MONO_LTR constant + the web-only
       dir="ltr" — and the code arm never calls blockDir. */
    expect(view).toContain(
      'const MONO_LTR = { fontFamily: "monospace", writingDirection: "ltr", textAlign: "left" } as const;',
    );
    expect(codeArm).toContain('style={MONO_LTR} {...webDir("ltr")}');
    expect(codeArm, "the code seat is fixed, not first-strong").not.toContain("blockDir(");
    expect(codeArm).toContain("horizontal");
    /* The copy affordance exists ONLY when onCopyCode was passed (the
       read-only panel has none), and the payload is the code node's VALUE —
       byte-exact, never a re-join of what the renderer painted. */
    expect(view).toContain("const copy = ctx.onCopyCode;");
    expect(view).toContain("{copy !== undefined ? (");
    expect(view).toContain('import { CompactCopyButton } from "./CompactCopyButton";');
    expect(view).toContain("const code = node.value ?? \"\";");
    expect(view).toContain("onPress={() => copy(code)}");
    expect(view).toContain('disabled={code === ""}');
  });

  it("per-block direction: blockDir is the first-strong rule (RTL scripts → rtl, Latin/Greek/Cyrillic → ltr, weak runes skipped, default ltr) with ABSOLUTE alignment, and the dir prop reaches the WEB only — native never sees an unknown key", () => {
    /* §6's "each block uses dir=auto": the first strong bidi character picks
       the block's direction — the Arabic/Persian/Hebrew blocks, the Latin/
       Greek/Cyrillic letters; digits and punctuation are weak and skipped. */
    expect(view).toContain("function blockDir(text: string): MdDir {");
    expect(view).toContain("(c >= 0x0590 && c <= 0x08ff)"); // Hebrew through the Arabic supplements
    expect(view).toContain("(c >= 0x0041 && c <= 0x024f)"); // Latin and its extensions
    expect(view).toContain('return "rtl";');
    expect(view).toContain('return "ltr";');
    /* ABSOLUTE left/right + writingDirection — dir=auto semantics, never
       start/end (the app's own direction must not move a block's edge). */
    expect(view).toContain('textAlign: "right", writingDirection: "rtl"');
    expect(view).toContain('textAlign: "left", writingDirection: "ltr"');
    /* The web-only seam: react-native-web maps `dir` to the DOM attribute
       (the capture harness's browser bidi); RN's TextProps has no such prop,
       so the spread is EMPTY on native — the pattern itself is the pin. */
    expect(view).toContain('return Platform.OS === "web" ? { dir } : {};');
    /* Structural chrome stays LOGICAL: the quote bar and indents mirror with
       the app direction — never a physical left/right box property. */
    expect(view).toContain("borderStartWidth: 3, paddingStart: 12");
    expect(codeText).not.toMatch(/(?:padding|border|margin)(?:Left|Right)/);
  });

  it("the §6 seats: headings ride the type roles (1→title, 2→section, 3→row, 4-6→body with the desktop's semibold/medium weights), images stand in as quiet words, links show their address once, breaks show as breaks", () => {
    /* The type-scale mapping — h1/h2 semibold by role, h3/h4 semibold and
       h5/h6 medium by weight class (the desktop's own ceiling). */
    expect(view).toContain('if (depth <= 1) return sc("text-title text-ink dark:text-ink-night");');
    expect(view).toContain('if (depth === 2) return sc("text-section text-ink dark:text-ink-night");');
    expect(view).toContain('if (depth === 3) return sc("text-row font-semibold text-ink dark:text-ink-night");');
    expect(view).toContain('if (depth === 4) return sc("text-body font-semibold text-ink dark:text-ink-night");');
    expect(view).toContain('return sc("text-body font-medium text-ink dark:text-ink-night");');
    expect(view).toContain('accessibilityRole="header"');
    /* The no-network image stand-in: "[image]" / "[image: the alt words]". */
    expect(view).toContain("[{t.markdown.image}");
    /* The link: children, then the address in muted parentheses — skipped
       when the children already ARE the address (a bare autolink). */
    expect(view).toContain("const shown = nodeText(node);");
    expect(view).toContain("address !== \"\" && shown !== address");
    expect(view).toContain('{` (${address})`}');
    /* remark-breaks' promise: single line breaks SHOW as breaks. */
    expect(view).toContain('return "\\n";');
  });

  it("front matter: splitFrontMatter feeds the quiet Properties box (the raw front lines, mono, always ltr) and the parser gets the body", () => {
    /* The view splits the document ITSELF (the props contract): `front` is
       the Properties box's raw text (machine syntax — the fixed MONO_LTR
       seat, like code), `body` is what rides the pinned pipeline. */
    expect(view).toContain('import { splitFrontMatter } from "../core/markdownDetect";');
    expect(view).toContain("const { front, body } = splitFrontMatter(text);");
    expect(view).toContain("processor.parse(body)");
    expect(view).toContain("{parsed.front}");
    /* The box renders only when the document carries one (null/empty skip). */
    expect(view).toContain("{parsed.front ? (");
  });

  it("every t.markdown key the view uses appears — properties, copyCode, copiedCode, image — and both locale tables carry the desktop's words verbatim", () => {
    /* No English literals in JSX: the four label seats all ride the strings
       table (the copy affordance's pair included, through the a11y labels). */
    expect(view).toContain("t.markdown.properties");
    expect(view).toContain("t.markdown.copyCode");
    expect(view).toContain("t.markdown.copiedCode");
    expect(view).toContain("t.markdown.image");
    /* The two apps agree word for word (the desktop's locales/en.ts:493 /
       fa.ts:425, mirrored in DECISIONS §189's contract stub). */
    const en = appStringsFor("en").markdown;
    const fa = appStringsFor("fa").markdown;
    expect(en.properties).toBe("Properties");
    expect(fa.properties).toBe("ویژگی‌ها");
    expect(en.copyCode).toBe("Copy code");
    expect(fa.copyCode).toBe("کپی کد");
    expect(en.copiedCode).toBe("Code copied");
    expect(fa.copiedCode).toBe("کد کپی شد");
    expect(en.image).toBe("image");
    expect(fa.image).toBe("تصویر");
  });

  it("the sc() discipline: every sized seat rides sc(), no -sm/-nm/-lg variant is spelled in app source, and the unscaled tab label stays raw", () => {
    /* lint:tokens enforces this on the build; this pin holds the same rule
       at the suite level (check-tokens.mjs's own stripper + regexes, so the
       two can never drift apart quietly). */
    const stripped = stripCallArgs(stripCallArgs(codeText, "sc"), "scaleClasses");
    const SCALED_SEAT =
      /(?:^|[^-\w])(?:text-(?:title|section|row|body|button|detail)|min-h-(?:toolbar|cta|row|menu|bar)|h-(?:toolbar|cta|tile|glyph|pill|bar)|w-(?:toolbar|tile|glyph|pill)|(?:p|px|py|pt|pb|pl|pr)-screen)(?![\w-])/;
    const SUFFIXED_VARIANT =
      /(?:^|[^-\w])(?:text-(?:title|section|row|body|button|detail)|min-h-(?:toolbar|cta|row|menu|bar)|h-(?:toolbar|cta|tile|glyph|pill|bar)|w-(?:toolbar|tile|glyph|pill)|(?:p|px|py|pt|pb|pl|pr)-screen)-(?:sm|nm|lg)(?![\w-])/;
    expect(stripped, "no scaled size seat outside sc()").not.toMatch(SCALED_SEAT);
    expect(stripped, "the suffixed variants are sc()'s vocabulary").not.toMatch(SUFFIXED_VARIANT);
    /* The mapper is really used, and the UNSCALED seats stay raw on purpose:
       the tab label (constant at every preset) and the 12dp inner family. */
    expect(view).toContain('import { useSc } from "../core/uiScale";');
    expect(view).toContain("const sc = useSc();");
    expect(view).toContain('className="text-tab text-ink-muted dark:text-ink-muted-night"');
    expect(view).toContain("gap-1 rounded-card border border-line bg-well p-3");
  });

  it("the root carries the caller's className and never caps its height (§5: the caller owns the scroll container) — and the table scrolls sideways inside its own block", () => {
    /* D4/§5 posture: pure paint, no maxHeight anywhere; the caller's
       className rides the root View beside the block rhythm. */
    expect(view).toContain('<View className={`gap-3${className ? " " + className : ""}`}>');
    expect(codeText).not.toContain("maxHeight");
    /* The wide-table call: the rows live inside a HORIZONTAL ScrollView —
       the mobile-shaped fixed grid (the desktop's max-content table needs
       text measurement RN does not have). */
    expect(tableArm).toContain("<ScrollView");
    expect(tableArm).toContain("horizontal");
    expect(view).toContain("const TABLE_CELL_DP = 160;");
  });
});
