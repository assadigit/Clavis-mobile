/**
 * CLAVIS — the Farsi table for @clavis/strings (the bilingual fa/en round,
 * §120/DECISIONS D65's mobile half). The English table (`strings` in
 * ../index.ts) stays the source of truth; THIS table is type-checked
 * against its WIDENED shape — a missing or extra key is a compile error,
 * and the key-tree walk in locales.test.ts is the runtime mirror.
 *
 * THE SHARED VOICE comes from the vendored desktop dictionary
 * (./fa-vendored.ts, byte-verified at v1.22.0): the sections whose keys and
 * words both apps inherited from messages.ts (copy.*, doc.*, item.*,
 * group.*, trash.*, export's three keys, manualCopy's two) are imported
 * from it — one source, zero drift (the §119 lesson). Everything else is
 * this app's own surface, translated in the same voice.
 *
 * Farsi digits (via toLocaleString("fa-IR")) appear in UI chrome counts
 * only; user data is never re-digitized. Toast sentences end with a
 * period; quoted names use « ».
 */
import { strings } from "../index";
import { faVendored } from "./fa-vendored";

/** Widens the `as const` literal types to their base: the structural
 *  type-check contract (every key present, no extras, function shapes
 *  match) without pinning the Farsi to English byte literals. */
export type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends (...args: infer A) => infer R
      ? (...args: A) => R
      : { [K in keyof T]: Widen<T[K]> };

/** The Farsi half — every key of `strings`, same shapes, Farsi values. */
export const fa: Widen<typeof strings> = {
  welcome: {
    title: "به Clavis خوش آمدید",
    emptyHint: "هنوز چیزی اینجا نیست. برای افزودن نخستین آیتم، «افزودن» را بزنید.",
  },
  nothing: {
    selected: "چیزی انتخاب نشده",
    selectedBody: "برای دیدن، یک ورودی از فهرست برگزینید.",
  },
  search: {
    /* UX Round 6 (A10 mirror): پیش‌نویس سادهٔ جستجو. */
    placeholder: "جستجو",
    ariaLabel: "جستجوی Clavis",
    noResults: (query: string) => `چیزی پیدا نشد. برای ساختن «${query}»، «افزودن» را بزنید.`,
    /* دورۀ ۲۰۲۷-۰۱-۰۱ (فرمان مالک): برچسب دکمهٔ پاک‌کردن جستجو. */
    clear: "پاک‌کردن جستجو",
    /* درخواست‌های یازده‌گانه A2: کلیدهای scopeFull/scopeMetadata حذف شدند —
     * دامنهٔ جستجو در تنظیمات، کنار کلید خودش دیده می‌شود. */
  },

  /* ---- the shared copy voice (vendored, byte-identical) ---- */
  copy: faVendored.copy,
  export: {
    saved: faVendored.export.saved,
    failed: faVendored.export.failed,
    plaintextWarning: faVendored.export.plaintextWarning,
  },
  doc: faVendored.doc,
  manualCopy: {
    title: faVendored.manualCopy.title,
    hint: faVendored.manualCopy.hint,
  },
  item: faVendored.item,
  group: faVendored.group,
  trash: faVendored.trash,
  undo: {
    toast: (name: string) => ({
      message: `«${name}» حذف شد.`,
      action: "واگرد",
    }),
  },
  shared: {
    edit: {
      everywhere: (n: number) => `به‌روزرسانی همه‌جا (${n.toLocaleString("fa-IR")} گروه)`,
      onlyThisGroup: "فقط برای این گروه",
    },
    delete: {
      everywhere: (n: number) => `حذف همه‌جا (${n.toLocaleString("fa-IR")} گروه)`,
    },
    tab: "مشترک",
  },
  editor: {
    dirtyCloseTitle: "تغییرها دور ریخته شود؟",
    save: "ذخیره",
    cancel: "لغو",
  },
  load: {
    failed: "Clavis نتوانست داده‌های شما را بار کند",
    failedShort: "بار کردن داده‌های Clavis ممکن نشد",
    retry: "دوباره تلاش کنید",
  },
  lock: {
    title: "Clavis قفل است",
    unlock: "باز کردن قفل",
  },
  keyloss: {
    title: "Clavis نمی‌تواند این گاوصندوق را روی این دستگاه باز کند",
    body:
      "کلید بی‌اعتبار شده بود (مثلاً با ثبت‌دوبارهٔ بیومتریک). گاوصندوق رمزگذاری‌شده هنوز روی همین دستگاه است، اما فقط با پشتیبانی‌ای که پیش‌تر بیرون گرفته‌اید باز می‌شود.",
    newVault: "ساختن گاوصندوق جدید",
    import: "درون‌ریزی پشتیبان",
  },
  settings: {
    darkMode: "حالت تاریک",
    showLast4: "نمایش ۴ نویسهٔ آخر",
    dataTools: "ابزارهای داده",
    backups: "پشتیبان‌ها",
    about: "درباره",
    reset: {
      title: "شروع از صفر",
      confirm: "این کار برگشت‌پذیر نیست. اگر ممکن است چیزی را بخواهید، نخست یک پشتیبان بیرون بگیرید.",
    },
  },
  import: {
    reuse: "استفاده از موجود",
    keepBoth: "نگه داشتن هر دو",
    conflictReasons: {
      key: "هم‌کلید با",
      name: "هم‌نام با",
    },
  },
};
