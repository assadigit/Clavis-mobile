/**
 * harness/src/main.tsx — the dev capture harness entry (dev-only, UNSHIPPED).
 *
 * The desktop's dev-harness-entry.tsx pattern, mobile-shaped: the REAL app
 * components (ItemDetail, GroupDetail, EditorSheet) rendered in a
 * browser through react-native-web, against a FAKE-only vault loaded through
 * the REAL core Store + Service over an in-memory persist port. LibraryHome's search box runs the real
 * engine over the real model.
 *
 * Stages (the ?stage= param — the desktop's ?mode= convention):
 *   recent    RecentView (UX16 A2: the QuickSheet retired — the Recent
 *             tab is the honest replacement; the old sheet stage's
 *             supersession, recorded per §138)
 *   search    LibraryHome (UX16 A2: the sheet's search's replacement —
 *             type the query into its autofocused input from the browser,
 *             the §136 lesson: keystrokes, not empty fills)
 *   library   LibraryHome, the real tree (the §139 M1 capture vehicle —
 *             the collapse-all verb, the freed search field, the snippet
 *             rows; the missing stub was `Animated`/`BackHandler` on the
 *             rn.ts boundary, TreeList's drag chip imports Animated)
 *   detail    ItemDetail of FAKE GitHub token (the value block + ONE Copy);
 *             ?item= picks another row (fake-item-4 — the §137 M3 field
 *             rows + the heading copy capture fixture)
 *   group     GroupDetail of FAKE Deploy set (member rows + the group copy)
 *   editor    EditorSheet editing FAKE Postal code (fields + visibility)
 *   newitem   EditorSheet's NEW-ITEM form over the CLEAN vault (?empty=1
 *             boots the unseeded port — New() writes the §137 StarterVault
 *             itself: zero categories; the folder field + the picker's
 *             empty affordance are the M1 capture fixtures)
 *   settings  SettingsScreen over the FAKE vault (?locale=fa for the A9
 *             numeral row's capture — the fa provider carries the live
 *             faNumerals state through the real locale seam's mirror)
 *   vaults    the REAL VaultSwitcher over a FAKE two-entry registry (the
 *             A7 reproduction vehicle — the ACTIVE vault booted; the
 *             verbs ride the real registry verbs' contract at the seam)
 *   shared    the REAL SharedView (the Shared tab — the scan/merge home
 *             over detectSharedDuplicates). M3 note: this stage was
 *             MISSING until M3 — the M2 capture driver's "shared" shots
 *             rendered the Unknown-stage placeholder (non-blank, so the
 *             naive check passed, but never the Shared tab; found by the
 *             M3.1 harness-stage census, fixed here — harness-only).
 *   tabbar    the REAL TabBar alone (M3.1: the D28 touch-target census's
 *             own seat — the bar the full TabShell wires; the shell is
 *             too heavy to stage, the bar is the measurable half).
 *
 *   doceditor DocumentEditorSheet (fake-doc-group-2 — the FAKE Launch brief
 *           rich doc; M2's seat; ?doc= picks the fixture — fake-doc-group-3
 *           is the M2 Markdown seat, the [Edit | Preview] pair over the
 *           FAKE Prompt pack)
 *   iconpicker the ONE picker sheet (docs/picker/SPEC.md, 2026-12-30 —
 *           it replaced the redesign's emojipicker/iconpicker pair): the
 *           REAL IconPickerSheet over a FAKE form backdrop, the layout
 *           matrix's vehicle. &pick=icon (default) | emoji | field. The
 *           REAL seat — the editor + a click on the avatar tile — is
 *           capture-picker.mjs's job.
 *   toastsuccess M4's SUCCESS-feedback seat: the REAL Toast (✓ copy
 *           confirmation) over the REAL ItemDetail backdrop — the brief's
 *           "success feedback" matrix row (FAKE name, real string)
 *   notice    M4's WARNING/notice seat: the REAL LibraryHome with the REAL
 *           §85 import notice banner (alert role) at its own seat — the
 *           "warning feedback" row (FAKE count, real string)
 *   confirm   M4's DESTRUCTIVE-feedback seat: the REAL ConfirmDialog (the
 *           item-delete confirm, pastel danger fill + scrim) over the REAL
 *           library — the "destructive feedback" row (FAKE name, real
 *           strings)
 *   kbeditor  no stage of its own: the M4 driver opens stage=newitem,
 *           focuses the name input and types FAKE text — the harness's
 *           keyboard approximation (§166's recorded boundary: the soft
 *           keyboard is device-side; RN default avoidance owns it; the
 *           capture records the input-engaged state)
 *
 * ?empty=1 skips the FAKE seed on any stage (the clean-slate vault).
 * ?locale=fa renders any stage in Farsi (strings + mirrors + RTL value).
 *
 * Controls bar (bottom-anchored, the §137 lesson): the Light/Dark toggle.
 * Hide it via eval before captures (harness chrome only).
 *
 * FAKE data only. Never a real vault, never a real secret.
 */
import { useEffect, useMemo, useState, useCallback } from "react";

import { createRoot } from "react-dom/client";
// MUST precede every react-native-web import: it patches matchMedia for the
// brand round's dark-flip captures (?theme=dark) before RNW captures the
// query (harness/src/theme-media.ts).
import "./theme-media";
import { Appearance, Image as RNImage, Pressable, ScrollView, View } from "react-native";

// The harness stylesheet — Tailwind over the app's own class vocabulary.
import "./harness.css";

// The real core: Store over the in-memory port + the real Service.
import { New, type Store } from "../../packages/core/src/store/store";
import { Service, type ClipboardPort } from "../../packages/core/src/service/service";
import { memoryPersistPort } from "./memory-port";
import { buildLibraryModel, type LibraryModel, type LibraryRow } from "../../packages/app/src/core/libraryModel";
import { setMirrorFaNumerals, setMirrorLocale } from "../../packages/app/src/core/locale";
import { appStringsFor, LocaleContext, StringsContext } from "../../packages/app/src/strings";

