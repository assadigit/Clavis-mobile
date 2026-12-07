/**
 * The app entry (registerRootComponent keeps Expo Go + native builds both
 * working). Import order matters:
 *
 * 1. global.css — NativeWind's compiled stylesheet (D61) must be in the
 *    module graph before any component renders.
 * 2. ./src/core/cryptoPolyfill — installs globalThis.crypto over
 *    expo-crypto's native CSPRNG. @noble/ciphers' randomBytes (the
 *    envelope's per-seal nonce) and the core's NewUUID both call the Web
 *    Crypto global, which Hermes does not provide.
 */
import "./global.css";
import "./src/core/cryptoPolyfill";

import { registerRootComponent } from "expo";

import App from "./src/App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
