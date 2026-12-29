/**
 * A program — /program/[kind]: every track of flexibility, isometric or strength, each with a one-minute
 * self-test that places you at level 1–3. "Today's session" runs every track you have a level for, at it.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DemoThumb } from '@/components/exercise/DemoPicture';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Badge, EmptyState, Icon } from '@/components/ui/primitives';
import { TRACK_KINDS, anatomy, isTrackKind, train } from '@/data';
import type { TrackKind, TrainingTrack } from '@/domain/schema';
import { buildSession, formatMinutes, orderItems, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { openTrack, startSession } from '@/lib/navigation';
import { useUserStore, type TrackProgress } from '@/store/useUserStore';
import { palette, toneClass } from '@/theme/semantic';
import { KIND_TONE, LevelDots, retestLabel, trackPicture } from './trainUi';

export default function ProgramScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const insets = useSafeAreaInsets();
  const kind = String(params.kind ?? '');
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 14 }}>
        <BackBar />
        {isTrackKind(kind) ? <Program kind={kind} /> : <EmptyState icon="alert-circle-outline" title="Program not found" body="It isn’t in this version of the app." />}
      </ScrollView>
    </View>
  );
}

function Program({ kind }: { kind: TrackKind }) {
  const levels = useUserStore((s) => s.trackLevels);
  const info = TRACK_KINDS.find((k) => k.kind === kind);
  return (
    <>
      <View className="gap-1">
        <PageTitle>{info?.label ?? kind}</PageTitle>
        <Text className="text-[15px] leading-6 text-fg-muted">{info?.blurb}</Text>
      </View>
      <Today kind={kind} levels={levels} />
      <View className="gap-2">
        {anatomy.tracks(kind).map((t) => (
          <TrackRow key={t.id} track={t} progress={levels[t.id]} />
        ))}
      </View>
      <View className="flex-row gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
        <Icon name="information-circle-outline" size={16} color={palette.fg.faint} />
        <Text className="flex-1 text-[13px] leading-5 text-fg-muted">
          {kind === 'flexibility'
            ? 'Stretch to a strong, even 6/10 — never sharp, burning or tingling pain. 2–4 times a week, warm.'
            : 'Muscle burn is fine; joint pain is not. End each set while your form still holds, and rest a day between hard sessions.'}
        </Text>
      </View>
    </>
  );
}

/** Every track of this kind you have a level for, as one session. */
function Today({ kind, levels }: { kind: TrackKind; levels: Readonly<Record<string, TrackProgress>> }) {
  const { plans, items, more } = useMemo(() => train.kindPlan(kind, levels), [kind, levels]);
  if (!plans.length) return <Text className="text-sm leading-5 text-fg">Pick a track and take its 1-minute level test. Your tracks then come together in one session here.</Text>;
  const minutes = formatMinutes(sessionSeconds(buildSession(orderItems(items.map(({ exercise, dosage }) => ({ exercise, dosage }))))));
  const label = TRACK_KINDS.find((k) => k.kind === kind)?.label.toLowerCase() ?? kind;
  const tracks = `${plans.length} track${plans.length === 1 ? '' : 's'}`;
  return (
    <View className="gap-1.5">
      <Pressable
        onPress={() => startSession(`tk_${kind}`)}
        accessibilityRole="button"
        accessibilityLabel={`Start today's ${label} session: ${tracks}, ${items.length} exercises, about ${minutes}`}
        className={cx('flex-row items-center justify-center gap-2 rounded-xl py-3.5 active:opacity-80', toneClass[KIND_TONE[kind]].solid)}
      >
        <Icon name="play" size={18} color={palette.ink['950']} />
        <Text className="text-base font-bold text-ink-950">Today’s {label} · {minutes}</Text>
      </Pressable>
      <Text className="text-center text-xs text-fg-faint">
        {tracks} at your level · {items.length} exercises
        {more > 0 ? ` · ${more} more inside the tracks` : ''}
      </Text>
    </View>
  );
}

function TrackRow({ track, progress }: { track: TrainingTrack; progress: TrackProgress | undefined }) {
  const tone = KIND_TONE[track.kind];
  const level = progress ? track.levels.find((l) => l.level === progress.level) : undefined;
  const retest = retestLabel(track, progress);
  return (
    <Pressable
      onPress={() => openTrack(track.id)}
      accessibilityRole="button"
      accessibilityLabel={`${track.name}. ${level ? `Your level: ${level.level}, ${level.name}` : 'Not tested yet'}${retest?.due ? '. Retest due' : ''}`}
      className="flex-row items-center gap-3 rounded-2xl border border-ink-700 bg-ink-900 p-2.5 active:opacity-75"
    >
      <DemoThumb id={trackPicture(track, progress?.level)} />
      <View className="flex-1 gap-1">
        <Text numberOfLines={2} className="text-base font-bold leading-5 text-fg">
          {track.name}
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          <LevelDots level={progress?.level} tone={tone} />
          <Text className={cx('text-[13px]', level ? cx('font-semibold', toneClass[tone].text) : 'text-fg-muted')}>
            {level ? `Level ${level.level} · ${level.name}` : '1-minute test'}
          </Text>
          {retest?.due ? <Badge label="Retest due" tone="caution" icon="refresh" /> : null}
        </View>
      </View>
      <Icon name="chevron-forward" size={18} color={palette.fg.faint} />
    </Pressable>
  );
}
