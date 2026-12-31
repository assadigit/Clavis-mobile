/**
 * The Shared tab (W5 §127 row 1 — the desktop's SharedHome, v1.8.0 §48):
 * the scan/merge home over `detectSharedDuplicates` + `mergeSharedDuplicates`.
 * The scan runs on mount and after every model/vaultVersion change (a merge
 * re-reads the model — the suggestions can never go stale while the tab is
 * open), plus the explicit "Scan again" button. Results are name-only with
 * the masked valueLast4 hint (§5.2/G3: the envelope stays redacted — the
 * card shows maskFromLast4's dots, NEVER a secret value; no on-demand read
 * is ever dispatched here).
 *
 * The cluster card mirrors the desktop's anatomy: name + masked value
 * (monospace) + copies chip, the sameValueIn(n) … times(n) sentence, the
 * member rows (name + group chips, the notInGroup sentence when empty) and
 * the Merge button → the ConfirmDialog (mergeDialogTitle(n) +
 * theseHold/keepAs/extraCopies/trashTail/matchingNote) → dispatch
 * `mergeSharedDuplicates {itemIds: all member ids in cluster order}` →
 * toast mergedToast(n, name) → re-scan. Empty/loading states per the
 * desktop: null = still scanning, [] = scanned and clean.
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { memo, useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { ConfirmDialog } from "./ConfirmDialog";
import type { LibraryModel } from "../core/libraryModel";
import { maskFromLast4 } from "../core/quickSheetModel";
import type { SharedDuplicateCluster } from "@clavis/core";
import type { DispatchFn } from "./EntryDetail";
import { IcCheck, IcKey } from "./icons";
import { Toast, useToast } from "./Toast";
import { useStrings } from "../strings";
import { shapeDigits } from "../core/farsiDigits";
import { useSc } from "../core/uiScale";

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const SharedView = memo(function SharedView({
  model,
  dispatch,
  dark,
  onModelChanged,
}: {
  model: LibraryModel;
  dispatch: DispatchFn;
  /** §86: the effective theme (the ConfirmDialog is an RN Modal — its
   *  own root needs the dark class carried in). */
  dark: boolean;
  /** After a merge — the model re-reads (the fresh state re-triggers the
   *  scan effect; the merged cluster disappears). */
  onModelChanged: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  /* null = the first scan is still running; [] = scanned and clean (the
   * desktop's own two meanings — the scan never returns values, §5.2). */
  const [clusters, setClusters] = useState<SharedDuplicateCluster[] | null>(null);
  /** The merge-confirm dialog's cluster (null = closed). */
  const [confirming, setConfirming] = useState<SharedDuplicateCluster | null>(null);
  /** True while mergeSharedDuplicates runs (both dialog buttons defer). */
  const [merging, setMerging] = useState(false);
  const { toast, show, dismiss } = useToast();

  /** The scan — dispatched synchronously (the mobile's dispatch is sync);
   *  a failed scan lands as "no duplicates" like the desktop's res.ok
   *  fallback. Read-only: the response carries clusters, never state. */
  const scan = useCallback(() => {
    try {
      const r = dispatch("detectSharedDuplicates", {});
      if (r["ok"] === true && Array.isArray(r["clusters"])) {
        setClusters(r["clusters"] as SharedDuplicateCluster[]);
        return;
      }
    } catch {
      // A failed scan shows the empty truth, never a stale list.
    }
    setClusters([]);
  }, [dispatch]);

  /* Auto-scan on mount + after every model change (the desktop re-runs on
   * every fresh state; the mobile's `model` prop IS that fresh state — a
   * merge re-reads it through onModelChanged, and the shell's vaultVersion
   * bump re-renders the tab with a new object). */
  useEffect(() => {
    scan();
  }, [scan, model]);

  const merge = useCallback(
    (cluster: SharedDuplicateCluster) => {
      if (merging || model.readOnly) return;
      setMerging(true);
      let ok = false;
      let error: string | null = null;
      try {
        const r = dispatch("mergeSharedDuplicates", {
          itemIds: cluster.members.map((m) => m.itemId),
        });
        ok = r["ok"] === true;
        if (!ok && typeof r["error"] === "string") {
          error = r["error"] as string;
        }
      } catch {
        ok = false;
      }
      setMerging(false);
      setConfirming(null);
      if (ok) {
        show(t.sharedHome.mergedToast(cluster.copies, cluster.name));
        /* The model re-read is the desktop's fresh-state refresh; the scan
         * effect above re-runs on the new model and the cluster vanishes. */
        onModelChanged();
      } else {
        /* A stale confirmation (a copy changed in between): the desktop's
         * central call surfaces the store's refusal; mobile has no central
         * surface, so the store's own error sentence rides the toast
         * (the house idiom), and the fresh scan tells the truth. */
        if (error !== null) {
          show(error);
        }
        scan();
      }
    },
    [merging, model.readOnly, dispatch, show, onModelChanged, scan, t],
  );

  const sharedCount = model.rows.filter((r) => r.kind === "item" && r.shared).length;

  return (
    <View className="flex-1">
      <View className={sc("flex-1 gap-3 px-screen py-screen")}>
        <Text
          accessibilityRole="header"
          className={sc("text-title text-ink dark:text-ink-night")}
        >
          {t.sharedHome.title}
        </Text>
        <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
          {t.sharedHome.lead}
          {sharedCount > 0 ? ` ${t.sharedHome.youHave(sharedCount)}` : null}
        </Text>

        <View accessibilityLabel={t.sharedHome.duplicatesAria} className="gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
              {t.sharedHome.duplicates}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.sharedHome.scanAgain}
              onPress={scan}
              className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
            >
              <Text className={sc("text-button text-ink dark:text-ink-night")}>
                {t.sharedHome.scanAgain}
              </Text>
            </Pressable>
          </View>

          {clusters === null ? (
            <Text accessibilityRole="alert" className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
              {t.sharedHome.scanning}
            </Text>
          ) : clusters.length === 0 ? (
            <View className="flex-row items-center gap-2 py-2">
              <IcCheck
                className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
                accessibilityElementsHidden
              />
              <Text className={sc("flex-1 text-detail text-ink-muted dark:text-ink-muted-night")}>
                {t.sharedHome.noDuplicates}
              </Text>
            </View>
          ) : (
            <View className="gap-2">
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
                {t.sharedHome.foundLead(clusters.length)} {t.sharedHome.foundMid(clusters.length)}{" "}
                {t.sharedHome.foundTail}
              </Text>
              {clusters.map((c) => (
                <ClusterCard
                  key={c.itemId}
                  cluster={c}
                  disabled={merging || model.readOnly}
                  onMerge={setConfirming}
                />
              ))}
            </View>
          )}
        </View>
      </View>
      <Toast toast={toast} onDismiss={dismiss} />
      {confirming !== null ? (
        <ConfirmDialog
          dark={dark}
          title={t.sharedHome.mergeDialogTitle(confirming.copies)}
          cancelLabel={t.strings.editor.cancel}
          confirmLabel={merging ? t.sharedHome.merging : t.sharedHome.mergeIntoOne}
          onCancel={() => {
            if (!merging) setConfirming(null);
          }}
          onConfirm={() => merge(confirming)}
          disabled={merging || model.readOnly}
        >
          <MergeDialogBody cluster={confirming} />
        </ConfirmDialog>
      ) : null}
    </View>
  );
});

