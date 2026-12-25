/** Every finished session, newest first, by month. A tap shows what was done, set by set. */
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { TimeChart } from '@/components/charts/TimeChart';
import { BPM_STEPS, ticksAround } from '@/components/charts/scale';
import { EmptyState, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import { formatClock } from '@/features/session/buildSession';
import { sourceTitle } from '@/features/session/sourceTitle';
import type { HeartSummary } from '@/features/watch/heart';
import { tapFeedback } from '@/lib/haptics';
import { useUserStore, type SessionLog } from '@/store/useUserStore';
import { palette, seriesHex } from '@/theme/semantic';
import { byMonth, formatMoment, formatTime, heartCurve, sessionResults, setsDone } from '../progress';

const PAGE = 20;

export function HistoryTab({ sessions, earlier, now }: { sessions: readonly SessionLog[]; earlier: boolean; now: number }) {
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const months = useMemo(() => byMonth(sessions.slice(0, shown)), [sessions, shown]);
  if (!sessions.length)
    return (
      <EmptyState
        icon="calendar-outline"
        title={earlier ? 'No sessions in this period' : 'No sessions yet'}
        body={earlier ? 'Choose a longer period above to see earlier training.' : 'Every guided session you finish is listed here, with each set you did.'}
      />
    );
  return (
    <View className="gap-5">
      {months.map((m) => (
        <View key={m.label} className="gap-2">
          <Text accessibilityRole="header" className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">
            {m.label}
          </Text>
          {m.sessions.map((s) => (
            <SessionRow
              key={s.completedAt}
              session={s}
              now={now}
              open={open === s.completedAt}
              onToggle={() => {
                tapFeedback();
                setOpen(open === s.completedAt ? null : s.completedAt);
              }}
            />
          ))}
        </View>
      ))}
      {sessions.length > shown ? (
        <Pressable onPress={() => setShown((n) => n + PAGE)} accessibilityRole="button" className="items-center rounded-xl border border-ink-700 py-3 active:opacity-70">
          <Text className="text-sm font-semibold text-fg-muted">Show older sessions ({sessions.length - shown})</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SessionRow({ session, now, open, onToggle }: { session: SessionLog; now: number; open: boolean; onToggle: () => void }) {
  const routines = useUserStore((s) => s.routines);
  const title = session.title ?? sourceTitle(session.sourceId, routines);
  const done = setsDone(session);
  const { painBefore: before, painAfter: after, rpe } = session;
  const facts = [
    formatTime(session.seconds),
    session.sets ? `${session.of && session.of > done ? `${done} of ${session.of}` : done} set${(session.of ?? done) === 1 ? '' : 's'}` : null,
    before !== undefined || after !== undefined ? `pain ${before ?? '–'} → ${after ?? '–'}` : null,
    rpe !== undefined ? `effort ${rpe}/10` : null,
    session.heart ? `${session.heart.avg}\u00a0bpm` : null,
  ].filter((x): x is string => !!x);
  return (
    <View className="rounded-2xl border border-ink-700 bg-ink-900">
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}, ${formatMoment(session.completedAt, now)}, ${facts.join(', ')}`}
        className="flex-row items-center gap-3 p-3.5 active:opacity-80"
      >
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={open ? 2 : 1} className="text-[15px] font-semibold text-fg">
            {title}
          </Text>
          <Text className="text-xs text-fg-faint">{formatMoment(session.completedAt, now)}</Text>
          <Text className="text-xs text-fg-muted">{facts.join(' · ')}</Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} color={palette.fg.faint} />
      </Pressable>
      {open ? <SessionDetail session={session} title={title} /> : null}
    </View>
  );
}

function SessionDetail({ session, title }: { session: SessionLog; title: string }) {
  const deleteSession = useUserStore((s) => s.deleteSession);
  const results = useMemo(() => sessionResults(session), [session]);
  const confirmDelete = () =>
    Alert.alert('Delete this session?', `“${title}” leaves your history and every graph.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteSession(session.completedAt) },
    ]);
  return (
    <View className="gap-3 border-t border-ink-700 p-3.5">
      {session.heart ? <HeartCurve heart={session.heart} seconds={session.seconds} /> : null}
      {results.length ? (
        results.map((r) => (
          <View key={r.exerciseId} className="gap-0.5">
            <Text className="text-sm font-semibold text-fg">{anatomy.exercise(r.exerciseId)?.name ?? 'Exercise no longer in the app'}</Text>
            {r.lines.map((l) => (
              <Text key={l.side ?? 'both'} className="text-xs leading-4 text-fg-muted">
                {l.side ? `${l.side === 'right' ? 'Right' : 'Left'}: ` : ''}
                {l.text}
              </Text>
            ))}
            {r.skipped && r.lines.some((l) => l.text !== 'skipped') ? <Text className="text-xs text-fg-faint">{r.skipped} skipped</Text> : null}
            {r.rir.length ? <Text className="text-xs text-fg-faint">Reps in reserve: {r.rir.join(', ')}</Text> : null}
          </View>
        ))
      ) : (
        <Text className="text-xs text-fg-faint">Finished before the app kept each set.</Text>
      )}
      <Pressable onPress={confirmDelete} hitSlop={10} accessibilityRole="button" className="flex-row items-center gap-1.5 self-start py-1 active:opacity-70">
        <Icon name="trash-outline" size={14} color={palette.fg.faint} />
        <Text className="text-xs font-semibold text-fg-faint">Delete from history</Text>
      </Pressable>
    </View>
  );
}

/** The heart rate through one session. */
function HeartCurve({ heart, seconds }: { heart: HeartSummary; seconds: number }) {
  const points = useMemo(() => heartCurve(heart), [heart]);
  const values = points.map((p) => p.y);
  if (!points.length) return null;
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-fg-muted">
        Heart rate: average {heart.avg}, highest {heart.max} bpm
      </Text>
      <TimeChart
        lines={[{ key: 'bpm', color: seriesHex.average, points }]}
        ticks={ticksAround(Math.min(...values), Math.max(...values), BPM_STEPS)}
        formatX={(x) => `${Math.round(x / 60_000)} min`}
        readout={(x) => ({ value: `${points.find((p) => p.x === x)?.y ?? heart.avg} bpm`, detail: `${formatClock(x / 1000)} into the session` })}
        xDomain={[0, Math.max(seconds * 1000, points[points.length - 1]?.x ?? 0)]}
        dots={false}
        area
        height={100}
        accessibilityLabel="Heart rate through the session"
      />
    </View>
  );
}
