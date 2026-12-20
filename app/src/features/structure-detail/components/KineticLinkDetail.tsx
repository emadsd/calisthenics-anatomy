import { Pressable, Text, View } from 'react-native';
import { AssessmentCard } from '@/components/exercise/AssessmentCard';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Badge, Chip, Disclosure, Icon } from '@/components/ui/primitives';
import { anatomy, type ChainNode, type DriverVerdict } from '@/data';
import type { Assessment, DeficitState, Exercise, LinkMechanism, Structure, StructureId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { openSkill, openStructure } from '@/lib/navigation';
import { evidenceLabel, palette, stateLabel, toneClass, toneForState, toneHex } from '@/theme/semantic';

const MECHANISM_LABEL: Record<LinkMechanism, string> = {
  rom_restriction: 'Range restriction',
  altered_kinematics: 'Altered movement',
  load_transfer: 'Load transfer',
  compensation: 'Compensation',
};

function NodeTag({ structure, state }: { structure: Structure; state: DeficitState }) {
  const tone = toneForState(state);
  return (
    <View className={cx('flex-1 rounded-xl border px-2.5 py-2', toneClass[tone].border, toneClass[tone].bg)}>
      <Text numberOfLines={1} className="text-[13px] font-semibold text-fg">
        {structure.name}
      </Text>
      <Text className={cx('text-[10px] font-bold uppercase tracking-[0.4px]', toneClass[tone].text)}>{stateLabel[state]}</Text>
    </View>
  );
}

function StrengthDots({ value }: { value: 1 | 2 | 3 }) {
  return (
    <View accessible accessibilityLabel={`Typical driver strength ${value} of 3`} className="flex-row items-center gap-1">
      {[1, 2, 3].map((i) => (
        <View key={i} className={cx('h-1.5 w-3 rounded-full', i <= value ? 'bg-fg-muted' : 'bg-ink-600')} />
      ))}
      <Text className="ml-1 text-[10px] text-fg-faint">how common</Text>
    </View>
  );
}

const VERDICT_NOTE: Record<DriverVerdict, { text: string; tone: 'pain' | 'caution' | 'mob' | 'neutral' } | null> = {
  likely: { text: 'Your check: likely yours — you didn’t pass its test', tone: 'pain' },
  possible: { text: 'Your check: possible — the tests were mixed', tone: 'caution' },
  untested: null,
  unlikely: { text: 'Your check: ruled out — you passed its test', tone: 'mob' },
};

/** Why a link exists, how to check it applies to you, and what fixes it. */
export function KineticLinkDetail({
  node,
  focalId,
  position,
  verdict,
}: {
  node: ChainNode;
  focalId: StructureId;
  /** Which of the structure's possible causes this is (drivers only). */
  position?: { index: number; count: number } | null;
  verdict?: DriverVerdict | null;
}) {
  const { link } = node;
  const cause = anatomy.structure(link.cause.structureId);
  const effect = anatomy.structure(link.effect.structureId);
  if (!cause || !effect) return null;
  const assessments = link.assessmentIds.map((id) => anatomy.assessment(id)).filter((a): a is Assessment => a !== undefined);
  const fixes = link.fixExerciseIds.map((id) => anatomy.exercise(id)).filter((e): e is Exercise => e !== undefined);

  const note = verdict ? VERDICT_NOTE[verdict] : null;
  return (
    <View className="gap-4 rounded-2xl border border-ink-700 bg-ink-850 p-4">
      {position ? (
        <Text className="-mb-2 text-[10px] font-bold uppercase tracking-[1px] text-fg-faint">
          Possible cause {position.index} of {position.count} · not a diagnosis
        </Text>
      ) : null}
      {note ? (
        <View className={cx('-mb-1 rounded-lg px-2.5 py-1.5', toneClass[note.tone].bg)}>
          <Text className={cx('text-xs font-semibold', toneClass[note.tone].text)}>{note.text}</Text>
        </View>
      ) : null}
      <View className="flex-row items-center gap-2">
        <NodeTag structure={cause} state={link.cause.state} />
        <Icon name="arrow-forward" size={16} color={palette.fg.faint} />
        <NodeTag structure={effect} state={link.effect.state} />
      </View>

      <View className="flex-row flex-wrap items-center gap-1.5">
        <Badge label={MECHANISM_LABEL[link.mechanism]} tone="focus" />
        <Badge
          label={evidenceLabel[link.evidence]}
          tone={link.evidence === 'research' ? 'mob' : link.evidence === 'clinical' ? 'stab' : 'neutral'}
          icon={link.evidence === 'research' ? 'flask-outline' : undefined}
        />
        {node.loop ? <Badge label="Feedback loop" tone="caution" icon="repeat" /> : null}
        <StrengthDots value={link.strength} />
      </View>

      <Text className="text-[15px] font-semibold leading-6 text-fg">{link.summary}</Text>
      <Text className="text-sm leading-6 text-fg-muted">{link.explanation}</Text>

      {link.skillIds.length ? (
        <View className="flex-row flex-wrap items-center gap-1.5">
          <Text className="mr-1 text-xs text-fg-faint">Shows up in</Text>
          {link.skillIds.map((id) => {
            const skill = anatomy.skill(id);
            return skill ? <Chip key={id} label={skill.name} icon="barbell-outline" onPress={() => openSkill(id)} /> : null;
          })}
        </View>
      ) : null}

      {assessments.length ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">Check if it applies to you</Text>
          {assessments.map((a) => (
            <AssessmentCard key={a.id} assessment={a} />
          ))}
        </View>
      ) : null}

      {fixes.length ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">Fix it</Text>
          {fixes.map((ex) => (
            <ExerciseCard key={ex.id} exercise={ex} source={{ structureId: focalId }} />
          ))}
        </View>
      ) : null}

      {link.references.length ? (
        <Disclosure title={`References (${link.references.length})`} icon="document-text-outline">
          <View className="gap-1.5">
            {link.references.map((r) => (
              <Text key={r.citation} className="text-xs leading-4 text-fg-faint">
                {r.citation} {r.year}.
              </Text>
            ))}
          </View>
        </Disclosure>
      ) : null}

      <Pressable
        onPress={() => openStructure(node.other.id)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${node.other.name}`}
        className="flex-row items-center justify-center gap-2 rounded-xl border border-focus/40 bg-focus/10 py-3 active:opacity-70"
      >
        <Text className="text-sm font-semibold text-focus">Open {node.other.name}</Text>
        <Icon name="arrow-forward" size={15} color={toneHex.focus} />
      </Pressable>
    </View>
  );
}
