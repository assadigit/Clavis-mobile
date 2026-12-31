/**
 * CLAVIS — the icon pack seam (Build Session 26): **Lucide**, the desktop's
 * own official set (lucide-react on its React front end since v1.11.0),
 * rendered on native through lucide-react-native + react-native-svg — one
 * icon language across both clients, the §111.3/§111.4 drawn-View families
 * retired per the owner's verdict on them ("poorly designed hand-made svg
 * icons"). The marks keep their seams (TypeGlyph / KeyGlyph / CopyGlyph /
 * the row chevrons); the pixels become the pack's.
 *
 * Sizing and color ride NativeWind classes exactly like every other view
 * (D26/D61 discipline — classes only, never a hex/px literal):
 *   - size: the Tailwind scale (`h-4 w-4` = the old drawn glyphs' box)
 *   - color: the token slots (`text-brand dark:text-brandNight` — §111.3's
 *     pair, the STROKE color now, not the border)
 * The cssInterop wrapper maps the resolved className style onto the Lucide
 * props (width/height → `size`, color → the stroke color) — NativeWind's
 * documented bridge for third-party components; the `dark:` variants
 * resolve through the same appearance runtime every other class already
 * rides (§86/§88 — setColorScheme drives it app-wide).
 *
 * The per-icon deep imports (dist/esm/icons/<name>) are deliberate: the
 * package's root entry re-exports all 1,600+ icons and Metro does not
 * tree-shake the barrel — the marks below keep the bundle and the §3.5
 * cold-start budget where they were. The version is pinned EXACT in
 * package.json because the deep paths are a dist-layout contract; the
 * shapes are declared in src/lucide-icons.d.ts (the package ships types
 * only at its root — the emoji-data.d.ts precedent).
 *
 * No icon font, no raster asset: react-native-svg (Expo 58's own pinned
 * 15.16.0) draws the identical official strokes on every device.
 *
 * Decorative marks only — the rows, buttons and tabs are labeled by their
 * text and a11y labels; the icons hide themselves (SvgProps extends
 * ViewProps, so the hiding props ride the icon directly).
 */

import { cssInterop } from "nativewind";
import { I18nManager, StyleSheet } from "react-native";
import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react-native";
import AlignCenter from "lucide-react-native/dist/esm/icons/align-center";
import AlignLeft from "lucide-react-native/dist/esm/icons/align-left";
import AlignRight from "lucide-react-native/dist/esm/icons/align-right";
import ArrowDownUp from "lucide-react-native/dist/esm/icons/arrow-down-up";
import Bold from "lucide-react-native/dist/esm/icons/bold";
import Italic from "lucide-react-native/dist/esm/icons/italic";
import List from "lucide-react-native/dist/esm/icons/list";
import ListOrdered from "lucide-react-native/dist/esm/icons/list-ordered";
import Strikethrough from "lucide-react-native/dist/esm/icons/strikethrough";
import Underline from "lucide-react-native/dist/esm/icons/underline";
import Check from "lucide-react-native/dist/esm/icons/check";
import ChevronDown from "lucide-react-native/dist/esm/icons/chevron-down";
import ChevronLeft from "lucide-react-native/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react-native/dist/esm/icons/chevron-right";
// The eleven asks A1: the collapse-all trigger's mark (the desktop's U3
// choice — ChevronsCollapseToLine does not exist in lucide 0.525, the
// desktop's own named fallback).
import ChevronsDownUp from "lucide-react-native/dist/esm/icons/chevrons-down-up";
import Copy from "lucide-react-native/dist/esm/icons/copy";
import Eraser from "lucide-react-native/dist/esm/icons/eraser";
import FileText from "lucide-react-native/dist/esm/icons/file-text";
import Folder from "lucide-react-native/dist/esm/icons/folder";
import GripVertical from "lucide-react-native/dist/esm/icons/grip-vertical";
import Highlighter from "lucide-react-native/dist/esm/icons/highlighter";
import History from "lucide-react-native/dist/esm/icons/history";
// The Home tab's mark: lucide renamed home→house — the deep path follows
// the file (the type shim's wildcard cannot catch a dead path; the
// bundler's resolution is the real gate).
import Home from "lucide-react-native/dist/esm/icons/house";
import Key from "lucide-react-native/dist/esm/icons/key";
// UX Round 14 A3 (§154): the value seat's explicit Edit affordance — the
// desktop's Edit pencil (its §175 "an Edit (pencil) icon-button beside the
// Eye/EyeOff toggle", mirrored at the phone's value card header row).
import Download from "lucide-react-native/dist/esm/icons/download";
import ExternalLink from "lucide-react-native/dist/esm/icons/external-link";
import Link2 from "lucide-react-native/dist/esm/icons/link-2";
import Pencil from "lucide-react-native/dist/esm/icons/pencil";
import Layers from "lucide-react-native/dist/esm/icons/layers";
import Pin from "lucide-react-native/dist/esm/icons/pin";
import Plus from "lucide-react-native/dist/esm/icons/plus";
import Search from "lucide-react-native/dist/esm/icons/search";
import Settings from "lucide-react-native/dist/esm/icons/settings";
// The eleven asks A5: the Share row's mark (Android's own share-sheet
// affordance — the paper-plane-free classic share glyph).
import Share2 from "lucide-react-native/dist/esm/icons/share-2";
import Star from "lucide-react-native/dist/esm/icons/star";
import StickyNote from "lucide-react-native/dist/esm/icons/sticky-note";
import Trash2 from "lucide-react-native/dist/esm/icons/trash-2";
import X from "lucide-react-native/dist/esm/icons/x";

