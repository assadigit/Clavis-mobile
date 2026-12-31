/**
 * harness/src/fake-vault.ts — the FAKE data ONLY vault (dev-only).
 *
 * The desktop harness's own FAKE fixtures (dev-harness-entry.tsx) mirrored onto
 * the mobile VaultData shape: the same FAKE-* names, the same lighthouse
 * prompt, the same FAKE-grafana value, the same rich document — so the
 * screenshots speak the same fixture language across both repos. No real
 * value, no real secret, ever (the FAKE-* convention from the test suites).
 *
 * The vault rides the in-memory persist port (memory-port.ts): the store's
 * load path reads it exactly as it would a persisted clavis-data.json.
 */
import type { VaultData } from "../../packages/core/src/store/model";
import {
  MARKDOWN_PREVIEW_LIMIT_BYTES,
  markdownByteLength,
} from "../../packages/app/src/core/markdownDetect";

const T0 = "2026-12-17T10:00:00.000Z";
const T1 = "2026-12-16T09:30:00.000Z";
const T2 = "2026-12-15T08:00:00.000Z";
const T3 = "2026-12-14T07:00:00.000Z";

export const FAKE_DOC = `FAKE credentials file
=====================

Source: https://github.com/assadigit/FAKE-project

Cloudflare:
  CLOUDFLARE_API_TOKEN=FAKE-cf-token-abcdef123456
  CLOUDFLARE_ACCOUNT_ID=FAKE-account-id-998877

Note to self: rotate the FAKE tokens every ninety days.
`;

export const FAKE_RICH_DOC =
  "<!--clavis-rich-->" +
  '<div style="text-align: center"><b>FAKE Launch brief 🚀</b></div>' +
  "<div><br></div>" +
  "<div>The <b>bold</b> points matter, the <i>italic</i> ones are nuance.</div>" +
  "<div>Ship checklist:</div>" +
  "<ul><li>Rotate the FAKE tokens 🔑</li><li>Update the FAKE changelog ✅</li></ul>" +
  '<div style="text-align: right">Signed, the FAKE crew 👋</div>';

export const FAKE_LIGHTHOUSE_PROMPT =
  "fake prompt — a cinematic wide shot of a lighthouse at dawn,\n" +
  "slow dolly forward, volumetric fog, warm rim light on the rocks,\n" +
  "shot on 35mm film, muted teal-and-amber palette, gentle grain.\n\n" +
  "(negative: text, watermark, oversaturated colors.)";

/* ── M2 (docs/specs/markdown-import-and-preview.md §5/§6): the styled
 *    Markdown view's two FAKE fixtures — the whole-renderer document (the
 *    desktop dev-harness's "FAKE Prompt pack (markdown)" twin) and the
 *    over-limit one (§6's "above a tested size" seat). FAKE data only. ── */

/** The whole-renderer md fixture: every block the styled view draws — front
 *  matter, H1 + H2, a paragraph with bold/italic/strikethrough/inline code,
 *  a soft line-break pair, a task list (one done, one open) + an ordered
 *  list, a quote wrapping an XML-style tag (the §6 "stays visible" rule),
 *  a two-column table, a fenced code block, a raw block tag line, a text
 *  link, an image link with alt words, and a mixed Persian/English paragraph
 *  (Persian FIRST, so the block's first-strong direction resolves RTL).
 *  Under the 100 KB tested size, so it opens on Preview (D1/D5). */