/** The confirm dialog's body: the desktop's paragraphs — theseHold(n) +
 * "name" + keepAs, the group list, extraCopies(n) + trashTail,
 * matchingNote. */
function MergeDialogBody({ cluster }: { cluster: SharedDuplicateCluster }) {
  const sc = useSc();
  const t = useStrings();
  return (
    <View className="gap-3">
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedHome.theseHold(cluster.copies)} “{cluster.name}” {t.sharedHome.keepAs}
      </Text>
      <View className="gap-1">
        {cluster.groupNames.map((n) => (
          <View
            key={n}
            className="flex-row items-center gap-2 rounded-control border border-line bg-surface px-3 py-2 dark:border-line-night dark:bg-surface-night"
          >
            <IcKey
              className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
              accessibilityElementsHidden
            />
            <Text className={sc("flex-1 text-detail text-ink dark:text-ink-night")}>{n}</Text>
          </View>
        ))}
      </View>
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedHome.extraCopies(Math.max(cluster.copies - 1, 0))} {t.sharedHome.trashTail}
      </Text>
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedHome.matchingNote}
      </Text>
    </View>
  );
}

/** One member row's group chips — the notInGroup sentence when empty (the
 *  desktop's GroupChips, mobile-shaped; chip = the house pill voice). */
function GroupChips({ names }: { names: string[] }) {
  const sc = useSc();
  const t = useStrings();
  if (names.length === 0) {
    return (
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedHome.notInGroup}
      </Text>
    );
  }
  return (
    <View className="flex-row flex-wrap items-center gap-1">
      {names.map((n) => (
        <View
          key={n}
          className="rounded-md bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night"
        >
          <Text className="text-tab font-medium text-brand dark:text-brandNight">{n}</Text>
        </View>
      ))}
    </View>
  );
}

