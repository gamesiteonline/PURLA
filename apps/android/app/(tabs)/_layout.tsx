import React from 'react';
import { Tabs } from 'expo-router';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import { PurlaAppIcon } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function TabsLayout() {
  const { theme, unreadChatsCount } = useAndroidPurla();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: PURLA_COLORS.raspberryVelvet,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.velvetShell,
          borderTopColor: theme.borderSubtle,
          borderTopWidth: 1,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
        },
        headerStyle: { backgroundColor: theme.velvetShell },
        headerTintColor: theme.textPrimary,
        headerLeft: () => <PurlaAppIcon size={32} style={{ marginLeft: 14 }} />,
      }}
    >
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarBadge: unreadChatsCount > 0 ? unreadChatsCount : undefined,
          tabBarBadgeStyle: { backgroundColor: PURLA_COLORS.raspberryVelvet, color: '#FFFFFF' },
        }}
      />
      <Tabs.Screen name="contacts" options={{ title: 'Contacts' }} />
      <Tabs.Screen name="calls" options={{ title: 'Calls' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
