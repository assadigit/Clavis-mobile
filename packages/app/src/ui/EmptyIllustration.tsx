/**
 * CLAVIS MOBILE — the empty-state illustrations (the 2026-12-26 artist
 * commission; the desktop's twin lane): every empty seat renders the
 * brand illustration set's transparent PNG for the thing that is empty —
 * the vault for the Library's plain empties, the clock for Recent, the
 * star for Favorites, the bin for Trash, the magnifier for a searched
 * no-results. The phone's Shared view keeps its own check icon (the
 * duplicates-merge tool's clean state — the brief's recorded boundary).
 *
 * The set lives in assets/illustrations/{light,dark}/ as
 * empty-<name>-384.png (the pre-scaled 384 px renders — the seats
 * display at 72-96 CSS px, so 384 covers every phone DPI without
 * decoding a master), plus the vault's 1024 px master pair for the ONE
 * large seat: the Library's first-run welcome hero at 160 px (the
 * "large/high-DPI context" — 3x screens need 480 device px, past 384).
 *
 * THEME: the light/ or dark/ variant is chosen by the app's OWN theme
 * state — useColorScheme(), the same source every dark: class in the
 * app rides — never by sniffing a surface color. The art is decorative
 * (the brief's a11y contract): hidden from accessibility, no label —
 * the muted hint line next to every seat already carries the words.
 */
import { Image, useColorScheme, type ImageSourcePropType } from "react-native";

import emptyAllLight from "../../assets/illustrations/light/empty-all-384.png";
import emptyAllDark from "../../assets/illustrations/dark/empty-all-384.png";
import emptyAllMasterLight from "../../assets/illustrations/light/empty-all-1024.png";
import emptyAllMasterDark from "../../assets/illustrations/dark/empty-all-1024.png";
import emptyRecentLight from "../../assets/illustrations/light/empty-recent-384.png";
import emptyRecentDark from "../../assets/illustrations/dark/empty-recent-384.png";
import emptyFavoritesLight from "../../assets/illustrations/light/empty-favorites-384.png";
import emptyFavoritesDark from "../../assets/illustrations/dark/empty-favorites-384.png";
import emptySharedLight from "../../assets/illustrations/light/empty-shared-384.png";
import emptySharedDark from "../../assets/illustrations/dark/empty-shared-384.png";
import emptyFolderLight from "../../assets/illustrations/light/empty-folder-384.png";
import emptyFolderDark from "../../assets/illustrations/dark/empty-folder-384.png";
import emptyTrashLight from "../../assets/illustrations/light/empty-trash-384.png";
import emptyTrashDark from "../../assets/illustrations/dark/empty-trash-384.png";
import emptySearchLight from "../../assets/illustrations/light/empty-search-384.png";
import emptySearchDark from "../../assets/illustrations/dark/empty-search-384.png";

/** The seven empty-state seats and their art — the UI-state → filename
 * mapping (the commission's inventory, one name per PNG stem). */
export type EmptyIllustrationName =
  | "all" // the empty vault — the Library's plain empties
  | "recent" // the unstarted clock
  | "favorites" // the unlit star
  | "shared" // the two keys apart (the future shared-list seat)
  | "folder" // the waiting folder (the tree's empty-folder seat)
  | "trash" // the resting bin
  | "search"; // the honest magnifier (searched no-results)

const ART: Record<EmptyIllustrationName, { light: ImageSourcePropType; dark: ImageSourcePropType }> = {
  all: { light: emptyAllLight, dark: emptyAllDark },
  recent: { light: emptyRecentLight, dark: emptyRecentDark },
  favorites: { light: emptyFavoritesLight, dark: emptyFavoritesDark },
  shared: { light: emptySharedLight, dark: emptySharedDark },
  folder: { light: emptyFolderLight, dark: emptyFolderDark },
  trash: { light: emptyTrashLight, dark: emptyTrashDark },
  search: { light: emptySearchLight, dark: emptySearchDark },
};

/** Metro hands imports a number; the web harness's vite build hands a
 * URL string — normalize so the same component renders on both. */
function normalizeSource(src: ImageSourcePropType): ImageSourcePropType {
  return typeof src === "number" ? src : { uri: String(src) };
}

/** The standard seat: the 384 px render at its display size (default
 * 96 — the phone's own empty-state rhythm; the Quick sheet's
 * constrained seats pass 72). resizeMode contain keeps the square art
 * whole — never stretched, never cropped; no tint, no filter, the
 * transparent background as drawn. */
export function EmptyIllustration({ name, px = 96 }: { name: EmptyIllustrationName; px?: number }) {
  const dark = useColorScheme() === "dark";
  return (
    <Image
      source={normalizeSource(dark ? ART[name].dark : ART[name].light)}
      style={{ width: px, height: px, resizeMode: "contain", flexShrink: 0 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** The Library's first-run welcome hero — the vault at 160 px on the
 * 1024 px master (the one large/high-DPI seat; 3x screens ask 480
 * device px of it, past the 384 renders' ceiling). */
export function EmptyHeroIllustration({ px = 160 }: { px?: number }) {
  const dark = useColorScheme() === "dark";
  return (
    <Image
      source={normalizeSource(dark ? emptyAllMasterDark : emptyAllMasterLight)}
      style={{ width: px, height: px, resizeMode: "contain", flexShrink: 0 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
