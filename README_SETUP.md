# HireMate Android — Setup & Architecture Guide

## Prerequisites
- Node.js >= 20
- npm >= 10
- Running HireMate-Backend instance (MongoDB + Express)
- Expo Go or Android Studio / EAS CLI for native Android builds

## Environment Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `EXPO_PUBLIC_API_URL` to your reachable backend URL:
   - Android Emulator: `http://10.0.2.2:5000`
   - Physical Device (LAN): `http://<your-lan-ip>:5000`

## Running Locally
```bash
npm install
npx expo start
```

## Static Verification
```bash
npx tsc --noEmit
npm run lint
```

## External Configuration Notes
- **Admin Portal**: Uses `/api/admin/*` with `ADMIN_JWT_SECRET` configured on `HireMate-Backend`. Ensure `ADMIN_ENABLED=true` and `ADMIN_JWT_SECRET` is set in the backend `.env`.
- **JARVIS AI**: Uses `/api/assistant/*` on `HireMate-Backend`. Speech output uses `expo-speech`.
- **Push Notifications**: In-app notifications use `/api/notifications/*`. Remote FCM push notifications require adding `google-services.json` and an Expo EAS project ID if desired.
- **Android Native Build**: Local Gradle/Java SDK or `eas build --platform android` is required to produce a signed `.apk`/`.aab`.
