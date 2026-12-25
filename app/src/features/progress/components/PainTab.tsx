/** Pain before and after training, day by day, for every session or one source at a time. */
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Legend, TimeChart, type ChartLine } from '@/components/charts/TimeChart';
import { Card, Chip, EmptyState, Icon } from '@/components/ui/primitives';
import { sourceTitle } from '@/features/session/sourceTitle';
import { useUserStore, type SessionLog } from '@/store/useUserStore';
import { palette, seriesHex, toneHex } from '@/theme/semantic';
import { formatDay, hasPain, painDays, painEffect } from '../progress';

export function PainTab({ sessions, earlier, now }: { sessions: readonly SessionLog[]; earlier: boolean; now: number }) {
  const routines = useUserStore((s) => s.routines);
  const [source, setSource] = useState<string | null>(null);
  const withPain = useMemo(() => sessions.filter(hasPain), [sessions]);
  const sources = useMemo(() => [...new Set(withPain.map((s) => s.sourceId))], [withPain]);
  // A source without pain numbers in this range falls back to every session.
  const only = source && sources.includes(source) ? source : null;
  const shown = useMemo(() => (only ? withPain.filter((s) => s.sourceId === only) : withPain), [withPain, only]);
  const days = useMemo(() => painDays(shown), [shown]);
  const lines = useMemo<ChartLine[]>(
    () => [
      { key: 'before', color: seriesHex.before, points: days.flatMap((d) => (d.before !== undefined ? [{ x: d.day, y: d.before, hollow: true }] : [])) },
      { key: 'after', color: seriesHex.after, points: days.flatMap((d) => (d.after !== undefined ? [{ x: d.day, y: d.after }] : [])) },
    ],
    [days],
  );
  const effect = painEffect(shown);
  const last = days[days.length - 1];
  if (!last)
    return (
      <EmptyState
        icon="pulse-outline"
        title={earlier ? 'No pain scores in this period' : 'No pain scores yet'}
        body="Tap a number from 0 to 10 at the start of a session and again when it ends. The graph shows whether training helps, and where it’s heading."
      />
    );
  const byDay = new Map(days.map((d) => [d.day, d]));
  return (
    <View className="gap-3">
      {sources.length > 1 ? (
        // Pain from different programmes can be different pains: each can be looked at alone.
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="All sessions" tone="focus" selected={!only} onPress={() => setSource(null)} />
          {sources.map((id) => (
            <Chip key={id} label={sourceTitle(id, routines)} tone="focus" selected={only === id} onPress={() => setSource(id)} />
          ))}
        </ScrollView>
      ) : null}
      <Card className="gap-3 bg-ink-900">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text accessibilityRole="header" className="text-base font-bold text-fg">
            Pain, 0–10
          </Text>
          <Legend
            items={[
              { label: 'Before', color: seriesHex.before, hollow: true },
              { label: 'After', color: seriesHex.after },
            ]}
          />
        </View>
        <TimeChart
          lines={lines.filter((l) => l.points.length)}
          ticks={[0, 2, 4, 6, 8, 10]}
          formatX={(x) => formatDay(x, now)}
          readout={(x) => {
            const d = byDay.get(x) ?? last;
            return {
              value: d.before !== undefined && d.after !== undefined ? `${d.before} → ${d.after}` : String(d.after ?? d.before),
              detail: `${d.before === undefined ? 'after training' : d.after === undefined ? 'before training' : 'before → after'} · ${formatDay(d.day, now)}`,
            };
          }}
          accessibilityLabel={`Pain before and after training, ${days.length} training days`}
        />
      </Card>
      {effect ? <Effect change={effect.change} sessions={effect.sessions} /> : null}
    </View>
  );
}

function Effect({ change, sessions }: { change: number; sessions: number }) {
  const size = Math.abs(change);
  const worse = change > 0;
  return (
    <View className="flex-row gap-2.5 rounded-xl border border-ink-700 bg-ink-900 p-3.5">
      <Icon name={change < 0 ? 'trending-down-outline' : worse ? 'trending-up-outline' : 'remove-outline'} size={18} color={worse ? toneHex.caution : change < 0 ? toneHex.mob : palette.fg.muted} />
      <Text className="flex-1 text-sm leading-5 text-fg">
        {change === 0 ? 'On average, pain is the same before and after training' : `On average, pain is ${size} point${size === 1 ? '' : 's'} ${worse ? 'higher' : 'lower'} after training`}
        <Text className="text-fg-muted">
          {` (${sessions} session${sessions === 1 ? '' : 's'} with both numbers).`}
          {worse ? ' Ease off the dose, and redo the guided check if it keeps rising.' : ''}
        </Text>
      </Text>
    </View>
  );
}
