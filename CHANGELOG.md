# Changelog

## 1.1.0 — Complete Plush UI Component Redesign
- Implemented the 6-material PURLA visual system (`Plush Fur`, `Short Velvet`, `Diamond-Quilted Fabric`, `Champagne Satin`, `Floral Embroidery`, and `Translucent Velvet Overlays`) across both Web and Android Expo apps.
- Replaced all default checkboxes, native `<select>` dropdowns, flat buttons, and stock Android `<Switch>` controls with a unified tactile Plush Component Library (`PlushControls.tsx` on Web and `PlushKit.tsx` on Android).
- Added the custom 3D sculpted SVG Plush Emoji & Sticker Pack system (`PlushEmojiSystem.tsx`) with search, Recents, Frequent, Favorites, Categories, and `[STICKER:<id>]` bubble rendering.
- Built the Notification Preferences & 6-category Notification Sound Studio (`soundEngine.ts`, Web Settings, Android `app/notifications.tsx`) with persisted `notificationTone` and animated wave bars.
- Redesigned the full-viewport Immersive Calling UI (`CallOverlay.tsx`, Android `app/call.tsx`) covering all 7 call states (`outgoing_voice`, `incoming_voice`, `active_voice`, `incoming_video`, `active_video`, `reconnecting`, `missed`).

## 1.0.0 — Initial Complete PURLA Release
- Established dual-app monorepo (`src/` Web + `apps/android/` Expo Android) with 5 shared TypeScript packages.
- Implemented Express + WebSocket + WebRTC signaling + SQLite backend and Supabase PostgreSQL/RLS migrations.
- Built Light & Dark Plush themes, full Auth, Private & Group Messaging, Voice Notes, WebRTC Calls, 24h Stories, Social Feed with transparent ranking, Communities, Channels, 20-category Settings, Privacy & Security Center, Storage Manager, Data Export, Account Deletion, English/Swahili i18n, tests, and `PURLA-SOURCE.zip`.
