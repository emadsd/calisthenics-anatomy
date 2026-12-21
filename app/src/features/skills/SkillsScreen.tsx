/**
 * Calisthenics Lab — per skill: mobility demands, key stabilisers, common blockers, common
 * complaints (→ likely trigger points) and a three-block prehab routine:
 * Pre-workout release → Active mobility (end-range strength) → Joint stability.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { SafetyCard } from '@/components/safety/SafetyCard';
import { Badge, Card, Chip, Disclosure, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { CalisthenicsSkill, RedFlag, RoutineEntry, SkillId } from '@/domain/schema';
import { isSkillId } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { openStructure, startSession } from '@/lib/navigation';
import { TrackLinks } from '@/features/train/trainUi';
import { useUserStore } from '@/store/useUserStore';
import { palette, toneClass, type Tone } from '@/theme/semantic';

const LEVEL_TONE: Record<CalisthenicsSkill['level'], Tone> = {
  beginner: 'mob',
  intermediate: 'stab',
  advanced: 'caution',
  elite: 'pain',
};

export default function SkillsScreen() {
  const params = useLocalSearchParams<{ skill?: string }>();
  const insets = useSafeAreaInsets();
  const skills = anatomy.skills();
  const [openId, setOpenId] = useState<SkillId | null>(skills[0]?.id ?? null);

  useEffect(() => {
    if (isSkillId(params.skill)) setOpenId(params.skill);
  }, [params.skill]);

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 }}>
        <View className="gap-1">
          <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-fg">
            Calisthenics Lab
          </Text>
          <Text className="text-sm text-fg-faint">Skill-specific prehab: what it demands, what blocks it, what to train.</Text>
        </View>
        {skills.map((skill) => (
          <SkillCard
            key={skill.id}
            skill={skill}
            open={openId === skill.id}
            onToggle={() => setOpenId((cur) => (cur === skill.id ? null : skill.id))}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function SkillCard({ skill, open, onToggle }: { skill: CalisthenicsSkill; open: boolean; onToggle: () => void }) {
  const redFlags = skill.redFlagIds.map((id) => anatomy.redFlag(id)).filter((f): f is RedFlag => f !== undefined);
  const tracks = anatomy.tracks().filter((t) => t.skillIds.includes(skill.id));
  return (
    <Card className={cx('gap-3', open ? 'border-stab/40' : null)}>
      <Pressable
        onPress={() => {
          tapFeedback();
          onToggle();
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="gap-2 active:opacity-80"
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-2xl font-bold text-fg">{skill.name}</Text>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={palette.fg.faint} />
        </View>
        <View className="flex-row gap-1.5">
          <Badge label={skill.family} tone="focus" />
          <Badge label={skill.level} tone={LEVEL_TONE[skill.level]} />
        </View>
        <Text className="text-sm leading-5 text-fg-muted">{skill.summary}</Text>
      </Pressable>

      {open ? (
        <View className="gap-1 border-t border-ink-700 pt-2">
          <Disclosure title="Key stabilisers" subtitle="What has to hold the position" icon="shield-checkmark-outline" tone="stab" defaultOpen>
            <View className="gap-2">
              {skill.keyStabilizers.map((k) => {
                const s = anatomy.structure(k.structureId);
                return s ? (
                  <Pressable key={k.structureId} onPress={() => openStructure(s.id)} className="flex-row gap-2.5 active:opacity-70">
                    <View
                      accessible
                      accessibilityLabel={`Priority ${k.priority}`}
                      className="mt-1.5 w-8 flex-row gap-1"
                    >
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
                  <View key={d.structureId} className="gap-1">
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
                  <Pressable key={r.structureId} onPress={() => openStructure(s.id, r.triggerPointIds[0])} className="gap-0.5 active:opacity-70">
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
                      return t && s ? (
                        <Chip key={id} label={`${s.shortName ?? s.name} ${t.code}`} tone="pain" dot onPress={() => openStructure(s.id, t.id)} />
                      ) : null;
                    })}
                  </View>
                </View>
              ))}
            </View>
          </Disclosure>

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

          {tracks.length ? (
            <Disclosure title="Train for it" subtitle="Graded tracks — a 1-minute test picks your level" icon="trending-up-outline" tone="stab">
              <TrackLinks tracks={tracks} />
            </Disclosure>
          ) : null}

          <RoutineBlocks skill={skill} />
          <View className="mt-2">
            <SafetyCard flags={redFlags} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const BLOCKS = [
  { key: 'release', title: '1 · Pre-workout release', tone: 'pain' },
  { key: 'activeMobility', title: '2 · Active mobility', tone: 'mob' },
  { key: 'stability', title: '3 · Joint stability', tone: 'stab' },
] as const satisfies readonly { key: keyof CalisthenicsSkill['routine']; title: string; tone: Tone }[];

function RoutineBlocks({ skill }: { skill: CalisthenicsSkill }) {
  const addToRoutine = useUserStore((s) => s.addToRoutine);
  const all: RoutineEntry[] = [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability];
  const added = useUserStore((s) =>
    all.every((e) => s.routines.some((r) => r.items.some((i) => i.exerciseId === e.exerciseId))),
  );
  const minutes = formatMinutes(
    sessionSeconds(
      buildSession(all.flatMap((e) => {
        const ex = anatomy.exercise(e.exerciseId);
        return ex ? [{ exercise: ex, dosage: e.dosage ?? ex.dosage }] : [];
      })),
    ),
  );

  return (
    <View className="mt-2 gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-bold text-fg">Prehab routine</Text>
        <Pressable
          onPress={() => {
            tapFeedback();
            for (const e of all) addToRoutine(e.exerciseId, { dosage: e.dosage, source: { skillId: skill.id } });
          }}
          disabled={added}
          accessibilityRole="button"
          accessibilityLabel={`Add the whole ${skill.name} routine to My Routines`}
          className="flex-row items-center gap-1.5 rounded-full bg-stab/15 px-3 py-2 active:opacity-70"
        >
          <Icon name={added ? 'checkmark-done' : 'add'} size={15} color={palette.stab.DEFAULT} />
          <Text className="text-xs font-semibold text-stab">{added ? 'Added' : 'Add all'}</Text>
        </Pressable>
      </View>
      <Pressable
        onPress={() => startSession(skill.id)}
        accessibilityRole="button"
        accessibilityLabel={`Start the ${skill.name} prehab routine, about ${minutes}`}
        className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
      >
        <Icon name="play" size={18} color={palette.ink['950']} />
        <Text className="text-base font-bold text-ink-950">Start routine · {minutes}</Text>
      </Pressable>
      {BLOCKS.map((b) => (
        <View key={b.key} className="gap-2">
          <Text className={cx('text-xs font-bold uppercase tracking-[1px]', toneClass[b.tone].text)}>{b.title}</Text>
          {skill.routine[b.key].map((entry) => {
            const ex = anatomy.exercise(entry.exerciseId);
            return ex ? (
              <ExerciseCard key={entry.exerciseId} exercise={ex} dosage={entry.dosage} note={entry.note} source={{ skillId: skill.id }} />
            ) : null;
          })}
        </View>
      ))}
    </View>
  );
}
