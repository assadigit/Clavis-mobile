# STATUS — Session 40 round 5 (the runner war): a failed flight

- The run: https://github.com/assadigit/Clavis-mobile/actions/runs/52143190881
- The failed phases: ritual (not reached: deploy)
- Phases: ritual=build-all.sh, deploy=create-release.py, graft=graft-ledgers.py

The kit (this directory) stays in place: fix the fault, push to `scripts/**`
or the workflow file, and the pipeline re-flies itself. The fallback
(a capable box: `bash scripts/build-all.sh`) is unchanged.

## tail of /tmp/clavis-build.log

```
== [REDACTED] build-all: the §78 ritual ==
== sdk components (the §40 list; no-ops when present) ==
yes: standard output: Broken pipe
== bun install --frozen-lockfile ==
bun install v1.5.0 (9749a871a)

+ @types/node@26.6.11
+ eslint@10.16.0
+ typescript@5.9.3
+ typescript-eslint@8.74.0
+ vitest@5.1.2

634 packages installed [2.53s]
== gate: typecheck ×4 ==
$ tsc --noEmit -p packages/core && tsc --noEmit -p packages/strings && tsc --noEmit -p packages/tokens && tsc --noEmit -p packages/app
packages/app/src/core/uxRound16.test.ts(365,81): error TS2345: Argument of type 'Uint8Array<ArrayBufferLike> | undefined' is not assignable to parameter of type 'Uint8Array<ArrayBufferLike>'.
  Type 'undefined' is not assignable to type 'Uint8Array<ArrayBufferLike>'.
packages/app/src/core/uxRound16.test.ts(389,81): error TS2345: Argument of type 'Uint8Array<ArrayBufferLike> | undefined' is not assignable to parameter of type 'Uint8Array<ArrayBufferLike>'.
  Type 'undefined' is not assignable to type 'Uint8Array<ArrayBufferLike>'.
packages/app/src/core/uxRound16.test.ts(410,81): error TS2345: Argument of type 'Uint8Array<ArrayBufferLike> | undefined' is not assignable to parameter of type 'Uint8Array<ArrayBufferLike>'.
  Type 'undefined' is not assignable to type 'Uint8Array<ArrayBufferLike>'.
packages/app/src/core/uxRound16.test.ts(435,81): error TS2345: Argument of type 'Uint8Array<ArrayBufferLike> | undefined' is not assignable to parameter of type 'Uint8Array<ArrayBufferLike>'.
  Type 'undefined' is not assignable to type 'Uint8Array<ArrayBufferLike>'.
packages/app/src/core/uxRound16.test.ts(459,81): error TS2345: Argument of type 'Uint8Array<ArrayBufferLike> | undefined' is not assignable to parameter of type 'Uint8Array<ArrayBufferLike>'.
  Type 'undefined' is not assignable to type 'Uint8Array<ArrayBufferLike>'.
```
