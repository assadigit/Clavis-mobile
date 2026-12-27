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
    ],
  };
}
