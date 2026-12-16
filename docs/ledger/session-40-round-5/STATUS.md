# STATUS — Session 40 round 5 (the runner war): a failed flight

- The run: https://github.com/assadigit/Clavis-mobile/actions/runs/49713712862
- The failed phases: deploy
- Phases: ritual=build-all.sh, deploy=create-release.py, graft=graft-ledgers.py

The kit (this directory) stays in place: fix the fault, push to `scripts/**`
or the workflow file, and the pipeline re-flies itself. The fallback
(a capable box: `bash scripts/build-all.sh`) is unchanged.

## tail of /tmp/clavis-build.log

```
> Task :expo-log-box:bundleReleaseAar
> Task :expo-log-box:mergeReleaseResources
> Task :expo-log-box:verifyReleaseResources
> Task :expo-log-box:assembleRelease

> Task :app:compileReleaseKotlin
w: file:///home/runner/work/Clavis-mobile/Clavis-mobile/packages/app/android/app/src/main/java/app/[REDACTED]/mobile/MainActivity.kt:36:20 'constructor(activity: ReactActivity, mainComponentName: String, fabricEnabled: Boolean): DefaultReactActivityDelegate' is deprecated. Creating DefaultReactActivityDelegate with flags is deprecated.

> Task :expo-modules-core:bundleReleaseAar
> Task :expo-modules-core:mergeReleaseResources
> Task :app:compileReleaseJavaWithJavac
> Task :expo-modules-core:verifyReleaseResources
> Task :app:expandReleaseArtProfileWildcards
> Task :expo-modules-core:assembleRelease
> Task :app:mergeReleaseGeneratedProguardFiles
> Task :app:processReleaseJavaRes
> Task :app:mergeReleaseJavaResource
> Task :react-native-reanimated:bundleReleaseAar
> Task :react-native-reanimated:mergeReleaseResources
> Task :app:generateReleaseLintVitalReportModel
> Task :app:lintVitalAnalyzeRelease
> Task :app:lintVitalReportRelease
> Task :app:lintVitalRelease
> Task :react-native-reanimated:verifyReleaseResources
> Task :react-native-reanimated:assembleRelease
> Task :react-native-safe-area-context:bundleReleaseAar
> Task :react-native-safe-area-context:mergeReleaseResources
> Task :react-native-safe-area-context:verifyReleaseResources
> Task :react-native-safe-area-context:assembleRelease
> Task :react-native-svg:bundleReleaseAar
> Task :react-native-svg:mergeReleaseResources
> Task :react-native-svg:verifyReleaseResources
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

BUILD SUCCESSFUL in 6m 26s
512 actionable tasks: 512 executed
== aapt + apksigner verification ==
package: name='app.[REDACTED].mobile' versionCode='33' versionName='0.30.1' platformBuildVersionName='17' platformBuildVersionCode='37' compileSdkVersion='37' compileSdkVersionCodename='17'
native-code: 'arm64-v8a'
V2 Signer: certificate SHA-256 digest: 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359
APK: 30451265 bytes; sha256 d1ff855a00778b1091c2244f59802bcaf167ab581c109e54f0b9f44860efb0f1; signer 71c9add38421d4e6437b884e056a559a9df0f1360c96a0476dbf30ba296f1359
wrote packages/app/android/app/build/outputs/apk/apk-facts.json
== build-all COMPLETE: the ritual's build half is green ==
```

## tail of /tmp/clavis-deploy.log

```
create-release: v0.30.1 already tagged and released with app-release.apk — nothing moved (the war is won; see BUILD_LOG).
Traceback (most recent call last):
  File "/home/runner/work/Clavis-mobile/Clavis-mobile/scripts/create-release.py", line 258, in <module>
    main()
    ~~~~^^
  File "/home/runner/work/Clavis-mobile/Clavis-mobile/scripts/create-release.py", line 161, in main
    open(os.path.join(root, args.out), "w"), indent=2)
    ~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
FileNotFoundError: [Errno 2] No such file or directory: '/home/runner/work/Clavis-mobile/Clavis-mobile/build/release-facts.json'
```
