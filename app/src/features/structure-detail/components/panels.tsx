/** What each tab of a muscle's or joint's page shows. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AssessmentCard } from '@/components/exercise/AssessmentCard';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { SafetyCard } from '@/components/safety/SafetyCard';
import { BulletList, Card, Chip, EmptyState, FactRow, Icon, SectionLabel } from '@/components/ui/primitives';
import { GEAR_LABEL, anatomy, check, gearOf, gearPlan, strengthGear, strengthPlan, type GearId } from '@/data';
import type { SkillRole } from '@/data/repository';
import type { Exercise, KineticLinkId, Muscle, TriggerPointId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { FindCauseCard } from '@/features/check/FindCauseCard';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { TrackLinks } from '@/features/train/trainUi';
import { openSkill, startSession } from '@/lib/navigation';
import { useSavedCheck } from '@/store/useUserStore';
import { palette, toneClass, toneHex, type Tone } from '@/theme/semantic';
import type { StructureDetail } from '../useStructureDetail';
import { BalanceBoard } from './BalanceBoard';
import { KineticChainGraph } from './KineticChainGraph';
import { KineticLinkDetail } from './KineticLinkDetail';
import { TriggerPointCard } from './TriggerPointCard';

const LAYER_LABEL = { superficial: 'Superficial', intermediate: 'Intermediate', deep: 'Deep' } as const;
const ROLE_LABEL: Record<SkillRole, string> = { stabilizer: 'stabiliser', restriction: 'common blocker', demand: 'mobility demand' };

function SummaryNotice() {
  return (
    <View className="flex-row gap-2.5 rounded-xl border border-caution/30 bg-caution/5 p-3">
      <Icon name="layers-outline" size={16} color={toneHex.caution} />
      <Text className="flex-1 text-xs leading-4 text-fg-muted">
        Linked structure — anatomy, referral and kinetic links are mapped; full release protocols arrive with its own
        content pack.
      </Text>
    </View>
  );
}

// ─── Pain (muscles): the guided check, then the trigger points and their release ────────

export function TriggerPointsPanel({
  detail,
  selectedTrpId,
  onSelectTrp,
}: {
  detail: StructureDetail;
  selectedTrpId: TriggerPointId | null;
  onSelectTrp: (id: TriggerPointId | null) => void;
}) {
  const { structure, triggerPoints, chain, redFlags } = detail;
  return (
    <View className="gap-3">
      {triggerPoints.length || chain.upstream.length ? (
        <FindCauseCard subjectId={structure.id} intro="Is this your pain? A few movements and points to press, each demonstrated, find the source and what overloads it." />
      ) : null}
      <SafetyCard flags={redFlags} />
      {structure.coverage === 'summary' ? <SummaryNotice /> : null}
      {triggerPoints.length ? <SectionLabel className="mb-0 mt-2">Trigger points</SectionLabel> : null}
      {triggerPoints.length ? (
        triggerPoints.map((t) => (
          <TriggerPointCard
            key={t.id}
            trp={t}
            expanded={t.id === selectedTrpId}
            onToggle={() => onSelectTrp(t.id === selectedTrpId ? null : t.id)}
          />
        ))
      ) : (
        <EmptyState icon="body-outline" title="No trigger points mapped" body="This structure has no mapped trigger points yet." />
      )}
      <Text className="px-1 text-xs leading-4 text-fg-faint">
        Self-release mostly buys a short window of range and comfort — follow it with mobility or strength work, not instead of it.
      </Text>
    </View>
  );
}

// ─── Strengthen (muscles): the drills that load it ──────────────────────────────────────

/** The equipment at hand, as chosen last: the next muscle's page starts with it too, until the app is closed. */
let atHand: readonly GearId[] = [];

/** Its strengthening drills with Start — the suggested ones, or those for the equipment at hand; for a muscle that isn't
 *  a strength target, why, and what to train instead — then its other drills and the Train tracks that work it. */
