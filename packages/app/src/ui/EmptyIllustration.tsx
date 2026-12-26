/**
 * CLAVIS MOBILE — the empty-state illustrations (the 2026-12-26 artist
 * commission; the desktop's twin lane): every empty seat renders the
 * brand illustration set's transparent PNG for the thing that is empty —
 * the vault for the Library's plain empties, the clock for Recent, the
 * star for Favorites, the bin for Trash, the magnifier for a searched
 * no-results. The phone's Shared view keeps its own check icon (the
 * duplicates-merge tool's clean state — the brief's recorded boundary).
 *
 * The same day's enlargement round (the owner's 2.5-3x directive, the
 * desktop's §181 twin): every seat scales 2.75x — the list seats 96 → 264
 * px, the quick sheet's constrained pair 72 → 198 px, the welcome hero
 * 160 → 440 px where the screen allows. The enlarged seats at 2-3x DPI
 * ask 528-792 device px of the art, past the 384 px renders' ceiling —
 * so the set switches to the 1024 px masters (empty-<name>-1024.png; the
 * renders retire). The round also swaps in the artist's two corrected
 * artworks — the vault (the malformed lock/key rendering fixed) and the
 * two-keys glass composition (the premium glassy pass).
 *
 * THEME: the light/ or dark/ variant is chosen by the app's OWN theme
 * state — useColorScheme(), the same source every dark: class in the
 * app rides — never by sniffing a surface color. The art is decorative
 * (the brief's a11y contract): hidden from accessibility, no label —
 * the muted hint line next to every seat already carries the words.
 */
import { Image, useColorScheme, useWindowDimensions, type ImageSourcePropType } from "react-native";

import emptyAllMasterLight from "../../assets/illustrations/light/empty-all-1024.png";
import emptyAllMasterDark from "../../assets/illustrations/dark/empty-all-1024.png";
import emptyRecentLight from "../../assets/illustrations/light/empty-recent-1024.png";
import emptyRecentDark from "../../assets/illustrations/dark/empty-recent-1024.png";
import emptyFavoritesLight from "../../assets/illustrations/light/empty-favorites-1024.png";
import emptyFavoritesDark from "../../assets/illustrations/dark/empty-favorites-1024.png";
import emptySharedLight from "../../assets/illustrations/light/empty-shared-1024.png";
import emptySharedDark from "../../assets/illustrations/dark/empty-shared-1024.png";
import emptyFolderLight from "../../assets/illustrations/light/empty-folder-1024.png";
import emptyFolderDark from "../../assets/illustrations/dark/empty-folder-1024.png";
import emptyTrashLight from "../../assets/illustrations/light/empty-trash-1024.png";
import emptyTrashDark from "../../assets/illustrations/dark/empty-trash-1024.png";
import emptySearchLight from "../../assets/illustrations/light/empty-search-1024.png";
import emptySearchDark from "../../assets/illustrations/dark/empty-search-1024.png";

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
  all: { light: emptyAllMasterLight, dark: emptyAllMasterDark },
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

/** The standard seat: the 1024 px master at its display size (default
 * 264 — the enlargement round's 2.75x step from the commission's 96 px
 * rhythm; the quick sheet's constrained seats pass 198, the old 72's
 * own 2.75x). resizeMode contain keeps the square art whole — never
 * stretched, never cropped; no tint, no filter, the transparent
 * background as drawn. */
export function EmptyIllustration({ name, px = 264 }: { name: EmptyIllustrationName; px?: number }) {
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

/** The Library's first-run welcome hero — the corrected vault at the
 * enlargement round's 2.75x step (160 → 440), capped by the viewport:
 * a square hero cannot exceed the screen's width, so narrow phones land
 * at width − 32 (the honest physical ceiling — e.g. 358 px on a 390 pt
 * screen) and the full 440 px lands wherever the screen allows it. Still
 * the 1024 px master (the large/high-DPI seat). */
export function EmptyHeroIllustration({ px }: { px?: number }) {
  const dark = useColorScheme() === "dark";
  const { width } = useWindowDimensions();
  const size = px ?? Math.min(440, Math.round(width - 32));
  return (
    <Image
      source={normalizeSource(dark ? emptyAllMasterDark : emptyAllMasterLight)}
      style={{ width: size, height: size, resizeMode: "contain", flexShrink: 0 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
