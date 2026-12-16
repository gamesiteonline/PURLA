# PURLA — Connection, With A Softer Touch

PURLA is an independent, privacy-first social communication platform featuring:
- **Web Application** (React, TypeScript, Vite, Tailwind CSS)
- **Native Android Application** (Expo, React Native, TypeScript, Expo Router)
- **Shared Packages** (`@purla/design-tokens`, `@purla/shared-types`, `@purla/validation`, `@purla/shared-utils`, `@purla/api-client`)
- **Backend & Migrations** (Express + WebSockets + SQLite local runtime, paired with full Supabase PostgreSQL + RLS migrations, Cloudflare R2 signed media workers, and FCM notification dispatchers)

## Quick Start (Web + Local Backend)
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.
Demo account: `alex@purla.app` / `PurlaSoft2026!`.

## Tests & Build Verification
```bash
npm test
npm run lint
npm run build
```

## Android (Expo) Build
```bash
cd apps/android
npm install
npx expo prebuild --platform android
eas build --platform android --profile preview
```
