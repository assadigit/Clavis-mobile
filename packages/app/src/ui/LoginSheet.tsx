/**
 * The "New login" sheet (§180 ask 9, the v0.46.3 device report — the
 * desktop's "New → Add Login" mirrored on the phone): a login-shaped
 * create form — item details (name + the icon trigger, folder), the
 * login-credentials box (username, password masked, authenticator key),
 * website rows with add, additional options (the note), and Save.
 *
 * STORAGE SHAPE — the desktop's contract verbatim, NO schema change: the
 * login rides the EXISTING item model. The password lands in `value` (the
 * vault's own masked secret class), the username + the authenticator key +
 * each website row land as named custom fields (`fields` — the name+value
 * pairs that already round-trip through getValue/createItem), the note
 * rides `note`, and the picked mark rides `icon`/`iconName`. A login
 * created here opens in the ordinary item editor like any other
 * credential — one model, one editor; this sheet is only a friendlier
 * door into it. Empty rows never land; a failed create keeps the draft.
 */

import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { CategoryPicker } from "./EditorSheet";
import { IconPickerSheet } from "./IconPickerSheet";
import { StatusBar } from "expo-status-bar";
import { IcChevronRight, IcKey, IcLink2, IcPencil, IcPlus, IcTrash2, IcX } from "./icons";
import { EntryTile } from "./TypeGlyph";
import { TokenSwitch } from "./TokenSwitch";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import type { LibraryCategory } from "../core/libraryModel";
import { createdFrom, type Created } from "../core/created";
import { useSpawnFocus } from "./useSpawnFocus";
import type { DispatchFn } from "./EntryDetail";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

const INPUT_CLASS =
  /* the ui-scale round: the shared field class list — every seat applies
   * it through sc(INPUT_CLASS) so the sized seats scale.
   * ui-scale: consumed via sc() */
  "min-h-toolbar rounded-control border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night";

/** The field names — the desktop's own constants, so a login made on
 *  either app reads the same on the other. */
const FIELD_USERNAME = "Username";
const FIELD_AUTH = "Authenticator key";
const FIELD_WEBSITE = "Website";

