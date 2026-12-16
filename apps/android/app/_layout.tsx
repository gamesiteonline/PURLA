import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AndroidPurlaProvider, useAndroidPurla } from '../src/context/AndroidPurlaContext';

function RootNavigator() {
  const { user, theme } = useAndroidPurla();

  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.velvetShell },
          headerTintColor: theme.textPrimary,
          contentStyle: { backgroundColor: theme.canvas },
        }}
      >
        {!user ? (
          <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="chat/[id]" options={{ title: 'Conversation' }} />
            <Stack.Screen name="social/feed" options={{ title: 'PURLA Feed & Stories' }} />
            <Stack.Screen name="privacy-center" options={{ title: 'Privacy & Security Center' }} />
            <Stack.Screen name="notifications" options={{ title: 'Notifications & Sound Studio' }} />
            <Stack.Screen
              name="call"
              options={{
                headerShown: false,
                presentation: 'fullScreenModal',
              }}
            />
          </>
        )}
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AndroidPurlaProvider>
        <RootNavigator />
      </AndroidPurlaProvider>
    </SafeAreaProvider>
  );
}
