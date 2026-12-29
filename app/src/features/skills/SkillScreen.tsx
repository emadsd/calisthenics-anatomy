/**
 * One skill — /skill/[id]: its prehab routine to start (release → active mobility → strength), the tracks that
 * build toward it, and what it takes: readiness, stabilisers, mobility, what blocks it and what tends to hurt.
 */
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DemoCard } from '@/components/exercise/DemoPicture';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { SafetyCard } from '@/components/safety/SafetyCard';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Badge, Card, Chip, Disclosure, EmptyState, Icon, SectionLabel } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { CalisthenicsSkill, RedFlag, RoutineEntry, SkillId } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { SKILL_PICTURE, TrackLinks } from '@/features/train/trainUi';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { openStructure, startSession } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { palette, toneClass, type Tone } from '@/theme/semantic';

const LEVEL_TONE: Record<CalisthenicsSkill['level'], Tone> = { beginner: 'mob', intermediate: 'stab', advanced: 'caution', elite: 'pain' };

const BLOCKS = [
  { key: 'release', title: 'Release', tone: 'pain' },
  { key: 'activeMobility', title: 'Mobility', tone: 'mob' },
  { key: 'stability', title: 'Strength', tone: 'stab' },
] as const satisfies readonly { key: keyof CalisthenicsSkill['routine']; title: string; tone: Tone }[];

export default function SkillScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const skill = anatomy.skill(String(params.id ?? '') as SkillId);
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: 16, gap: 18 }}>
        <BackBar label="Skill" />
        {skill ? <Skill skill={skill} /> : <EmptyState icon="alert-circle-outline" title="Skill not found" body="It isn’t in this version of the app." />}
      </ScrollView>
    </View>
  );
}

function Skill({ skill }: { skill: CalisthenicsSkill }) {
  const tracks = anatomy.tracks().filter((t) => t.skillIds.includes(skill.id));
  const redFlags = skill.redFlagIds.map((id) => anatomy.redFlag(id)).filter((f): f is RedFlag => f !== undefined);
  const picture = SKILL_PICTURE[skill.id];
  return (
    <>
      {picture ? (
        <View className="overflow-hidden rounded-2xl">
          <DemoCard id={picture} />
        </View>
      ) : null}
      <View className="gap-2">
        <PageTitle>{skill.name}</PageTitle>
        <View className="flex-row gap-1.5">
          <Badge label={skill.family} tone="focus" />
          <Badge label={skill.level} tone={LEVEL_TONE[skill.level]} />
        </View>
        <Text className="text-[15px] leading-6 text-fg-muted">{skill.summary}</Text>
      </View>

      <Prehab skill={skill} />

      {tracks.length ? (
        <View>
          <SectionLabel>Train for it</SectionLabel>
          <TrackLinks tracks={tracks} />
        </View>
      ) : null}

      <WhatItTakes skill={skill} />
      <SafetyCard flags={redFlags} />
    </>
  );
}

function Prehab({ skill }: { skill: CalisthenicsSkill }) {
  const addToRoutine = useUserStore((s) => s.addToRoutine);
  const all: RoutineEntry[] = [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability];
  const added = useUserStore((s) => all.every((e) => s.routines.some((r) => r.items.some((i) => i.exerciseId === e.exerciseId))));
  const items = all.flatMap((e) => {
    const exercise = anatomy.exercise(e.exerciseId);
    return exercise ? [{ exercise, dosage: e.dosage ?? exercise.dosage }] : [];
  });
  const minutes = formatMinutes(sessionSeconds(buildSession(items)));
  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => startSession(skill.id)}
          accessibilityRole="button"
          accessibilityLabel={`Start the ${skill.name} prehab routine, about ${minutes}`}
          className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
        >
          <Icon name="play" size={18} color={palette.ink['950']} />
          <Text className="text-base font-bold text-ink-950">Start prehab · {minutes}</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            tapFeedback();
            for (const e of all) addToRoutine(e.exerciseId, { dosage: e.dosage, source: { skillId: skill.id } });
          }}
          disabled={added}
          accessibilityRole="button"
          accessibilityLabel={added ? `The ${skill.name} exercises are in your routine` : `Add all the ${skill.name} exercises to your routine`}
          className={cx('flex-row items-center justify-center gap-1.5 rounded-xl border px-4', added ? 'border-mob/40 bg-mob/10' : 'border-ink-600 bg-ink-800 active:opacity-70')}
        >
          <Icon name={added ? 'checkmark-done' : 'add'} size={17} color={added ? palette.mob.DEFAULT : palette.fg.DEFAULT} />
          <Text className={cx('text-sm font-semibold', added ? 'text-mob' : 'text-fg')}>{added ? 'Added' : 'Add all'}</Text>
        </Pressable>
      </View>
      {BLOCKS.map((b) => {
        const entries = skill.routine[b.key];
        // The same note on every exercise of a block is said once, for the block.
        const shared = entries.length > 1 && entries.every((e) => e.note === entries[0]?.note) ? entries[0]?.note : undefined;
        return (
          <View key={b.key} className="gap-2">
            <View className="gap-0.5">
              <Text accessibilityRole="header" className={cx('text-xs font-bold uppercase tracking-[1px]', toneClass[b.tone].text)}>
                {b.title}
              </Text>
              {shared ? <Text className="text-[13px] leading-5 text-fg-muted">{shared}</Text> : null}
            </View>
            {entries.map((entry) => {
              const exercise = anatomy.exercise(entry.exerciseId);
              return exercise ? <ExerciseRow key={entry.exerciseId} exercise={exercise} dosage={entry.dosage} note={shared ? undefined : entry.note} from={skill.id} /> : null;
            })}
          </View>
        );
      })}
    </View>
  );
}

