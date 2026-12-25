/**
 * Progress — what training has done over time: holds and reps per exercise, pain before and after, heart rate
 * (once a sensor was used), the level on every Train track, and every session set by set. One period applies to
 * everything on the screen.
 * The numbers come from ./progress (pure); nothing here is stored.
 */
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, IconButton, SegmentedControl, type SegmentOption } from '@/components/ui/primitives';
import { appVersion } from '@/lib/appInfo';
import { goBack } from '@/lib/navigation';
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
  // One "now" for the whole screen, so every part covers the same days.
  const [now] = useState(() => Date.now());
  const from = rangeStart(range, now);
  const shown = useMemo(() => sessionsFrom(sessions, from), [sessions, from]);
  const sum = useMemo(() => totals(shown), [shown]);
  const tabs = useMemo(() => (sessions.some((s) => s.heart) ? TABS : TABS.filter((t) => t.key !== 'heart')), [sessions]);
  /** There is training from before this period: an empty tab then points to a longer one. */
  const earlier = sessions.length > shown.length;

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 16 }}>
        <View className="flex-row items-center gap-3">
          <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
          <Text accessibilityRole="header" className="flex-1 text-3xl font-bold tracking-tight text-fg">
            Progress
          </Text>
        </View>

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

        <View className="mt-4 gap-0.5">
          <Text className="text-center text-xs text-fg-faint">Your history is stored on this phone only.</Text>
          {appVersion ? (
            <Text selectable className="text-center text-xs text-fg-faint">
              {appVersion}
            </Text>
          ) : null}
        </View>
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
