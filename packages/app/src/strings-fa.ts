/**
 * CLAVIS — the Farsi table for the app seam's own tables (the bilingual
 * fa/en round's app-level half, §120; the §79 surface). The English tables
 * in `./strings` stay the source of truth; EVERY table here is
 * type-checked against its WIDENED shape — a missing or extra key is a
 * compile error (the same discipline as @clavis/strings' own fa.ts).
 *
 * THE SHARED VOICE comes from the vendored desktop dictionary
 * (@clavis/strings/src/locales/fa-vendored.ts, byte-verified at v1.22.0):
 * the sections whose words both apps share (editorFields' visibility block,
 * sortMenu, the data-tools sentences, resetData, editorDirty, the quick
 * sheet's headers) are lifted from it — one voice, zero drift (§119).
 * The SHAPES are the mobile's own (the desktop's sections differ), and
 * the mobile-only surfaces (landing, library, detail, the tree pills,
 * the toasts, tabs, trash, perf) are translated fresh in the same voice.
 *
 * §124 (the multi-vault round): the vault-switcher table rides the
 * desktop v1.23.0's own Farsi wording where the mobile kept the surface
 * (the refusals, the confirms, the switched/created/renamed/removed
 * sentences), with ONE deliberate divergence: the word for vault. The
 * mobile's established fa voice says «گاوصندوق» (landing, settings — landed
 * §79/§120, owner-visible for two releases); the desktop's fa dictionary
 * says «خزانه». One app, one word: the mobile keeps «گاوصندوق».
 *
 * Mobile rewordings honored: pinned speaks Favorites here (one star, one
 * concept, both apps — §126 W1 finished the sweep: the Quick sheet's
 * header said «سنجاق‌شده و پرکاربرد» until it too became Favorites; the
 * desktop's fa now matches on its own star surfaces, its «سنجاق» words
 * remaining only for FOLDER pinning, a different concept); §125 retired
 * the second container word — the one user-created container is «پوشه»
 * throughout, both apps, both languages (keys stay frozen, wire names
 * stay).
 *
 * Farsi digits (toLocaleString("fa-IR")) appear in UI chrome counts only;
 * user data (names, values) is never re-digitized and never translated.
 * Toast sentences end with a period; quoted names use « ».
 */
import type { Widen } from "@clavis/strings";
import type {
  landing,
  settingsLock,
  importFlow,
  library,
  detail,
  newMenu,
  tree,
  editorFields,
  editorToasts,
  emojiPicker,
  settingsContent,
  favorites,
  recentView,
  sortMenu,
  docEditor,
  dataTools,
  resetData,
  editorDirty,
  quick,
  tabs,
  trashView,
  vaults,
  perf,
} from "./strings";

/* ── the first-run landing (§82 — the owner's exact words, fa-voiced) ── */
export const faLanding: Widen<typeof landing> = {
  createNew: "ساختن گاوصندوق جدید",
  importBackup: "درون‌ریزی از پشتیبان",
  importHint: "از یک پروندهٔ پشتیبانِ خروجی‌گرفته از Clavis روی رایانه‌تان.",
};

/* ── the settings screen chrome ── */
export const faSettingsLock: Widen<typeof settingsLock> = {
  title: "تنظیمات",
  back: "بازگشت",
};

/* ── the import flow's own failures (content errors are core constants) ── */
export const faImportFlow: Widen<typeof importFlow> = {
  /* §126 W1: صدای خطا — یک جمله، نخست راه‌حل، سپس علت (آینهٔ انگلیسی). */
  pickerFailed: "دوباره تلاش کنید — باز کردن انتخاب‌گر پرونده ممکن نشد.",
  readFailed: "دوباره تلاش کنید — خواندن آن پرونده ممکن نشد.",
};

