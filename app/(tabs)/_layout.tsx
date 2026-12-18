import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { TabBar } from '../../src/components/navigation/TabBar';
import { useAuth } from '../../src/store/AuthProvider';

export default function TabsLayout() {
  const { session } = useAuth();
  // Not logged in? Go to the Log in screen first.
  if (!session) return <Redirect href="/login" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarAccessibilityLabel: 'Calendar' }} />
      <Tabs.Screen name="assistant" options={{ title: 'AI Assistant', tabBarAccessibilityLabel: 'AI Assistant' }} />
      <Tabs.Screen name="reminders" options={{ title: 'Reminders', tabBarAccessibilityLabel: 'Reminders' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile and settings' }} />
    </Tabs>
  );
}
