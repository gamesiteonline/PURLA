# PURLA System Architecture

## Dual-App Monorepo
- `src/` (Web SPA) and `apps/android/` (Expo React Native Android) consume shared TypeScript contracts from `packages/*`.
- `server.ts` & `server/*` run an Express REST API + WebSocket (`/ws`) real-time hub + WebRTC signaling server + SQLite local persistence (`node:sqlite`) on port 3000.
- `backend/supabase/` contains production PostgreSQL migrations, RLS policies, and Edge Functions.
- `infrastructure/` contains Cloudflare R2 signed-delivery Workers and Firebase Cloud Messaging (notifications-only) adapters.

## Real-Time & WebRTC Calling
- WebSocket `/ws` authenticates via Bearer session token and broadcasts `message:new`, `message:updated`, `message:deleted`, `message:receipt`, `typing:start`, `typing:stop`, `presence:update`, and `notification:new`.
- 1:1 Voice & Video calls use `RTCPeerConnection` (`getUserMedia`) with SDP offer/answer/ICE signaling over `/ws`.
- For large group calls, LiveKit SFU env vars (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`) are documented in `.env.example`.

## Cryptographic & Privacy Boundaries
- Transport encryption: HTTPS/WSS + DTLS-SRTP for WebRTC media.
- Server-side access controls: Every REST endpoint and WebSocket room checks authenticated membership, blocks, and privacy visibility settings.
- PURLA does not falsely claim every social feed or group feature is E2EE; messaging persistence and server-enforced privacy rules are documented transparently.