/* ── the Library home ── */
export const faLibrary: Widen<typeof library> = {
  all: "همه",
  uncategorized: "بدون پوشه",
  imported: (n: number) => `${n.toLocaleString("fa-IR")} ورودی درون‌ریزی شد.`,
  memberCount: (n: number) => `${n.toLocaleString("fa-IR")} عضو`,
  kindDocument: "سند",
  noResultsPlain: "هنوز چیزی اینجا نیست — یک آیتم بیفزایید.",
  moveFailed: "دوباره تلاش کنید — جابه‌جا کردن ممکن نشد.",
};

/* ── the entry detail screens ── */
export const faDetail: Widen<typeof detail> = {
  back: "بازگشت",
  value: "مقدار",
  reveal: "نمایش",
  hide: "پوشاندن",
  copyAction: "کپی",
  copyValue: "کپی مقدار",
  copyDocument: "کپی سند",
  copyAllMarkdown: "کپی همه به‌صورت markdown",
  share: "هم‌رسانی",
  note: "یادداشت",
  key: "کلید",
  members: "اعضا",
  fields: "فیلدهای سفارشی",
  used: (n: number) => `${n.toLocaleString("fa-IR")} بار استفاده شده`,
  neverUsed: "هنوز استفاده نشده",
  edit: "ویرایش",
  deleteAction: "حذف",
  addMember: "افزودن عضو",
  deleteConfirmTitle: (name: string) => `حذف «${name}»؟`,
  shareSheetTitleItem: "هم‌رسانی آیتم",
  shareSheetTitleGroup: "هم‌رسانی گروه",
  shareFailed: "دوباره تلاش کنید — هم‌رسانی ممکن نشد.",
  editDocument: "ویرایش سند",
  favorite: "علاقه‌مندی",
  unfavorite: "حذف علاقه‌مندی",
};

/* ── the + New menu ── */
export const faNewMenu: Widen<typeof newMenu> = {
  title: "جدید",
  item: "آیتم جدید",
  group: "گروه جدید",
  folder: "پوشهٔ جدید",
};

/* ── the Library tree surfaces (the toasts themselves are libraryTree's) ── */
export const faTree: Widen<typeof tree> = {
  dragGrip: (name: string) => `کشیدن ${name}`,
  expand: (name: string) => `باز کردن ${name}`,
  collapse: (name: string) => `بستن ${name}`,
  folderCount: (n: number) => `${n.toLocaleString("fa-IR")} ورودی`,
  rootDrop: "اینجا رها کنید تا به سطح بالا برود",
  landingBefore: (name: string) => `قبل از «${name}»`,
  landingAfter: (name: string) => `بعد از «${name}»`,
  landingInto: (name: string) => `درون «${name}»`,
  landingRoot: "به سطح بالا",
  newSubfolderTitle: (name: string) => `پوشهٔ جدید در «${name}»`,
  subfolderPlaceholder: "نام پوشه",
  subfolderCreate: "ساختن پوشه",
  subfolderCancel: "لغو",
  subfolderCreated: (name: string, parent: string) => `«${name}» درون «${parent}» ساخته شد.`,
  subfolderFailed: "دوباره تلاش کنید — ساختن پوشه ممکن نشد.",
  subfolderNameEmpty: "نخست نام پوشه را بنویسید.",
};

/* ── the editor sheet's field labels (§59; the visibility block is the
 *    desktop's voice verbatim — both apps say the same words) ── */
