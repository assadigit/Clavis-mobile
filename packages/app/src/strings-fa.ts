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
  loginEditor,
  tree,
  editorFields,
  editorToasts,
  iconPicker,
  settingsContent,
  favorites,
  recentView,
  sortMenu,
  collapseMenu,
  docEditor,
  dataTools,
  resetData,
  editorDirty,
  quick,
  tabs,
  trashView,
  vaults,
  perf,
  sharedTabs,
  sharedHome,
  sharedSheets,
  folders,
  duplicate,
  groupPaste,
  exportRows,
  importFiles,
  folderImport,
  markdown,
  openLink,
  richDoc,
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
  dismissNotice: "بستن اعلان",
};

/* ── the entry detail screens ── */
export const faDetail: Widen<typeof detail> = {
  back: "بازگشت",
  value: "محتوا",
  reveal: "نمایش",
  hide: "پوشاندن",
  copyAction: "کپی",
  /* §139 A3: واژهٔ «مقدار» بازنشسته — فقط «کپی» (واژگان مالک). */
  copyValue: "کپی",
  copyDocument: "کپی",
  copyAllMarkdown: "کپی",
  /* دورۀ ۲۰۲۷-۰۱-۰۱ (فرمان مالک): واژهٔ «هم‌رسانی» بازنشسته شد —
   * «اشتراک‌گذاری» واژهٔ درست و رایج فارسی است؛ هر پنج کلیدِ صدای
   * اشتراک‌گذاری همین را می‌گویند (نیم‌فاصله، رسم‌الخط درست). */
  share: "اشتراک‌گذاری",
  /* دورۀ UX شانزده A4 (§171): دو دکمهٔ قاعدهٔ یک-پاراگراف — بقیهٔ متن
   * چندپاراگرافی پشت «نمایش کامل» می‌نشیند؛ «نمایش کمتر» آن را جمع
   * می‌کند (باز شدن در جای خودش). */
  viewFull: "نمایش کامل",
  showLess: "نمایش کمتر",
  note: "یادداشت",
  key: "کلید",
  members: "اعضا",
  fields: "فیلدهای سفارشی",
  /* دورۀ ۲۰۲۷-۰۱-۰۱ (فرمان مالک): کپیِ عنوان — copyNameAria/copiedNameAria —
   * با دکمه‌اش بازنشسته شد (جای آزادشده به کاشی هویت بزرگ‌تر رسید). */
  used: (n: number) => `${n.toLocaleString("fa-IR")} بار استفاده شده`,
  neverUsed: "هنوز استفاده نشده",
  edit: "ویرایش",
  deleteAction: "حذف",
  addMember: "افزودن عضو",
  deleteConfirmTitle: (name: string) => `حذف «${name}»؟`,
  shareSheetTitleItem: "اشتراک‌گذاری آیتم",
  shareSheetTitleGroup: "اشتراک‌گذاری گروه",
  shareSheetTitleField: "اشتراک‌گذاری فیلد سفارشی",
  shareFieldEmpty: "چیزی برای اشتراک‌گذاری نیست.",
  shareFailed: "دوباره تلاش کنید — اشتراک‌گذاری ممکن نشد.",
  editDocument: "ویرایش",
  favorite: "علاقه‌مندی",
  unfavorite: "حذف علاقه‌مندی",
};

/* ── the + New menu ── */
export const faNewMenu: Widen<typeof newMenu> = {
  title: "جدید",
  item: "آیتم جدید",
  group: "گروه جدید",
  folder: "پوشهٔ جدید",
  login: "ورود جدید",
};

