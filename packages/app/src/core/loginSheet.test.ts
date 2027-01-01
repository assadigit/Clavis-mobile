/**
 * §180 ask 9 (the v0.46.3 device report) — the "New login" create, the
 * desktop's "New → Add Login" mirrored on the phone. Source pins on the
 * storage contract (the desktop's login-editor.tsx shape verbatim — NO
 * schema change), the + menu's fourth row, the shell's routing, and the
 * en + fa voices.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appStringsFor } from "../strings";

const here = dirname(fileURLToPath(import.meta.url));
const src = (rel: string) => readFileSync(join(here, rel), "utf8");

describe("§180 ask 9 — New login (the desktop's Add Login twin)", () => {
  it("the + menu carries the fourth create — New login — with the key tile", () => {
    const sheet = src("../ui/NewSheet.tsx");
    expect(sheet).toContain('{ label: t.newMenu.login, target: { mode: "newLogin" }, kind: "item", isSecret: true }');
    expect(sheet).toContain("<EntryTile kind={row.kind} isSecret={row.isSecret === true} />");
  });

  it("the target union speaks newLogin; the EditorSheet's switch stays exhaustive; the shell routes it to LoginSheet", () => {
    const editor = src("../ui/EditorSheet.tsx");
    expect(editor).toContain('| { readonly mode: "newLogin" };');
    expect(editor).toContain('case "newLogin":\n        return {};');
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain('if (target.mode === "newLogin") {\n      setLoginOpen(true);\n      return;\n    }\n    setEditor(target);');
    expect(shell).toContain("<LoginSheet");
    /* the login sheet persists no draft — the snapshot never speaks it */
    expect(shell).toContain('editor === null || editor.mode === "newLogin"\n          ? null');
    /* every onOpenEditor seam speaks the router */
    expect(shell.match(/onOpenEditor=\{openEditor\}/g)?.length).toBe(3);
    expect(shell).not.toContain("onOpenEditor={setEditor}");
  });

  it("the storage contract — the desktop's shape verbatim: password → value, the rest → named fields, isSecret, no schema change", () => {
    const sheet = src("../ui/LoginSheet.tsx");
    /* the field names are the desktop's constants (data, every locale) */
    expect(sheet).toContain('const FIELD_USERNAME = "Username";');
    expect(sheet).toContain('const FIELD_AUTH = "Authenticator key";');
    expect(sheet).toContain('const FIELD_WEBSITE = "Website";');
    /* the createItem input */
    expect(sheet).toContain('dispatch("createItem", {');
    expect(sheet).toContain("value: password,");
    expect(sheet).toContain("isSecret: true,");
    expect(sheet).toContain("icon,\n          iconName,");
    /* empty rows never land */
    expect(sheet).toContain('if (username.trim() !== "") fields.push({ name: FIELD_USERNAME, value: username.trim() });');
    expect(sheet).toContain('if (s.url.trim() !== "") fields.push({ name: FIELD_WEBSITE, value: s.url.trim() });');
    expect(sheet).toContain('if (authKey.trim() !== "") fields.push({ name: FIELD_AUTH, value: authKey.trim() });');
    /* a failed create keeps the draft (no close on failure) */
    expect(sheet).toContain("onSaved(t.loginEditor.saveFailed);");
    /* the password is masked; the website rows grow; the note is optional */
    expect(sheet).toContain("secureTextEntry");
    expect(sheet).toContain("t.loginEditor.addWebsite");
    expect(sheet).toContain('onValueChange={(on) => setNote(on ? " " : "")}');
    /* §89: the measured top-pin */
    expect(sheet).toContain("onLayout={top.onLayout}");
    expect(sheet).toContain("top.contentContainerStyle");
    /* the icon trigger is the live preview tile (the desktop's §173 headline) */
    /* UX Round 17 (§194 ask 8) re-aim BY NAME: the trigger tile rides the xl 56dp tier inside the LoginSheet trigger's own bordered frame — the live preview of the draft's mark, unchanged in meaning. */
    expect(sheet).toContain("<EntryTile kind=\"item\" isSecret icon={icon} iconName={iconName} xl />");
    expect(sheet).toContain("relative min-h-16 min-w-16 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night");
    expect(sheet).toContain("t.editorFields.iconTapHint");
  });

  it("the voices land en + fa (newMenu.login + the loginEditor block)", () => {
    expect(appStringsFor("en").newMenu.login).toBe("New login");
    expect(appStringsFor("fa").newMenu.login).toBe("ورود جدید");
    expect(appStringsFor("en").loginEditor.title).toBe("New login");
    expect(appStringsFor("en").loginEditor.saved("Gmail")).toBe("Saved “Gmail”.");
    expect(appStringsFor("fa").loginEditor.saved("Gmail")).toBe("«Gmail» ذخیره شد.");
    expect(appStringsFor("fa").loginEditor.credentials).toBe("اطلاعات ورود");
  });
});