export const faEditorFields: Widen<typeof editorFields> = {
  newItem: "آیتم جدید",
  editItem: "ویرایش آیتم",
  newGroup: "گروه جدید",
  editGroup: "ویرایش گروه",
  newFolder: "پوشهٔ جدید",
  name: "نام",
  /* §126 W1: جانگهدارهای هدفمند — هر ویرایشگر جانگهدار خودش را دارد
   * (پیش از این یک رشته برای سه ویرایشگر بود و «توکن GitHub» در
   * فیلد نامِ پوشهٔ جدید می‌افتاد — گزارش مالک). */
  namePlaceholder: "مثلاً توکن GitHub",
  namePlaceholderFolder: "نام پوشه",
  namePlaceholderGroup: "مثلاً کلیدهای Acme API",
  /* §122: نام آیتم — the item form's primary label (the owner's
   * wording); the group/folder editors keep the bare «نام». */
  nameItem: "نام آیتم",
  icon: "آیکون",
  iconNone: "بدون آیکون",
  iconChangeHint: "برای انتخاب ایموجی بزنید",
  /* §122: the Key field is retired from the item form (the owner's
   * simplification; a stored key still rides the save verbatim). */
  value: "محتوای آیتم",
  valuePlaceholder: "مثال: کدپستی",
  note: "یادداشت",
  notePlaceholder: "یادداشت دلخواه…",
  /* §122: the Advanced section — icon, category, tags behind one
   * collapsed toggle. */
  advanced: "تنظیمات پیشرفته",
  category: "پوشه",
  noneCategory: "بدون پوشه",
  newFolderInline: "پوشهٔ جدید…",
  tags: "برچسب‌ها",
  tagsPlaceholder: "با ویرگول جدا شده",
  secret: "محرمانه",
  /* §122: the owner's wording — the full action phrase, not the bare
   * noun. */
  pinned: "افزودن به علاقه‌مندی‌ها",
  customFields: "فیلدهای سفارشی",
  customFieldsHint: "در کپی گروه به‌صورت خط‌های FIELDNAME=value می‌نشینند",
  customFieldsEmpty: "هنوز فیلد سفارشی نیست — جفت‌هایی مانند City، PIN یا Expiry بیفزایید.",
  fieldName: "نام",
  fieldNamePlaceholder: "نام — مثلاً City",
  fieldValuePlaceholder: "مقدار",
  addField: "افزودن فیلد",
  removeField: (name: string, index: number) =>
    `برداشتن فیلد سفارشی ${name || `#${index.toLocaleString("fa-IR")}`}`,
  visibility: "دید مقدار در برنامه",
  /* §122: the owner's wording — each level names what it DOES, not the
   * mechanism (EN keeps the desktop's Masked/Partial/Full). */
  visibilityMasked: "پوشانده: مخفی",
  visibilityMaskedNote: "قوانین امروز (نقطه‌ها)",
  visibilityPartial: "نیمه پوشانده",
  visibilityPartialNote: "نقطه‌ها + ۴ نویسهٔ آخر",
  visibilityFull: "کامل: قابل دیدن",
  visibilityFullNote: "همان‌گونه که هست نشان می‌دهد",
  visibilityHintPartial:
    "راهنمای ۴ نویسهٔ آخر در فهرست‌ها و پاپ‌آپ دیده می‌شود (وقتی «نمایش ۴ نویسهٔ آخر» در تنظیمات روشن است).",
  visibilityHintFull: "مقدار در فهرست‌ها، پاپ‌آپ و ردیف‌های عضو همان‌گونه که هست دیده می‌شود — انتخاب صریح شما.",
  nameRequired: "نام لازم است.",
  valueRequired: "محتوای آیتم لازم است.",
  saving: "در حال ذخیره…",
  pickCategory: "گزینش پوشه",
  addFolder: "افزودن پوشه",
};

/* ── the editor's result toasts ── */
export const faEditorToasts: Widen<typeof editorToasts> = {
  added: (name: string) => `«${name}» افزوده شد.`,
  saved: (name: string) => `«${name}» ذخیره شد.`,
  folderAdded: (name: string) => `پوشهٔ «${name}» ساخته شد.`,
  restored: (name: string) => `«${name}» بازگردانی شد.`,
  deleted: (name: string) => `«${name}» حذف شد.`,
  undo: "واگرد",
  deleteFailed: "دوباره تلاش کنید — حذف ممکن نشد.",
};

