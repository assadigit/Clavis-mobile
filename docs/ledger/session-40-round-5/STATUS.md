# STATUS — Session 40 round 5 (the runner war): a failed flight

- The run: https://github.com/assadigit/Clavis-mobile/actions/runs/49555603906
- The failed phases: deploy
- Phases: ritual=build-all.sh, deploy=create-release.py, graft=graft-ledgers.py

The kit (this directory) stays in place: fix the fault, push to `scripts/**`
or the workflow file, and the pipeline re-flies itself. The fallback
(a capable box: `bash scripts/build-all.sh`) is unchanged.

## tail of /tmp/clavis-build.log

```
> Task :app:collectReleaseDependencies
> Task :app:sdkReleaseDependencyData
> Task :app:validateSigningRelease
> Task :app:writeReleaseAppMetadata
> Task :app:writeReleaseSigningConfigVersions
> Task :expo-modules-core:mergeReleaseResources
> Task :expo-modules-core:verifyReleaseResources
> Task :expo-modules-core:assembleRelease
> Task :react-native-reanimated:bundleReleaseAar
> Task :react-native-reanimated:mergeReleaseResources

> Task :app:compileReleaseKotlin
w: file:///home/runner/work/Clavis-mobile/Clavis-mobile/packages/app/android/app/src/main/java/app/[REDACTED]/mobile/MainActivity.kt:36:20 'constructor(activity: ReactActivity, mainComponentName: String, fabricEnabled: Boolean): DefaultReactActivityDelegate' is deprecated. Creating DefaultReactActivityDelegate with flags is deprecated.

> Task :react-native-reanimated:verifyReleaseResources
> Task :react-native-reanimated:assembleRelease
> Task :react-native-safe-area-context:bundleReleaseAar
> Task :react-native-safe-area-context:mergeReleaseResources
> Task :app:compileReleaseJavaWithJavac
> Task :app:expandReleaseArtProfileWildcards
> Task :app:mergeReleaseGeneratedProguardFiles
> Task :app:processReleaseJavaRes
> Task :react-native-safe-area-context:verifyReleaseResources
> Task :react-native-safe-area-context:assembleRelease
> Task :react-native-svg:bundleReleaseAar
> Task :react-native-svg:mergeReleaseResources
> Task :app:generateReleaseLintVitalReportModel
> Task :app:mergeReleaseJavaResource
> Task :react-native-svg:verifyReleaseResources
> Task :app:lintVitalAnalyzeRelease
> Task :app:lintVitalReportRelease
> Task :app:lintVitalRelease
> Task :react-native-svg:assembleRelease
> Task :react-native-worklets:bundleReleaseAar
> Task :react-native-worklets:mergeReleaseResources
> Task :react-native-worklets:verifyReleaseResources
> Task :react-native-worklets:assembleRelease
> Task :app:minifyReleaseWithR8
> Task :app:compileReleaseArtProfile
> Task :app:packageRelease
> Task :app:createReleaseApkListingFileRedirect
> Task :app:assembleRelease

[Incubating] Problems report is available at: file:///home/runner/work/Clavis-mobile/Clavis-mobile/packages/app/android/build/reports/problems/problems-report.html

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.4.1/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD SUCCESSFUL in 10m 7s
512 actionable tasks: 512 executed
== aapt + apksigner verification ==
package: name='app.[REDACTED].mobile' versionCode='31' versionName='0.29.0' platformBuildVersionName='17' platformBuildVersionCode='37' compileSdkVersion='37' compileSdkVersionCodename='17'
native-code: 'arm64-v8a'
V2 Signer: certificate SHA-256 digest: 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359
APK: 30451269 bytes; sha256 bc9d12eccde85b32334807239d3f5518c741ed2476c17910f0f160c4b654c12b; signer 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359
wrote packages/app/android/app/build/outputs/apk/apk-facts.json
== build-all COMPLETE: the ritual's build half is green ==
```

## tail of /tmp/clavis-deploy.log

```
create-release: FATAL: git tag -a v0.29.0 -m v0.29.0 — §128 W5 the parity round: the shared edit/delete sheets (Update everywhere / Only for this group; Delete everywhere / Remove from this group only), Duplicate, the per-entry Markdown/TXT/JSON export, open-in-browser, the Markdown/TXT import, and the rich-document editor (the lockstep pair with the desktop's v1.29.0 — the §71/§126/§128 round CLOSES) failed: Committer identity unknown

*** Please tell me who you are.

Run

  git config --global user.email "you@example.com"
  git config --global user.name "Your Name"

to set your account's default identity.
Omit --global to set the identity only in this repository.

fatal: empty ident name (for <runner@runnervm5g69j.3tloqxlg3smehfoiszllww4vca.dx.internal.cloudapp.net>) not allowed
```
