# PURLA Security Architecture

1. **Authentication & Sessions**: Passwords are hashed with `crypto.scryptSync` + 16-byte random salt and verified with `crypto.timingSafeEqual`. Bearer tokens are 32-byte CSPRNG tokens stored only as SHA-256 hashes in `user_sessions`.
2. **Client Token Hygiene**: Web stores bearer tokens strictly in React memory (never `localStorage`/`sessionStorage`). Android stores tokens in `expo-secure-store`.
3. **Authorization**: Server endpoints derive `req.userId` exclusively from verified session tokens—never from client-supplied IDs.
4. **Input & Upload Validation**: All payloads are validated with Zod (`@purla/validation`). Uploads enforce MIME allowlists, 25 MB file limits, 250 MB user quotas, and `path.resolve` confinement checks.
5. **Rate Limiting & Abuse**: Rate limiting protects auth, messaging, uploads, and reporting endpoints. Abuse reports feed the Community Moderation Queue and `audit_events`.