// The real components.
import { LibraryHome } from "../../packages/app/src/ui/LibraryHome";
import { ItemDetail, GroupDetail } from "../../packages/app/src/ui/EntryDetail";
import { EditorSheet } from "../../packages/app/src/ui/EditorSheet";
import { SettingsScreen } from "../../packages/app/src/ui/SettingsScreen";
import { VaultSwitcher } from "../../packages/app/src/ui/VaultSwitcher";
import { RecentView } from "../../packages/app/src/ui/RecentView";
import { FavoritesView } from "../../packages/app/src/ui/FavoritesView";
import { TrashView } from "../../packages/app/src/ui/TrashView";
import { SharedView } from "../../packages/app/src/ui/SharedView";
import { TabBar, TabShell } from "../../packages/app/src/ui/TabShell";
import { NewSheet } from "../../packages/app/src/ui/NewSheet";
import { DocumentEditorSheet } from "../../packages/app/src/ui/DocumentEditorSheet";
import { MarkdownView } from "../../packages/app/src/ui/MarkdownView";
import { ConfirmDialog } from "../../packages/app/src/ui/ConfirmDialog";
import { IconPickerSheet } from "../../packages/app/src/ui/IconPickerSheet";
import { IRAN_LOOKUP } from "../../packages/app/src/ui/iran-pack";
import { IranGlyph } from "../../packages/app/src/ui/TypeGlyph";
import {
  FolderImportSheet,
  emptyFolderImportDraft,
  parseFolderImportPreview,
  toFolderImportFiles,
  type FolderImportDraft,
  type PickedFile,
} from "../../packages/app/src/ui/FolderImportSheet";
import { seed as seedSecureStore } from "expo-secure-store";
import { UiScaleContext, type UiScale } from "../../packages/app/src/core/uiScale";
import { Toast, type ToastState } from "../../packages/app/src/ui/Toast";
import { WelcomeScreen } from "../../packages/app/src/ui/WelcomeScreen";
import { KeyLossScreen } from "../../packages/app/src/ui/KeyLossScreen";
import { LoadFailedScreen } from "../../packages/app/src/ui/LoadFailedScreen";
import { AppText } from "../../packages/app/src/ui/AppText";
import type { VaultEntry } from "../../packages/app/src/core/vaults";

// The RN/Hermes `process` global (the app's perf module reads its env) —
// the browser has none, so the harness installs the RN-shaped minimal one.
// Must run before the app modules are imported.
(globalThis as { process?: { env: Record<string, string | undefined> } }).process = { env: {} };
/* UX Round 17 (§194 ask 3): the RN `global` — RN-web's vendored Animated
 * reads `global.cancelAnimationFrame` when a SPRING is stopped mid-flight
 * (the drag overhaul starts one spring per move), and a bare `global` is a
 * ReferenceError in the browser (the timing animation never touched it,
 * so no earlier round met this). The browser's own global object answers. */
(globalThis as { global?: unknown }).global = globalThis;

/* ── the FAKE clipboard port: a no-op that always succeeds (dev-only) ───── */
const fakeClipboard: ClipboardPort = {
  write(_payload: { text: string; html?: string; sensitive?: boolean; autoClearMs?: number }): boolean {
    return true;
  },
  clear(): void {},
};

/* ── the boot: the real Store + Service over the FAKE vault ─────────────── */
const HARNESS_DIR = "/fake/data";

function boot(empty: boolean): { store: Store; service: Service } {
  const opened = New(HARNESS_DIR, "harness", memoryPersistPort(HARNESS_DIR, { empty }));
  if (!opened.ok) {
    throw new Error(`harness: store boot failed: ${opened.error}`);
  }
  const service = new Service(opened.store, { clipboard: fakeClipboard });
  /* UX Round 17 (§194 ask 5): ?pin7=1 — the pre-cap vault fixture: seven
   * pinned items land in ONE level (the Prompts folder) through the store
   * itself (no seat — the cap guards SEATS only, never data), so the tree
   * must show the top 5 sticky while Favorites keeps all 7. Harness-only. */
  if (params.get("pin7") === "1" && !empty) {
    for (let i = 1; i <= 7; i++) {
      service.Dispatch(
        "createItem",
        JSON.stringify({
          input: {
            name: `FAKE fav ${i}`, key: "", value: "v", note: "", categoryId: "c2", tags: [], isSecret: false,
            pinned: true, fields: [], visibility: "full", icon: "", iconName: "",
          },
        }),
      );
    }
  }
  /* UX Round 17 (§194 ask 5): ?cap=1 — the cap walk's fixture: five loose
   * UNPINNED items join the Credentials level (the fake vault's own level
   * holds four), so a driver can pin five through the real seats and meet
   * the sixth-pin refusal. Harness-only. */
  if (params.get("cap") === "1" && !empty) {
    for (let i = 1; i <= 5; i++) {
      service.Dispatch(
        "createItem",
        JSON.stringify({
          input: {
            name: `FAKE cap ${i}`, key: "", value: "v", note: "", categoryId: "c1", tags: [], isSecret: false,
            pinned: false, fields: [], visibility: "full", icon: "", iconName: "",
          },
        }),
      );
    }
  }
  return { store: opened.store, service };
}

function dispatchOf(service: Service) {
  return (action: string, payload: Record<string, unknown>): Record<string, unknown> =>
    service.Dispatch(action, JSON.stringify(payload));
}

/* ── the folder-import stage's FAKE fixtures (M1, docs/specs/
 * markdown-import-and-preview.md §5) — every row vocabulary in ONE
 * review list, seeded through the REAL engine verb so the rows shown are
 * the engine's own answers, not hand-built fixtures: a plain .md (new),
 * the live document's name with different text (differentText), two
 * same-named picked files (the picked twin), a live item's name
 * (existingNotDocument), a Clavis item header (kind item + the "as"
 * line), and the three can't-import seats (brokenHeader / empty /
 * unsupported). FAKE data only. */
function folderImportStageFiles(): PickedFile[] {
  return [
    { name: "new-prompt.md", text: "# A new prompt\n\nBody with **bold** and a list:\n\n- one\n- two\n" },
    { name: "FAKE Launch brief.md", text: "# A different draft\n\nNot the live text.\n" },
    { name: "twin.md", text: "same text\n" },
    { name: "twin.md", text: "same text\n" },
    { name: "FAKE Lighthouse prompt.md", text: "any text\n" },
    {
      name: "token.md",
      text: "---\ntype: item\nname: FAKE Import token\nkey: FAKE_IMPORTED_KEY\ncategory: Credentials\ntags: [fake]\nsecret: false\n---\nthe-value",
    },
    { name: "broken.md", text: "---\ntype: widget\nname: X\n---\nbody" },
    { name: "empty.md", text: "" },
    { name: "notes.pdf", text: "some text" },
  ];
}