/** One detected duplicate set: the name + masked value (monospace dots +
 *  last-4 — G3: the envelope's redacted hint, never a real value), the
 *  copies chip, the sameValueIn sentence, the member rows and the Merge
 *  button. Mirrors the desktop's ClusterCard anatomy exactly. */
function ClusterCard({
  cluster,
  disabled,
  onMerge,
}: {
  cluster: SharedDuplicateCluster;
  /** True while a merge runs or the vault is read-only (the button defers). */
  disabled: boolean;
  onMerge: (cluster: SharedDuplicateCluster) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <View
      accessibilityLabel={t.sharedHome.duplicateAria(cluster.name)}
      className={sc("gap-3 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}
    >
      <View className="flex-row flex-wrap items-center gap-2">
        <IcKey
          className={sc("h-glyph w-glyph text-brand dark:text-brandNight")}
          accessibilityElementsHidden
        />
        <Text numberOfLines={1} className={sc("text-row text-ink dark:text-ink-night")}>
          {cluster.name}
        </Text>
        {/* G3: valueLast4 only — the desktop's maskFromLast4 dots; absent
         *  hint = the bare dots (no last-4 is ever requested or rendered).
         *  A9: the display shape rides the fragment (the rune gate leaves
         *  a script-less last4 untouched). */}
        <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
          {shapeDigits(maskFromLast4(cluster.valueLast4))}
        </Text>
        <View className="rounded-md bg-brandSoft px-2 py-0.5 dark:bg-brandSoft-night">
          <Text className="text-tab font-medium text-brand dark:text-brandNight">
            {t.sharedHome.copies(cluster.copies)}
          </Text>
        </View>
      </View>
      <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
        {t.sharedHome.sameValueIn(cluster.groupNames.length)} {t.sharedHome.times(cluster.copies)}
      </Text>
      <View className="gap-1">
        {cluster.members.map((m) => (
          <View
            key={m.itemId}
            className="flex-row flex-wrap items-center justify-between gap-2"
          >
            <Text numberOfLines={1} className={sc("text-row text-ink dark:text-ink-night")}>
              {m.name}
            </Text>
            <GroupChips names={m.groupNames} />
          </View>
        ))}
      </View>
      <View className="flex-row justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.sharedHome.mergeInto}
          onPress={() => onMerge(cluster)}
          disabled={disabled}
          className={sc(`min-h-cta items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night ${
            disabled ? "opacity-70" : ""
          }`)}
        >
          <Text className={sc("text-button text-onBrand")}>{t.sharedHome.mergeInto}</Text>
        </Pressable>
      </View>
    </View>
  );
}
