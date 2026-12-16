import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'PURLA',
  slug: 'purla',
  scheme: 'purla',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/splash-icon.png',
    backgroundColor: '#321323',
    resizeMode: 'contain',
  },
  android: {
    package: 'app.purla.mobile',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#C94E83',
    },
    permissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.USE_BIOMETRIC',
      'android.permission.INTERNET',
    ],
  },
  plugins: [
    'expo-router',
    [
      'expo-camera',
      {
        cameraPermission: 'PURLA uses your camera for video calls, stories, and QR profile scanning.',
        microphonePermission: 'PURLA uses your microphone for voice calls and voice notes.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'PURLA lets you select photos and videos to share in chats, stories, and posts.',
      },
    ],
    [
      'expo-local-authentication',
      {
        faceIDPermission: 'Enable biometric unlock to protect your PURLA workspace.',
      },
    ],
    'expo-notifications',
    'expo-secure-store',
  ],
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000',
  },
});