/** The M1 stage: the REAL review sheet over the FAKE library backdrop —
 *  the draft seeded through the REAL importFolderPreview (the harness
 *  dispatch is synchronous), the choice edits live (onDraftChange holds
 *  the state), the apply runs the REAL engine over the FAKE vault and
 *  the stage shows the summary toast App would (the after-apply shot).
 *  ?pick=review (default) | empty | applyall. */
function FolderImportStage({
  dispatch,
  dark,
  empty,
  applyAll: initialApplyAll,
  getModel,
  version,
}: {
  dispatch: (action: string, payload: Record<string, unknown>) => Record<string, unknown>;
  dark: boolean;
  empty: boolean;
  applyAll: boolean;
  getModel: () => LibraryModel;
  version: number;
}) {
  const [draft, setDraft] = useState<FolderImportDraft | null>(() => {
    if (empty) {
      return emptyFolderImportDraft({ id: "c2", name: "Prompts" });
    }
    const files = folderImportStageFiles();
    const r = dispatch("importFolderPreview", {
      folderId: "c2",
      files: toFolderImportFiles(files),
    });
    const preview = parseFolderImportPreview(r);
    if (preview === null) {
      return emptyFolderImportDraft({ id: "c2", name: "Prompts" });
    }
    return {
      folder: { id: "c2", name: "Prompts" },
      files,
      pickError: null,
      preview,
      applyAll: initialApplyAll,
      globalChoice: "skip",
      choices: {},
    };
  });
  const [toast, setToast] = useState<{ text: string; check: boolean } | null>(null);
  return (
    <View style={{ position: "relative", flex: 1 }}>
      <LibraryHome
        getModel={getModel}
        dispatch={dispatch}
        dark={dark}
        onOpenEditor={() => undefined}
        editorOpen={false}
        setQuickOpen={() => undefined}
        vaultVersion={version}
        vaultName="harness"
        onOpenVaultSwitcher={() => undefined}
        importNotice={null}
        onDismissImportNotice={() => undefined}
        pendingOpen={null}
        onPendingOpenHandled={() => undefined}
        onOpenDocEditor={() => undefined}
      />
      {draft !== null ? (
        <FolderImportSheet
          draft={draft}
          dispatch={dispatch}
          dark={dark}
          readOnly={false}
          onPick={() => Promise.resolve()}
          onDraftChange={setDraft}
          onApplied={(summary) => {
            setDraft(null);
            setToast({
              text: appStringsFor(LOCALE).folderImport.importedToast(
                summary.added,
                summary.replaced,
                summary.skipped,
              ),
              check: true,
            });
          }}
          onClose={() => setDraft(null)}
        />
      ) : null}
      {toast !== null ? (
        <Toast
          toast={{ text: toast.text, check: toast.check }}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </View>
  );
}

/* ── the M2 mount-measurement seat (mdperf, DECISIONS §190) ──────────────── */

/** Generates a realistic prompt-shaped FAKE Markdown document of ~kb KB —
 *  the same block mix the whole-renderer fixture carries (headings, marks,
 *  tasks, lists, quotes, tables, fences), repeated until the UTF-8 byte
 *  size reaches the target. FAKE content only. */
function buildMdPerfDoc(kb: number): string {
  const block = (n: number) =>
    `## FAKE prompt ${n}\n` +
    `\n` +
    `A FAKE paragraph with **bold words**, *italic words* and \`inline code\`, describing the FAKE prompt number ${n} with enough realistic words to fill the line the way a real prompt would.\n` +
    `\n` +
    `- [x] a FAKE task done for prompt ${n}\n` +
    `- [ ] a FAKE task open for prompt ${n}\n` +
    `1. Sift the FAKE flour for ${n}\n` +
    `2. Fold the FAKE butter in slowly\n` +
    `\n` +
    `> A FAKE quoted line for prompt ${n} with <instructions>stay visible</instructions>\n` +
    `\n` +
    `| Setting | Value |\n` +
    `| --- | --- |\n` +
    `| model | FAKE-${n} |\n` +
    `| steps | 30 |\n` +
    `\n` +
    "```text\n" +
    `FAKE_TOKEN_${n}=FAKE-token-abcdef123456\n` +
    `FAKE_ACCOUNT=FAKE-account-id-998877\n` +
    "```\n" +
    `\n` +
    `A text link: [the FAKE project ${n}](https://example.com/FAKE-${n}) — one per block.\n` +
    `\n` +
    `یک پاراگراف FAKE دوزبانه برای ابعاس — a Persian-English mixed paragraph for prompt ${n}, realistic for the byte budget.\n` +
    `\n` +
    `***\n` +
    `\n`;
  const target = kb * 1024;
  const head = "---\ntitle: FAKE perf pack\ntags: [fake]\n---\n\n# FAKE perf pack\n\n";
  let doc = head;
  let n = 1;
  for (;;) {
    doc += block(n);
    if (new TextEncoder().encode(doc).length >= target) {
      break;
    }
    n += 1;
  }
  return doc;
}

/** The mdperf stage: mounts the REAL MarkdownView over the generated
 *  document and parks the mount clock in a data-mdperf attribute on
 *  <body> (written imperatively from the post-commit effect — the harness
 *  stub's prop boundary drops custom props) — the clock starts at the
 *  probe's own first render and stops after TWO animation frames past
 *  the commit (the desktop §217's "DOM settled before the clock stops").
 *  The driver (the session workspace's measure-md-mount.mjs, never
 *  committed) reads the attribute. */
/* The 2027-01-01 round: the Iran pack's contact sheet (the identity-
 * verification vehicle — every mark at the picker's cell size, on both
 * wells, the fa label under each). */
function IranContactSheet() {
  const marks = useMemo(() => [...IRAN_LOOKUP.values()], []);
  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-night">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, gap: 8 }}>
        {marks.map((m) => (
          <View key={m.slug} className="flex-row items-center gap-3">
            <View className="h-14 w-14 items-center justify-center rounded-control border border-line bg-surface dark:border-line-night dark:bg-surface-night">
              {m.png !== undefined ? (
                <RNImage source={m.png} style={{ width: 28, height: 28 }} resizeMode="contain" />
              ) : (
                <IranGlyph slug={m.slug} large />
              )}
            </View>
            <View className="h-14 w-14 items-center justify-center rounded-control border border-line bg-surface-night">
              {m.png !== undefined ? (
                <RNImage source={m.png} style={{ width: 28, height: 28 }} resizeMode="contain" />
              ) : (
                <IranGlyph slug={m.slug} large />
              )}
            </View>
            <AppText className="text-detail text-ink dark:text-ink-night">
              {m.slug} · {m.labelFa}
            </AppText>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function MdPerfStage({ kb }: { kb: number }) {
  const doc = useMemo(() => buildMdPerfDoc(kb), [kb]);
  const t0 = useMemo(() => performance.now(), [doc]);
  const [mountMs, setMountMs] = useState<number | null>(null);
  useEffect(() => {
    document.body.setAttribute("data-mdperf", "");
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setMountMs(performance.now() - t0);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [t0]);
  useEffect(() => {
    if (mountMs !== null) {
      document.body.setAttribute("data-mdperf", `${Math.round(mountMs)}\t${document.querySelectorAll("*").length}`);
    }
  }, [mountMs]);
  return (
    <View className="flex-1 bg-canvas px-screen py-4 dark:bg-canvas-night">
      <AppText className="text-tab text-ink-muted dark:text-ink-muted-night">
        FAKE perf pack — {kb} KB target — mount {mountMs === null ? "…" : `${Math.round(mountMs)} ms`}
      </AppText>
      <MarkdownView text={doc} />
    </View>
  );
}

/* ── the stage machine ───────────────────────────────────────────────────── */
const params = new URLSearchParams(window.location.search);
const STAGE = params.get("stage") ?? "recent";
/* docs/picker/SPEC.md: the picker sheet stage's variant — ?pick=icon (the
 * default: the Icons tab, a FAKE brand selected) | emoji (the Emoji tab, a
 * FAKE emoji selected) | field (the emoji-only custom-field seat). */
const PICK = params.get("pick") ?? "icon";
/* The Recently used row's FAKE seed (§6): &recent=<comma list of marks>
 * — the sheet loads it through the real core/recentMarks seam. Absent =
 * the row hides (an empty list). */
const RECENT_SEED = params.get("recent");
/* The Suggested row's FAKE name (§7): &name=<words> — the sheet suggests
 * from it through the real core/suggestMarks seam. */
const SUGGEST_NAME = params.get("name") ?? "";
if (RECENT_SEED !== null && typeof seedSecureStore === "function") {
  seedSecureStore("clavis.mobile.recentMarks", JSON.stringify(RECENT_SEED.split(",").filter(Boolean)));
}
const THEME = params.get("theme") === "dark" ? "dark" : "light";
/* The brand round (v0.38.0): the dark-flip capture seam lives in
 * ./theme-media (the FIRST import above) — RNW's Appearance is a read-only
 * matchMedia stub (no setColorScheme), so the ?theme=dark page patches the
 * media query before react-native-web captures it. The DEVICE needs none of
 * this: NativeWind's setColorScheme (App.tsx:284) installs the Appearance
 * override RN's useColorScheme follows there. */
void Appearance;
/** §139 A9: the fa provider (?locale=fa) — the strings, the mirrors and the
 *  RTL flag follow it; the numeral preference's mirror starts ON (the
 *  default the ask ships with; the settings stage's toggle drives it). */
const LOCALE = params.get("locale") === "fa" ? "fa" : "en";
setMirrorLocale(LOCALE);
/* The ui-scale round's RTL-fidelity upgrade: the document direction rides
 * the locale so the DOM mirrors (flex-row order, logical insets) AND the
 * rn.ts I18nManager stub's live isRTL follows it — the phone's forceRTL
 * posture, finally visible in the fa captures. */
if (LOCALE === "fa") {
  document.documentElement.dir = "rtl";
}
/* The ui-scale round (docs/ui-scale/SPEC.md): the interface scale the
 * stage renders under — ?scale=small|normal|large (the provider the app
 * rides from App.tsx; the default normal is the spec's own default). */
const UI_SCALE_PARAM = params.get("scale");
const UI_SCALE: UiScale =
  UI_SCALE_PARAM === "small" || UI_SCALE_PARAM === "normal" || UI_SCALE_PARAM === "large"
    ? UI_SCALE_PARAM
    : "normal";
/** The editor stage's row (?item= — fake-item-4 default; fake-item-1 has NO
 *  fields, the compact empty state's capture fixture). */
const EDIT_ITEM = params.get("item") ?? "fake-item-4";
/** §137 (M1): boot over the UNSEEDED port — New() writes the clean-slate
 *  StarterVault itself (zero categories/items/groups). */
const EMPTY = params.get("empty") === "1";

/* ── the A7 fake registry (the vaults stage — two entries, the ACTIVE one
 *    booted; the verbs mirror the real registry verbs' contract at the
 *    seam, the audit's own honest unit boundary). ───────────────────────── */
const FAKE_VAULTS: VaultEntry[] = [
  {
    id: "fake-vault-a",
    name: "Main",
    createdAt: "2026-12-01T00:00:00.000Z",
    lastOpenedAt: "2026-12-22T00:00:00.000Z",
  },
  {
    id: "fake-vault-b",
    name: "Notes",
    createdAt: "2026-12-02T00:00:00.000Z",
    lastOpenedAt: "2026-12-21T00:00:00.000Z",
  },
];
const FAKE_ACTIVE = "fake-vault-a";

function Harness() {
  const [dark, setDark] = useState(THEME === "dark");
  const [version, setVersion] = useState(0);
  /* §139 A9: the numeral preference's live state — the settings stage's
   * toggle drives it (the real locale seam's mirror follows, so the pure
   * mapping helpers answer the live choice exactly as on the device). */
  const [faNumerals, setFaNumeralsState] = useState(true);
  const handleFaNumerals = useCallback((on: boolean) => {
    setFaNumeralsState(on);
    setMirrorFaNumerals(on);
  }, []);

  const booted = useMemo(() => boot(EMPTY), []);
  const { service, store } = booted;
  const dispatch = useMemo(() => dispatchOf(service), [service]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  /* UX Round 16 A7: getModel reads LIVE (the real app's shape — a fresh
   * buildLibraryModel per call). The old memo returned one frozen model
   * until the version bumped — a harness-only deviation that masked the
   * stale-detail-stack bug this round reproduces. */
  const getModel = (): LibraryModel => buildLibraryModel(service.GetState(), store.State().data, false);
  const model: LibraryModel = useMemo(
    () => buildLibraryModel(service.GetState(), store.State().data, false), // searchRedact=false: the content scope (the default)
    [service, store, version],
  );

  const rowById = (id: string): LibraryRow => {
    const row = model.rowById.get(id);
    if (row === undefined) {
      throw new Error(`harness: no row ${id}`);
    }
    return row;
  };

  return (
    <UiScaleContext.Provider value={UI_SCALE}>
    <LocaleContext.Provider
      value={{
        locale: LOCALE,
        setLocale: () => undefined,
        rtl: LOCALE === "fa",
        bootLocale: LOCALE,
        faNumerals,
        setFaNumerals: handleFaNumerals,
      }}
    >
      <StringsContext.Provider value={appStringsFor(LOCALE)}>
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <View className="flex-1 bg-canvas dark:bg-canvas-night" style={{ minHeight: "100vh" }}>
            {/* UX Round 16 A2 (§171): the QuickSheet RETIRES — the harness's
             * old `recent`/`search` stages (the sheet's capture vehicle)
             * rework to the honest replacements: `recent` renders the
             * RecentView tab, `search` renders LibraryHome (whose own
             * search box is the sheet's surviving replacement). The
             * supersession is recorded here for the capture drivers. */}
            {STAGE === "recent" ? (
              <RecentView
                model={model}
                dispatch={dispatch}
                dark={dark}
                onOpenRow={() => undefined}
                onOpenEditor={() => undefined}
                onModelChanged={refresh}
              />
            ) : STAGE === "search" ? (
              <LibraryHome
                getModel={getModel}
                dispatch={dispatch}
                dark={dark}
                onOpenEditor={() => undefined}
                editorOpen={false}
                vaultVersion={version}
                onVaultMutation={refresh}
                vaultName="harness"
                onOpenVaultSwitcher={() => undefined}
                importNotice={null}
                onDismissImportNotice={() => undefined}
                pendingOpen={null}
                onPendingOpenHandled={() => undefined}
                onOpenDocEditor={() => undefined}
              />
            ) : STAGE === "detail" ? (
              <ItemDetail
                row={rowById(EDIT_ITEM)}
                dispatch={dispatch}
                onBack={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                /* §174: the standalone stages speak the REAL pinned state
                 * (the flip + persistence verify here too, not only
                 * through the library stage's detail stack). */
                favorite={rowById(EDIT_ITEM).pinned}
                onToggleFavorite={(next) => {
                  dispatch("updateItem", { id: EDIT_ITEM, patch: { pinned: next } });
                  refresh();
                }}
                dark={dark}
                model={model}
                currentGroupId={null}
                currentGroupName={null}
                onModelChanged={refresh}
              />
            ) : STAGE === "group" ? (
              <GroupDetail
                row={rowById("fake-group-1")}
                model={model}
                dispatch={dispatch}
                onBack={() => undefined}
                onOpenItem={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                onAddMember={() => undefined}
                /* §174: the real pinned state + the real toggle (every
                 * standalone group stage — same rule as the detail one). */
                favorite={rowById("fake-group-1").pinned}
                onToggleFavorite={(next) => {
                  dispatch("updateGroup", { id: "fake-group-1", patch: { pinned: next } });
                  refresh();
                }}
                onEditDocument={() => undefined}
              />
            ) : STAGE === "library" ? (
              <LibraryHome
                getModel={getModel}
                dispatch={dispatch}
                dark={dark}
                onOpenEditor={() => undefined}
                editorOpen={false}
                vaultVersion={version}
                /* §174: the shell's own seam — this stage's star/copy/delete
                 * verbs must heal every surface, exactly as the real
                 * TabShell's refresh does (the setQuickOpen legacy prop
                 * died with the Quick sheet's retirement, UX16 A2). */
                onVaultMutation={refresh}
                vaultName="harness"
                onOpenVaultSwitcher={() => undefined}
                importNotice={null}
                onDismissImportNotice={() => undefined}
                pendingOpen={null}
                onPendingOpenHandled={() => undefined}
                onOpenDocEditor={() => undefined}
              />
            ) : STAGE === "editor" ? (
              <EditorSheet
                target={{ mode: "editItem", row: rowById(EDIT_ITEM) }}
                categories={model.categories}
                dispatch={dispatch}
                dark={dark}
                onClose={() => undefined}
                onSaved={() => refresh()}
              />
            ) : STAGE === "newitem" ? (
              <EditorSheet
                target={{ mode: "newItem" }}
                categories={model.categories}
                dispatch={dispatch}
                dark={dark}
                onClose={() => undefined}
                onSaved={() => refresh()}
              />
            ) : STAGE === "settings" ? (
              /* §139 A9: the REAL SettingsScreen over the FAKE vault —
               * ?locale=fa carries the fa provider (the numeral row's own
               * capture fixture; the toggle drives the real mirror). */
              <SettingsScreen
                getModel={getModel}
                dispatch={dispatch}
                themePref="system"
                onThemeChange={() => undefined}
                /* The ui-scale round: FAKE state over the URL's scale — the
                 * control renders the live preset and taps are no-ops (the
                 * capture driver sets ?scale=). */
                uiScale={UI_SCALE}
                onUiScaleChange={() => undefined}
                onExport={() => Promise.resolve({ ok: true, fileName: "fake-backup.json" })}
                onImportStart={() => undefined}
                importBusy={false}
                onVaultMutation={refresh}
                onOpenTrash={() => undefined}
                activeVaultName="Main"
                onOpenVaults={() => undefined}
                onToggleSearchRedact={() => undefined}
                /* Phase 6 (the harness-gap list's settings entry): the
                 * Shared-credentials section's real props — the switch row
                 * + the page row finally render in captures. FAKE state. */
                sharedModule={true}
                onSharedModuleChange={() => undefined}
                onOpenShared={() => undefined}
                dark={dark}
              />
            ) : STAGE === "vaults" ? (
              /* A7 (the M5 discipline): the REAL VaultSwitcher over the
               * FAKE two-entry registry — the ACTIVE vault booted. The
               * verbs ride the real registry verbs' contract at the seam
               * (the audit's honest unit boundary): the active vault
               * refuses with "active", exactly the owner's path. */
              <VaultSwitcher
                visible={true}
                onClose={() => undefined}
                dark={dark}
                entries={FAKE_VAULTS}
                activeId={FAKE_ACTIVE}
                busy={false}
                onSwitch={() => undefined}
                onCreate={() => undefined}
                onRename={() => ({ ok: true })}
                onRemove={(id) =>
                  id === FAKE_ACTIVE ? { ok: false, error: "active" } : { ok: true }
                }
                /* §139 A7: the real Delete's seam twin — the same
                 * registry-verb contract (the active vault refuses with
                 * the switch-away sentence; the delete surface renders
                 * it inline after the fix). */
                onDelete={(id) =>
                  id === FAKE_ACTIVE ? { ok: false, error: "active" } : { ok: true }
                }
              />
            ) : STAGE === "shared" ? (
              /* M3.1: the real Shared tab (the M2 capture set's "shared"
               * stage rendered the Unknown-stage placeholder — the stage
               * census finding; the same fake model serves it). */
              <SharedView
                model={model}
                dispatch={dispatch}
                dark={dark}
                onModelChanged={refresh}
              />
            ) : STAGE === "tabbar" ? (
              /* M3.1: the real tab bar alone (the D28 census seat — the bar
               * the shell wires; active=home, the summon key stubbed). */
              <View className="flex-1 justify-end">
                <TabBar active={"home"} onTab={() => undefined} />
              </View>
            ) : STAGE === "shell" ? (
              /* UX Round 17 (§194 ask 2): the REAL TabShell over the FAKE
               * vault — the create-lands walk's vehicle. handleEditorSaved
               * (the created thing's routing) is the SHELL's own code, so
               * the walk must run through the shell itself; the vault /
               * export / import / theme seams are no-op stubs (the stage
               * never leaves the home tab's create paths). The "too heavy
               * to stage" note of the tabbar stage is retired: every
               * surface the shell mounts was already staged on its own.
               * The carrier is a FIXED viewport height (the device's own
               * geometry): the list inside it scrolls like the phone's —
               * the 100vh minHeight every other stage rides would let the
               * list grow to its content and never scroll, and the folder
               * reveal could not be measured. */
              <View style={{ height: "100vh" }}>
              <TabShell
                getModel={getModel}
                dispatch={dispatch}
                importNotice={null}
                onDismissImportNotice={() => undefined}
                themePref="system"
                onThemeChange={() => undefined}
                uiScale={UI_SCALE}
                onUiScaleChange={() => undefined}
                onExport={async () => ({ ok: false, error: "build" })}
                importDraft={null}
                onImportStart={() => undefined}
                onImportDismiss={() => undefined}
                onImportApplied={() => undefined}
                importBusy={false}
                vaultEntries={FAKE_VAULTS}
                activeVaultId={FAKE_VAULTS[0]!.id}
                activeVaultName={FAKE_VAULTS[0]!.name}
                onVaultSwitch={() => undefined}
                onVaultCreate={() => undefined}
                onVaultRename={() => ({ ok: true })}
                onVaultRemove={() => ({ ok: true })}
                onVaultDelete={() => ({ ok: true })}
                onToggleSearchRedact={() => undefined}
                sharedModule={false}
                onSharedModuleChange={() => undefined}
                restored={null}
                dark={dark}
              />
              </View>
            ) : STAGE === "recentview" ? (
              /* The 2026-12-26 illustration commission's capture seats —
               * the app's three tab views over the same fake model (with
               * ?empty=1 the clean-slate vault makes each tab's empty
               * state render for the VLM gate). */
              <RecentView
                model={model}
                dispatch={dispatch}
                onOpenRow={() => undefined}
                onOpenEditor={() => undefined}
                onModelChanged={refresh}
              />
            ) : STAGE === "favoritesview" ? (
              <FavoritesView
                model={model}
                dispatch={dispatch}
                onOpenRow={() => undefined}
                onOpenEditor={() => undefined}
                onModelChanged={refresh}
              />
            ) : STAGE === "trashview" ? (
              <TrashView model={model} dispatch={dispatch} onChanged={refresh} />
            ) : STAGE === "newsheet" ? (
              /* M2 (the spacing/component round): the + menu's choice rows
               * — the NewSheet itself, visible (the M1 "newitem" stage
               * renders the editor's NEW-ITEM form instead; the sheet's
               * own rows are M2.5's seats). */
              <NewSheet visible={true} dark={dark} onClose={() => undefined} onPick={() => undefined} />
            ) : STAGE === "groupdetail" ? (
              /* M2: the group detail (the member rows + the well-bound
               * seats — fake-group-1 is the FAKE Deploy set). */
              <GroupDetail
                row={rowById("fake-group-1")}
                model={model}
                dispatch={dispatch}
                onBack={() => undefined}
                onOpenItem={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                onAddMember={() => undefined}
                /* §174: the real pinned state + the real toggle (every
                 * standalone group stage — same rule as the detail one). */
                favorite={rowById("fake-group-1").pinned}
                onToggleFavorite={(next) => {
                  dispatch("updateGroup", { id: "fake-group-1", patch: { pinned: next } });
                  refresh();
                }}
                onEditDocument={() => undefined}
              />
            ) : STAGE === "docdetail" ? (
              /* UX Round 16 (A4/A6): the DOCUMENT detail variant — the third
               * DetailShell seat, previously unstageable (the M2 census had
               * the item + group details only). ?doc= picks the fixture:
               * fake-doc-group-1 (the plain multi-paragraph FAKE file, the
               * blank-line boundary case) defaults; fake-doc-group-2 rides
               * the rich FAKE Launch brief (the block case); M2 adds
               * fake-doc-group-3 (the Markdown seat — the [Preview | Source]
               * pair over the FAKE Prompt pack) and fake-doc-group-4 (the
               * over-limit FAKE Long spec — Source default + the "Show
               * preview" affordance). */
              <GroupDetail
                row={rowById(params.get("doc") ?? "fake-doc-group-1")}
                model={model}
                dispatch={dispatch}
                onBack={() => undefined}
                onOpenItem={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                onAddMember={() => undefined}
                /* §174: the real pinned state + the real toggle (every
                 * standalone group stage — same rule as the detail one). */
                favorite={rowById("fake-group-1").pinned}
                onToggleFavorite={(next) => {
                  dispatch("updateGroup", { id: "fake-group-1", patch: { pinned: next } });
                  refresh();
                }}
                onEditDocument={() => undefined}
              />
            ) : STAGE === "doceditor" ? (
              /* M2: the document editor sheet (the doc groups' own editor
               * — fake-doc-group-2 is the FAKE Launch brief rich doc; ?doc=
               * picks the fixture, the docdetail stage's own convention:
               * fake-doc-group-3 is the Markdown seat — the [Edit | Preview]
               * pair over the FAKE Prompt pack). */
              <DocumentEditorSheet
                row={rowById(params.get("doc") ?? "fake-doc-group-2")}
                dispatch={dispatch}
                dark={dark}
                onClose={() => undefined}
                onSaved={() => refresh()}
              />
            ) : STAGE === "mdperf" ? (
              /* M2 (§6's tested-size measurement, DECISIONS §190): the REAL
               * MarkdownView over a GENERATED realistic prompt-shaped
               * document sized by ?kb= — the mount clock (parse + runSync +
               * render + commit, the DOM settled before it stops, the
               * desktop §217's own method) lands in the data-mdperf
               * attribute for the measurement driver. FAKE content only. */
              <MdPerfStage kb={Number(params.get("kb") ?? "100")} />
            ) : STAGE === "toastsuccess" ? (
              /* M4 (the finish round): the matrix's SUCCESS-feedback seat —
               * the REAL Toast (the ✓ copy confirmation + the §157 close ✕)
               * over the REAL ItemDetail backdrop (the copy action's own
               * home). The FAKE name rides the real copiedEntry string. */
              <View className="flex-1">
                <ItemDetail
                  row={rowById("fake-item-0")}
                  dispatch={dispatch}
                  onBack={() => undefined}
                  showToast={(text) => {
                    console.info(`[harness toast] ${text}`);
                  }}
                  onEdit={() => undefined}
                  onDelete={() => undefined}
                  favorite={false}
                  onToggleFavorite={() => undefined}
                  dark={dark}
                  model={model}
                  currentGroupId={null}
                  currentGroupName={null}
                  onModelChanged={refresh}
                />
                <Toast
                  toast={{
                    text: appStringsFor(LOCALE).strings.copy.copiedEntry("FAKE GitHub token"),
                    check: true,
                    actionLabel: null,
                    onAction: null,
                    duration: 2500,
                  } satisfies ToastState}
                  onDismiss={() => undefined}
                />
              </View>
            ) : STAGE === "notice" ? (
              /* M4: the matrix's WARNING/notice seat — the REAL LibraryHome
               * with the REAL §85 import notice (the counted import banner,
               * alert role) at its own seat under the header. The FAKE
               * count rides the real library.imported string. */
              <LibraryHome
                getModel={getModel}
                dispatch={dispatch}
                dark={dark}
                onOpenEditor={() => undefined}
                editorOpen={false}
                vaultVersion={version}
                /* §174: the shell's own seam — this stage's star/copy/delete
                 * verbs must heal every surface, exactly as the real
                 * TabShell's refresh does (the setQuickOpen legacy prop
                 * died with the Quick sheet's retirement, UX16 A2). */
                onVaultMutation={refresh}
                vaultName="harness"
                onOpenVaultSwitcher={() => undefined}
                importNotice={appStringsFor(LOCALE).library.imported(4)}
                onDismissImportNotice={() => undefined}
                pendingOpen={null}
                onPendingOpenHandled={() => undefined}
                onOpenDocEditor={() => undefined}
              />
            ) : STAGE === "confirm" ? (
              /* M4: the matrix's DESTRUCTIVE-feedback seat — the REAL
               * ConfirmDialog (the VaultSwitcher's vault-delete shape: the
               * title + a real body sentence + Cancel + the pastel-danger
               * Delete, the scrim) over the REAL library backdrop. The FAKE
               * name rides the real deleteConfirmTitle; the body rides the
               * real sharedSheets.deleteBodyTail (the M4.2 VLM finding — the
               * stage's first draft passed detail.deleteBodyTail, an
               * undefined key, and the dialog rendered bodyless; the real
               * dialogs pass their own real bodies, so the fix mirrors the
               * VaultSwitcher call's shape: a title, a body, two buttons). */
              <View className="flex-1">
                <LibraryHome
                  getModel={getModel}
                  dispatch={dispatch}
                  dark={dark}
                  onOpenEditor={() => undefined}
                  editorOpen={false}
                  setQuickOpen={() => undefined}
                  vaultVersion={version}
                  vaultName="harness"
                  onOpenVaultSwitcher={() => undefined}
                  importNotice={null}
                  onDismissImportNotice={() => undefined}
                  pendingOpen={null}
                  onPendingOpenHandled={() => undefined}
                  onOpenDocEditor={() => undefined}
                />
                <ConfirmDialog
                  dark={dark}
                  title={appStringsFor(LOCALE).detail.deleteConfirmTitle("FAKE GitHub token")}
                  cancelLabel={appStringsFor(LOCALE).strings.editor.cancel}
                  confirmLabel={appStringsFor(LOCALE).detail.deleteAction}
                  onCancel={() => undefined}
                  onConfirm={() => undefined}
                >
                  <AppText className="text-sm text-ink-muted dark:text-ink-muted-night">
                    {appStringsFor(LOCALE).sharedSheets.deleteBodyTail}
                  </AppText>
                </ConfirmDialog>
              </View>
            ) : STAGE === "welcome" ? (
              /* Phase 6 (the harness-gap list): the Welcome / KeyLoss /
               * LoadFailed trio, staged — SPEC §4.7's screens were never
               * captureable. FAKE states only (busy off, error null; the
               * error box renders in keyloss via the FAKE string). */
              <WelcomeScreen
                busy={false}
                error={null}
                onCreate={() => undefined}
                onImportBackup={() => undefined}
              />
            ) : STAGE === "keyloss" ? (
              <KeyLossScreen
                busy={false}
                error={null}
                onStartFresh={() => undefined}
                onImportBackup={() => undefined}
              />
            ) : STAGE === "loadfailed" ? (
              <LoadFailedScreen onRetry={() => undefined} />
            ) : STAGE === "iconpicker" ? (
              /* docs/picker/SPEC.md (the 2026-12-30 picker spec): the ONE
               * picker sheet, staged over a FAKE form backdrop — the layout
               * matrix's vehicle (the REAL seat is the `editor` stage + a
               * click on the avatar tile: capture-picker.mjs). The sheet is
               * the shipped component at the shipped geometry; the backdrop
               * is harness-only filler so the scrim reads as a scrim. FAKE
               * marks only. */
              <View style={{ position: "relative", flex: 1 }}>
                <View className="flex-1 gap-4 bg-canvas px-4 pt-12 dark:bg-canvas-night">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <View
                      key={i}
                      className="min-h-toolbar rounded-control border border-line bg-surface px-3 dark:border-line-night dark:bg-surface-night"
                    >
                      <AppText className="text-body text-ink dark:text-ink-night">FAKE draft row {i}</AppText>
                    </View>
                  ))}
                </View>
                <IconPickerSheet
                  mode={PICK === "field" ? "emoji" : "both"}
                  initialTab={PICK === "emoji" || PICK === "field" ? "emoji" : "icon"}
                  name={SUGGEST_NAME}
                  icon={PICK === "emoji" || PICK === "field" ? "😀" : ""}
                  iconName={PICK === "icon" ? "brand:github" : ""}
                  onPick={() => undefined}
                  onRemove={() => undefined}
                  onClose={() => undefined}
                />
              </View>
            ) : STAGE === "folderimport" ? (
              /* M1 (the markdown-import spec): the REAL review sheet over
               * the FAKE library — the lead's capture vehicle. The draft's
               * review rows come from the REAL engine verb (the harness
               * dispatch is synchronous); ?pick=review (default) | empty |
               * applyall. FAKE data only. */
              <FolderImportStage
                dispatch={dispatch}
                dark={dark}
                empty={PICK === "empty"}
                applyAll={PICK === "applyall"}
                getModel={getModel}
                version={version}
              />
            ) : STAGE === "scalesample" ? (
              /* The ui-scale round (SPEC §2's own ask): the owner's-eye
               * side-by-side — the v0.46.4 pre-redesign rhythm vs the
               * Small preset, one instrument. The v0.46.4 column rides
               * Tailwind's OWN scale classes at the recorded rhythm
               * (row 56 = min-h-14, touch 44 = h-11, primary 48 =
               * min-h-12, body 16 = text-base, detail 13 = text-sm);
               * the Small column rides the sc()-suffixed preset classes.
               * ?scale= drives the provider; the Small column's classes
               * are spelled with the -sm suffixes so the sample is honest
               * at any provider scale. */
              <View className="flex-1 gap-4 bg-canvas px-4 py-4 dark:bg-canvas-night">
                <AppText className="text-title text-ink dark:text-ink-night">The density rhythm</AppText>
                <View className="gap-1 rounded-card border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
                  <AppText className="text-detail text-ink-muted dark:text-ink-muted-night">
                    v0.46.4 — the pre-redesign rhythm (row 56 · touch 44 · primary 48 · body 16)
                  </AppText>
                  <View className="min-h-14 flex-row items-center gap-3 rounded-card border border-line bg-surface px-3 dark:border-line-night dark:bg-surface-night">
                    <View className="h-11 w-11 items-center justify-center rounded-control bg-well dark:bg-well-night">
                      <AppText className="text-base text-ink dark:text-ink-night">Aa</AppText>
                    </View>
                    <View className="min-w-0 flex-1 gap-0.5">
                      <AppText numberOfLines={1} className="text-base text-ink dark:text-ink-night">
                        Example item — row height 56
                      </AppText>
                      <AppText numberOfLines={1} className="text-sm text-ink-muted dark:text-ink-muted-night">
                        Detail line — 13
                      </AppText>
                    </View>
                    <View className="h-11 w-11 items-center justify-center rounded-control bg-brandSoft dark:bg-brandSoft-night" />
                  </View>
                  <View className="min-h-12 items-center justify-center rounded-control bg-brand active:opacity-80">
                    <AppText className="text-base text-onBrand">Primary — 48</AppText>
                  </View>
                </View>
                <View className="gap-1 rounded-card border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night">
                  <AppText className="text-detail text-ink-muted dark:text-ink-muted-night">
                    Small — the smallest preset (row 58 · touch 48 · primary 50 · body 14)
                  </AppText>
                  <View className="min-h-row-sm flex-row items-center gap-3 rounded-card border border-line bg-surface px-3 dark:border-line-night dark:bg-surface-night">
                    <View className="h-tile-sm w-tile-sm items-center justify-center rounded-control bg-well dark:bg-well-night">
                      <AppText className="text-body-sm text-ink dark:text-ink-night">Aa</AppText>
                    </View>
                    <View className="min-w-0 flex-1 gap-0.5">
                      <AppText numberOfLines={1} className="text-row-sm text-ink dark:text-ink-night">
                        Example item — row height 58
                      </AppText>
                      <AppText numberOfLines={1} className="text-detail-sm text-ink-muted dark:text-ink-muted-night">
                        Detail line — 13
                      </AppText>
                    </View>
                    <View className="min-h-touch min-w-touch items-center justify-center rounded-control bg-brandSoft dark:bg-brandSoft-night" />
                  </View>
                  <View className="min-h-cta-sm items-center justify-center rounded-control bg-brand active:opacity-80">
                    <AppText className="text-button-sm text-onBrand">Primary — 50</AppText>
                  </View>
                </View>
              </View>
            ) : STAGE === "irancontact" ? (
              /* The 2027-01-01 round: the Iran pack's OWN contact sheet —
               * every mark at the picker's own cell size, light + dark
               * rows (the dark half exercises the ink-flip), the fa label
               * under each. The identity-verification vehicle (the VLM
               * pass reads this one image); harness-only. */
              <IranContactSheet />
            ) : (
              <View className="flex-1 items-center justify-center">
                <p>
                  Unknown stage — ?stage=recent|search|library|detail|group|editor|newitem|settings|vaults|shared|tabbar|shell|recentview|favoritesview|trashview|newsheet|groupdetail|docdetail|doceditor|toastsuccess|notice|confirm|welcome|keyloss|loadfailed|iconpicker|folderimport|scalesample|irancontact
                </p>
              </View>
            )}
            {/* the controls bar (§137: bottom-anchored, harness chrome only —
                hide via eval before captures) */}
            <View
              style={{
                position: "fixed",
                bottom: 12,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                zIndex: 999,
              }}
            >
              <Pressable
                onPress={() => setDark((d) => !d)}
                data-testid="theme-toggle"
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: dark ? "#F3F6F9" : "#202733",
                  border: "1px solid #3D4756",
                }}
              >
                <span style={{ color: dark ? "#121A27" : "#F3F6F9", font: "600 13px system-ui" }}>
                  {dark ? "Light" : "Dark"} · harness
                </span>
              </Pressable>
            </View>
          </View>
        </View>
      </StringsContext.Provider>
    </LocaleContext.Provider>
    </UiScaleContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(<Harness />);
