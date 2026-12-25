/**
 * Train — graded tracks for flexibility, isometric holds and strength. Each track has a one-minute
 * self-test that places you at level 1–3; the level decides the exercises. "Today's session" runs every
 * track of the selected kind that you have a level for, at that level.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Icon, IconButton, SegmentedControl, type SegmentOption } from '@/components/ui/primitives';
import { TRACK_KINDS, anatomy, isTrackKind, train } from '@/data';
import type { TrackKind, TrainingTrack } from '@/domain/schema';
import { ProgressButton } from '@/features/progress/ProgressButton';
import { SavedSessions } from '@/features/session/SavedSessions';
import { buildSession, formatMinutes, orderItems, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { openTrack, openWatch, startSession } from '@/lib/navigation';
import { useUserStore, type TrackProgress } from '@/store/useUserStore';
import { palette, toneClass, toneHex } from '@/theme/semantic';
import { KIND_ICON, KIND_TONE, LevelDots, retestLabel } from './trainUi';

const KIND_OPTIONS: readonly SegmentOption<TrackKind>[] = TRACK_KINDS.map((k) => ({ key: k.kind, label: k.label, icon: KIND_ICON[k.kind] }));

export default function TrainScreen() {
  const params = useLocalSearchParams<{ kind?: string; at?: string }>();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<TrackKind>('flexibility');
  useEffect(() => {
    if (params.kind && isTrackKind(params.kind)) setKind(params.kind);
  }, [params.kind, params.at]);

  const tracks = anatomy.tracks(kind);
  const levels = useUserStore((s) => s.trackLevels);
  const blurb = TRACK_KINDS.find((k) => k.kind === kind)?.blurb ?? '';

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 14 }}>
        <View className="gap-1">
          <View className="flex-row items-center gap-2.5">
            <Text accessibilityRole="header" className="flex-1 text-3xl font-bold tracking-tight text-fg">
              Train
            </Text>
            <IconButton icon="watch-outline" onPress={openWatch} accessibilityLabel="Watch and heart rate" />
            <ProgressButton />
          </View>
          <Text className="text-sm text-fg-faint">Test once, train your level, retest every few weeks.</Text>
        </View>

        <SavedSessions />

        <SegmentedControl options={KIND_OPTIONS} value={kind} onChange={setKind} />
        <Text className="-mt-1 text-sm leading-5 text-fg-muted">{blurb}</Text>

        <TodayCard kind={kind} levels={levels} />

        {tracks.map((t) => (
          <TrackCard key={t.id} track={t} progress={levels[t.id]} />
        ))}

        <View className="flex-row gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
          <Icon name="information-circle-outline" size={16} color={palette.fg.faint} />
          <Text className="flex-1 text-xs leading-4 text-fg-muted">
            {kind === 'flexibility'
              ? 'Stretch to a strong, even 6/10 — never sharp, burning or tingling pain. 2–4 times a week, warm.'
              : 'Muscle burn is fine; joint pain is not. End each set while your form still holds, and rest a day between hard sessions.'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/** Every track of this kind you have a level for, as one session. */
function TodayCard({ kind, levels }: { kind: TrackKind; levels: Readonly<Record<string, TrackProgress>> }) {
  const { plans, items, more } = useMemo(() => train.kindPlan(kind, levels), [kind, levels]);
  const tone = KIND_TONE[kind];
  if (!plans.length) {
    return (
      <View className={cx('flex-row items-center gap-3 rounded-2xl border p-3.5', toneClass[tone].border, toneClass[tone].bg)}>
        <Icon name="clipboard-outline" size={20} color={toneHex[tone]} />
        <Text className="flex-1 text-sm leading-5 text-fg">
          Pick a track and take its 1-minute level test. Your tracks then come together in one session here.
        </Text>
      </View>
    );
  }
  const minutes = formatMinutes(sessionSeconds(buildSession(orderItems(items.map(({ exercise, dosage }) => ({ exercise, dosage }))))));
  const label = TRACK_KINDS.find((k) => k.kind === kind)?.label.toLowerCase() ?? kind;
  return (
    <View className="gap-2">
      <Pressable
        onPress={() => startSession(`tk_${kind}`)}
        accessibilityRole="button"
        accessibilityLabel={`Start today's ${label} session: ${plans.length} track${plans.length === 1 ? '' : 's'}, ${items.length} exercises, about ${minutes}`}
        className={cx('flex-row items-center justify-center gap-2 rounded-xl py-3.5 active:opacity-80', toneClass[tone].solid)}
      >
        <Icon name="play" size={18} color={palette.ink['950']} />
        <Text className="text-base font-bold text-ink-950">Today’s {label} · {minutes}</Text>
      </Pressable>
      <Text className="text-center text-xs text-fg-faint">
        {plans.length} track{plans.length === 1 ? '' : 's'} at your level · {items.length} exercises
        {more > 0 ? ` · ${more} more inside the tracks` : ''}
      </Text>
    </View>
  );
}

function TrackCard({ track, progress }: { track: TrainingTrack; progress: TrackProgress | undefined }) {
  const tone = KIND_TONE[track.kind];
  const level = progress ? track.levels.find((l) => l.level === progress.level) : undefined;
  const retest = retestLabel(track, progress);
  const skills = track.skillIds.map((id) => anatomy.skill(id)?.name).filter((n): n is string => !!n);
  return (
    <Pressable
      onPress={() => openTrack(track.id)}
      accessibilityRole="button"
      accessibilityLabel={`${track.name}. ${level ? `Your level: ${level.level}, ${level.name}` : 'Not tested yet'}`}
      className="gap-2 rounded-2xl border border-ink-700 bg-ink-900 p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-lg font-bold text-fg">{track.name}</Text>
        <Icon name="chevron-forward" size={18} color={palette.fg.faint} />
      </View>
      <Text className="text-sm leading-5 text-fg-muted">{track.summary}</Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <LevelDots level={progress?.level} tone={tone} />
        <Text className={cx('text-xs font-semibold', level ? toneClass[tone].text : 'text-fg-faint')}>
          {level ? `Level ${level.level} · ${level.name}` : 'Not tested — 1-minute test'}
        </Text>
        {retest?.due ? <Badge label="Retest due" tone="caution" icon="refresh" /> : null}
      </View>
      {skills.length ? <Text className="text-xs text-fg-faint">Builds toward: {skills.join(' · ')}</Text> : null}
    </Pressable>
  );
}
