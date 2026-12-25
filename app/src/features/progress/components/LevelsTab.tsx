/** The level on every Train track over time: each test, and each level picked by hand. */
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Legend, TimeChart } from '@/components/charts/TimeChart';
import { Badge, EmptyState, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { TrainingTrack } from '@/domain/schema';
import { KIND_ICON, KIND_TONE, kindLabel, retestLabel } from '@/features/train/trainUi';
import { openTrack } from '@/lib/navigation';
import { useUserStore, type LevelEntry } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';
import { formatDay, levelPoints } from '../progress';

const WEEK_MS = 7 * 86_400_000;

export function LevelsTab({ from, now }: { from: number; now: number }) {
  const history = useUserStore((s) => s.levelHistory);
  const tracks = anatomy.tracks();
  const known = useMemo(() => tracks.filter((t) => history[t.id]?.length), [tracks, history]);
  // One time axis for every track, so the graphs line up — at least a week wide, and up to a test taken just
  // now (this screen stays open under the track it links to).
  const domain = useMemo((): [number, number] => {
    const times = known.flatMap((t) => levelPoints(history[t.id] as LevelEntry[], from).map((p) => p.at));
    return [Math.min(now - WEEK_MS, ...times), Math.max(now, ...times)];
  }, [known, history, from, now]);
  if (!known.length)
    return (
      <EmptyState
        icon="clipboard-outline"
        title="No level tests yet"
        body="Every track in Train starts with a 1-minute test. Retest every few weeks and the steps up show here."
      />
    );
  const untested = tracks.length - known.length;
  return (
    <View className="gap-3">
      <Legend
        items={[
          { label: 'Level test', color: palette.fg.muted },
          { label: 'Picked by hand', color: palette.fg.muted, hollow: true },
        ]}
      />
      {known.map((t) => (
        <TrackLevels key={t.id} track={t} history={history[t.id] as LevelEntry[]} from={from} domain={domain} />
      ))}
      {untested ? (
        <Text className="text-center text-xs text-fg-faint">
          {untested} more track{untested === 1 ? '' : 's'} in Train not tested yet
        </Text>
      ) : null}
    </View>
  );
}

function TrackLevels({ track, history, from, domain }: { track: TrainingTrack; history: LevelEntry[]; from: number; domain: [number, number] }) {
  const now = domain[1];
  const progress = useUserStore((s) => s.trackLevels[track.id]);
  const points = useMemo(() => levelPoints(history, from), [history, from]);
  const lines = useMemo(
    () => [{ key: 'level', color: toneHex[KIND_TONE[track.kind]], points: points.map((p) => ({ x: p.at, y: p.level, hollow: !p.tested, carried: p.carried })) }],
    [points, track.kind],
  );
  const latest = history[history.length - 1] as LevelEntry;
  const tests = history.filter((e) => e.tested).length;
  const tone = KIND_TONE[track.kind];
  const retest = retestLabel(track, progress, now);
  const byTime = new Map(points.map((p) => [p.at, p]));
  return (
    <View className="gap-3 rounded-2xl border border-ink-700 bg-ink-900 p-3.5">
      <Pressable
        onPress={() => openTrack(track.id)}
        accessibilityRole="button"
        accessibilityLabel={`${track.name}, level ${latest.level}. Open the track`}
        className="flex-row items-center gap-3 active:opacity-70"
      >
        <Icon name={KIND_ICON[track.kind]} size={16} color={toneHex[tone]} />
        <View className="flex-1">
          <Text className="text-[15px] font-semibold text-fg">{track.name}</Text>
          <Text className="text-xs text-fg-faint">
            {kindLabel(track.kind)} · {tests ? `tested ${tests === 1 ? 'once' : `${tests} times`}` : 'never tested'}
          </Text>
        </View>
        {retest?.due ? (
          <View>
            <Badge label="Retest due" tone="caution" icon="refresh" />
          </View>
        ) : null}
        <Icon name="chevron-forward" size={14} color={palette.fg.faint} />
      </Pressable>
      <TimeChart
        lines={lines}
        step
        height={64}
        ticks={[0, 1, 2, 3]}
        formatTick={(v) => (v ? `L${v}` : '')}
        formatX={(x) => formatDay(x, now)}
        xDomain={domain}
        readout={(x) => {
          const p = byTime.get(x) ?? (points[points.length - 1] as LevelEntry);
          const name = track.levels.find((l) => l.level === p.level)?.name;
          return {
            value: `Level ${p.level}${name ? ` · ${name}` : ''}`,
            detail: byTime.get(x)?.carried ? 'since before this period' : `${p.tested ? 'tested' : 'picked by hand'} ${formatDay(p.at, now)}`,
          };
        }}
        accessibilityLabel={`${track.name} level over time`}
      />
    </View>
  );
}