/* ── the emoji picker sheet ── */
export const faEmojiPicker: Widen<typeof emojiPicker> = {
  title: "انتخاب آیکون",
  none: "بدون آیکون",
  noneHint: "نشان نوع می‌ماند",
};

/* ── the Settings surfaces beyond the chrome ── */
export const faSettingsContent: Widen<typeof settingsContent> = {
  appearance: "ظاهر",
  themeSystem: "سیستم",
  themeLight: "روشن",
  themeDark: "تاریک",
  vault: "گاوصندوق",
  dataTools: "ابزارهای داده",
  about: "درباره",
  entries: (n: number) => `${n.toLocaleString("fa-IR")} ورودی`,
  groups: (n: number) => `${n.toLocaleString("fa-IR")} گروه`,
  folders: (n: number) => `${n.toLocaleString("fa-IR")} پوشه`,
  exportFailed: "دوباره تلاش کنید — خروجی گرفته نشد.",
  trashRow: "سطل زباله و بازیابی",
  /* §120: the Language row — the label is bilingual by design (a language
   * choice names itself in both languages); the options stay in their own
   * scripts in either mode. The restart notice is the honest admission:
   * strings re-render live, the mirrored layout needs the restart. */
  language: "زبان / Language",
  languageEn: "English",
  languageFa: "فارسی",
  languageRestartNotice: "جهت چیدمان با باز شدن دوبارهٔ Clavis اعمال می‌شود.",
  /* §126 W2: دامنهٔ جستجو — پیش‌فرض خاموش = هیچ چیزی از جستجو پاک
   * نمی‌شود = جستجوی همهٔ محتوا؛ روشن = رفتار امروز (فقط فراداده‌ها).
   * تنظیم دستگاه (device-local)، نه در گاوصندوق — G3 برقرار. */
  searchRedact: "پاک‌کردن محتوا از جستجو",
  searchRedactNote: "روشن باشد، مقدارهای سری هنگام جستجو نادیده گرفته می‌شوند.",
};

/* ── the Favorites tab ── */
export const faFavorites: Widen<typeof favorites> = {
  title: "علاقه‌مندی‌ها",
  emptyHint: "از کارت لمس طولانی، یک ورودی را به علاقه‌مندی‌ها بیفزایید — همه اینجا جمع می‌شوند.",
};

/* ── the Recent tab ── */
export const faRecentView: Widen<typeof recentView> = {
  title: "اخیر",
  emptyHint: "هنوز چیزی استفاده نشده — یک ورودی را کپی یا باز کنید تا اینجا بیاید.",
  today: "امروز",
  yesterday: "دیروز",
  thisWeek: "این هفته",
  earlier: "قدیمی‌تر",
};

/* ── the tree's sort picker (the desktop's voice, mobile shape) ── */
export const faSortMenu: Widen<typeof sortMenu> = {
  title: "مرتب‌سازی",
  /* §122: «ترتیب دلخواه» — Custom: the drag order (drag once and the
   * tree stays custom until a sort is picked and confirmed). */
  manual: "ترتیب دلخواه",
  nameAsc: "الف → ی",
  nameDesc: "ی → الف",
  recentUsed: "به‌تازگی استفاده‌شده",
  recentAdded: "به‌تازگی افزوده‌شده",
  /* §122: the override modal + the flip toast. */
  overrideTitle: "ترتیب دلخواه جایگزین شود؟",
  overrideBody: (label: string) => `درخت به ترتیب دلخواه (کشیده‌شده توسط شما) مرتب است. با «${label}» مرتب شود؟`,
  overrideConfirm: "مرتب شود",
  overrideKeep: "حفظ ترتیب دلخواه",
  switchedToCustom: "به ترتیب دلخواه تغییر کرد — برای جابه‌جایی بکشید.",
};

