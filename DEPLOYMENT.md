# PURLA Deployment Guide

## 1. Web + API Server
1. Copy `.env.example` to `.env` and populate production secrets (`SESSION_SECRET`, optional `SUPABASE_*`, `R2_*`, `FCM_*`, `LIVEKIT_*`).
2. Install dependencies & build:
   ```bash
   npm install
   npm run build
   NODE_ENV=production npm start
   ```

## 2. Supabase Database & Functions
1. Apply migrations in `backend/supabase/migrations/` in order (`001`, `002`, `003`).
2. Deploy Edge Functions from `backend/supabase/functions/`.

## 3. Cloudflare R2 & Workers
1. Create a private R2 bucket and deploy `infrastructure/cloudflare/r2-worker.ts`.
2. Configure `R2_*` env vars on the server.

## 4. Android Native APK / AAB (Expo)
Note: APK compilation requires Android SDK / Gradle or Expo EAS Build.
1. `cd apps/android && npm install`
2. Configure `EXPO_PUBLIC_API_URL` to your deployed HTTPS API URL.
3. Run `npx expo prebuild --platform android` and either:
   - `cd android && ./gradlew assembleRelease` (local Gradle), or
   - `eas build --platform android --profile preview` (EAS cloud APK).
