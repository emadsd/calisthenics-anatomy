/** Weights, holds and reps over time: one row per exercise with its shape and latest value; a tap opens the graph. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Legend, Sparkline, TimeChart, type ChartLine } from '@/components/charts/TimeChart';
import { COUNT_STEPS, SECOND_STEPS, ticksFor } from '@/components/charts/scale';
import { Chip, EmptyState, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import type { SessionLog } from '@/store/useUserStore';
import { categoryTone, palette, seriesHex, toneClass, toneHex } from '@/theme/semantic';
import { exerciseSeries, formatDay, formatPoint, formatValue, sidesDiffer, tickFormat, totalMeasure, type DayPoint, type ExerciseSeries, type Measure } from '../progress';

const GROUPS: readonly { measure: Measure; title: string }[] = [
  { measure: 'weight', title: 'Weights' },
  { measure: 'hold', title: 'Holds' },
  { measure: 'reps', title: 'Reps' },
];
const SHOWN = 6;

export function ExercisesTab({ sessions, earlier, now }: { sessions: readonly SessionLog[]; earlier: boolean; now: number }) {
  const series = useMemo(() => exerciseSeries(sessions, (id) => anatomy.exercise(id)?.category), [sessions]);
  // Until something is tapped, the graph at the top is open.
  const [open, setOpen] = useState<string | null | undefined>(undefined);
  const openId = open === undefined ? GROUPS.flatMap((g) => series.filter((s) => s.measure === g.measure))[0]?.exerciseId : open;
  if (!series.length)
    return (
      <EmptyState
        icon="stats-chart-outline"
        title={earlier ? 'No holds or reps in this period' : 'No holds or reps yet'}
        body={
          earlier
            ? 'Choose a longer period above to see earlier training.'
            : 'Finish a guided session and every exercise in it gets its own graph here. Ball and roller work and circuits aren’t graphed.'
        }
      />
    );
  return (
    <View className="gap-5">
      <Text className="text-xs text-fg-faint">Each day’s best set, and the change over this period.</Text>
      {GROUPS.map((g) => (
        <Group
          key={g.measure}
          title={g.title}
          series={series.filter((s) => s.measure === g.measure)}
          now={now}
          openId={openId}
          onToggle={(id) => {
            tapFeedback();
            setOpen(openId === id ? null : id);
          }}
        />
      ))}
    </View>
  );
}

interface GroupProps {
  title: string;
  series: ExerciseSeries[];
  now: number;
  openId: string | null | undefined;
  onToggle: (id: string) => void;
}

function Group({ title, series, now, openId, onToggle }: GroupProps) {
  const [all, setAll] = useState(false);
  if (!series.length) return null;
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="text-lg font-bold text-fg">
        {title}
      </Text>
      {(all ? series : series.slice(0, SHOWN)).map((s) => (
        <ExerciseRow key={s.exerciseId} series={s} now={now} open={openId === s.exerciseId} onToggle={() => onToggle(s.exerciseId)} />
      ))}
      {!all && series.length > SHOWN ? (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button" className="items-center rounded-xl border border-ink-700 py-2.5 active:opacity-70">
          <Text className="text-xs font-semibold text-fg-muted">Show {series.length - SHOWN} more</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ExerciseRow({ series, now, open, onToggle }: { series: ExerciseSeries; now: number; open: boolean; onToggle: () => void }) {
  const { points, measure } = series;
  const exercise = anatomy.exercise(series.exerciseId);
  const first = points[0];
  const last = points[points.length - 1];
  if (!exercise || !first || !last) return null;
  const tone = categoryTone[exercise.category];
  const change = last.best - first.best;
  return (
    <View className="rounded-2xl border border-ink-700 bg-ink-900">
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${exercise.name}, latest ${formatPoint(measure, last)}, ${points.length} training day${points.length === 1 ? '' : 's'}`}
        className="flex-row items-center gap-3 p-3.5 active:opacity-80"
      >
        <View className={cx('h-2 w-2 rounded-full', toneClass[tone].solid)} />
        <View className="flex-1">
          <Text numberOfLines={2} className="text-[15px] font-semibold text-fg">
            {exercise.name}
          </Text>
          <Text className="text-xs text-fg-faint">
            {points.length > 1 ? `${points.length} days · last ` : ''}
            {formatDay(last.day, now)}
          </Text>
        </View>
        {open || points.length < 2 ? null : <Sparkline values={points.map((p) => p.best)} color={toneHex[tone]} />}
        <View className="items-end" style={{ minWidth: 58 }}>
          <Text className="text-[15px] font-bold text-fg">{formatPoint(measure, last)}</Text>
          {points.length > 1 ? <Change by={change} /> : null}
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} color={palette.fg.faint} />
      </Pressable>
      {open ? <ExerciseChart series={series} name={exercise.name} color={toneHex[tone]} now={now} /> : null}
    </View>
  );
}

/** Up, down or the same since the first day shown. */
function Change({ by }: { by: number }) {
  return (
    <View className="flex-row items-center gap-0.5">
      {by ? <Icon name={by > 0 ? 'arrow-up' : 'arrow-down'} size={11} color={by > 0 ? toneHex.mob : palette.fg.faint} /> : null}
      <Text className="text-xs text-fg-muted">{by ? Math.abs(by) : 'same'}</Text>
    </View>
  );
}

