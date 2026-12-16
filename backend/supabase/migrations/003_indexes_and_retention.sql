-- PURLA PostgreSQL / Supabase Migration 003: Performance Indexes & Retention

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages (conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_conversation_members_user ON public.conversation_members (user_id);
CREATE INDEX IF NOT EXISTS idx_stories_expires_at ON public.stories (expires_at);
CREATE INDEX IF NOT EXISTS idx_stories_author_created ON public.stories (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_created ON public.posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_hashtags ON public.posts USING GIN (hashtags);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calls_participants ON public.calls (caller_id, callee_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_attachments_owner ON public.attachments (owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_user ON public.audit_events (user_id, created_at DESC);

-- Automatic cleanup function for expired stories (run via pg_cron or Edge Function)
CREATE OR REPLACE FUNCTION public.purge_expired_stories()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.stories WHERE expires_at <= NOW();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;