/* §180 ask 9: the login sheet's words (the en mirror). */
export const faLoginEditor: Widen<typeof loginEditor> = {
  title: "ورود جدید",
  name: "نام",
  namePlaceholder: "مثلاً Gmail",
  iconPick: "انتخاب آیکون",
  folder: "پوشه",
  noFolder: "بدون پوشه",
  credentials: "اطلاعات ورود",
  username: "نام کاربری",
  usernamePlaceholder: "you@example.com",
  password: "گذرواژه",
  passwordPlaceholder: "گذرواژه",
  authKey: "کلید تأیید دوم‌مرحله‌ای",
  authKeyPlaceholder: "رمز دوم‌مرحله‌ای (اختیاری)",
  authKeyNote: "به‌صورت یک فیلد سفارشی ذخیره می‌شود — Clavis از آن کد تولید نمی‌کند.",
  website: "وب‌سایت‌ها",
  websitePlaceholder: "https://example.com",
  addWebsite: "افزودن وب‌سایت",
  removeWebsite: "حذف این وب‌سایت",
  options: "گزینه‌های بیشتر",
  noteToggle: "افزودن یادداشت",
  notePlaceholder: "یادداشت",
  save: "ذخیرهٔ ورود",
  saved: (name: string) => `«${name}» ذخیره شد.`,
  saveFailed: "ورود ذخیره نشد — پیش‌نویس شما نگه داشته شده است.",
  savesNote: "پس از ذخیره به‌صورت یک اعتبارنامهٔ معمولی باز می‌شود — یک مدل، یک ویرایشگر.",
};

