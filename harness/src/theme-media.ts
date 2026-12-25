/**
 * harness/src/theme-media.ts — dev-only, UNSHIPPED.
 *
 * The brand round's capture truth (2026-12-24): the BrandGlyph dark flip
 * reads RN's useColorScheme, which under react-native-web resolves through
 * Appearance → a matchMedia('(prefers-color-scheme: dark)') MediaQueryList
 * captured at RNW's module load. RNW's Appearance is a read-only stub (no
 * setColorScheme), so the harness's ?theme=dark page could never reach it —
 * the flip kept rendering the LIGHT ink on dark captures (the VLM family
 * review caught exactly that).
 *
 * This module must be the FIRST import of harness/src/main.tsx: it patches
 * window.matchMedia BEFORE react-native-web loads, so the captured query
 * carries the harness's theme as its own truth. On the DEVICE none of this
 * exists — NativeWind's setColorScheme (App.tsx:284) installs the Appearance
 * override RN's useColorScheme follows there; this is purely the browser
 * capture harness's stand-in for that seam.
 */
const params = new URLSearchParams(window.location.search);
const dark = params.get("theme") === "dark";

if (dark) {
  const realMatchMedia = window.matchMedia.bind(window);
  window.matchMedia = ((query: string) => {
    const list = realMatchMedia(query);
    if (query.includes("prefers-color-scheme")) {
      return {
        ...list,
        matches: query.includes("dark"),
        addListener: (cb: unknown) => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      } as MediaQueryList;
    }
    return list;
  }) as typeof window.matchMedia;
}