function ExerciseChart({ series, name, color, now }: { series: ExerciseSeries; name: string; color: string; now: number }) {
  const { points } = series;
  const [total, setTotal] = useState(false);
  const measure = total ? totalMeasure(series.measure) : series.measure;
  const [bestLabel, totalLabel] = series.measure === 'weight' ? ['Weight', 'Reps'] : ['Best set', 'Whole day'];
  const twoSides = !total && sidesDiffer(points);
  const lines = useMemo<ChartLine[]>(() => {
    const line = (key: string, hex: string, value: (p: DayPoint) => number | undefined): ChartLine => ({
      key,
      color: hex,
      points: points.flatMap((p) => {
        const y = value(p);
        return y === undefined ? [] : [{ x: p.day, y }];
      }),
    });
    if (total) return [line('total', color, (p) => p.total)];
    if (twoSides) return [line('left', seriesHex.left, (p) => p.left), line('right', seriesHex.right, (p) => p.right)];
    return [line('best', color, (p) => p.best)];
  }, [points, total, twoSides, color]);
  const ticks = ticksFor(Math.max(...lines.flatMap((l) => l.points.map((p) => p.y))), measure === 'hold' ? SECOND_STEPS : COUNT_STEPS);
  const byDay = new Map(points.map((p) => [p.day, p]));
  const first = points[0] as DayPoint;
  const last = points[points.length - 1] as DayPoint;
  return (
    <View className="gap-3 border-t border-ink-700 p-3.5">
      <View className="flex-row items-center gap-2">
        <Chip label={bestLabel as string} tone="focus" selected={!total} onPress={() => setTotal(false)} />
        <Chip label={totalLabel as string} tone="focus" selected={total} onPress={() => setTotal(true)} />
        <View className="flex-1" />
        {twoSides ? <Legend items={[{ label: 'Right', color: seriesHex.right }, { label: 'Left', color: seriesHex.left }]} /> : null}
      </View>
      <TimeChart
        lines={lines}
        ticks={ticks}
        formatTick={tickFormat(measure, ticks[ticks.length - 1] as number)}
        formatX={(x) => formatDay(x, now)}
        area={!twoSides}
        readout={(x) => {
          const p = byDay.get(x) ?? last;
          const sides = twoSides && p.right !== undefined && p.left !== undefined;
          return {
            value: total ? formatValue(measure, p.total) : sides ? `R ${p.right} · L ${p.left}${{ hold: ' s', reps: ' reps', weight: ' kg' }[measure]}` : formatPoint(measure, p),
            detail: `${formatDay(p.day, now)} · ${p.sets} set${p.sets === 1 ? '' : 's'}`,
          };
        }}
        accessibilityLabel={`${name}, ${((total ? totalLabel : bestLabel) as string).toLowerCase()}: ${points.length} training days, from ${formatValue(measure, total ? first.total : first.best)} to ${formatValue(measure, total ? last.total : last.best)}`}
      />
      {points.length === 1 ? <Text className="text-xs text-fg-faint">One training day so far — the line starts with the next one.</Text> : null}
    </View>
  );
}