/* ── the whole-document editor ── */
export const faDocEditor: Widen<typeof docEditor> = {
  title: "ویرایش سند",
  stats: (chars: number, lines: number) =>
    `${chars.toLocaleString("fa-IR")} ${chars === 1 ? "نویسه" : "نویسه"} · ${lines.toLocaleString("fa-IR")} ${lines === 1 ? "خط" : "خط"}`,
  richNote: "این سند قالب‌بندی دارد. برای نگه‌داشتن سبک، آن را در Clavis روی رایانه‌تان ویرایش کنید.",
  saveFailed: "دوباره تلاش کنید — ذخیره سند ممکن نشد.",
};

/* ── the Data tools surfaces (the desktop's sentences where the mobile
 *    kept them verbatim; folders are «پوشه» here — §125) ── */
export const faDataTools: Widen<typeof dataTools> = {
  importBackup: "درون‌ریزی پشتیبان",
  shareBackup: "هم‌رسانی پشتیبان",
  importTitle: "درون‌ریزی پشتیبان",
  contains: (items: number, groups: number, cats: number) =>
    `این پشتیبان ${items.toLocaleString("fa-IR")} آیتم، ${groups.toLocaleString("fa-IR")} گروه و ${cats.toLocaleString("fa-IR")} پوشه دارد.`,
  replaceDiscards: (items: number, groups: number) =>
    `جایگزینی، ${items.toLocaleString("fa-IR")} آیتم و ${groups.toLocaleString("fa-IR")} گروه کنونی‌تان را دور می‌ریزد. ادغام هر دو سویه را نگه می‌دارد.`,
  preImportNote: "هر چه بشود، نخست از داده‌های کنونی‌تان پشتیبان گرفته می‌شود.",
  merge: "ادغام",
  mergeHint: "افزودن ورودی‌های نداشته؛ نگه‌داشتن تازه‌ترین نسخه از هرکدام",
  replace: "جایگزینی همه‌چیز",
  fragmentNote: (type: string, name: string, items: number, groups: number) =>
    `این یک خروجی بخشی از ${type} «${name}» است (${items.toLocaleString("fa-IR")} آیتم، ${groups.toLocaleString("fa-IR")} گروه). ادغام هرچه را ندارید می‌افزاید.`,
  fragmentKindGroup: "گروه",
  fragmentKindItem: "آیتم",
  imported: (added: number, updated: number, skipped: number) =>
    `درون‌ریزی شد — ${added.toLocaleString("fa-IR")} افزوده، ${updated.toLocaleString("fa-IR")} به‌روزرسانی، ${skipped.toLocaleString("fa-IR")} نادیده گرفته شد.`,
  done: "تمام",
  importFailed: "دوباره تلاش کنید — درون‌ریزی آن پشتیبان ممکن نشد.",
  backups: "پشتیبان‌ها",
  backupsCount: (n: number) => `پشتیبان‌ها (${n.toLocaleString("fa-IR")})`,
  noBackups: "هنوز پشتیبانی نیست — هر روزی چیزی را تغییر دهید یکی خودکار ساخته می‌شود.",
  restore: "بازگردانی",
  restored: (name: string) => `پشتیبان «${name}» بازگردانی شد.`,
  restoreFailed: "دوباره تلاش کنید — بازگردانی آن پشتیبان ممکن نشد.",
  /* §126 W4 (v0.28.0): پنج جملهٔ تازه — پشتیبان‌گرفتن دستی + فهرست ۳ تازه
   * با نمایش همه (آینهٔ سطرهای انگلیسی، هم‌کلید). */
  backupNow: "همین حالا پشتیبان بگیر",
  backupNowTitle: "همین حالا یک پشتیبان تازه از خزانه بگیر",
  backupNowToast: "پشتیبان ساخته شد.",
  showAllBackups: (n: number) => `نمایش همهٔ پشتیبان‌ها (${n.toLocaleString("fa-IR")})`,
  hideAllBackups: "فقط نمایش تازه‌ها",
  bytes: (n: number) =>
    n < 1024
      ? `${n.toLocaleString("fa-IR")} بایت`
      : n < 1024 * 1024
        ? `${(n / 1024).toFixed(1).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d])} کیلوبایت`
        : `${(n / (1024 * 1024)).toFixed(1).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d])} مگابایت`,
};