function WhatItTakes({ skill }: { skill: CalisthenicsSkill }) {
  return (
    <View>
      <SectionLabel>What it takes</SectionLabel>
      <Card className="py-2">
        <Disclosure title="Readiness checks" icon="flag-outline" tone="focus">
          <View className="gap-1.5">
            {skill.readiness.map((r) => (
              <View key={r.label} className="flex-row justify-between gap-3">
                <Text className="flex-1 text-sm text-fg">{r.label}</Text>
                <Text className="flex-1 text-right text-sm text-fg-muted">{r.target}</Text>
              </View>
            ))}
          </View>
        </Disclosure>

        <Disclosure title="Key stabilisers" subtitle="What has to hold the position" icon="shield-checkmark-outline" tone="stab">
          <View className="gap-2">
            {skill.keyStabilizers.map((k) => {
              const s = anatomy.structure(k.structureId);
              return s ? (
                <Pressable key={k.structureId} onPress={() => openStructure(s.id)} accessibilityRole="button" className="flex-row gap-2.5 active:opacity-70">
                  <View accessible accessibilityLabel={`Priority ${k.priority}`} className="mt-1.5 w-8 flex-row gap-1">
                    {[1, 2, 3].map((i) => (
                      <View key={i} className={cx('h-1.5 w-1.5 rounded-full', i <= 4 - k.priority ? 'bg-stab' : 'bg-ink-600')} />
                    ))}
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-fg">{s.name}</Text>
                    <Text className="text-xs leading-4 text-fg-muted">{k.role}</Text>
                  </View>
                  <Icon name="chevron-forward" size={14} color={palette.fg.faint} />
                </Pressable>
              ) : null;
            })}
          </View>
        </Disclosure>

        <Disclosure title="Mobility demands" subtitle="Range you need before loading it" icon="resize-outline" tone="mob">
          <View className="gap-2.5">
            {skill.mobilityDemands.map((d) => {
              const s = anatomy.structure(d.structureId);
              const test = d.assessmentId ? anatomy.assessment(d.assessmentId) : undefined;
              return s ? (
                <View key={d.structureId} className="items-start gap-1">
                  <Chip label={s.name} tone="mob" selected onPress={() => openStructure(s.id)} />
                  <Text className="text-sm leading-5 text-fg">{d.requirement}</Text>
                  {test ? <Text className="text-xs text-fg-faint">Test: {test.name}</Text> : null}
                </View>
              ) : null;
            })}
          </View>
        </Disclosure>

        <Disclosure title="What blocks it" subtitle="Common tight muscles & trigger points" icon="lock-closed-outline" tone="pain">
          <View className="gap-2.5">
            {skill.commonRestrictions.map((r) => {
              const s = anatomy.structure(r.structureId);
              return s ? (
                <Pressable key={r.structureId} onPress={() => openStructure(s.id, r.triggerPointIds[0])} accessibilityRole="button" className="gap-0.5 active:opacity-70">
                  <Text className="text-sm font-semibold text-fg">{s.name}</Text>
                  <Text className="text-xs leading-4 text-fg-muted">{r.effect}</Text>
                </Pressable>
              ) : null;
            })}
          </View>
        </Disclosure>

        <Disclosure title="Common complaints" subtitle="Where it hurts → likely trigger points" icon="pulse-outline" tone="pain">
          <View className="gap-3">
            {skill.commonComplaints.map((c) => (
              <View key={c.painZoneId} className="gap-1.5">
                <Text className="text-sm font-semibold text-pain-soft">{anatomy.painZone(c.painZoneId)?.name}</Text>
                <Text className="text-xs leading-4 text-fg-muted">{c.note}</Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {c.likelyTriggerPointIds.map((id) => {
                    const t = anatomy.triggerPoint(id);
                    const s = t ? anatomy.structure(t.structureId) : undefined;
                    return t && s ? <Chip key={id} label={`${s.shortName ?? s.name} ${t.code}`} tone="pain" dot onPress={() => openStructure(s.id, t.id)} /> : null;
                  })}
                </View>
              </View>
            ))}
          </View>
        </Disclosure>
      </Card>
    </View>
  );
}
