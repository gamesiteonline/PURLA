# PURLA API Documentation

All authenticated routes require `Authorization: Bearer <token>`.

## Auth & Sessions
- `POST /api/auth/register` — Create account & start session
- `POST /api/auth/login` — Authenticate by email or username
- `GET /api/auth/check-username?username=` — Check handle availability
- `POST /api/auth/verify-email` — Verify 6-digit email code
- `POST /api/auth/recover` & `POST /api/auth/reset-password` — Recovery flow
- `GET /api/auth/me` — Current user, privacy, preferences
- `GET /api/sessions`, `DELETE /api/sessions/:id`, `POST /api/sessions/revoke-others`

## Messaging & Media
- `GET /api/conversations`, `POST /api/conversations/direct`, `POST /api/conversations/group`
- `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/read`
- `POST /api/messages`, `PATCH /api/messages/:id`, `DELETE /api/messages/:id`
- `POST /api/messages/:id/react`, `POST /api/messages/:id/star`, `POST /api/messages/:id/pin`
- `POST /api/media/upload`, `GET /api/media/:id`, `DELETE /api/media/:id`, `GET /api/storage`

## Stories, Social, Communities, Channels, Calls & Privacy
- `GET /api/stories`, `POST /api/stories`, `POST /api/stories/:id/view`, `POST /api/stories/:id/react`, `DELETE /api/stories/:id`
- `GET /api/feed?tab=for_you|following|trending|bookmarks`, `POST /api/posts`, `POST /api/posts/:id/react`, `POST /api/posts/:id/bookmark`, `GET/POST /api/posts/:id/comments`
- `GET/POST /api/communities`, `POST /api/communities/:id/join`
- `GET/POST /api/channels`, `POST /api/channels/:id/subscribe`
- `GET/POST /api/calls`
- `GET /api/search?q=` — Privacy-scoped global search
- `GET /api/privacy/export`, `POST /api/account/delete`
- `POST /api/reports`, `GET /api/reports`, `PATCH /api/reports/:id`
