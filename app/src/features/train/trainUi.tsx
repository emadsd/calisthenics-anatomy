/** Shared bits of the Train tab: kind colours, icons and pictures, the level dots and the compact track links. */
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/ui/primitives';
import { TRACK_KINDS, anatomy, isWarmUp, retestDueAt } from '@/data';
import type { ExerciseId, SkillId, TrackKind, TrackLevelNo, TrainingTrack } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { openTrack } from '@/lib/navigation';
import { useTrackProgress, type TrackProgress } from '@/store/useUserStore';
import { palette, toneClass, toneHex, type Tone } from '@/theme/semantic';

type IconName = Parameters<typeof Icon>[0]['name'];

export const KIND_TONE: Record<TrackKind, Tone> = { hybrid: 'stab', flexibility: 'mob', isometric: 'stab', strength: 'stab' };
export const KIND_ICON: Record<TrackKind, IconName> = {
  hybrid: 'flash-outline',
  flexibility: 'resize-outline',
  isometric: 'hourglass-outline',
  strength: 'barbell-outline',
};
/** The exercise that stands for each program and skill in pictures. */
export const KIND_PICTURE: Record<TrackKind, ExerciseId> = {
  hybrid: 'ex_str_db_thruster',
  flexibility: 'ex_mob_pancake_active',
  isometric: 'ex_iso_l_sit',
  strength: 'ex_str_pullup',
};
export const SKILL_PICTURE: Partial<Record<SkillId, ExerciseId>> = {
  sk_handstand: 'ex_iso_wall_handstand',
  sk_planche: 'ex_stab_planche_lean',
  sk_front_lever: 'ex_iso_tuck_front_lever',
  sk_muscle_up: 'ex_pow_muscle_up',
  sk_pancake: 'ex_mob_pancake_active',
};
/** A track's own: the main exercise of the trainee's level (the first one that isn't a release or a warm-up). */
export function trackPicture(track: TrainingTrack, level: TrackLevelNo = 2): string {
  const entries = (track.levels.find((l) => l.level === level) ?? track.levels[0])?.exercises ?? [];
  const main = entries.find((e) => !isWarmUp(e.block) && anatomy.exercise(e.exerciseId)?.category !== 'release') ?? entries[0];
  return main?.exerciseId ?? '';
}
export const kindLabel = (kind: TrackKind): string => TRACK_KINDS.find((k) => k.kind === kind)?.label ?? kind;

/** How often a program of training days is meant to be done. */
export const DAYS_A_WEEK = '3 to 5';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** "Retest due" / "Retest in 3 weeks" for a tested track; undefined when never tested. */
export function retestLabel(track: TrainingTrack, progress: TrackProgress | undefined, now = Date.now()): { text: string; due: boolean } | undefined {
  const at = retestDueAt(track, progress?.testedAt);
  if (at === undefined) return undefined;
  if (now >= at) return { text: 'Retest due', due: true };
  const weeks = Math.ceil((at - now) / WEEK_MS);
  return { text: `Retest in ${weeks} week${weeks === 1 ? '' : 's'}`, due: false };
}

/** Three dots, the first `level` lit (none lit = not tested). */
export function LevelDots({ level, tone, size = 8 }: { level: TrackLevelNo | undefined; tone: Tone; size?: number }) {
  return (
    <View accessible accessibilityLabel={level ? `Level ${level} of 3` : 'Not tested'} className="flex-row gap-1">
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          className={level && i <= level ? toneClass[tone].solid : 'bg-ink-600'}
        />
      ))}
    </View>
  );
}

/** Compact rows that open Train tracks (used on skill and muscle pages). */
export function TrackLinks({ tracks }: { tracks: readonly TrainingTrack[] }) {
  return (
    <View className="gap-1.5">
      {tracks.map((t) => (
        <TrackLink key={t.id} track={t} />
      ))}
    </View>
  );
}

function TrackLink({ track }: { track: TrainingTrack }) {
  const progress = useTrackProgress(track.id);
  const tone = KIND_TONE[track.kind];
  const level = progress ? track.levels.find((l) => l.level === progress.level) : undefined;
  return (
    <Pressable
      onPress={() => openTrack(track.id)}
      accessibilityRole="button"
      accessibilityLabel={`${track.name}, ${kindLabel(track.kind)} track, ${level ? `level ${level.level}` : 'not tested'}`}
      className="flex-row items-center gap-2.5 rounded-xl border border-ink-700 bg-ink-900 px-3 py-2.5 active:opacity-70"
    >
      <View className={cx('h-7 w-7 items-center justify-center rounded-full', toneClass[tone].bg)}>
        <Icon name={KIND_ICON[track.kind]} size={14} color={toneHex[tone]} />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-semibold text-fg">{track.name}</Text>
        <Text className="text-xs text-fg-faint">
          {kindLabel(track.kind)} · {level ? `Level ${level.level} · ${level.name}` : 'Take the level test'}
        </Text>
      </View>
      <LevelDots level={progress?.level} tone={tone} size={6} />
      <Icon name="chevron-forward" size={14} color={palette.fg.faint} />
    </Pressable>
  );
}
