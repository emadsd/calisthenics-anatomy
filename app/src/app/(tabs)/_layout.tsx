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
      <Tabs.Screen name="index" options={{ title: 'Train', tabBarIcon: tabIcon('barbell-outline') }} />
      <Tabs.Screen name="exercises" options={{ title: 'Exercises', tabBarIcon: tabIcon('search-outline') }} />
      <Tabs.Screen name="body" options={{ title: 'Body', tabBarIcon: tabIcon('body-outline') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: tabIcon('stats-chart-outline') }} />
    </Tabs>
  );
}
