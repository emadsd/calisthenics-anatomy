/**
 * "Strengthen" — the first thing under the 3D card on every muscle page: the drills that load this
 * muscle (the first one playing its demo), a Start button that runs them set by set, or — for
 * muscles that aren't a strength target — why, and what to train instead. Below: the Train-tab tracks
 * that work this muscle, with your level on each.
 */
import { Pressable, Text, View } from 'react-native';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Card, Icon } from '@/components/ui/primitives';
import { anatomy, strengthPlan } from '@/data';
import type { Muscle } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { TrackLinks } from '@/features/train/trainUi';
import { startSession } from '@/lib/navigation';
import { palette, toneHex } from '@/theme/semantic';

export function StrengthenCard({ muscle }: { muscle: Muscle }) {
  const plan = strengthPlan(muscle.id);
  const drills = plan.drills.length ? plan.drills : plan.instead;
  const tracks = anatomy.tracks().filter((t) => t.structureIds.includes(muscle.id));
  if (!drills.length && !plan.note && !tracks.length) return null;
  const minutes = drills.length
    ? formatMinutes(sessionSeconds(buildSession(drills.map((exercise) => ({ exercise, dosage: exercise.dosage })))))
    : null;
  const name = muscle.name.toLowerCase();

  return (
    <Card className="mt-4 gap-3" accessibilityLabel={`Strengthen the ${name}`}>
      <View className="flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-stab/15">
          <Icon name="barbell-outline" size={17} color={toneHex.stab} />
        </View>
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-base font-bold text-fg">
            Strengthen
          </Text>
          <Text className="text-xs text-fg-muted">
            {plan.drills.length
              ? `${plan.drills.length === 1 ? 'The drill' : `${plan.drills.length} drills`} that load the ${name}`
              : 'Not a strength target on its own'}
          </Text>
        </View>
      </View>

      {plan.note ? <Text className="text-sm leading-5 text-fg-muted">{plan.note}</Text> : null}

      {minutes ? (
        <Pressable
          onPress={() => startSession(`st_${muscle.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Start the ${plan.drills.length ? 'strengthening' : 'suggested'} drills for the ${name}, about ${minutes}`}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
        >
          <Icon name="play" size={18} color={palette.ink['950']} />
          <Text className="text-base font-bold text-ink-950">Start · {minutes}</Text>
        </Pressable>
      ) : null}

      {!plan.drills.length && drills.length ? (
        <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-fg-faint">Train instead</Text>
      ) : null}
      {drills.map((exercise, i) => (
        <ExerciseCard key={exercise.id} exercise={exercise} previewDemo={i === 0} source={{ structureId: muscle.id }} />
      ))}

      {tracks.length ? (
        <View className="gap-2">
          <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-fg-faint">Graded tracks · Train tab</Text>
          <TrackLinks tracks={tracks} />
        </View>
      ) : null}
    </Card>
  );
}
