/**
 * The Welcome landing (§79; labels reworded by the owner on the v0.4.0
 * report, §82) — what a fresh install opens on, and since §82 also what a
 * device with an EMPTY vault opens on (the untouched starter vault the
 * v0.2.0 tap-then-crash wrote is pre-setup, not a vault worth showing).
 * Nothing is auto-created. The owner's exact shape — two choices:
 *
 *   Create a new vault       → a fresh vault with the starter categories
 *   Import from backup       → pick a desktop clavis-backup .json; it is
 *                              validated (core's ImportBackupPreview) and
 *                              becomes the vault in one action
 *
 * Busy and error live in App, not here: the OS file picker backgrounds the
 * app (mask), which unmounts this screen — local state would silently drop
 * the in-flight import's error. The error text is either the picker/read
 * failure or the core's verbatim validation constant ("Not a valid Clavis
 * backup file." — §8.1); a cancelled pick shows nothing.
 */

import { Image, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { appName, useStrings } from "../strings";
import logoPng from "../../assets/logo.png";
import { useSc } from "../core/uiScale";

/** §88: the brand mark — the generated logo (D54's asset track, the same
 *  key as the launcher icon) in a brand tile; the drawn KeyGlyph stays on
 *  the mask (D18 wants neutral chrome there, and no image decode on the
 *  app-switcher path). Decorative — hidden from accessibility. */
function LogoMark() {
  return (
    <Image
      source={logoPng}
      className="h-20 w-20"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function WelcomeScreen({
  busy,
  error,
  onCreate,
  onImportBackup,
}: {
  busy: boolean;
  error: string | null;
  onCreate: () => void;
  onImportBackup: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 items-center justify-center gap-6 px-6">
        <LogoMark />
        <Text
          accessibilityRole="header"
          className={sc("text-title text-ink dark:text-ink-night")}
        >
          {t.strings.welcome.title}
        </Text>

        <View className="w-full max-w-sm gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.landing.createNew}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onCreate}
            className={sc("min-h-cta items-center justify-center rounded-control bg-brand px-8 active:opacity-80")}
          >
            <Text className={sc("text-button text-onBrand")}>{t.landing.createNew}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.landing.importBackup}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onImportBackup}
            className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-8 active:opacity-80 dark:border-line-night dark:bg-surface-night")}
          >
            <Text className={sc("text-body font-medium text-ink dark:text-ink-night")}>
              {t.landing.importBackup}
            </Text>
          </Pressable>
          <Text className={sc("text-center text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.landing.importHint}
          </Text>
        </View>

        {error !== null ? (
          <View
            accessibilityRole="alert"
            className={sc("w-full max-w-sm rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}
          >
            <Text className={sc("text-detail text-center text-ink dark:text-ink-night")}>{error}</Text>
          </View>
        ) : null}

        <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{appName}</Text>
      </View>
    </SafeAreaView>
  );
}
