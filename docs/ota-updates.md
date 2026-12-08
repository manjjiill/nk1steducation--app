# Over-the-air (OTA) updates

The app uses EAS Update (`expo-updates`). JavaScript and image changes can be
sent straight to installed apps, without a store review. Native changes still
need a new store build.

## How it behaves on a phone

1. On launch the app starts instantly with the code it already has.
2. In the background it asks Expo whether a newer update exists for its
   channel and runtime version, and downloads it.
3. The update is used from the **next** launch.

So a student sees a fix the second time they open the app after you publish.

## Sending an update

```sh
npm run update:preview -- --message "Fix back button on batch page"
npm run update:production -- --message "Fix back button on batch page"
```

Test on a preview build first, then publish to production. You must be logged
in (`eas login`) to the Expo account that owns the project.

Undo a bad update: `eas update:rollback --channel production`.

## The one rule: runtime version

`app.json` sets `runtimeVersion.policy` to `appVersion`, so the runtime
version is the app `version` (currently the value in `app.json`). A phone only
receives updates published from the **same** version.

- **JS-only change** (screens, logic, styles, images): keep `version`, publish
  an update.
- **Native change**: bump `version` in `app.json`, make a new store build.
  Never publish an OTA update for it on the old version; the old binary lacks
  the native code and would crash.

A change is native when it:

- adds, removes or upgrades a package that has native code (e.g. `expo-image`,
  `react-native-pdf`, any `expo-*` module, an Expo SDK upgrade),
- edits `app.json` / `app.config.js` plugins, permissions, icon or splash,
- touches anything under `plugins/` or `native/`.

If unsure, run `npx expo-doctor` and compare `package.json` with the last
store build; when in doubt, make a build.

## Channels

| Build profile (`eas.json`) | Channel       |
| -------------------------- | ------------- |
| `development`              | `development` |
| `preview`                  | `preview`     |
| `production`, `local-apk`  | `production`  |

A build only listens to its own channel. Builds made **before** this setup
contain no update code and never receive OTA updates; the first build made
after it is the first one that can.

## Store rules

Both stores allow OTA updates for bug fixes and improvements. Do not use one
to change what the app is for, or to add features that would not pass review.
