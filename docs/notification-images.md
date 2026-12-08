# Notice images in notifications

The app inbox accepts `data.imageUrl`, top-level `imageUrl`, or `richContent.image` on its notification history records. Use an absolute HTTPS URL reachable without login. Store the notice image URL in the notification's data; the mobile app cannot infer it from a notice ID alone.

The backend Expo sender must include the image separately for the phone notification:

```json
{
  "to": "<real Expo token for the designated test device>",
  "title": "New notice",
  "body": "A new notice is available.",
  "sound": "default",
  "channelId": "default",
  "mutableContent": true,
  "richContent": { "image": "https://your-image-host.example/notice.jpg" },
  "data": {
    "type": "NOTICE",
    "imageUrl": "https://your-image-host.example/notice.jpg",
    "link": "<existing valid notice screen link>"
  }
}
```

Replace example values; do not send this placeholder payload. Preserve the same `data.imageUrl` in stored notification history. Backend/admin sender code is not in this mobile workspace, so the sender has not been changed here.

Android supports Expo's image payload through the installed notification library. Appearance and expansion depend on Android/system UI. iOS now has a local prebuild plugin that creates and embeds `NKNotificationService`, bundle identifier `com.nkeducation.app.notifications`. It downloads Expo's `body._richContent.image` or `body.imageUrl` and attaches a JPEG, PNG or GIF up to 10 MB. HTTPS, successful responses and recognized image MIME types are required. Download errors or extension expiry fall back to the original text notification, with completion guarded against double callbacks.

The extension target inherits the main target's signing team and versions, and is declared for EAS signing. No new package dependency is required. App groups are not needed for this attachment-only extension.

To install the iOS extension, run:

```bash
npx expo prebuild --platform ios
SENTRY_DISABLE_AUTO_UPLOAD=true npx expo run:ios --device
```

This creates a new native extension, so an OTA/Metro update alone cannot install it. Do not use `--clean` here. If Xcode requests signing configuration, enable automatic signing for `NKNotificationService` with the same team as the main app. For EAS builds, the extension declaration enables provisioning for its bundle identifier.

Test only a designated account/device with a fresh notification whose public image URL is valid. Check in-app inbox rendering and background phone delivery; expand/long-press the notification to see the attachment. Confirm the text notification still arrives when the image URL fails. Never use an all-students notification as a test.

Validation performed: Swift type checking against the iOS simulator SDK and an Xcode project test covering target creation, embedding, source phase, signing/version settings, idempotence and project serialization. Live push delivery and physical-device signing have not been verified. Full TypeScript remains affected by existing category/note errors.

References: https://docs.expo.dev/push-notifications/sending-notifications/ and https://docs.expo.dev/build-reference/app-extensions/
