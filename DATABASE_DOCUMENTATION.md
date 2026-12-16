# PURLA Database Documentation

Canonical PostgreSQL migrations are located in `/backend/supabase/migrations/`:
- `001_initial_schema.sql`: Normalized schema covering `profiles`, `account_preferences`, `privacy_settings`, `user_devices`, `user_sessions`, `contacts`, `follows`, `blocks`, `conversations`, `groups`, `group_roles`, `conversation_members`, `group_invitations`, `messages`, `message_receipts`, `message_reactions`, `attachments`, `stories`, `story_views`, `story_reactions`, `communities`, `community_members`, `channels`, `channel_subscribers`, `posts`, `post_media`, `post_reactions`, `comments`, `bookmarks`, `calls`, `notifications`, `notification_preferences`, `reports`, `moderation_actions`, `user_interests`, `recommendations`, `storage_usage`, `account_deletion_requests`, and `audit_events`.
- `002_rls_policies.sql`: Row Level Security policies scoping reads/writes by `auth.uid()`, conversation membership, block exclusions, and audience visibility.
- `003_indexes_and_retention.sql`: Composite indexes and `purge_expired_stories()` retention cleanup.
- Local runtime: `server/db.ts` mirrors these schemas in `node:sqlite` (`data/purla.db`) for zero-external-dependency local & sandbox execution.
