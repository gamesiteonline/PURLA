# PURLA Privacy & Data Rights

- **Granular Visibility Controls**: Users independently control visibility of their profile, avatar, about section, online status, last seen, read receipts, typing indicators, who can message, who can add to groups, who can call, and searchability.
- **Notification Preview Privacy**: Enabling `privateNotificationPreviews` suppresses sender/message previews in notifications.
- **Transparent Ranking**: Feed ranking is never pay-to-win. Users can inspect why any post is shown, toggle off personalization, or reset interests.
- **No Background Location**: Location sharing requires explicit per-action user consent.
- **Data Export & Account Deletion**: `/api/privacy/export` exports user data in JSON. `/api/account/delete` immediately revokes all sessions, clears profile identifiers, deletes active stories/notifications, and records a 30-day backup expiration notice.
