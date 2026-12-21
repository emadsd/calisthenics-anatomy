import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { palette } from '@/theme/semantic';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabIcon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={color} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.stab.DEFAULT,
        tabBarInactiveTintColor: palette.fg.faint,
        tabBarStyle: { backgroundColor: palette.ink['900'], borderTopColor: palette.ink['700'] },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Body Map', tabBarIcon: tabIcon('body-outline') }} />
      <Tabs.Screen name="skills" options={{ title: 'Skills', tabBarIcon: tabIcon('barbell-outline') }} />
      <Tabs.Screen name="train" options={{ title: 'Train', tabBarIcon: tabIcon('trending-up-outline') }} />
      <Tabs.Screen name="routines" options={{ title: 'My Routines', tabBarIcon: tabIcon('list-outline') }} />
      <Tabs.Screen name="search" options={{ title: 'Search', tabBarIcon: tabIcon('search-outline') }} />
    </Tabs>
  );
}