/* ── the Library tree surfaces (the toasts themselves are libraryTree's) ── */
export const faTree: Widen<typeof tree> = {
  dragGrip: (name: string) => `کشیدن ${name}`,
  expand: (name: string) => `باز کردن ${name}`,
  collapse: (name: string) => `بستن ${name}`,
  folderCount: (n: number) => `${n.toLocaleString("fa-IR")} ورودی`,
  /* Redesign "Comfortable" (SPEC §4.2, owner-nod 2): the Home row's line count. */
  lineCount: (n: number) => `${n.toLocaleString("fa-IR")} خط`,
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
  /* UX Round 17 (§194 ask 4): the folder editor's edit-mode title. */
  editFolder: "ویرایش پوشه",
  name: "نام",
  /* §126 W1: جانگهدارهای هدفمند — هر ویرایشگر جانگهدار خودش را دارد
   * (پیش از این یک رشته برای سه ویرایشگر بود و «توکن GitHub» در
   * فیلد نامِ پوشهٔ جدید می‌افتاد — گزارش مالک). */
  namePlaceholder: "مثلاً کد پستی",
  namePlaceholderFolder: "نام پوشه",
  namePlaceholderGroup: "مثلاً کلیدهای Acme API",
  /* §122: نام آیتم — the item form's primary label (the owner's
   * wording); the group/folder editors keep the bare «نام». */
  nameItem: "نام آیتم",
  icon: "آیکون",
  iconNone: "بدون آیکون",
  iconChangeHint: "برای انتخاب ایموجی بزنید",
  /* §139 A10: دو سوی کلید واژه‌گردان — یکی بودن نشان، پاک‌شدن سوی دیگر. */
  iconKindIcon: "نماد",
  iconKindEmoji: "ایموجی",
  iconTriggerEmoji: "انتخاب ایموجی",
  /* UX Round 17 (§194 ask 8): the words under the editor's avatar tile. */
  iconTapHint: "برای انتخاب آیکون یا ایموجی روی تصویر بزنید",
  /** §174 (ask 9): the per-field icon seat's a11y name (the fa mirror). */
  fieldIconAria: (name: string): string => `نماد فیلد: ${name}`,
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
  /* S9 (2026-12-18, the desktop S7 §139 mirror): the compact empty state —
   * one muted line (the G5 fa walk of the session's only new string). The
   * old verbose keys were removed by S10's sweep. */
  customFieldsNone: "بدون فیلد سفارشی",
  fieldName: "نام",
  fieldNamePlaceholder: "نام — مثلاً City",
  fieldValuePlaceholder: "مقدار",
  addField: "افزودن فیلد",
  removeField: (name: string, index: number) =>
    `برداشتن فیلد سفارشی ${name || `#${index.toLocaleString("fa-IR")}`}`,
  /* §137 M3 (پرسش ۱۳ — آینهٔ U46 رومیزی، عین واژگان رومیزی): دکمهٔ کپیِ
   * هر فیلد سفارشی — ضربهٔ ✓ ردیف‌ها. */
  copyFieldValueAria: (name) => `کپی مقدار ${name}`,
  copiedFieldValueAria: (name) => `مقدار ${name} کپی شد`,
  /* درخواست مالک (۲۰۲۷-۰۱-۰۲): دکمهٔ اشتراک‌گذاری کنار کپیِ هر فیلد. */
  shareFieldValueAria: (name) => `اشتراک‌گذاری مقدار ${name}`,
  visibility: "دید مقدار در برنامه",
  /* §122: the owner's wording — each level names what it DOES, not the
   * mechanism (EN keeps the desktop's Masked/Partial/Full). §139 A4:
   * the notes re-voice for the flip (absent reads FULL now, so Masked is
   * the explicit redaction choice, Full the default). */
  visibilityMasked: "پوشانده: مخفی",
  visibilityMaskedNote: "نقطه‌ها — پنهان‌کردن مقدار",
  visibilityPartial: "نیمه پوشانده",
  visibilityPartialNote: "نقطه‌ها + ۴ نویسهٔ آخر",
  visibilityFull: "کامل: قابل دیدن",
  visibilityFullNote: "همان‌گونه که هست نشان می‌دهد (پیش‌فرض)",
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

/* ── the icon and emoji picker sheet (docs/picker/SPEC.md — the one
     IconPickerSheet; the icon NAMES stay lucide's English export names —
     data, never localized) ── */
export const faIconPicker: Widen<typeof iconPicker> = {
  title: "انتخاب نماد",
  pickTitle: "انتخاب نماد",
  pickerAria: "انتخابگر نماد",
  tabsAria: "نوع نشان",
  tabIcons: "نمادها",
  tabEmoji: "شکلک",
  searchAria: "جستجوی نمادها با نام",
  searchPlaceholder: "جستجوی نمادها…",
  searchEmojiAria: "جستجوی شکلک‌ها با نام",
  searchEmojiPlaceholder: "جستجوی شکلک‌ها…",
  categoriesAria: "دسته‌های نماد",
  resultsAria: "نتیجه‌های جستجوی نماد",
  noMatch: (query: string) => `موردی برای «${query}» یافت نشد.`,
  clearSearch: "پاک‌کردن جستجو",
  recent: "اخیراً استفاده‌شده",
  suggested: "پیشنهاد",
  clear: "برداشتن",
  catFood: "خوراک و نوشیدنی",
  catTech: "فناوری",
  catWork: "کار",
  catHome: "خانه",
  catTravel: "سفر",
  catMoney: "پول",
  catPeople: "مردم",
  catNature: "طبیعت",
  catHealth: "سلامت",
  catSymbols: "نشانه‌ها",
  /* The brand round (v0.38.0): the Brands tab's fa label — the
     desktop's own word (its iconPicker block, one voice both clients). */
  catBrands: "برندها",
  /* دورۀ ۲۰۲۷-۰۱-۰۱ (فرمان مالک): دستهٔ «نمادهای ایرانی» — بانک‌ها و
   * سازمان‌های ایران، پس از «برندها». */
  catIran: "نمادهای ایرانی",
};

/* ── the Settings surfaces beyond the chrome ── */
export const faSettingsContent: Widen<typeof settingsContent> = {
  appearance: "ظاهر",
  themeSystem: "سیستم",
  themeLight: "روشن",
  themeDark: "تاریک",
  /* The ui-scale round (SPEC §3): the Interface size row (the en mirror).
   * The spec's own wording: «اندازهٔ نمایش» + the helper. */
  uiSize: "اندازهٔ نمایش",
  uiSizeHelper: "همه‌چیز را کوچک‌تر یا بزرگ‌تر می‌کند.",
  uiSizeSmall: "کوچک",
  uiSizeNormal: "معمولی",
  uiSizeLarge: "بزرگ",
  vault: "گاوصندوق",
  dataTools: "ابزارهای داده",
  about: "درباره",
  /* The ui-scale round (SPEC §8, Fix E): the About card's GitHub row (the
   * en mirror) — the project's own name stays GitHub; the a11y label is
   * the honest Farsi sentence. */
  aboutGithub: "گیت‌هاب",
  aboutGithubA11y: "بازکردن صفحهٔ پروژهٔ Clavis mobile در گیت‌هاب",
  entries: (n: number) => `${n.toLocaleString("fa-IR")} ورودی`,
  groups: (n: number) => `${n.toLocaleString("fa-IR")} گروه`,
  folders: (n: number) => `${n.toLocaleString("fa-IR")} پوشه`,
  exportFailed: "دوباره تلاش کنید — خروجی گرفته نشد.",
  trashRow: "سطل زباله و بازیابی",
  /* §180 ask 4: the Shared-credentials module switch (the en mirror). */
  sharedModuleTitle: "اعتبارنامه‌های مشترک",
  sharedModule: "نمایش ابزارهای اعتبارنامه‌های مشترک",
  sharedModuleNote: "صفحهٔ اسکن و نشان‌های مشترک روی موارد. با خاموش‌شدن پنهان می‌شوند؛ چیزی در گاوصندوق تغییر نمی‌کند.",
  sharedPageRow: "اعتبارنامه‌های مشترک",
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
  /* §139 A9: ترجیح عددهای فارسی — کلید فقط در حالت فارسی دیده می‌شود؛
   * ارقام لاتین تایپ‌شده در متن‌های فارسی هنگام نوشتن به ۰-۹ تبدیل
   * می‌شوند و محتوای ذخیره‌شده با عددهای فارسی نمایش داده می‌شود — بایت‌های
   * گاوصندوق هرگز تغییر نمی‌کنند. */
  faNumerals: "عددهای فارسی",
  faNumeralsNote: "روشن باشد، عددهایی که در متن‌های فارسی می‌نویسید و می‌بینید به شکل ۰-۹ درمی‌آیند.",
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
  /* دورۀ UX شانزده A3 (§171): دکمهٔ پاک‌کردن — اول تأیید (الگوی مخرب؛
   * نوشتن در خزینه همهٔ lastUsedAt را تهی می‌کند، شمارنده‌ها و
   * علاقه‌مندی‌ها دست‌نخورده می‌مانند). */
  clear: "پاک‌کردن",
  clearTitle: "فهرست ورودی‌های اخیراً استفاده‌شده پاک شود؟",
  clearBody: "علاقه‌مندی‌ها و شمارنده‌های استفاده دست‌نخورده می‌مانند — فقط فهرست تازگی پاک می‌شود.",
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
  /* The ui-scale round (SPEC §7, Fix D): the Reorder row retired with the
   * mode — «تغییر ترتیب» went with its only seat (the en mirror). */
};

/* ── the tree's collapse-all trigger (درخواست‌های یازده‌گانه A1) ── */
export const faCollapseMenu: Widen<typeof collapseMenu> = {
  /* The desktop's own words (fa.ts:472-473) — the live-state pair. */
  collapseAll: "جمع‌کردن همه",
  expandAll: "بازکردن همه",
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
  shareBackup: "اشتراک‌گذاری پشتیبان",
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
  /* دورۀ UX شانزده A2 (§171): برگهٔ سریع با دو دعوت‌کننده‌اش بازنشسته
   * شد (کلید نوار پایین + کلید سرصفحهٔ کتابخانه)؛ کلیدهای فقط-برگه‌ای
   * با خودش مُردند. این جدول اکنون به کارت‌های کنش (فشار طولانی)،
   * برچسب تطبیق راز، و واژهٔ «بستن» که توست‌ها می‌خوانند خدمت می‌کند. */
  /* درخواست‌های یازده‌گانه A6: برچسب خنثای تطبیق در مقدار راز —
   * واژه‌های خودِ دسکتاپ (fa.ts:100). */
  matchedInSecret: "در مقدار راز تطبیق شد",
  copyGroup: "کپی گروه",
  actionCopy: "کپی",
  actionPin: "علاقه‌مندی",
  actionUnpin: "حذف علاقه‌مندی",
  /* UX Round 17 (§194 ask 5): the pin cap's refusal. */
  pinCapToast: "در هر پوشه حداکثر ۵ علاقه‌مندی — ابتدا یکی را حذف کنید.",
  actionEdit: "ویرایش",
  actionDelete: "حذف",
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
  /* §178 U7: the confirm pair (the Clear-recent shape). */
  emptyTrashTitle: "سطل زباله خالی شود؟",
  emptyTrashBody: "هر چه در سطل زباله است برای همیشه حذف می‌شود. این کار بازگشت‌پذیر نیست.",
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
  /* §139 A7 (حذف واقعی گاوصندوق): متن تأیید خودش، نام‌گذاریِ پاک‌شدن برای
   * همیشه — متمایز از «هیچ چیزی حذف نمی‌شود»ی حذف از فهرست؛ دو تأیید
   * هرگز با هم اشتباه گرفته نمی‌شوند. */
  delete: "حذف",
  deleteConfirmTitle: "این گاوصندوق برای همیشه حذف شود؟",
  deleteConfirmBody: "پوشهٔ گاوصندوق و همهٔ فایل‌های درون آن از همین دستگاه حذف می‌شود. این کار بازگشت‌پذیر نیست.",
  deleteButton: "حذف برای همیشه",
  deleted: "گاوصندوق حذف شد — پوشه و فایل‌های آن از بین رفتند.",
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
  protocolHint:
    "زمان‌های سردِ راه‌اندازی برای همین اجرا. Clavis را به‌اجبار ببندید، دوباره بازش کنید و عددها را اینجا بخوانید — پنج بار؛ میانه و بدترین مقدار را گزارش کنید.",
};

/* ══ the W5 parity round's ten tables (§127's gap list, v0.29.0) — every
 *    Farsi sentence is the DESKTOP's fa.ts VERBATIM (real Farsi already
 *    written by the desktop — never translated here); the SHAPES are the
 *    mobile's own (the sharedSheets' delete split, the mobile key names).
 *    «پوشه» throughout — §125's one container word. ══ */

/* ── the Shared tab's nav label (the desktop sidebar's «مشترک») ── */
export const faSharedTabs: Widen<typeof sharedTabs> = {
  shared: "مشترک",
};

/* ── the Shared view home (§48 — the desktop's sharedHome, fa.ts verbatim) ── */
export const faSharedHome: Widen<typeof sharedHome> = {
  title: "اعتبارنامه‌های مشترک",
  lead: "یک اعتبارنامه را یک‌بار تعریف کنید — مثلاً توکنی که برای هر پروژه کار می‌کند — و به هر تعداد گروه بیفزایید. یک‌بار تغییرش دهید و همهٔ گروه‌ها به‌روز می‌شوند.",
  youHave: (n: number) => `تاکنون ${n.toLocaleString("fa-IR")} اعتبارنامهٔ مشترک دارید.`,
  duplicates: "تکراری‌های پیدا شده",
  duplicatesAria: "تکراری‌های پیدا شده",
  scanAgain: "پویش دوباره",
  scanAgainTitle: "پویش دوبارهٔ گاوصندوق برای مقدارهای یکسان میان گروه‌ها",
  scanning: "در حال پویش گاوصندوق شما برای مقدارهای یکسان میان گروه‌ها…",
  noDuplicates:
    "تکراری‌ای پیدا نشد — هر مقداری که در چند گروه است از قبل یک اعتبارنامهٔ مشترک است. تطبیق، فاصله‌های ابتدا و انتها را نادیده می‌گیرد؛ گیومه و بزرگ/کوچکی حروف باید یکی باشد.",
  foundLead: (n: number) => `Clavis ${n.toLocaleString("fa-IR")} ${n === 1 ? "اعتبارنامه" : "اعتبارنامه"} یافت`,
  foundMid: (n: number) => `با مقدار یکسان در چند گروه. ${n === 1 ? "آن را" : "آن‌ها را"}`,
  foundTail: "در یک اعتبارنامهٔ مشترک ادغام کنید تا تغییرهای آینده یک‌باره انجام شوند.",
  notInGroup: "بیرون از گروه",
  duplicateAria: (name: string) => `اعتبارنامهٔ تکراری ${name}`,
  copies: (n: number) => `${n.toLocaleString("fa-IR")} ${n === 1 ? "رونوشت" : "رونوشت"}`,
  sameValueIn: (n: number) => `مقدار یکسان در ${n.toLocaleString("fa-IR")} گروه — به‌جای`,
  times: (n: number) => `${n.toLocaleString("fa-IR")} بار، یک‌بارش را تغییر دهید.`,
  mergeInto: "ادغام در یک اعتبارنامهٔ مشترک",
  mergedToast: (n: number, name: string) =>
    `${n.toLocaleString("fa-IR")} ${n === 1 ? "رونوشت" : "رونوشت"} در یک اعتبارنامهٔ مشترک ادغام شد — «${name}».`,
  mergeDialogTitle: (n: number) => `ادغام ${n.toLocaleString("fa-IR")} رونوشت در یک اعتبارنامهٔ مشترک`,
  merging: "در حال ادغام…",
  mergeIntoOne: "ادغام در یک",
  theseHold: (n: number) => `این ${n.toLocaleString("fa-IR")} آیتم همین مقدار را دارند. Clavis`,
  keepAs: "را به‌عنوان یک اعتبارنامهٔ مشترک نگه می‌دارد و همهٔ گروه‌ها را به آن اشاره می‌دهد:",
  extraCopies: (n: number) =>
    `${n.toLocaleString("fa-IR")} رونوشت اضافی به سطل زباله می‌${n === 1 ? "رود" : "روند"} —`,
  trashTail: "تا ۳۰ روز بازیافتنی. از آن پس، تغییر یک‌بار مقدار همهٔ گروه‌ها را یک‌جا به‌روز می‌کند.",
  matchingNote:
    "تطبیق، فاصله‌های ابتدا و انتها را نادیده می‌گیرد — رونوشتِ بازمانده مقدار ذخیره‌شده‌اش را دقیقاً همان‌گونه نگه می‌دارد.",
};

/* ── the shared edit/delete three-choice sheets (the desktop's shared.*,
 *    fa.ts verbatim; the mobile splits deleteBody so the group list renders
 *    between lead and tail — deleteBodyTail is the mobile's own sentence) ── */
export const faSharedSheets: Widen<typeof sharedSheets> = {
  editTitle: (n: number) => `این آیتم در ${n.toLocaleString("fa-IR")} گروه به‌کار رفته است`,
  editBody: "ویرایش اینجا مقدار را در هر گروهی که استفاده‌اش می‌کند تغییر می‌دهد:",
  updateEverywhere: (n: number) => `به‌روزرسانی همه‌جا (${n.toLocaleString("fa-IR")} گروه)`,
  onlyFor: (group: string) => `فقط برای «${group}» (یک رونوشت جدا نگه‌دار)`,
  deleteTitle: (n: number) => `این آیتم در ${n.toLocaleString("fa-IR")} گروه به‌کار رفته است`,
  deleteBodyLead: (name: string) => `حذف «${name}» آن را از همهٔ این گروه‌ها برمی‌دارد:`,
  deleteBodyTail: "آیتم به سطل زباله می‌رود — تا ۳۰ روز بازیافتنی.",
  deleteEverywhere: "حذف همه‌جا",
  removeOnly: "فقط از این گروه برداشته شود",
  removedFromGroup: (name: string) => `از «${name}» برداشته شد — خود آیتم می‌ماند.`,
  separateCopySaved: (name: string) => `رونوشتی جدا برای «${name}» ذخیره شد.`,
  splitFailed: "دوباره تلاش کنید — رونوشت جدا ذخیره نشد.",
  removeFailed: "دوباره تلاش کنید — برداشتن ممکن نشد.",
};

/* ── the folder card's rename/delete rows (the desktop sidebar's fa.ts
 *    verbatim; the rename-failed recovery sentence mobile-voiced) ── */
export const faFolders: Widen<typeof folders> = {
  newSubfolder: "زیرپوشهٔ جدید",
  rename: "تغییر نام",
  delete: "حذف",
  renameTitle: "تغییر نام پوشه",
  renamedToast: (name: string) => `نام پوشه به «${name}» تغییر کرد.`,
  nameRequired: "نخست نام پوشه را بنویسید.",
  renameFailed: "دوباره تلاش کنید — تغییر نام ممکن نشد.",
  deleteTitle: "حذف پوشه",
  deleteBody: "زیرپوشه‌ها یک سطح بالا می‌روند؛ ورودی‌ها می‌مانند، بدون پوشه.",
  deleteConfirm: "حذف پوشه",
  deleteToast: (name: string) => `پوشهٔ «${name}» حذف شد — ورودی‌هایش حالا بدون پوشه‌اند.`,
  deleteToastWithSubs: (name: string) =>
    `پوشهٔ «${name}» حذف شد — زیرپوشه‌هایش یک سطح بالا رفتند؛ ورودی‌هایش حالا بدون پوشه‌اند.`,
};

/* ── the Duplicate action row + its toast (the desktop's editorFields fa) ── */
export const faDuplicate: Widen<typeof duplicate> = {
  actionLabel: "تکثیر",
  title: "تکثیر آیتم",
  toast: (name: string) => `به‌صورت «${name} (رونوشت)» تکثیر شد.`,
  failed: "دوباره تلاش کنید — تکثیر ممکن نشد.",
};

/* ── the group editor's create-mode paste flows (the desktop groupEditor's
 *    fa.ts sentences verbatim, the mobile key names) ── */
export const faGroupPaste: Widen<typeof groupPaste> = {
  modeItems: "افزودن آیتم‌ها یکی‌یکی",
  modeDocument: "چسباندن کل سند",
  envPasteLabel: "اعتبارنامه‌های کل پروژه — اینجا بچسبانید (دلخواه)",
  envPreview: (n: number) => `${n.toLocaleString("fa-IR")} اعتبارنامه:`,
  envBadLines: (n: number) => `${n.toLocaleString("fa-IR")} خط بدون جداساز نادیده گرفته می‌شود`,
  envNoCredsBlocked:
    "در متن چسبانده‌شده اعتبارنامه‌ای شناخته نشد — هر خط به جداساز «=» یا «:» نیاز دارد، مثل DATABASE_URL=… یا GitHub token: ghp_…. برای ذخیرهٔ گروه خالی، جعبه را خالی کنید.",
  createWithCreds: (n: number) => `ساختن گروه + ${n.toLocaleString("fa-IR")} اعتبارنامه`,
  docLabel: "کل سند را بچسبانید — دقیقاً همان‌گونه که چسبانده می‌شود ذخیره می‌شود",
  docEmptyWarning: "سند خالی است — نخست کل پرونده را بچسبانید.",
  createWithDoc: "ساختن گروه با سند",
};

/* ── the export action's rows (the desktop's export labels fa.ts verbatim;
 *    groupText is the desktop group menu's own text sentence — the same
 *    «خروجی Text» label reused for group-txt, group-editor.tsx:552) ── */
export const faExportRows: Widen<typeof exportRows> = {
  sectionTitle: "خروجی",
  /* §139 A3: صدای جمع‌شدهٔ افشای خروجی. */
  disclosure: "خروجی",
  markdown: "خروجی Markdown",
  text: "خروجی Text",
  json: "خروجی JSON (ایمن برای پشتیبان)",
  groupMarkdown: "کپی همه به‌صورت markdown",
  groupText: "خروجی Text",
};

/* ── the multi-file .md/.txt import flow (the desktop dataTools fa.ts) ── */
export const faImportFiles: Widen<typeof importFiles> = {
  importMarkdown: "درون‌ریزی Markdown / TXT",
  importMarkdownTitle: "درون‌ریزی پرونده‌های ‎.md یا ‎.txt",
  noImportable: "هیچ پروندهٔ markdown یا متنیِ Clavis قابل درون‌ریزی پیدا نشد.",
  conflictsTitle: "چرخش تداخل‌های درون‌ریزی",
  conflictsAria: "چرخش تداخل",
  importNFiles: (n: number) => `درون‌ریزی ${n.toLocaleString("fa-IR")} پرونده`,
  forEveryConflict: "برای هر تداخل زیر:",
  reasonKey: "هم‌کلید با",
  reasonName: "هم‌نام با",
  reuse: "استفاده از موجود",
  keepBoth: "نگه‌داشتن هر دو",
  fileLabel: (n: number) => `پروندهٔ ${n.toLocaleString("fa-IR")}`,
};

/* ── the folder import flow (M1 — the desktop's folderImport fa.ts
 *    verbatim, so the two apps agree for the same files) ── */
export const faFolderImport: Widen<typeof folderImport> = {
  title: (folder: string) => `درون‌ریزی در «${folder}»`,
  pickTitle: (folder: string) => `درون‌ریزی پرونده‌های ‎.md یا ‎.txt در «${folder}»`,
  pickButton: "انتخاب پرونده‌ها",
  statusNew: "جدید",
  statusDuplicate: "تکراری",
  statusCantImport: "درون‌ریزی نمی‌شود",
  reasonEmpty: "پرونده خالی است.",
  reasonNotText: "پرونده متن معتبری نیست.",
  reasonTooManyFiles: "بیش از سقف ۱۰۰ پرونده.",
  reasonOverSizeLimit: "کل دسته را از سقف ۱۰ مگابایت می‌گذراند.",
  reasonUnsupported: "پرونده‌ای با پسوند md. یا txt. نیست.",
  reasonBrokenHeader: "سربرگ type: آن چیزی نیست که Clavis بفهمد.",
  dupIdentical: "هم‌متن با سند موجود",
  dupDifferent: "متفاوت از متن سند موجود",
  dupNotDocument: "دو سند در کار نیست — «جایگزینی» ارائه نمی‌شود",
  duplicateOf: (name: string) => `«${name}»ِ موجود`,
  duplicatePicked: (name: string) => `پروندهٔ «${name}»ِ زودتر انتخاب‌شده`,
  choiceSkip: "نادیده‌گرفتن",
  choiceReplace: "جایگزینی",
  choiceKeepBoth: "نگه‌داشتن هر دو",
  keepBothHint: "«نگه‌داشتن هر دو» نام تازه را «نام (۲)»، «نام (۳)»… می‌گذارد.",
  replaceHint: "«جایگزینی» فقط متن سند و زمان به‌روزرسانی‌اش را عوض می‌کند.",
  forEvery: "برای هر تکراری:",
  limitsNote: "تا ۱۰۰ پرونده، در مجموع ۱۰ مگابایت.",
  importN: (n: number) => `درون‌ریزی ${n.toLocaleString("fa-IR")} پرونده`,
  nothingImportable: "هیچ‌چیزِ این‌جا را نمی‌توان درون‌ریزی کرد.",
  contextImportFiles: "درون‌ریزی پرونده‌ها…",
  importedToast: (added: number, replaced: number, skipped: number) =>
    `درون‌ریزی شد — ${added.toLocaleString("fa-IR")} افزوده، ${replaced.toLocaleString("fa-IR")} جایگزین، ${skipped.toLocaleString("fa-IR")} نادیده گرفته شد.`,
  entryAs: (name: string) => `به‌نامِ «${name}»`,
};

/* ── نمای قالب‌بندی‌شدهٔ Markdown (مرحلهٔ M2 — هم‌واژهٔ واژه‌نامهٔ دسکتاپ،
 *    locales/fa.ts:425) ── */
export const faMarkdown: Widen<typeof markdown> = {
  panelViewAria: "نمای سند",
  preview: "پیش‌نمایش",
  source: "منبع",
  editorViewAria: "نمای ویرایشگر",
  edit: "ویرایش",
  showPreview: "نمایش پیش‌نمایش",
  properties: "ویژگی‌ها",
  copyCode: "کپی کد",
  copiedCode: "کد کپی شد",
  image: "تصویر",
};

/* ── the "Open in browser" affordance (the desktop memberRow fa.ts) ── */
export const faOpenLink: Widen<typeof openLink> = {
  label: "باز کردن این لینک در مرورگر",
  aria: (url: string) => `باز کردن ${url} در مرورگر`,
};

/* ── the rich-text document surfaces (the desktop's doc/richText/docMode
 *    fa.ts verbatim) ── */
export const faRichDoc: Widen<typeof richDoc> = {
  /* UX Round 6 (A5): richHint retired. */
  stripTitle: "قالب‌بندی برداشته شود؟",
  stripBody: (name: string) =>
    `تبدیل «${name}» به متن ساده، پررنگ، مورب، فهرست‌ها و تراز را برمی‌دارد. کلمات می‌مانند.`,
  stripKeep: "نگه‌داشتن متن غنی",
  stripConfirm: "برداشتن قالب‌بندی",
  richPlaceholder: "سند را بنویسید — قالب‌بندی نگه داشته می‌شود…",
  copyFormatted: "کپی قالب‌بندی‌شده",
  copyFormattedTitle: "کپی با قالب‌بندی (کلیپ‌بورد استاندارد)",
  alignLeft: "تراز به چپ",
  alignCenter: "تراز به وسط",
  alignRight: "تراز به راست",
  /* §178 U3: the collapsed align control — the single button opening the stack. */
  alignGroup: "تراز",
  clearFormatting: "پاک‌کردن قالب‌بندی",
  toolbarAria: "قالب‌بندی متن",
  bold: "درشت",
  italic: "مورب",
  underline: "زیرخط",
  strikethrough: "خط‌خورده",
  /* §178 U2: the highlighter run flag's control. */
  highlighter: "هایلایت",
  bulletedList: "فهرست نقطه‌ای",
  numberedList: "فهرست شماره‌دار",
  undo: "واگرد",
  redo: "ازنو",
  docModeAria: "حالت ویرایشگر",
  docModePlain: "متن ساده",
  docModeRich: "متن غنی",
};