export const FAKE_MARKDOWN_DOC =
  "---\n" +
  "title: FAKE prompt pack\n" +
  "tags: [fake]\n" +
  "---\n" +
  "\n" +
  "# FAKE Prompt pack\n" +
  "\n" +
  "A FAKE markdown document exercising the whole styled view — every block the renderer draws.\n" +
  "\n" +
  "## The scene prompt\n" +
  "\n" +
  "A cinematic wide shot of a **lighthouse at dawn** with *volumetric fog*, ~~drifting haze~~ warm rim light on the rocks — `shot on 35mm film`.\n" +
  "The FAKE soft pair: this line breaks here\n" +
  "and the next keeps its own line, exactly as typed.\n" +
  "\n" +
  "## The checklist\n" +
  "\n" +
  "- [x] a FAKE task done\n" +
  "- [ ] a FAKE task open\n" +
  "\n" +
  "1. Sift the FAKE flour\n" +
  "2. Fold the FAKE butter in slowly\n" +
  "3. Rest the FAKE dough\n" +
  "\n" +
  "> <instructions>stay visible</instructions>\n" +
  "\n" +
  "## The settings table\n" +
  "\n" +
  "| Setting | Value |\n" +
  "| --- | --- |\n" +
  "| model | FAKE-1 |\n" +
  "| steps | 30 |\n" +
  "\n" +
  "## The code block\n" +
  "\n" +
  "```text\n" +
  "FAKE dotenv-shaped lines live here\n" +
  "CLOUDFLARE_API_TOKEN=FAKE-cf-token-abcdef123456\n" +
  "CLOUDFLARE_ACCOUNT_ID=FAKE-account-id-998877\n" +
  "```\n" +
  "\n" +
  "<instructions>FAKE rules stay visible as text</instructions>\n" +
  "\n" +
  "A text link: [the FAKE project](https://github.com/assadigit/FAKE-project) — and an image link: ![the FAKE lighthouse](lighthouse.png)\n" +
  "\n" +
  "یک پاراگراف FAKE دوزبانه — sift the flour with two FAKE teaspoons of cinnamon and a pinch of salt, then fold the butter in slowly.\n";

/** §6's "above a tested size" fixture — an OVER-LIMIT document (past
 *  MARKDOWN_PREVIEW_LIMIT_BYTES, 102 400 UTF-8 bytes) BUILT by repetition,
 *  never hand-written: realistic FAKE prompt-shaped blocks loop until the
 *  byte size passes the limit (the builder reads the real constant, so the
 *  fixture cannot rot if the tested size ever moves). FAKE-named throughout;
 *  exported for the over-limit seats and their checks. */
export function buildFakeLongSpecDoc(): string {
  const head =
    "---\n" +
    "title: FAKE long spec\n" +
    "tags: [fake]\n" +
    "---\n" +
    "\n" +
    "# FAKE Long spec\n" +
    "\n" +
    "A FAKE markdown document past the tested preview size — the over-limit seat.\n" +
    "\n";
  const block = (i: number): string =>
    `## FAKE section ${i}\n` +
    `\n` +
    `A FAKE prompt paragraph with **bold**, *italic* and \`inline code\` — repeated to pass the tested size.\n` +
    `\n` +
    `1. Sift the FAKE flour for section ${i}\n` +
    `2. Fold the FAKE butter in slowly\n` +
    `\n` +
    `> <instructions>stay visible</instructions>\n` +
    `\n` +
    "```text\n" +
    `CLOUDFLARE_API_TOKEN=FAKE-cf-token-${i}-abcdef123456\n` +
    `CLOUDFLARE_ACCOUNT_ID=FAKE-account-id-${i}-998877\n` +
    "```\n" +
    `\n`;
  const parts: string[] = [head];
  for (let i = 1; ; i++) {
    parts.push(block(i));
    if (markdownByteLength(parts.join("")) > MARKDOWN_PREVIEW_LIMIT_BYTES) {
      break;
    }
  }
  return parts.join("");
}

/** The over-limit fixture, built once at load (the harness boots seed it). */
const FAKE_LONG_SPEC_DOC = buildFakeLongSpecDoc();