/** The Lucide ↔ NativeWind bridge: a className's resolved style becomes
 *  the icon's `size` (width/height) and stroke `color`. Registered once
 *  per mark, HERE — every icon the app renders flows through this module,
 *  so the bridge is one seam, greppable, not fifteen. §135 exports it for
 *  ONE consumer: TypeGlyph bridges the icon pack's 176 marks (§178 U4's
 *  grown pack) through this
 *  same seam at its own module scope (the pack lives in icon-pack.ts). */
export function withClasses(Icon: LucideIcon) {
  return cssInterop(Icon, {
    className: {
      target: "style",
      nativeStyleToProp: { color: true, height: "size", width: "size" },
    },
  });
}

/* ── the pack: the desktop's own set + the marks its rows already speak ── */

/** The secret item's key — and the app's own mark (the desktop's Key). */
export const IcKey = withClasses(Key);
/** The plain single item: the three strokes (the desktop's AlignLeft). */
export const IcAlignLeft = withClasses(AlignLeft);

/* UX Round 16 A10 (§171): the rich-doc toolbar's REAL glyphs — the ten
 * controls' own lucide marks through the one withClasses bridge (the
 * text-glyph dots and the slash-italic die with the round). */
export const IcAlignCenter = withClasses(AlignCenter);
export const IcAlignRight = withClasses(AlignRight);
export const IcBold = withClasses(Bold);
export const IcItalic = withClasses(Italic);
export const IcUnderline = withClasses(Underline);
export const IcStrikethrough = withClasses(Strikethrough);
/* §178 U2: the rich-doc toolbar's own pair — the highlighter (the run
 * flag h's control) and the Eraser (the clear-formatting control's glyph
 * swap: the trailing ✕ read as "close" — the affordance now says what it
 * does). */
