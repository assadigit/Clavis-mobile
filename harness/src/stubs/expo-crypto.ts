/** harness stub: expo-crypto (dev-only). The browser provides globalThis.crypto
 *  natively; the core's cryptoPolyfill (which needs the native module) is simply
 *  never imported by the harness entry. */
export function getRandomValues(typedArray: Uint8Array): Uint8Array {
  globalThis.crypto.getRandomValues(typedArray);
  return typedArray;
}
export default { getRandomValues };
