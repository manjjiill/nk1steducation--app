# Production crash reporting

The app is configured to report JavaScript and native Android/iOS crashes to
Sentry in non-development builds. Reporting stays disabled until a valid DSN is
provided, so local development and builds without Sentry credentials continue
to work normally.

## Required EAS environment variables

Configure these variables for the `production` EAS environment:

- `EXPO_PUBLIC_SENTRY_DSN`: the project's client DSN. This value is embedded in
  the app and is not an authentication secret.
- `SENTRY_ORG`: the Sentry organization slug.
- `SENTRY_PROJECT`: the Sentry project slug.
- `SENTRY_AUTH_TOKEN`: a sensitive organization token with release creation and
  source-map upload permissions. Never prefix this with `EXPO_PUBLIC_` or commit
  it to the repository.
- `EXPO_PUBLIC_APP_ENV`: optional environment label such as `production` or
  `preview`. It defaults to `production` in release builds.

The organization, project, and auth token are used during EAS Build to upload
source maps and native debug information. The DSN is used by the installed app
to send crash events.

## Verification

Create a preview/release build with the variables above. Trigger one temporary
test exception from a non-production test screen, confirm that it appears in
Sentry with readable source lines, then remove the test exception before store
submission.

Never add a permanent crash-test button to a user-facing production screen.
