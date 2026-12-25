import '../../global.css';

import { DarkTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { dataset, validateDataset } from '@/data';
import { DEMOS, TEST_DEMOS } from '@/data/seed/demos';
import { useCueCleanup } from '@/features/watch/useCueCleanup';
import { appVersion } from '@/lib/appInfo';
import { reportError } from '@/lib/report';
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
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ink['950'] } }}>
          <Stack.Screen name="(tabs)" />
          {/* Root-level so it can be pushed from any tab and stacked (muscle → muscle → …). */}
          <Stack.Screen name="structure/[id]" />
          {/* Guided player: no swipe-back, so a stray edge swipe can't end a set. This option is iOS only —
              on Android the player answers Back itself (useBackPress in SessionScreen). */}
          <Stack.Screen name="session/[id]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          {/* A Train track (level test, levels, exercises) — pushed from the Train tab, skills or muscles. */}
          <Stack.Screen name="track/[id]" />
          {/* Graphs over time and the session history — opened from Train, My Routines or a finished session. */}
          <Stack.Screen name="progress" />
          {/* The buzz on the watch and the heart-rate sensor — opened from Train. */}
          <Stack.Screen name="watch" />
          {/* Guided "Find your cause" check — a modal-style flow over any screen. */}
          <Stack.Screen name="check/[id]" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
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
