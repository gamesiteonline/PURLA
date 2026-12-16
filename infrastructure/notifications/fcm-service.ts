// Firebase Cloud Messaging (FCM) Notification Service Adapter (Notifications Only)
export interface FcmConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export function isFcmConfigured(): boolean {
  return Boolean(
    process.env.FCM_PROJECT_ID &&
      process.env.FCM_CLIENT_EMAIL &&
      process.env.FCM_PRIVATE_KEY
  );
}

export function getFcmStatus() {
  return {
    configured: isFcmConfigured(),
    mode: isFcmConfigured() ? 'fcm-live' : 'websocket-inapp-only',
    note: isFcmConfigured()
      ? 'FCM configured for Android and Web background push delivery.'
      : 'FCM credentials not set in server environment; live WebSocket notifications are active.',
  };
}
