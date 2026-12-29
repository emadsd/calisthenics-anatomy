/**
 * Progress — the last tab: what training has done over time: holds and reps per exercise, pain before and after, heart rate
 * (once a sensor was used), the level on every Train track, and every session set by set. One period applies to
 * everything on the screen.
 * The numbers come from ./progress (pure); nothing here is stored.
 */
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabHeader } from '@/components/ui/PageHeader';
import { Chip, IconButton, SegmentedControl, type SegmentOption } from '@/components/ui/primitives';
import { openAbout } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { ExercisesTab } from './components/ExercisesTab';
import { HeartTab } from './components/HeartTab';
import { HistoryTab } from './components/HistoryTab';
import { LevelsTab } from './components/LevelsTab';
import { PainTab } from './components/PainTab';
import { RANGES, formatHours, rangeStart, sessionsFrom, totals, type RangeKey } from './progress';

type Tab = 'exercises' | 'pain' | 'heart' | 'levels' | 'history';
const TABS: readonly SegmentOption<Tab>[] = [
  { key: 'exercises', label: 'Exercises' },
  { key: 'pain', label: 'Pain' },
  { key: 'heart', label: 'Heart' },
  { key: 'levels', label: 'Levels' },
  { key: 'history', label: 'History' },
];

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const sessions = useUserStore((s) => s.sessions);
  const [range, setRange] = useState<RangeKey>('90');
  const [tab, setTab] = useState<Tab>('exercises');
  // Opened from a finished session (src/lib/navigation): its graphs first.
  const { at } = useLocalSearchParams<{ at?: string }>();
  useEffect(() => {
    if (at) setTab('exercises');
  }, [at]);
  // One "now" for the whole screen, so every part covers the same days — set again each time the tab shows.
  const focused = useIsFocused();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (focused) setNow(Date.now());
  }, [focused]);
  const from = rangeStart(range, now);
  const shown = useMemo(() => sessionsFrom(sessions, from), [sessions, from]);
  const sum = useMemo(() => totals(shown), [shown]);
  const tabs = useMemo(() => (sessions.some((s) => s.heart) ? TABS : TABS.filter((t) => t.key !== 'heart')), [sessions]);
  /** There is training from before this period: an empty tab then points to a longer one. */
  const earlier = sessions.length > shown.length;

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 }}>
        <TabHeader title="Progress">
          <IconButton icon="information-circle-outline" onPress={openAbout} accessibilityLabel="About the app" />
        </TabHeader>

        <View className="flex-row gap-2">
          {RANGES.map((r) => (
            <Chip key={r.key} label={r.label} tone="focus" selected={range === r.key} onPress={() => setRange(r.key)} />
          ))}
        </View>
        <View className="flex-row gap-2.5">
          <Tile label={sum.sessions === 1 ? 'session' : 'sessions'} value={String(sum.sessions)} />
          <Tile label={sum.days === 1 ? 'training day' : 'training days'} value={String(sum.days)} />
          <Tile label="trained" value={formatHours(sum.seconds)} />
        </View>

        <SegmentedControl options={tabs} value={tab} onChange={setTab} fit />
        {tab === 'exercises' ? (
          <ExercisesTab sessions={shown} earlier={earlier} now={now} />
        ) : tab === 'pain' ? (
          <PainTab sessions={shown} earlier={earlier} now={now} />
        ) : tab === 'heart' ? (
          <HeartTab sessions={shown} now={now} />
        ) : tab === 'levels' ? (
          <LevelsTab from={from} now={now} />
        ) : (
          <HistoryTab key={range} sessions={shown} earlier={earlier} now={now} />
        )}

        <Text className="mt-4 text-center text-xs text-fg-faint">Your history is stored on this phone only.</Text>
      </ScrollView>
    </View>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-2xl border border-ink-700 bg-ink-900 px-3 py-3">
      <Text numberOfLines={1} className="text-xl font-bold text-fg">
        {value}
      </Text>
      <Text className="text-xs text-fg-faint">{label}</Text>
    </View>
  );
}
