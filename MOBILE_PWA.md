# QuantumLeap Mobile Packaging Guide (PWA + Capacitor Android / iOS)

> **Sprint 14 (`QLV2-83`, WBS 9.7).** Same React/Vite codebase ships as an installable offline-shell PWA and native Android/iOS apps via Capacitor.

## 1. Progressive Web App (PWA)
- Manifest: `public/manifest.webmanifest`
- Service Worker: `public/sw.js`
  - Caches static app-shell assets only (`./`, `./index.html`, `./manifest.webmanifest`, `./favicon.svg`).
  - **DPDP Security Guard:** `/api/*`, cross-origin requests, and non-`GET` calls are strictly **never cached** so student PII and auth tokens never linger in Cache Storage.

## 2. Capacitor Android / iOS Build Steps (when native store credentials are ready)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios @capacitor/push-notifications
VITE_DEMO_MODE=false npm run build
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Android Studio -> add google-services.json for FCM
npx cap open ios       # Xcode -> enable Push Notifications & APNs capability
```

## 3. Push Token Registration Contract (`MOCK-009` → FCM / APNs)
- On launch, the native app retrieves the FCM/APNs token and calls:
  - `POST /api/v1/push/devices` (`{ platform: "ANDROID_FCM" | "IOS_APNS" | "WEB_PUSH", deviceToken, deviceLabel }`)
- On logout:
  - `POST /api/v1/push/devices/{id}/deactivate`
- Local/test environment queues `channel='PUSH', cost_paise=0` into `notification_outbox` (`LOCAL_STUB_MOCK_009`); live FCM/APNs service-account keys attach in Sprint 16 (`AWS Secrets Manager`).