export function StrengthenPanel({ muscle, exercises }: { muscle: Muscle; exercises: readonly Exercise[] }) {
  const [chosen, setChosen] = useState(atHand);
  const { gear, drills: mine } = useMemo(() => {
    const all = strengthGear(muscle.id).map((c) => c.gear);
    const has = chosen.filter((g) => all.includes(g));
    const some = gearPlan(muscle.id, has);
    // What was chosen on another muscle's page may have nothing for this one.
    return { gear: some.length ? has : [], drills: some };
  }, [muscle.id, chosen]);
  const choices = useMemo(() => strengthGear(muscle.id, gear), [muscle.id, gear]);
  const plan = gear.length ? { drills: mine, note: null, instead: [] } : strengthPlan(muscle.id);
  const choose = (next: readonly GearId[]) => {
    atHand = next;
    setChosen(next);
  };
  const drills = plan.drills.length ? plan.drills : plan.instead;
  const shown = new Set(drills.map((e) => e.id));
  const more = exercises.filter((e) => e.category !== 'release' && !shown.has(e.id) && (!gear.length || gearOf(e).every((g) => gear.includes(g))));
  const tracks = anatomy.tracks().filter((t) => t.structureIds.includes(muscle.id));
  const minutes = drills.length ? formatMinutes(sessionSeconds(buildSession(drills.map((exercise) => ({ exercise, dosage: exercise.dosage }))))) : null;
  const name = muscle.name.toLowerCase();
  return (
    <View className="gap-5">
      <View className="gap-2">
        {choices.length > 1 ? (
          <View className="mb-1 flex-row flex-wrap gap-2">
            <Chip label="Suggested" tone="focus" selected={!gear.length} onPress={() => choose([])} accessibilityLabel="Suggested drills" />
            {/* Dimmed while there is nothing with just this: a band for the forearms needs the barbell too. */}
            {choices.map(({ gear: g, adds }) => (
              <View key={g} className={adds ? undefined : 'opacity-40'}>
                <Chip
                  label={GEAR_LABEL[g]}
                  tone="focus"
                  selected={gear.includes(g)}
                  onPress={adds ? () => choose(gear.includes(g) ? gear.filter((x) => x !== g) : [...gear, g]) : undefined}
                  accessibilityLabel={`Drills with: ${GEAR_LABEL[g]}`}
                />
              </View>
            ))}
          </View>
        ) : null}
        {plan.note ? <Text className="mb-1 text-[15px] leading-6 text-fg-muted">{plan.note}</Text> : null}
        {minutes ? (
          <Pressable
            onPress={() => startSession(gear.length ? `st_${muscle.id}~${gear.join('.')}` : `st_${muscle.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Start the ${plan.drills.length ? 'strengthening' : 'suggested'} drills for the ${name}, about ${minutes}`}
            className="mb-1 flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
          >
            <Icon name="play" size={18} color={palette.ink['950']} />
            <Text className="text-base font-bold text-ink-950">Start · {minutes}</Text>
          </Pressable>
        ) : null}
        {!plan.drills.length && drills.length ? <SectionLabel className="mb-0">Train instead</SectionLabel> : null}
        {drills.map((exercise) => (
          <ExerciseRow key={exercise.id} exercise={exercise} />
        ))}
        {!drills.length && !plan.note && !more.length && !tracks.length ? (
          <EmptyState icon="barbell-outline" title="No drills yet" body="This muscle has no exercises of its own in the app yet." />
        ) : null}
      </View>
      {more.length ? (
        <View className="gap-2">
          <SectionLabel className="mb-0">More for it</SectionLabel>
          {more.map((exercise) => (
            <ExerciseRow key={exercise.id} exercise={exercise} kind />
          ))}
        </View>
      ) : null}
      {tracks.length ? (
        <View className="gap-2">
          <SectionLabel className="mb-0">Tracks that work it</SectionLabel>
          <TrackLinks tracks={tracks} />
        </View>
      ) : null}
    </View>
  );
}

// ─── Mobility (joints): benchmarks, self-tests and drills ───────────────────────────────

export function MobilityPanel({ detail }: { detail: StructureDetail }) {
  const { structure, assessments, exercises, redFlags } = detail;
  if (structure.kind !== 'joint') return null;
  const drills = exercises.filter((e) => e.category !== 'stability');
  const strength = exercises.filter((e) => e.category === 'stability');
  return (
    <View className="gap-5">
      {structure.coverage === 'summary' ? <SummaryNotice /> : null}
      <Card>
        <SectionLabel>Benchmarks</SectionLabel>
        {structure.benchmarks.map((b) => (
          <View key={b.motion} className="gap-0.5 border-b border-ink-700 py-2.5">
            <Text className="text-sm font-semibold text-fg">{b.motion}</Text>
            <Text className="text-sm leading-5 text-fg-muted">{b.benchmark}</Text>
          </View>
        ))}
      </Card>
      {assessments.length ? (
        <View className="gap-2">
          <SectionLabel className="mb-0">Test yourself</SectionLabel>
          {assessments.map((a) => (
            <AssessmentCard key={a.id} assessment={a} />
          ))}
        </View>
      ) : null}
      {drills.length ? (
        <View className="gap-2">
          <SectionLabel className="mb-0">Mobility work</SectionLabel>
          {drills.map((ex) => (
            <ExerciseRow key={ex.id} exercise={ex} kind />
          ))}
        </View>
      ) : null}
      {strength.length ? (
        <View className="gap-2">
          <SectionLabel className="mb-0">Control it</SectionLabel>
          {strength.map((ex) => (
            <ExerciseRow key={ex.id} exercise={ex} />
          ))}
        </View>
      ) : null}
      <SafetyCard flags={redFlags} />
    </View>
  );
}

// ─── Chain: what drives it and what it drives ───────────────────────────────────────────

const LEGEND: { tone: Tone; label: string }[] = [
  { tone: 'mob', label: 'Mobility deficit' },
  { tone: 'stab', label: 'Stability deficit' },
  { tone: 'pain', label: 'Overload' },
];

export function ChainPanel({ detail }: { detail: StructureDetail }) {
  const { structure, chain } = detail;
  const nodes = [...chain.upstream, ...chain.downstream];
  // Nothing is pre-selected: a highlighted arrow would read like a diagnosis.
  const [selectedId, setSelectedId] = useState<KineticLinkId | null>(null);
  const selected = nodes.find((n) => n.link.id === selectedId) ?? null;
  const saved = useSavedCheck(structure.id);
  const verdicts = useMemo(() => (saved ? check.driverVerdicts(structure.id, saved.answers, structure.id) : null), [saved, structure.id]);

  return (
    <View className="gap-4">
      {chain.upstream.length ? (
        <FindCauseCard
          subjectId={structure.id}
          intro={`Each arrow is only a possible cause — nothing here is chosen for you. A 3–5 min check (movements with demonstrations, pressing the trigger points, then a self-test for each driver) finds which ${chain.upstream.length > 1 ? 'ones apply' : 'one applies'} to you and builds your plan.`}
        />
      ) : null}
      <Card className="gap-3 px-2.5">
        <Text className="text-sm leading-5 text-fg-muted">
          What affects <Text className="font-semibold text-fg">{structure.name}</Text> — and what it affects. Each arrow is a
          separate possible cause: one is enough, and several add up. Tap a node to see the mechanism, a self-test and
          the fix.
        </Text>
        <View className="flex-row flex-wrap gap-x-3 gap-y-1">
          {LEGEND.map((l) => (
            <View key={l.tone} className="flex-row items-center gap-1.5">
              <View className={cx('h-2 w-2 rounded-full', toneClass[l.tone].solid)} />
              <Text className="text-[11px] text-fg-muted">{l.label}</Text>
            </View>
          ))}
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[11px] text-fg-faint">- - -</Text>
            <Text className="text-[11px] text-fg-muted">Heuristic</Text>
          </View>
        </View>
        {nodes.length ? (
          <KineticChainGraph
            focal={structure}
            chain={chain}
            selectedLinkId={selectedId}
            onSelect={(n) => setSelectedId(n.link.id === selectedId ? null : n.link.id)}
            verdicts={verdicts}
          />
        ) : (
          <EmptyState icon="git-network-outline" title="No links mapped yet" body="Kinetic links for this structure arrive with its content pack." />
        )}
      </Card>

      {selected ? (
        <KineticLinkDetail
          key={selected.link.id}
          node={selected}
          position={selected.direction === 'upstream' ? { index: chain.upstream.indexOf(selected) + 1, count: chain.upstream.length } : null}
          verdict={verdicts?.get(selected.link.id) ?? null}
        />
      ) : null}

      {structure.kind === 'muscle' && structure.partners.length ? (
        <View>
          <SectionLabel>Muscle balance</SectionLabel>
          <BalanceBoard muscle={structure} />
        </View>
      ) : null}
    </View>
  );
}

// ─── Anatomy: what it is and does ───────────────────────────────────────────────────────

export function AnatomyPanel({ detail }: { detail: StructureDetail }) {
  const { structure, skills } = detail;
  return (
    <View className="gap-4">
      <Text className="text-[15px] leading-6 text-fg-muted">{structure.summary}</Text>
      {structure.kind === 'muscle' ? (
        <Card>
          <SectionLabel>Attachments & nerve</SectionLabel>
          <FactRow label="Layer" value={LAYER_LABEL[structure.layer]} />
          <FactRow label="Origin" value={structure.origin} />
          <FactRow label="Insertion" value={structure.insertion} />
          <FactRow label="Nerve" value={`${structure.innervation.nerve} · ${structure.innervation.roots}`} />
          <SectionLabel className="mt-4">Actions</SectionLabel>
          {structure.actions.map((a) => (
            <View key={a.motion} className="gap-0.5 border-b border-ink-700 py-2.5">
              <Text className="text-xs font-semibold text-fg-faint">{a.joint}</Text>
              <Text className="text-sm leading-5 text-fg">{a.motion}</Text>
            </View>
          ))}
        </Card>
      ) : (
        <Card>
          <SectionLabel>Segments</SectionLabel>
          <Text className="text-sm leading-5 text-fg">{structure.segments}</Text>
          {structure.mobilityDrivers.length ? (
            <View className="mt-4">
              <SectionLabel>What stiffens it</SectionLabel>
              <BulletList items={structure.mobilityDrivers} tone="mob" />
            </View>
          ) : null}
        </Card>
      )}

      <Card>
        <SectionLabel>In calisthenics</SectionLabel>
        <BulletList items={structure.calisthenicsRole} tone="focus" />
        {skills.length ? (
          <View className="mt-3 flex-row flex-wrap gap-1.5">
            {skills.map((s) => (
              <Chip
                key={s.skill.id}
                label={`${s.skill.name} · ${s.roles.map((r) => ROLE_LABEL[r]).join(' + ')}`}
                icon="barbell-outline"
                onPress={() => openSkill(s.skill.id)}
              />
            ))}
          </View>
        ) : null}
      </Card>
    </View>
  );
}