/* ── the Start-from-scratch reset (desktop-verbatim where the mobile kept
 *    the words; the mobile-only keep-line/settings parenthetical fresh) ── */
export const faResetData: Widen<typeof resetData> = {
  description:
    "همه‌چیز را پاک کنید و با حالت نخستینِ اجرای خالی شروع کنید — چیزی نمی‌ماند که بتواند اعتبارنامه‌های حذف‌شده یا نسخه‌های پیشین را بازگرداند.",
  eraseButton: "پاک‌کردن همهٔ داده‌ها…",
  modalTitle: "شروع از صفر؟",
  erasesTitle: "این کار، برای همیشه پاک می‌کند:",
  bulletEntries: "همهٔ آیتم‌ها، گروه‌ها و پوشه‌ها — سطل زباله، اخیرها و وضعیت علاقه‌مندی‌ها هم",
  bulletDeletionMemory: "حافظهٔ حذف (همان که حذف‌شده‌ها را حذف‌شده نگه می‌دارد)",
  bulletBackups: (n: number) =>
    n === 0
      ? "پشتیبان‌های خودکار (هنوز هیچ نیست — و هیچ‌کدام از این کار بیرون نمی‌آیند)"
      : `همهٔ ${n.toLocaleString("fa-IR")} پشتیبان خودکار — هیچ چیز کهنه‌ای هیچ‌جا نمی‌ماند که از آن بازگردانی کنید`,
  keepLine: "تنظیمات برنامه‌تان می‌ماند (نمایش ۴ نویسهٔ آخر)",
  alsoResetSettings: "بازنشانی تنظیمات برنامه هم (نمایش ۴ نویسهٔ آخر)",
  confirmButton: "پاک‌کردن همه‌چیز",
  erasedToast: "همه‌چیز پاک شد. از نو شروع می‌کنیم.",
  resetFailed: "دوباره تلاش کنید — پاک‌کردن ممکن نشد.",
};

/* ── the dirty-close guard (the desktop's sentence verbatim) ── */
export const faEditorDirty: Widen<typeof editorDirty> = {
  body: (name: string) => `«${name}» تغییرهای ذخیره‌نشده دارد. بستن ویرایشگر آن‌ها را دور می‌ریزد.`,
  keepEditing: "ادامهٔ ویرایش",
  discard: "دور انداختن تغییرها",
};

/* ── the Quick sheet (the desktop popup's headers where the mobile kept
 *    them; the touch hints and action card mobile-fresh) ── */
export const faQuick: Widen<typeof quick> = {
  summon: "برگهٔ سریع",
  searchLabel: "جستجوی Clavis",
  searchPlaceholder: "جستجوی Clavis…",
  recent: "اخیر",
  /* §126 W1: مفهوم ستاره اینجا هم «علاقه‌مندی» می‌گوید — آخرین جای‌مانده
   * «سنجاق‌شده» در برگهٔ سریع. */
  pinnedFrequent: "علاقه‌مندی‌ها و پرکاربرد",
  openLibrary: "باز کردن Clavis",
  hintTap: "بزنید تا کپی شود",
  hintDrill: "پوشه یا گروه را بزنید تا باز شود",
  hintLongPress: "برای کنش‌ها طولانی فشار دهید",
  copyGroup: "کپی گروه",
  actionsTitle: (name: string) => `${name}`,
  actionCopy: "کپی",
  actionPin: "علاقه‌مندی",
  actionUnpin: "حذف علاقه‌مندی",
  actionEdit: "ویرایش",
  actionDelete: "حذف",
  emptyNothingYet: "هنوز چیزی اینجا نیست.",
  emptyHint: "در Clavis آیتم‌ها را بیفزایید، سپس از همین‌جا کپی‌شان کنید.",
  emptyNotFound: "چیزی پیدا نشد — واژهٔ دیگری را امتحان کنید.",
  back: "بازگشت",
  close: "بستن",
};

