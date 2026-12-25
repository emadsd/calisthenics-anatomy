/** Heart rate in training, day by day: the average and the highest. Only shown once a session has been measured. */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Legend, TimeChart, type ChartLine } from '@/components/charts/TimeChart';
import { BPM_STEPS, ticksAround } from '@/components/charts/scale';
import { Card, EmptyState } from '@/components/ui/primitives';
import type { SessionLog } from '@/store/useUserStore';
import { seriesHex } from '@/theme/semantic';
import { formatDay, heartDays } from '../progress';

export function HeartTab({ sessions, now }: { sessions: readonly SessionLog[]; now: number }) {
  const days = useMemo(() => heartDays(sessions), [sessions]);
  const lines = useMemo<ChartLine[]>(
    () => [
      { key: 'highest', color: seriesHex.highest, points: days.map((d) => ({ x: d.day, y: d.max, hollow: true })) },
      { key: 'average', color: seriesHex.average, points: days.map((d) => ({ x: d.day, y: d.avg })) },
    ],
    [days],
  );
  const last = days[days.length - 1];
  if (!last) return <EmptyState icon="heart-outline" title="No heart rate in this period" body="Choose a longer period above to see earlier training." />;
  const byDay = new Map(days.map((d) => [d.day, d]));
  const measured = sessions.filter((s) => s.heart).length;
  return (
    <View className="gap-3">
      <Card className="gap-3 bg-ink-900">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text accessibilityRole="header" className="text-base font-bold text-fg">
            Heart rate, bpm
          </Text>
          <Legend
            items={[
              { label: 'Average', color: seriesHex.average },
              { label: 'Highest', color: seriesHex.highest, hollow: true },
            ]}
          />
        </View>
        <TimeChart
          lines={lines}
          ticks={ticksAround(Math.min(...days.map((d) => d.avg)), Math.max(...days.map((d) => d.max)), BPM_STEPS)}
          formatX={(x) => formatDay(x, now)}
          readout={(x) => {
            const d = byDay.get(x) ?? last;
            return { value: `${d.avg} average`, detail: `highest ${d.max} · ${formatDay(d.day, now)}` };
          }}
          accessibilityLabel={`Heart rate in training, ${days.length} training days`}
        />
      </Card>
      <Text className="text-center text-xs text-fg-faint">
        {measured} session{measured === 1 ? '' : 's'} with a heart rate. Each one’s curve is under History.
      </Text>
    </View>
  );
}
