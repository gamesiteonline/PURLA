// Supabase Edge Function: Privacy-Respecting FCM Push Dispatch
// Never duplicates user records into Firebase; uses FCM strictly for push delivery.

export interface PushDispatchPayload {
  recipientUserId: string;
  type: 'message' | 'call' | 'mention' | 'security';
  senderName: string;
  previewText: string;
  privateNotificationPreviews: boolean;
  quietHoursActive: boolean;
}

export function buildPrivacySafePushPayload(input: PushDispatchPayload) {
  if (input.quietHoursActive && input.type !== 'call' && input.type !== 'security') {
    return null; // Respect user quiet hours
  }

  const body = input.privateNotificationPreviews
    ? 'New activity on PURLA (previews hidden)'
    : input.previewText.slice(0, 140);

  return {
    notification: {
      title: input.privateNotificationPreviews ? 'PURLA' : input.senderName,
      body,
    },
    data: {
      type: input.type,
      recipientUserId: input.recipientUserId,
    },
    android: {
      priority: input.type === 'call' ? 'high' : 'normal',
      notification: {
        channel_id: input.type === 'call' ? 'purla_calls' : 'purla_messages',
      },
    },
  };
}