/* ── the tab shell ── */
export const faTabs: Widen<typeof tabs> = {
  home: "خانه",
  favorites: "علاقه‌مندی‌ها",
  settings: "تنظیمات",
  recent: "اخیر",
};

/* ── the Trash view (§5.7's toasts ride @clavis/strings' fa trash.*) ── */
export const faTrashView: Widen<typeof trashView> = {
  title: "سطل زباله",
  /* §126 W1: جملهٔ دوقلوی دسکتاپ — چرا خالی + چه پیش می‌آید (۳۰ روز). */
  emptyHint: "سطل زباله خالی است. آیتم‌های حذف‌شده تا ۳۰ روز اینجا می‌مانند.",
  restore: "بازگردانی",
  deleteForever: "حذف برای همیشه",
  emptyTrash: "خالی‌کردن سطل زباله",
  deletedOn: (date: string) => `حذف‌شده ${date}`,
  kindItem: "آیتم",
  kindGroup: "گروه",
  failed: "دوباره تلاش کنید — به‌روزرسانی سطل زباله ممکن نشد.",
};

/* ── the vault switcher (§124 — the desktop v1.23.0's fa sentences where
 *    the mobile kept the surfaces; «گاوصندوق» throughout — see the header) ── */
export const faVaults: Widen<typeof vaults> = {
  label: "گاوصندوق‌ها",
  switcherAria: "تغییر گاوصندوق",
  activeChip: "فعال",
  new: "گاوصندوق جدید…",
  manage: "مدیریت گاوصندوق‌ها…",
  createTitle: "گاوصندوق جدید",
  createName: "نام گاوصندوق",
  createPlaceholder: "مثلاً یادداشت‌ها",
  createButton: "ساختن گاوصندوق",
  nameRequired: "نخست نام گاوصندوق را بنویسید.",
  renameTitle: "تغییر نام گاوصندوق",
  renameButton: "تغییر نام",
  remove: "حذف از فهرست",
  removeConfirmTitle: "این گاوصندوق از فهرست حذف شود؟",
  removeConfirmBody: "پوشه و فایل‌های آن روی همین دستگاه می‌ماند — هیچ چیزی حذف نمی‌شود.",
  lastOneRefusal: "حداقل یک گاوصندوق باید در فهرست بماند.",
  switchAwayFirst: "اول به گاوصندوق دیگری تغییر دهید.",
  manageTitle: "مدیریت گاوصندوق‌ها",
  done: "تمام",
  switched: (n: string) => `گاوصندوق «${n}» فعال شد.`,
  created: (n: string) => `گاوصندوق «${n}» ساخته شد.`,
  renamed: "نام گاوصندوق تغییر کرد.",
  removed: "از فهرست حذف شد؛ فایل‌ها روی دستگاه می‌مانند.",
  migrated: "گاوصندوق شما به پوشهٔ مخصوص خودش منتقل شد — درون آن هیچ چیزی تغییر نکرده است.",
};

/* ── the Diagnostics card (perf-flag builds only) ── */
export const faPerf: Widen<typeof perf> = {
  diagnostics: "عیب‌یابی",
  appEntry: "ورود به برنامه",
  bootVisible: "نمایش صفحه",
  listInteractive: "فهرست آمادهٔ کنش",
  quickSheetOpen: "برگهٔ سریع باز شد",
  quickFirstFrame: "نخستین فریم برگهٔ سریع",
  protocolHint:
    "زمان‌های سردِ راه‌اندازی برای همین اجرا. Clavis را به‌اجبار ببندید، دوباره بازش کنید و عددها را اینجا بخوانید — پنج بار؛ میانه و بدترین مقدار را گزارش کنید.",
};