/** The FAKE vault — a plain (encryption disabled) VaultData literal. */
export function fakeVaultData(): VaultData {
  return {
    schemaVersion: 1,
    appVersion: "harness",
    encryption: { enabled: false },
    settings: {
      shortcut: "Ctrl+Shift+Space",
      startWithWindows: false,
      solidMode: false,
      glassIntensity: 100,
      showLast4: true,
      managerBounds: null,
    },
    categories: [
      { id: "c1", name: "Credentials", sortOrder: 0 },
      { id: "c2", name: "Prompts", sortOrder: 1 },
      { id: "w", name: "Work", sortOrder: 2 },
      { id: "srv", name: "Servers", sortOrder: 0, parentId: "w" },
    ],
    items: [
      {
        /* The brand round's capture fixture (the spec's own pick): a
         * `brand:gmail` secret picked on the DESKTOP (the round's headline
         * story — the phone twin renders it as the same mark now). BEFORE
         * captures show the fallback type glyph (the standing boundary
         * note, made visible); AFTER show the Gmail mark in every seat. */
        id: "fake-item-0",
        name: "FAKE Gmail login",
        key: "GMAIL_LOGIN",
        value: "FAKE-gmail-user-pass-000000",
        note: "",
        categoryId: "c1",
        tags: ["gmail"],
        isSecret: true,
        /* UX Round 14 A3 (§154): the masked capture fixture — the Reveal →
         * pencil walk rides THIS item (the only masked fixture). */
        visibility: "masked",
        iconName: "brand:gmail",
        useCount: 9,
        lastUsedAt: T0,
        createdAt: T0,
        updatedAt: T0,
        deletedAt: null,
      },
      {
        /* The brand round's second fixture: a `brand:steam` item (the
         * dark-flip family's representative lives elsewhere — this one
         * rides the multicolor Steam mark's own flip flag in the pack). */
        id: "fake-item-6",
        name: "FAKE Steam account",
        key: "STEAM_LOGIN",
        value: "FAKE-steam-user-pass-000000",
        note: "",
        categoryId: "c1",
        tags: ["steam"],
        isSecret: true,
        iconName: "brand:steam",
        useCount: 2,
        lastUsedAt: T3,
        createdAt: T3,
        updatedAt: T3,
        deletedAt: null,
      },
      {
        id: "fake-item-1",
        name: "FAKE GitHub token",
        key: "GITHUB_TOKEN",
        value: "FAKE-ghp-0000000000000000",
        note: "",
        categoryId: "c1",
        tags: ["github"],
        isSecret: true,
        iconName: "brand:openai",
        shared: true,
        useCount: 12,
        lastUsedAt: T0,
        createdAt: T0,
        updatedAt: T0,
        deletedAt: null,
      },
      {
        id: "fake-item-2",
        name: "FAKE Lighthouse prompt",
        key: "",
        value: FAKE_LIGHTHOUSE_PROMPT,
        note: "",
        categoryId: "c2",
        tags: ["image", "cinematic"],
        isSecret: false,
        useCount: 4,
        lastUsedAt: T1,
        createdAt: T1,
        updatedAt: T1,
        deletedAt: null,
      },
      {
        id: "fake-item-3",
        name: "FAKE Grafana token",
        key: "",
        value: "FAKE-grafana-token-9988776655",
        note: "",
        categoryId: "c1",
        tags: [],
        isSecret: true,
        /* §137 M3: the secret+fields capture fixture — the per-field copy
           WITHOUT the reveal (the dots stay, the copy rides getValue). */
        fields: [
          { name: "Instance", value: "FAKE-prod-01" },
          { name: "Expiry", value: "FAKE-2027-06" },
        ],
        visibility: "full",
        useCount: 1,
        lastUsedAt: T2,
        createdAt: T2,
        updatedAt: T2,
        deletedAt: null,
      },
      {
        id: "fake-item-4",
        name: "FAKE Postal code",
        key: "",
        value: "4656757",
        /* UX Round 14 A5 (§154): the note-bearing capture fixture — the
         * meta row's note chip renders on THIS item (and the editor's
         * content-seeded note pill opens expanded on it). */
        note: "FAKE — the letterbox number, not the street.",
        categoryId: "c1",
        tags: ["postal"],
        isSecret: false,
        fields: [
          { name: "City", value: "Tehran" },
          { name: "PIN", value: "0000" },
        ],
        useCount: 0,
        lastUsedAt: null,
        createdAt: T3,
        updatedAt: T3,
        deletedAt: null,
      },
      {
        /* UX Round 16 A5 (§171): the rich item-value fixture — a full-
         * visibility item whose value carries the §57 sentinel + keelist
         * HTML (the detail renders its blocks; the editor opens rich). */
        id: "fake-item-7",
        name: "FAKE Rich notes",
        key: "",
        value:
          "<!--clavis-rich-->" +
          "<div><b>FAKE rich value</b> — the first paragraph.</div>" +
          "<div>The second paragraph rides behind View full.</div>",
        note: "",
        categoryId: "c2",
        tags: ["rich"],
        isSecret: false,
        visibility: "full",
        useCount: 1,
        lastUsedAt: T1,
        createdAt: T1,
        updatedAt: T1,
        deletedAt: null,
      },
      {
        id: "fake-item-5",
        name: "FAKE Prod SSH key",
        key: "PROD_SSH",
        value: "FAKE-ssh-rsa-AAAAB3Nza-production-host",
        note: "",
        categoryId: "srv",
        tags: ["prod"],
        isSecret: true,
        useCount: 3,
        lastUsedAt: T3,
        createdAt: T3,
        updatedAt: T3,
        deletedAt: null,
      },
    ],
    groups: [
      {
        id: "fake-group-1",
        name: "FAKE Deploy set",
        categoryId: "c1",
        tags: [],
        /* The brand round's third fixture (the spec's pick): a
         * `brand:openai` GROUP member row — the group's own tile and the
         * member rows both carry the pick through the chain. */
        itemIds: ["fake-item-1", "fake-item-3"],
        mode: "",
        isSecret: true,
        iconName: "brand:gitlab",
        useCount: 0,
        lastUsedAt: null,
        createdAt: T3,
        updatedAt: T3,
        deletedAt: null,
      },
      {
        id: "fake-group-2",
        name: "FAKE Side project",
        categoryId: null,
        tags: [],
        itemIds: ["fake-item-2"],
        mode: "",
        isSecret: false,
        pinned: true,
        useCount: 2,
        lastUsedAt: T3,
        createdAt: T3,
        updatedAt: T3,
        deletedAt: null,
      },
      {
        id: "fake-doc-group-1",
        name: "FAKE Credentials file",
        categoryId: "c1",
        tags: [],
        itemIds: [],
        mode: "document",
        document: FAKE_DOC,
        isSecret: true,
        useCount: 5,
        lastUsedAt: T1,
        createdAt: T1,
        updatedAt: T1,
        deletedAt: null,
      },
      {
        id: "fake-doc-group-2",
        name: "FAKE Launch brief",
        categoryId: "c2",
        tags: [],
        itemIds: [],
        mode: "document",
        document: FAKE_RICH_DOC,
        isSecret: false,
        pinned: true,
        useCount: 2,
        lastUsedAt: T2,
        createdAt: T2,
        updatedAt: T2,
        deletedAt: null,
      },
      {
        /* M2 (§5/§6): the whole-renderer Markdown fixture — the desktop's
         * "FAKE Prompt pack (markdown)" twin. A PLAIN document (no rich
         * sentinel) that IS Markdown (a heading + a fenced block, detected
         * from the content — D7), UNDER the tested size, so the doc detail
         * and the editor sheet open on the styled Preview (D1/D5). */
        id: "fake-doc-group-3",
        name: "FAKE Prompt pack",
        categoryId: "c2",
        tags: [],
        itemIds: [],
        mode: "document",
        document: FAKE_MARKDOWN_DOC,
        isSecret: false,
        useCount: 1,
        lastUsedAt: T2,
        createdAt: T2,
        updatedAt: T2,
        deletedAt: null,
      },
      {
        /* M2 (§6): the OVER-LIMIT fixture — past MARKDOWN_PREVIEW_LIMIT_BYTES
         * (built by buildFakeLongSpecDoc's repetition), so the doc detail
         * opens on Source with the "Show preview" affordance on the preview
         * half (the tested-size rule's own seat). */
        id: "fake-doc-group-4",
        name: "FAKE Long spec",
        categoryId: "c2",
        tags: [],
        itemIds: [],
        mode: "document",
        document: FAKE_LONG_SPEC_DOC,
        isSecret: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: T2,
        updatedAt: T2,
        deletedAt: null,
      },
    ],
  };
}
