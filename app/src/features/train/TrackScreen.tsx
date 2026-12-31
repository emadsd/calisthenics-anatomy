/**
 * One Train track: the level test (demo, how-to, three answers), the three levels with their
 * exercises, and Start. Starting a level other than your current one makes it your level.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AssessmentCard } from '@/components/exercise/AssessmentCard';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Badge, Card, Chip, EmptyState, Icon, IconButton, SectionLabel, SegmentedControl } from '@/components/ui/primitives';
import { anatomy, train, type TrackItem } from '@/data';
import type { TrackId, TrackLevelNo, TrainingTrack } from '@/domain/schema';
import { levelContext } from '@/features/exercise/context';
import { blocksOf, buildSession, formatMinutes, lo, orderItems, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/format';
import { doneFeedback, tapFeedback } from '@/lib/haptics';
import { openSkill, openStructure, startSession } from '@/lib/navigation';
import { useTrackProgress, useUserStore, type TrackProgress } from '@/store/useUserStore';
import { palette, toneClass, toneHex } from '@/theme/semantic';
import { KIND_TONE, LevelDots, kindLabel, retestLabel } from './trainUi';

const LEVELS: readonly TrackLevelNo[] = [1, 2, 3];

export default function TrackScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const track = anatomy.track(String(params.id ?? '') as TrackId);
  const progress = useTrackProgress(track?.id ?? '');

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: 16, gap: 16 }}>
        <BackBar label={track ? kindLabel(track.kind) : undefined} />
        {track ? (
          <TrackBody track={track} progress={progress} />
        ) : (
          <EmptyState icon="alert-circle-outline" title="Track not found" body="This track isn’t in this version of the app." />
        )}
      </ScrollView>
    </View>
  );
}

function TrackBody({ track, progress }: { track: TrainingTrack; progress: TrackProgress | undefined }) {
  const tone = KIND_TONE[track.kind];
  const [testing, setTesting] = useState(!progress);
  const [view, setView] = useState<TrackLevelNo>(progress?.level ?? 1);
  // A new result (test or level change) moves the level view to it.
  useEffect(() => {
    if (progress) setView(progress.level);
  }, [progress?.level, progress?.updatedAt]);

  const skills = track.skillIds.flatMap((id) => anatomy.skill(id) ?? []);
  return (
    <>
      <View className="gap-1">
        <PageTitle>{track.name}</PageTitle>
        <Text className="text-[15px] leading-6 text-fg-muted">{track.summary}</Text>
      </View>

      {testing ? (
        <LevelTest track={track} onDone={() => setTesting(false)} onCancel={progress ? () => setTesting(false) : undefined} />
      ) : (
        <ResultRow track={track} progress={progress} onRetest={() => setTesting(true)} />
      )}

      <View>
        <SectionLabel>{testing ? 'Or look at the levels' : 'Levels'}</SectionLabel>
        <SegmentedControl
          options={LEVELS.map((l) => ({ key: String(l) as `${TrackLevelNo}`, label: `Level ${l}`, ...(progress?.level === l ? { icon: 'checkmark-circle' as const } : {}) }))}
          value={String(view) as `${TrackLevelNo}`}
          onChange={(k) => setView(Number(k) as TrackLevelNo)}
        />
      </View>
      <LevelPanel track={track} level={view} current={progress?.level === view} />

      {skills.length || track.structureIds.length ? (
        <View className="gap-4">
          {skills.length ? (
            <View>
              <SectionLabel>Builds toward</SectionLabel>
              <View className="flex-row flex-wrap gap-1.5">
                {skills.map((s) => (
                  <Chip key={s.id} label={s.name} tone="focus" icon="barbell-outline" onPress={() => openSkill(s.id)} />
                ))}
              </View>
            </View>
          ) : null}
          <View>
            <SectionLabel>Works</SectionLabel>
            <View className="flex-row flex-wrap gap-1.5">
              {track.structureIds.map((id) => {
                const s = anatomy.structure(id);
                return s ? <Chip key={id} label={s.shortName ?? s.name} tone={tone} dot onPress={() => openStructure(id)} /> : null;
              })}
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

/** The self-test: demo, how-to, and one button per answer. */
function LevelTest({ track, onDone, onCancel }: { track: TrainingTrack; onDone: () => void; onCancel?: () => void }) {
  const setTrackLevel = useUserStore((s) => s.setTrackLevel);
  const assessment = anatomy.assessment(track.test.assessmentId);
  const tone = KIND_TONE[track.kind];
  return (
    <Card className={cx('gap-3', toneClass[tone].border)}>
      <View className="flex-row items-center gap-2">
        <View className={cx('h-8 w-8 items-center justify-center rounded-full', toneClass[tone].bg)}>
          <Icon name="clipboard-outline" size={16} color={toneHex[tone]} />
        </View>
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-base font-bold text-fg">
            Level test · about {track.test.minutes ?? 1} minute{(track.test.minutes ?? 1) === 1 ? '' : 's'}
          </Text>
          <Text className="text-xs text-fg-muted">{assessment?.name ?? 'Self-test'} — warm up first · again every {track.retestWeeks} weeks</Text>
        </View>
        {onCancel ? <IconButton icon="close" onPress={onCancel} accessibilityLabel="Close the level test" /> : null}
      </View>
      {assessment ? (
        <>
          <ExerciseDemo key={assessment.id} exerciseId={assessment.id} tone={tone === 'mob' ? 'mob' : 'stab'} aspect={1.25} controls="full" title={assessment.name} />
          <AssessmentCard assessment={assessment} />
        </>
      ) : null}
      <Text className="text-[15px] font-semibold leading-5 text-fg">{track.test.question}</Text>
      <View className="gap-2">
        {track.test.options.map((o) => (
          <Pressable
            key={o.level}
            onPress={() => {
              doneFeedback();
              setTrackLevel(track.id, o.level, true);
              onDone();
            }}
            accessibilityRole="button"
            accessibilityLabel={`${o.label}: level ${o.level}`}
            className="flex-row items-center gap-3 rounded-xl border border-ink-600 bg-ink-800 px-3 py-3 active:opacity-70"
          >
            <LevelDots level={o.level} tone={tone} />
            <Text className="flex-1 text-sm font-semibold text-fg">{o.label}</Text>
            <Text className={cx('text-xs font-bold', toneClass[tone].text)}>Level {o.level}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

/** Your level, when it was set, and the retest. */
function ResultRow({ track, progress, onRetest }: { track: TrainingTrack; progress: TrackProgress | undefined; onRetest: () => void }) {
  if (!progress) return null;
  const tone = KIND_TONE[track.kind];
  const level = track.levels.find((l) => l.level === progress.level);
  const retest = retestLabel(track, progress);
  const when = progress.testedAt !== undefined ? `Tested ${ago(progress.testedAt)}` : `Chosen ${ago(progress.updatedAt)}`;
  return (
    <View className={cx('flex-row items-center gap-3 rounded-2xl border p-3.5', toneClass[tone].border, toneClass[tone].bg)}>
      <LevelDots level={progress.level} tone={tone} size={10} />
      <View className="flex-1">
        <Text className="text-base font-bold text-fg">
          Your level: {progress.level}
          {level ? ` · ${level.name}` : ''}
        </Text>
        <Text className={cx('text-xs', retest?.due ? 'font-semibold text-caution' : 'text-fg-muted')}>
          {when}
          {retest ? ` · ${retest.text}` : ' · take the test to start the retest clock'}
        </Text>
      </View>
      <Pressable
        onPress={() => {
          tapFeedback();
          onRetest();
        }}
        accessibilityRole="button"
        accessibilityLabel="Take the level test again"
        className="flex-row items-center gap-1 rounded-full bg-ink-800 px-3 py-2 active:opacity-70"
      >
        <Icon name="refresh" size={14} color={palette.fg.DEFAULT} />
        <Text className="text-xs font-semibold text-fg">{progress.testedAt !== undefined ? 'Retest' : 'Test'}</Text>
      </Pressable>
    </View>
  );
}

/** Exercises done in turns, a set of each: a frame that says so. */
function InTurns({ items, children }: { items: readonly TrackItem[]; children: ReactNode }) {
  const rounds = Math.max(...items.map(({ dosage }) => (dosage.kind === 'release' ? 1 : lo(dosage.sets))));
  const circuit = items.length > 2;
  const first = items[0]?.dosage;
  const pace = first?.kind === 'hold' && first.restSec ? `${lo(first.holdSec)} s on, ${first.restSec} s off` : 'one after the other';
  return (
    <View className="gap-1.5 rounded-2xl border border-ink-700 p-1.5">
      <View className="flex-row items-center gap-1.5 px-1.5 pt-1" accessible accessibilityRole="header">
        <Icon name="repeat" size={14} color={palette.fg.muted} />
        <Text className="text-xs font-semibold text-fg-muted">
          {circuit ? 'Circuit' : 'Superset'} · {rounds} rounds · {circuit ? pace : 'a set of each in turn'}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** One level: goal, Start, its exercises, and when to move up. */
function LevelPanel({ track, level, current }: { track: TrainingTrack; level: TrackLevelNo; current: boolean }) {
  const setTrackLevel = useUserStore((s) => s.setTrackLevel);
  const plan = train.plan(track.id, level);
  if (!plan) return null;
  const tone = KIND_TONE[track.kind];
  const minutes = formatMinutes(sessionSeconds(buildSession(orderItems(plan.items))));
  return (
    <View className="gap-3">
      <View className="gap-1">
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
          <Text className="text-xl font-bold text-fg">
            Level {plan.level.level} · {plan.level.name}
          </Text>
          {current ? <Badge label="Your level" tone={tone} icon="checkmark" /> : null}
        </View>
        <Text className="text-sm leading-5 text-fg-muted">Goal: {plan.level.goal}</Text>
      </View>
      <Pressable
        onPress={() => {
          // Training a level makes it yours (by hand — the retest clock keeps the last test date).
          if (!current) setTrackLevel(track.id, level, false);
          startSession(track.id);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Start level ${level} of ${track.name}, about ${minutes}`}
        className={cx('flex-row items-center justify-center gap-2 rounded-xl py-3 active:opacity-80', toneClass[tone].solid)}
      >
        <Icon name="play" size={18} color={palette.ink['950']} />
        <Text className="text-base font-bold text-ink-950">
          Start level {level} · {minutes}
        </Text>
      </Pressable>
      <View className="gap-2">
        {blocksOf(plan.items).map((block) => {
          const rows = block.map((i) => {
            const item = plan.items[i] as TrackItem;
            return <ExerciseRow key={item.exercise.id} exercise={item.exercise} dosage={item.dosage} note={item.note} kind from={levelContext(track.id, level)} />;
          });
          return block.length > 1 ? <InTurns key={block[0]} items={block.map((i) => plan.items[i] as TrackItem)}>{rows}</InTurns> : rows;
        })}
      </View>
      <View className="flex-row gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
        <Icon name="trending-up-outline" size={16} color={toneHex[tone]} />
        <Text className="flex-1 text-sm leading-5 text-fg">{plan.level.nextStep}</Text>
      </View>
    </View>
  );
}
