import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AssessmentCard } from '@/components/exercise/AssessmentCard';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { SafetyCard } from '@/components/safety/SafetyCard';
import { BulletList, Card, Chip, EmptyState, FactRow, Icon, SectionLabel } from '@/components/ui/primitives';
import { check, strengthPlan } from '@/data';
import type { SkillRole } from '@/data/repository';
import type { KineticLinkId, TriggerPointId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { FindCauseCard } from '@/features/check/FindCauseCard';
import { openSkill } from '@/lib/navigation';
import { useSavedCheck } from '@/store/useUserStore';
import { palette, toneClass, toneHex, type Tone } from '@/theme/semantic';
import type { StructureDetail } from '../useStructureDetail';
import { BalanceBoard } from './BalanceBoard';
import { KineticChainGraph } from './KineticChainGraph';
import { KineticLinkDetail } from './KineticLinkDetail';
import { TriggerPointCard } from './TriggerPointCard';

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

// ─── Tab 1 (muscles): trigger points & release ─────────────────────────────────────────

export function TriggerPointsPanel({
  detail,
  selectedTrpId,
  onSelectTrp,
}: {
  detail: StructureDetail;
  selectedTrpId: TriggerPointId | null;
  onSelectTrp: (id: TriggerPointId | null) => void;
}) {
  const { structure, triggerPoints, redFlags } = detail;
  return (
    <View className="gap-3">
      <SafetyCard flags={redFlags} />
      {structure.coverage === 'summary' ? <SummaryNotice /> : null}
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
      <Text className="px-1 text-[11px] leading-4 text-fg-faint">
        Referral maps follow Travell & Simons’ Trigger Point Manual. Self-release mostly buys a short window of range and
        comfort — follow it with active mobility or stability work, not instead of it.
      </Text>
    </View>
  );
}

// ─── Tab 1 (joints): mobility ───────────────────────────────────────────────────────────

export function MobilityPanel({ detail }: { detail: StructureDetail }) {
  const { structure, assessments, exercises, redFlags } = detail;
  if (structure.kind !== 'joint') return null;
  const drills = exercises.filter((e) => e.category !== 'stability');
  return (
    <View className="gap-4">
      <SafetyCard flags={redFlags} />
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
          <SectionLabel>Test yourself</SectionLabel>
          {assessments.map((a) => (
            <AssessmentCard key={a.id} assessment={a} />
          ))}
        </View>
      ) : null}
      {drills.length ? (
        <View className="gap-2">
          <SectionLabel>Mobility work</SectionLabel>
          {drills.map((ex) => (
            <ExerciseCard key={ex.id} exercise={ex} source={{ structureId: structure.id }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// ─── Tab 2: kinetic chain ───────────────────────────────────────────────────────────────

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
          focalId={structure.id}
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

// ─── Tab 3: anatomy & training ─────────────────────────────────────────────────────────

export function AnatomyPanel({ detail }: { detail: StructureDetail }) {
  const { structure, skills, exercises } = detail;
  // Muscles: what the Strengthen card above doesn't already show (mobility + any further strength drills).
  const plan = structure.kind === 'muscle' ? strengthPlan(structure.id) : null;
  const featured = new Set([...(plan?.drills ?? []), ...(plan?.instead ?? [])].map((e) => e.id));
  const trainIt = exercises.filter(
    (e) => !featured.has(e.id) && (structure.kind === 'muscle' ? e.category !== 'release' : e.category === 'stability'),
  );

  return (
    <View className="gap-4">
      {structure.kind === 'muscle' ? (
        <Card>
          <SectionLabel>Attachments & nerve</SectionLabel>
          <FactRow label="Origin" value={structure.origin} />
          <FactRow label="Insertion" value={structure.insertion} />
          <FactRow label="Nerve" value={`${structure.innervation.nerve} · ${structure.innervation.roots}`} />
          <SectionLabel className="mt-4">Actions</SectionLabel>
          {structure.actions.map((a) => (
            <View key={a.motion} className="gap-0.5 border-b border-ink-700 py-2.5">
              <Text className="text-[11px] font-semibold uppercase tracking-[0.6px] text-fg-faint">{a.joint}</Text>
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

      {trainIt.length ? (
        <View className="gap-2">
          <SectionLabel right={<Icon name="barbell-outline" size={14} color={palette.fg.faint} />}>
            {structure.kind === 'muscle' ? 'More drills' : 'Train it'}
          </SectionLabel>
          {trainIt.map((ex) => (
            <ExerciseCard key={ex.id} exercise={ex} source={{ structureId: structure.id }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
