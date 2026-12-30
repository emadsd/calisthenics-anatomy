import '../../global.css';

import { DarkTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { dataset, validateDataset } from '@/data';
import { DEMOS, TEST_DEMOS } from '@/data/seed/demos';
import { useCueCleanup } from '@/features/watch/useCueCleanup';
import { appVersion } from '@/lib/appInfo';
import { reportError } from '@/lib/report';
import { useExitReport } from '@/lib/useExitReport';
import { useExpiredSaves } from '@/store/useSavedSessions';
import { palette } from '@/theme/semantic';

const theme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.ink['950'],
    card: palette.ink['900'],
    border: palette.ink['700'],
    text: palette.fg.DEFAULT,
    primary: palette.stab.DEFAULT,
    notification: palette.pain.DEFAULT,
  },
};

// Content QA in development: broken references surface immediately in the Metro log.
if (__DEV__) {
  const report = validateDataset(dataset);
  for (const issue of report.errors) console.error(`[content] ${issue.path}: ${issue.message}`);
  for (const issue of report.warnings) console.warn(`[content] ${issue.path}: ${issue.message}`);
  for (const e of dataset.exercises) if (!DEMOS[e.id]) console.warn(`[content] exercises.${e.id}: no animated demo (src/data/seed/demos)`);
  for (const t of [...dataset.provocations, ...dataset.assessments])
    if (!TEST_DEMOS[t.id]) console.warn(`[content] ${t.id}: no animated demo for the guided check (src/data/seed/demos/checks.ts)`);
}

export default function RootLayout() {
  useExpiredSaves();
  useCueCleanup();
  useExitReport();
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ink['950'] } }}>
          <Stack.Screen name="(tabs)" />
          {/* Pages: root-level, so they can be pushed from any tab and stacked (muscle → exercise → muscle → …). */}
          <Stack.Screen name="program/[kind]" />
          <Stack.Screen name="track/[id]" />
          <Stack.Screen name="skill/[id]" />
          <Stack.Screen name="routine/[id]" />
          <Stack.Screen name="exercise/[id]" />
          <Stack.Screen name="structure/[id]" />
          <Stack.Screen name="watch" />
          <Stack.Screen name="about" />
          {/* Guided player: no swipe-back, so a stray edge swipe can't end a set. This option is iOS only —
              on Android the player answers Back itself (useBackPress in SessionScreen). */}
          <Stack.Screen name="session/[id]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          {/* Guided "Find your cause" check — a modal-style flow over any screen. */}
          <Stack.Screen name="check/[id]" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        <TopEdge />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Pages scroll all the way up: this keeps the strip with the phone's clock and icons clear of what passes under it. */
function TopEdge() {
  const { top } = useSafeAreaInsets();
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: palette.ink['950'] }} />;
}

/** Any error while drawing a screen shows here (with a retry) instead of closing the app. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => reportError(error), [error]);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.ink['950'] }} contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 12 }}>
      <Text style={{ color: palette.fg.DEFAULT, fontSize: 18, fontWeight: '700' }}>Something went wrong</Text>
      <Text selectable style={{ color: palette.pain.DEFAULT, fontSize: 14 }}>{error.message}</Text>
      {/* On screen, so a screenshot is enough to find the build. */}
      {appVersion ? <Text selectable style={{ color: palette.fg.muted, fontSize: 12 }}>{appVersion}</Text> : null}
      <Text selectable style={{ color: palette.fg.faint, fontSize: 11 }}>{(error.stack ?? '').split('\n').slice(0, 12).join('\n')}</Text>
      <Pressable onPress={retry} accessibilityRole="button" style={{ marginTop: 8, padding: 12, borderRadius: 10, backgroundColor: palette.ink['800'] }}>
        <Text style={{ color: palette.fg.DEFAULT, textAlign: 'center', fontWeight: '600' }}>Try again</Text>
      </Pressable>
    </ScrollView>
  );
}