export const IcHighlighter = withClasses(Highlighter);
export const IcEraser = withClasses(Eraser);
export const IcList = withClasses(List);
export const IcListOrdered = withClasses(ListOrdered);
/** The classic group: the stacked cards (the desktop's Layers). */
export const IcLayers = withClasses(Layers);
/** The §40 document group: the page (mobile's own distinction, §111.3's). */
export const IcFileText = withClasses(FileText);
/** The category: the tab + body (the desktop's Folder). */
export const IcFolder = withClasses(Folder);
/** The pinned mark (the desktop's Pin — brand when active). */
export const IcPin = withClasses(Pin);
/** The search field's leading mark (the desktop's Search). */
export const IcSearch = withClasses(Search);
/** The material copy mark (§111.4 — the two-page Android icon). */
export const IcCopy = withClasses(Copy);
/** The copied beat (the desktop's Check — the ✓ glyph's replacement). */
export const IcCheck = withClasses(Check);
/** §120 (the bilingual round): the direction-aware chevrons. Under RTL
 * (I18nManager.isRTL, read at render time) BOTH chevron marks mirror with
 * scaleX -1 — "back" stays the outward chevron and "drill-in" the inward
 * one in either layout direction. ONE wrapper, BOTH exports; every other
 * mark is direction-blind by design (the drag engine included — its
 * hit-testing is window-coordinate math, not layout direction).
 *
 * §187 (the ui-scale round, Fix B — the owner's "no back button on top
 * corner" report, root-caused): the flip MUST ride a PLAIN-OBJECT style.
 * The array form this wrapper shipped since §120 silently defeated the
 * cssInterop bridge on the DEVICE (the web harness never saw it — the
 * §178 F9 blind-spot class): react-native-css-interop's assignToTarget()
 * PUSHES the resolved className declarations into a style ARRAY instead
 * of merging them, so cleanup()'s nativeStyleToProp extraction (the `in`
 * operator over an array checks its INDICES) never fires — the lucide
 * component's className never becomes its color/size props, its defaults
 * take over (color "currentColor"), extractBrush turns that into brush
 * type 2, and the native getCurrentColor() chain resolves to 0 = alpha 0:
 * EVERY flipped chevron drew invisible on the phone in Farsi while the
 * English LTR branch (no style prop) drew fine — the v0.46.4 walk's
 * "chevron's weight" item proves the LTR half. Proven by a probe against
 * the installed react-native-css-interop 0.2.7 itself (assignToTarget +
 * the cleanup semantics, both branches) plus the compiled-bundle rule
 * shape (h-6/w-6/text-brand compile as whole-object declarations). The
 * object form keeps the merge path: the className resolves INTO the
 * object, color/size extract as the props the lucide component needs,
 * and the transform stays for the Svg's own flip handling. */
function withRtlFlip(Icon: LucideIcon) {
  const Base = withClasses(Icon);
  return function FlippedChevron(props: ComponentProps<typeof Base>) {
    return I18nManager.isRTL ? (
      <Base
        {...props}
        style={{
          ...(StyleSheet.flatten(props.style) ?? {}),
          transform: [{ scaleX: -1 }],
        }}
      />
    ) : (
      <Base {...props} />
    );
  };
}

/** Back / drill-out chevron. */
export const IcChevronLeft = withRtlFlip(ChevronLeft);
/** Forward / drill-in chevron (rows and settings rows). */
export const IcChevronRight = withRtlFlip(ChevronRight);
/** The tree's disclosure chevron (the desktop tree-row's own pair). */
export const IcChevronDown = withClasses(ChevronDown);
/** Close / dismiss / remove. */
export const IcX = withClasses(X);
/** Create / add (the + affordances). */
export const IcPlus = withClasses(Plus);
/** The drag grip (the desktop tree-row's GripVertical). */
export const IcGripVertical = withClasses(GripVertical);
/** The ui-scale round (SPEC §8, Fix E): the out-link affordance — the
 *  About card's GitHub row's glyph (the "this opens outside" mark). */
export const IcExternalLink = withClasses(ExternalLink);
/* ── the library-UX round: the nav bar's four + the picker's marks ── */
/** The Home tab (the desktop sidebar's vault-home voice). */
export const IcHome = withClasses(Home);
/** The Favorites tab + the favorite/star toggle (one star, both apps). */
export const IcStar = withClasses(Star);
/** §122: the item form's collapsible note — the sticky-note mark IS the
 *  field's affordance (tap to expand the note under it). */
export const IcStickyNote = withClasses(StickyNote);
/** The Settings tab (the gear). */
export const IcSettings = withClasses(Settings);
/** The Recent tab (the desktop's History clock). */
export const IcHistory = withClasses(History);
/** The in-Settings Trash & recovery row. */
export const IcTrash2 = withClasses(Trash2);
/** The sort picker's leading mark (the desktop's ArrowDownUp). */
export const IcArrowDownUp = withClasses(ArrowDownUp);
/** The eleven asks A1: the collapse-all trigger's mark (the desktop's U3). */
export const IcChevronsDownUp = withClasses(ChevronsDownUp);
/** The eleven asks A5: the Share row's mark (the desktop's own Share2). */
export const IcShare2 = withClasses(Share2);
/** UX Round 14 A3 (§154): the value seat's Edit pencil (the desktop's
 *  §175 shape, the phone's value-card header row seat). */
export const IcPencil = withClasses(Pencil);
/** §180 ask 10 (the v0.46.3 device report): the Export button's mark (the
 *  desktop's own Download voice — the row's second half beside Delete). */
export const IcDownload = withClasses(Download);
/** §180 ask 9: the login sheet's "opens as a regular credential" note mark
 *  (the desktop's own Link2). */
export const IcLink2 = withClasses(Link2);
