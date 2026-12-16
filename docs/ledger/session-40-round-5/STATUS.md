# STATUS — Session 40 round 5 (the runner war): a failed flight

- The run: https://github.com/assadigit/Clavis-mobile/actions/runs/49697647974
- The failed phases: ritual (not reached: deploy)
- Phases: ritual=build-all.sh, deploy=create-release.py, graft=graft-ledgers.py

The kit (this directory) stays in place: fix the fault, push to `scripts/**`
or the workflow file, and the pipeline re-flies itself. The fallback
(a capable box: `bash scripts/build-all.sh`) is unchanged.

## tail of /tmp/clavis-build.log

```
> Task :app:mergeReleaseStartupProfile
> Task :app:generateReleaseAssets UP-TO-DATE
> Task :app:mergeReleaseAssets
> Task :app:compressReleaseAssets
> Task :app:extractReleaseVersionControlInfo
> Task :app:optimizeReleaseResources
> Task :app:collectReleaseDependencies
> Task :app:sdkReleaseDependencyData
> Task :app:validateSigningRelease
> Task :app:writeReleaseAppMetadata
> Task :app:writeReleaseSigningConfigVersions
> Task :expo-modules-core:assembleRelease
> Task :react-native-reanimated:bundleReleaseAar
> Task :react-native-reanimated:mergeReleaseResources
> Task :react-native-reanimated:verifyReleaseResources
> Task :react-native-reanimated:assembleRelease
> Task :react-native-safe-area-context:bundleReleaseAar
> Task :react-native-safe-area-context:mergeReleaseResources

> Task :app:compileReleaseKotlin
w: file:///home/runner/work/Clavis-mobile/Clavis-mobile/packages/app/android/app/src/main/java/app/[REDACTED]/mobile/MainActivity.kt:36:20 'constructor(activity: ReactActivity, mainComponentName: String, fabricEnabled: Boolean): DefaultReactActivityDelegate' is deprecated. Creating DefaultReactActivityDelegate with flags is deprecated.

> Task :react-native-safe-area-context:verifyReleaseResources
> Task :react-native-safe-area-context:assembleRelease
> Task :react-native-svg:bundleReleaseAar
> Task :react-native-svg:mergeReleaseResources
> Task :app:compileReleaseJavaWithJavac
> Task :react-native-svg:verifyReleaseResources
> Task :app:mergeReleaseGeneratedProguardFiles
> Task :app:expandReleaseArtProfileWildcards
> Task :react-native-svg:assembleRelease
> Task :app:processReleaseJavaRes
> Task :react-native-worklets:bundleReleaseAar
> Task :app:generateReleaseLintVitalReportModel
> Task :app:mergeReleaseJavaResource
> Task :app:lintVitalAnalyzeRelease
> Task :app:lintVitalReportRelease
> Task :app:lintVitalRelease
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

BUILD SUCCESSFUL in 10m 42s
512 actionable tasks: 512 executed
== aapt + apksigner verification ==
package: name='app.[REDACTED].mobile' versionCode='32' versionName='0.30.0' platformBuildVersionName='17' platformBuildVersionCode='37' compileSdkVersion='37' compileSdkVersionCodename='17'
FATAL: versionCode != 31
```