export function LoginSheet({
  categories,
  dispatch,
  dark,
  onClose,
  onSaved,
}: {
  categories: ReadonlyArray<LibraryCategory>;
  dispatch: DispatchFn;
  dark: boolean;
  onClose: () => void;
  /** The save's toast (the shell's own show). UX Round 17 (§194 ask 2):
   *  a successful create hands back what it made — the caller lands on it. */
  onSaved: (message: string, created?: Created) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authKey, setAuthKey] = useState("");
  const [sites, setSites] = useState<ReadonlyArray<{ url: string }>>([{ url: "" }]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  /* UX Round 17 (§194 ask 9): the note's first-hold spawn-focus. */
  const spawnNote = useSpawnFocus(note.trim() === "" ? "" : note);
  /* The mark draft — the trigger IS the live preview (the desktop's §173
   * headline: pick the Gmail icon for a Gmail login). One mark at most. */
  const [icon, setIcon] = useState("");
  const [iconName, setIconName] = useState("");
  /* docs/picker/SPEC.md §3/§4: the ONE picker sheet (an absolute overlay
   * inside this Modal — the form below stays mounted); null = closed. */
  const [pickerOpen, setPickerOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);

  const valid = name.trim() !== "";
  /* §89: the measured top-pin — the form pins from the top of the frame. */
  const top = useTopAlignedScroll();

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    /* The custom fields carry the non-secret login parts; the password
       rides `value` — the one masked secret. Empty rows never land. */
    const fields: Array<{ name: string; value: string }> = [];
    if (username.trim() !== "") fields.push({ name: FIELD_USERNAME, value: username.trim() });
    for (const s of sites) {
      if (s.url.trim() !== "") fields.push({ name: FIELD_WEBSITE, value: s.url.trim() });
    }
    if (authKey.trim() !== "") fields.push({ name: FIELD_AUTH, value: authKey.trim() });
    try {
      const r = dispatch("createItem", {
        input: {
          name: name.trim(),
          key: "",
          value: password,
          note,
          categoryId,
          tags: [] as string[],
          isSecret: true,
          pinned: false,
          fields,
          icon,
          iconName,
        },
      });
      setSaving(false);
      if (r["ok"] === true) {
        /* UX Round 17 (§194 ask 2): the login hands back what it made —
         * the shell lands on the new entry's page. */
        onSaved(
          t.loginEditor.saved(name.trim()),
          createdFrom(r, "item") ?? undefined,
        );
        onClose();
        return;
      }
      onSaved(t.loginEditor.saveFailed);
    } catch {
      setSaving(false);
      onSaved(t.loginEditor.saveFailed);
    }
  }

  const body =
    folderOpen ? (
      <CategoryPicker
        categories={categories}
        selected={categoryId}
        dispatch={dispatch}
        onPick={(id) => {
          setCategoryId(id);
          setFolderOpen(false);
        }}
        onCreated={(category) => {
          setCategoryId(category.id);
          setFolderOpen(false);
        }}
        onBack={() => setFolderOpen(false)}
      />
    ) : (
      <ScrollView
        className="flex-1"
        onLayout={top.onLayout}
        contentContainerStyle={[{ gap: 16, padding: 16 }, top.contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── item details ── */}
        <View className="gap-2">
          <Text className={sc("text-detail font-medium text-ink dark:text-ink-night")}>{t.loginEditor.name}</Text>
          <View className="flex-row items-center gap-2">
            <TextInput
              value={name}
              onChangeText={setName}
              editable={!saving}
              autoFocus
              placeholder={t.loginEditor.namePlaceholder}
              className={sc(`${INPUT_CLASS} flex-1`)}
            />
            {/* The icon trigger — the tile IS the live preview of the
             * draft's current mark (brand → lucide → emoji → the key).
             * UX Round 17 (§194 ask 8): the xl 56dp tile inside this frame
             * (the editor sheet's trigger wears the same border now); the
             * badge stays, and the hint line below says it in words. */}
            <View className="shrink-0 items-center">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.loginEditor.iconPick}
              onPress={() => setPickerOpen(true)}
              className="relative min-h-16 min-w-16 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night"
            >
              <EntryTile kind="item" isSecret icon={icon} iconName={iconName} xl />
              {/* docs/picker/SPEC.md §4: the small pencil badge — the tile
               * reads as tappable. */}
              <View
                className="absolute bottom-1 end-1 h-5 w-5 items-center justify-center rounded-full bg-brand"
                accessibilityElementsHidden
              >
                <IcPencil className="h-3 w-3 text-onBrand" />
              </View>
            </Pressable>
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.editorFields.iconTapHint}</Text>
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.loginEditor.folder}
          onPress={() => setFolderOpen(true)}
          className={sc(`${INPUT_CLASS} flex-row items-center justify-between`)}
        >
          <Text className={sc("text-body text-ink dark:text-ink-night")}>
            {categoryId === null
              ? t.loginEditor.noFolder
              : (categories.find((c) => c.id === categoryId)?.name ?? t.loginEditor.noFolder)}
          </Text>
          <IcChevronRight className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")} accessibilityElementsHidden />
        </Pressable>

        {/* ── the credentials box ── */}
        <View className={sc("gap-2 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
          <View className="flex-row items-center gap-2">
            <IcKey className="h-4 w-4 text-brand dark:text-brandNight" accessibilityElementsHidden />
            <Text className={sc("text-detail font-medium text-ink dark:text-ink-night")}>{t.loginEditor.credentials}</Text>
          </View>
          <View className="gap-1">
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.loginEditor.username}</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              editable={!saving}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t.loginEditor.usernamePlaceholder}
              className={sc(INPUT_CLASS)}
            />
          </View>
          <View className="gap-1">
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.loginEditor.password}</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              editable={!saving}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t.loginEditor.passwordPlaceholder}
              className={sc(INPUT_CLASS)}
            />
          </View>
          <View className="gap-1">
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>{t.loginEditor.authKey}</Text>
            <TextInput
              value={authKey}
              onChangeText={setAuthKey}
              editable={!saving}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t.loginEditor.authKeyPlaceholder}
              className={sc(INPUT_CLASS)}
            />
            <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{t.loginEditor.authKeyNote}</Text>
          </View>
        </View>

        {/* ── website rows ── */}
        <View className="gap-2">
          <Text className={sc("text-detail font-medium text-ink dark:text-ink-night")}>{t.loginEditor.website}</Text>
          {sites.map((s, i) => (
            <View key={i} className="flex-row items-center gap-2">
              <TextInput
                value={s.url}
                editable={!saving}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={t.loginEditor.websitePlaceholder}
                  onChangeText={(url) => setSites((rows) => rows.map((r, j) => (j === i ? { url } : r)))}
                className={sc(`${INPUT_CLASS} flex-1`)}
              />
              {sites.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.loginEditor.removeWebsite}
                  onPress={() => setSites((rows) => rows.filter((_, j) => j !== i))}
                  className="min-h-touch min-w-touch items-center justify-center rounded-control active:opacity-80"
                >
                  <IcTrash2 className="h-4 w-4 text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
                </Pressable>
              ) : null}
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.loginEditor.addWebsite}
            onPress={() => setSites((rows) => [...rows, { url: "" }])}
            className="min-h-touch flex-row items-center justify-center gap-2 self-start rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
          >
            <IcPlus className="h-4 w-4 text-brand dark:text-brandNight" accessibilityElementsHidden />
            <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.loginEditor.addWebsite}</Text>
          </Pressable>
        </View>

        {/* ── additional options ── */}
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className={sc("text-detail font-medium text-ink dark:text-ink-night")}>{t.loginEditor.options}</Text>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Text className={sc("flex-1 text-body text-ink dark:text-ink-night")}>{t.loginEditor.noteToggle}</Text>
            <TokenSwitch
              value={note !== ""}
              onValueChange={(on) => setNote(on ? " " : "")}
              dark={dark}
              label={t.loginEditor.noteToggle}
            />
          </View>
          {note !== "" ? (
            <TextInput
              value={note.trim() === "" ? "" : note}
              onChangeText={setNote}
              editable={!saving}
              multiline
              /* UX Round 17 (§194 ask 9): the login's note joins the
               * editor seats — the native menu EXPLICITLY on (never
               * suppressed) and the first-hold spawn-focus (a hold on the
               * unfocused note focuses it and selects everything, so the
               * native menu answers the FIRST hold). */
              contextMenuHidden={false}
              {...spawnNote}
              placeholder={t.loginEditor.notePlaceholder}
              className={sc(INPUT_CLASS)}
            />
          ) : null}
        </View>

        <View className="flex-row items-center gap-1">
          <IcLink2 className="h-4 w-4 text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
          <Text className="flex-1 text-tab text-ink-muted dark:text-ink-muted-night">{t.loginEditor.savesNote}</Text>
        </View>
      </ScrollView>
    );

  return (
    <Modal
      animationType="slide"
      visible
      /* docs/picker/SPEC.md §3/§9: Back closes the picker sheet first; with
       * the sheet closed the sheet closes (the login sheet has no dirty
       * guard — unchanged). statusBarTranslucent joins the other two
       * full-screen editors (the same pt-12 header recipe). */
      onRequestClose={() => {
        if (pickerOpen) {
          setPickerOpen(false);
          return;
        }
        onClose();
      }}
      statusBarTranslucent
    >
      <View className={dark ? "dark flex-1 bg-canvas dark:bg-canvas-night" : "flex-1 bg-canvas"}>
        <View className={sc("flex-row items-center justify-between gap-2 border-b border-divider px-screen pb-3 pt-12 dark:border-divider-night")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.editor.cancel}
            onPress={onClose}
            disabled={saving}
            className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
          >
            <Text className={sc("text-button text-brand dark:text-brandNight")}>{t.strings.editor.cancel}</Text>
          </Pressable>
          <Text accessibilityRole="header" className={sc("text-section text-ink dark:text-ink-night")}>
            {t.loginEditor.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.loginEditor.save}
            disabled={!valid || saving}
            onPress={() => void save()}
            className={sc(`min-h-cta items-center justify-center rounded-control border border-line bg-successFill px-screen active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night ${
              valid && !saving ? "" : "opacity-70"
            }`)}
          >
            <Text className={sc("text-button text-onSuccess dark:text-onSuccess-night")}>
              {saving ? "…" : t.loginEditor.save}
            </Text>
          </Pressable>
        </View>
        {body}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.strings.editor.cancel}
          onPress={onClose}
          className="min-h-touch items-center justify-center border-t border-divider active:opacity-80 dark:border-divider-night"
        >
          <IcX className="h-5 w-5 text-ink-muted dark:text-ink-muted-night" accessibilityElementsHidden />
          <Text className={sc("ms-2 text-body text-ink dark:text-ink-night")}>{t.strings.editor.cancel}</Text>
        </Pressable>
        {/* docs/picker/SPEC.md §3/§4: the ONE picker sheet over the (still
         * mounted) form; the commit keeps the one-mark rule (a pick clears
         * the other side). The opening tab follows §3: Icons if iconName
         * is set, Emoji if only icon is set, Icons if neither. */}
        {pickerOpen ? (
          <IconPickerSheet
            mode="both"
            initialTab={iconName !== "" || icon === "" ? "icon" : "emoji"}
            name={name}
            icon={icon}
            iconName={iconName}
            onPick={(side, value) => {
              setIconName(side === "icon" ? value : "");
              setIcon(side === "emoji" ? value : "");
              setPickerOpen(false);
            }}
            onRemove={() => {
              setIcon("");
              setIconName("");
              setPickerOpen(false);
            }}
            onClose={() => setPickerOpen(false)}
          />
        ) : null}
        {/* docs/picker/SPEC.md §9: the status bar icons follow the theme
         * INSIDE this Modal (see EditorSheet for the mechanism). */}
        <StatusBar style={dark ? "light" : "dark"} />
      </View>
    </Modal>
  );
}
