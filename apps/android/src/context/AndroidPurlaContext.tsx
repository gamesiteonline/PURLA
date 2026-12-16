import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { PurlaApiClient } from '../../../../packages/api-client';
import { DARK_PLUSH_THEME, LIGHT_PLUSH_THEME, type PurlaTheme } from '../../../../packages/design-tokens';
import type {
  AccountPreferences,
  ConversationSummary,
  PrivacySettings,
  UserProfile,
} from '../../../../packages/shared-types';

const TOKEN_STORE_KEY = 'purla_android_session_token';

interface AndroidPurlaContextValue {
  api: PurlaApiClient;
  token: string | null;
  user: UserProfile | null;
  privacy: PrivacySettings | null;
  preferences: AccountPreferences | null;
  theme: PurlaTheme;
  plushTexture: boolean;
  unreadChatsCount: number;
  conversations: ConversationSummary[];
  biometricLocked: boolean;
  unlockWithBiometrics: () => Promise<boolean>;
  signIn: (identifier: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAll: () => Promise<void>;
  updatePreferences: (patch: Partial<AccountPreferences>) => Promise<void>;
  registerPushNotifications: () => Promise<string | null>;
}

const AndroidPurlaContext = createContext<AndroidPurlaContextValue | null>(null);

export function AndroidPurlaProvider({ children }: { children: React.ReactNode }) {
  const baseUrl = String(Constants.expoConfig?.extra?.apiBaseUrl || 'http://10.0.2.2:3000');
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null);
  const [preferences, setPreferences] = useState<AccountPreferences | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [biometricLocked, setBiometricLocked] = useState(false);

  const api = useMemo(() => new PurlaApiClient(baseUrl, () => tokenRef.current), [baseUrl]);
  const theme = preferences?.theme === 'light' ? LIGHT_PLUSH_THEME : DARK_PLUSH_THEME;
  const plushTexture = preferences?.plushTexture ?? true;
  const unreadChatsCount = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_STORE_KEY)
      .then(async (savedToken) => {
        if (!savedToken) return;
        tokenRef.current = savedToken;
        setToken(savedToken);
        try {
          const me = await api.me();
          setUser(me.user);
          setPrivacy(me.privacy);
          setPreferences(me.preferences);
          if (me.preferences.biometricUnlock) {
            setBiometricLocked(true);
          }
        } catch {
          await SecureStore.deleteItemAsync(TOKEN_STORE_KEY);
          setToken(null);
        }
      })
      .catch(() => {});
  }, [api]);

  const refreshAll = useCallback(async () => {
    if (!tokenRef.current) return;
    const convRes = await api.listConversations();
    setConversations(convRes.conversations);
  }, [api]);

  useEffect(() => {
    if (token && user) {
      refreshAll().catch(() => {});
    }
  }, [token, user, refreshAll]);

  const unlockWithBiometrics = useCallback(async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      setBiometricLocked(false);
      return true;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock PURLA',
      fallbackLabel: 'Use device passcode',
    });
    if (result.success) {
      setBiometricLocked(false);
      return true;
    }
    return false;
  }, []);

  const signIn = useCallback(
    async (identifier: string, password: string) => {
      const res = await api.login({
        identifier,
        password,
        deviceName: 'Android Device',
        platform: 'android',
      });
      await SecureStore.setItemAsync(TOKEN_STORE_KEY, res.token);
      tokenRef.current = res.token;
      setToken(res.token);
      setUser(res.user);
      setPrivacy(res.privacy);
      setPreferences(res.preferences);
    },
    [api]
  );

  const signOut = useCallback(async () => {
    await api.logout().catch(() => {});
    await SecureStore.deleteItemAsync(TOKEN_STORE_KEY);
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setConversations([]);
  }, [api]);

  const updatePreferences = useCallback(
    async (patch: Partial<AccountPreferences>) => {
      setPreferences((prev) => (prev ? { ...prev, ...patch } : prev));
      const res = await api.updatePreferences(patch);
      setPreferences(res.preferences);
    },
    [api]
  );

  const registerPushNotifications = useCallback(async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return null;
    const pushToken = await Notifications.getDevicePushTokenAsync();
    return String(pushToken.data);
  }, []);

  return (
    <AndroidPurlaContext.Provider
      value={{
        api,
        token,
        user,
        privacy,
        preferences,
        theme,
        plushTexture,
        unreadChatsCount,
        conversations,
        biometricLocked,
        unlockWithBiometrics,
        signIn,
        signOut,
        refreshAll,
        updatePreferences,
        registerPushNotifications,
      }}
    >
      {children}
    </AndroidPurlaContext.Provider>
  );
}

export function useAndroidPurla() {
  const ctx = useContext(AndroidPurlaContext);
  if (!ctx) throw new Error('useAndroidPurla must be used inside AndroidPurlaProvider');
  return ctx;
}
