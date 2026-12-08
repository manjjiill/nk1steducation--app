# Push registration audit

## Findings

The mobile client previously set its per-user registered flag before permission/token acquisition or backend success. A skipped token request left the flag set; an API failure reset a ref but did not schedule another effect. Registration was not retried on app resume or connectivity recovery. The inbox treated granted permission as sufficient and hid its enable/retry control. HTTP 200 responses with `success: false` were not rejected. Logout DELETE and pending registration POST were not serialized with credential changes; cancellation only suppressed logs, not requests. A late server logout could also clear a newer user's query state. These are confirmed client defects; the exact production request/device failure cannot be determined without device diagnostics.

The local API base resolves to `https://api.nk1steducation.com/api`, so registration uses `https://api.nk1steducation.com/api/v1/notifications/devices`. No endpoint or backend/history changes were made.

## Implemented behavior

- A session gate invalidates old registration work immediately and serializes backend writes with credential persistence and local logout. Native token acquisition/permission dialogs do not hold that queue.
- Password login, signup, password reset and Google login share the same credential-persistence path. Direct account switches detach the device with old credentials before saving new ones. The root registration hook observes every successful session change, including logging back into the same user.
- Restored authenticated sessions register again. App activation, connectivity recovery and native token changes trigger reconciliation. Native tokens are only signals: POST always uses a fresh `getExpoPushTokenAsync({ projectId }).data`.
- Channel creation precedes permission/token acquisition on Android. Automatic reconciliation reuses permission without prompting. The inbox Enable button is the permission interaction; denial does not affect login, and unpromptable denial directs to system settings.
- Concurrent calls in the same session share one registration operation. Token-change signals are deduplicated; listeners and timers are removed on cleanup. Temporary errors retry after 2, 4 and 8 seconds, with further attempts on app/connectivity activity.
- Permission, token acquisition and backend-confirmed delivery registration are distinct. The inbox shows registration progress/failure and a Retry button when permission is granted but registration has not succeeded.
- Device API success requires `success: true` or HTTP 204. HTTP status is obtained from the existing authenticated API client, not inferred. Logs include lifecycle event, user ID, platform, endpoint and HTTP status without full push/access tokens or credentials.
- Logout waits for in-flight POST to settle, then DELETEs with old credentials before clearing the session. Removal errors are explicitly logged without blocking local logout. Submitted tokens are cached even when an acknowledgement is lost, to support cleanup. Notification permission is never revoked.

## Files changed in this audit

- `lib/notifications/sessionGate.ts` — serialized session/write gate.
- `lib/notifications/registrationStatus.ts` — observable delivery status.
- `lib/notifications/usePushRegistration.ts` — root lifecycle reconciliation/retries.
- `lib/notifications/push.ts` — session checks, coalescing, token timeout and safe diagnostics.
- `lib/api/notification/notification.api.ts` — registration/removal response confirmation.
- `lib/api/client.ts` — optional HTTP-status callback.
- `lib/api/auth/auth.api.ts` — serialized login/account switch/logout lifecycle.
- `lib/api/auth/auth-storage.ts` — invalidates push work when auth expires.
- `lib/api/auth/auth.hook.ts` — prevents old logout settlement from clearing new login state.
- `components/Notifications/PushNotificationsBridge.tsx` — integrates dedicated hook, removes premature registration flag and full-token log.
- `components/Notifications/NotificationsInbox.tsx` — separate permission/registration status and retry interaction.
- `tests/pushRegistration.test.cjs` — mocked native/API lifecycle tests.
- `docs/push-registration-audit.md` — this report.

## Verification

Run `node --test tests/pushRegistration.test.cjs`. Fourteen tests cover first login and permission approval; previously granted permission/restored startup; logout/login with same/different user; denial; failed acknowledgement and retry; Expo token rotation; concurrent coalescing; switching during token acquisition; logout/switch while POST is pending; unregister failure; malformed/native token rejection; backend success confirmation; bounded backoff/app/connectivity/token events and listener cleanup; and the actual Google auth persistence path removing the old device before credential replacement.

TypeScript with the local compiler-compatible `--ignoreDeprecations 5.0` override reports only the pre-existing category/note errors. The unmodified tsconfig's `ignoreDeprecations: "6.0"` is incompatible with the installed TypeScript compiler. `npm run lint` cannot run because no lint script exists. Diff whitespace checks pass.

No live backend registration or delivery was performed. Mock tests verify association with the session selected in their test request; they cannot verify the production admin's account selection or server storage.

## Remaining device/environment steps

The root `google-services.json` belongs to `nkeducation-6a2ef` and contains `com.nk1steducation.app`, but the existing native Android project still lacks its copied file/Google Services Gradle wiring. Run `npx expo prebuild --platform android`, followed by `npx expo run:android`, to apply the existing app config. Do not use `--clean` for this step. Use a Google Play-enabled emulator or physical Android device.

The local iOS entitlement contains `aps-environment: development`. The uploaded EAS FCM V1/APNs keys were shown in prior screenshots but have not been remotely revalidated by this audit. iPhone signing/provisioning must include Push Notifications; native dependencies must be present in the installed build.

For delivery verification, designate a test account/device, open the updated app and sign into that exact account. In the Notifications inbox tap Enable if permission has not been granted, or Retry registration if needed. Confirm `[Push] Backend registration confirmed` with its HTTP status and `[Push] Device registered` with the expected user ID in development logs. Refresh the admin and target ONLY that account with a newly sent test notification. Check background/foreground delivery and tapping it. Existing notification history keeps its original send statistics and will not gain targeted devices retroactively.

If removal fails offline, the server may retain a prior registration until a subsequent authenticated operation; local logout still completes. Backend ownership enforcement and Expo receipt handling remain server responsibilities. No evidence of a backend defect was found in the available local code.
