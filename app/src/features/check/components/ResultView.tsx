/**
 * The result of a guided check: where the pain most likely comes from (and why — every point is
 * traced back to an answer), what overloads that source, and a plan built only from what tested
 * positive, ready to start or save. A stopped check shows the red flag's action instead.
 */
import { Pressable, Text, View } from 'react-native';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Badge, Card, Disclosure, Icon, SectionLabel } from '@/components/ui/primitives';
import { check, isCheckSubjectId, type CheckResult, type DriverResult, type SourceScore } from '@/data';
import type { Condition } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { doneFeedback } from '@/lib/haptics';
import { openStructure, startSession } from '@/lib/navigation';
import { useCheckHistory, useUserStore, type SavedCheck } from '@/store/useUserStore';
import { evidenceLabel, palette, stateLabel, toneClass, toneHex, type Tone } from '@/theme/semantic';
import { DRIVER_VERDICT, TEST_RESULT_LABEL, VERDICT } from '../labels';

function Reasons({ s }: { s: SourceScore }) {
  return (
    <View className="gap-1.5">
      {s.reasons.map((r) => (
        <View key={`${r.text}${r.weight}`} className="flex-row gap-2">
          <Icon name={r.weight > 0 ? 'add-circle-outline' : 'remove-circle-outline'} size={14} color={r.weight > 0 ? toneHex.pain : palette.fg.faint} />
          <View className="flex-1">
            <Text className="text-[13px] leading-5 text-fg">{r.text}</Text>
            {r.detail ? <Text className="text-xs leading-4 text-fg-muted">{r.detail}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function SourceCard({ s, top }: { s: SourceScore; top: boolean }) {
  const v = VERDICT[s.verdict];
  return (
    <View className={cx('gap-3 rounded-2xl border p-4', top ? cx('border-2', toneClass[v.tone].border, 'bg-ink-850') : 'border-ink-700 bg-ink-850')}>
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Text className={cx('font-bold text-fg', top ? 'text-xl' : 'text-base')}>{s.name}</Text>
          <Text className="text-xs text-fg-faint">{s.kind === 'condition' ? 'Not a trigger point' : s.structure?.kind === 'joint' ? 'Joint' : 'Muscle / trigger points'}</Text>
        </View>
        <Badge label={v.label} tone={v.tone} />
      </View>
      <Reasons s={s} />
      {s.kind === 'structure' && s.structure ? (
        <Pressable
          onPress={() => openStructure(s.structure!.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${s.name}`}
          className="flex-row items-center gap-1.5 self-start py-1 active:opacity-70"
        >
          <Text className="text-sm font-semibold text-focus">Open {s.name.toLowerCase()}</Text>
          <Icon name="arrow-forward" size={14} color={toneHex.focus} />
        </Pressable>
      ) : null}
    </View>
  );
}

function ConditionCard({ c, assessFirst }: { c: Condition; assessFirst: boolean }) {
  const tone: Tone = assessFirst ? 'caution' : 'focus';
  return (
    <View className={cx('gap-3 rounded-2xl border p-4', toneClass[tone].border, toneClass[tone].bg)}>
      <View className="flex-row items-center gap-2">
        <Icon name={assessFirst ? 'medkit-outline' : 'information-circle-outline'} size={18} color={toneHex[tone]} />
        <Text className="flex-1 text-base font-bold text-fg">{assessFirst ? 'Get it assessed first' : `What to do for the ${c.shortName.toLowerCase()}`}</Text>
      </View>
      <Text className="text-sm leading-5 text-fg">{c.summary}</Text>
      <View className="gap-1.5">
        {c.advice.map((a) => (
          <Text key={a} className="text-[13px] leading-5 text-fg-muted">
            • {a}
          </Text>
        ))}
      </View>
      <View className="flex-row gap-2 rounded-xl bg-ink-950/40 p-2.5">
        <Icon name="medkit-outline" size={14} color={toneHex.caution} />
        <Text className="flex-1 text-xs leading-4 text-fg">{c.seeClinician}</Text>
      </View>
      {c.references.length ? (
        <Text className="text-[11px] leading-4 text-fg-faint">{c.references.map((r) => `${r.citation} ${r.year}.`).join(' ')}</Text>
      ) : null}
    </View>
  );
}

function DriverRow({ d }: { d: DriverResult }) {
  const v = DRIVER_VERDICT[d.verdict];
  const answered = d.tests.filter((t) => t.result);
  return (
    <View className="flex-row gap-3 border-b border-ink-700 py-3">
      <Icon name={v.icon} size={18} color={toneHex[v.tone]} />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 text-[15px] font-semibold text-fg">
            {d.cause.name} <Text className="text-xs font-bold uppercase text-fg-faint">· {stateLabel[d.link.cause.state]}</Text>
          </Text>
          <Badge label={v.label} tone={v.tone} />
        </View>
        <Text className="text-xs leading-4 text-fg-muted">
          {answered.length
            ? answered.map((t) => `${t.assessment.name}: ${TEST_RESULT_LABEL[t.result!]}${t.viaMovement ? ' (from a movement)' : ''}`).join(' · ')
            : d.tests.length
              ? 'You skipped its test — try it later to rule it in or out.'
              : 'No self-test — consider it only if the others are ruled out.'}
        </Text>
        <Text className="text-[11px] text-fg-faint">
          How common: {'●'.repeat(d.link.strength)}
          {'○'.repeat(3 - d.link.strength)} · {evidenceLabel[d.link.evidence]}
        </Text>
      </View>
    </View>
  );
}

export function ResultView({
  subjectId,
  title,
  completedAt,
  result,
  onRedo,
}: {
  subjectId: string;
  title: string;
  completedAt?: number;
  result: CheckResult;
  onRedo: () => void;
}) {
  const addToRoutine = useUserStore((s) => s.addToRoutine);
  const { stoppedBy, sources, assessFirst, driverOf, drivers, plan, items } = result;
  // Evidence first: a source shows when an answer spoke for it (where a muscle merely sits isn't evidence).
  const shown = sources.filter((s) => s.verdict !== 'unlikely' && s.supported);
  const ruledOut = sources.filter((s) => s.verdict === 'unlikely' && s.reasons.some((r) => r.weight < 0));
  const top = shown[0];
  const likelyConditions = sources.filter((s) => s.kind === 'condition' && s.verdict === 'likely' && s.condition && s.condition !== assessFirst);
  const minutes = items.length ? formatMinutes(sessionSeconds(buildSession(items))) : null;
  const date = completedAt ? new Date(completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : null;

  const footer = (
    <View className="gap-3">
      <Pressable
        onPress={onRedo}
        accessibilityRole="button"
        accessibilityLabel="Redo the check"
        className="flex-row items-center justify-center gap-2 rounded-xl border border-ink-600 py-3 active:opacity-70"
      >
        <Icon name="refresh" size={16} color={palette.fg.DEFAULT} />
        <Text className="text-sm font-semibold text-fg">Redo the check</Text>
      </Pressable>
      <CheckHistory subjectId={subjectId} />
      <Text className="text-center text-[11px] leading-4 text-fg-faint">
        A self-check from your answers — it ranks likely causes, it doesn’t diagnose. Pain that isn’t clearly better in 2–3
        weeks, or any red-flag sign, needs a clinician.
      </Text>
    </View>
  );

  if (stoppedBy) {
    const tone: Tone = stoppedBy.urgency === 'emergency' ? 'emergency' : 'caution';
    return (
      <View className="gap-4">
        <View className={cx('gap-3 rounded-2xl border-2 p-4', toneClass[tone].border, toneClass[tone].bg)}>
          <View className="flex-row items-center gap-2">
            <Icon name="warning-outline" size={20} color={toneHex[tone]} />
            <Text accessibilityRole="header" className="flex-1 text-lg font-bold text-fg">
              Stop here — {stoppedBy.title.toLowerCase()}
            </Text>
          </View>
          <Text className="text-[15px] font-semibold leading-6 text-fg">{stoppedBy.action}</Text>
          <Text className="text-sm leading-5 text-fg-muted">{stoppedBy.whyNotTrP}</Text>
          <Text className="text-xs leading-4 text-fg-muted">Possible causes: {stoppedBy.possibleCauses}</Text>
        </View>
        {footer}
      </View>
    );
  }

  return (
    <View className="gap-5">
      <View className="gap-1">
        <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-focus">Your result{date ? ` · ${date}` : ''}</Text>
        <Text accessibilityRole="header" className="text-2xl font-bold tracking-tight text-fg">
          {top ? (top.verdict === 'likely' ? `Most likely: ${top.name}` : `Possibly: ${top.name}`) : 'Nothing stood out'}
        </Text>
        <Text className="text-sm leading-5 text-fg-muted">
          {result.zone ? `Pain at the ${result.zone.name.toLowerCase()} · ` : ''}
          {result.side === 'both' ? 'both sides' : `${result.side} side`} · checked from {title.toLowerCase()}
        </Text>
      </View>

      {assessFirst ? <ConditionCard c={assessFirst} assessFirst /> : null}

      {shown.length ? (
        <View className="gap-2">
          <SectionLabel>Where it most likely comes from</SectionLabel>
          {shown.slice(0, 3).map((s, i) => (
            <SourceCard key={s.id} s={s} top={i === 0} />
          ))}
        </View>
      ) : (
        <Card className="gap-2">
          <Text className="text-sm leading-5 text-fg">
            No movement or press test reproduced your pain clearly. Try the press tests again when it’s sore, or check a
            neighbouring muscle — and see a clinician if it persists.
          </Text>
        </Card>
      )}

      {likelyConditions.map((s) => (
        <ConditionCard key={s.id} c={s.condition!} assessFirst={false} />
      ))}

      {driverOf && drivers.length ? (
        <View>
          <SectionLabel>{`What overloads the ${driverOf.name.toLowerCase()}`}</SectionLabel>
          <Card className="py-1">
            {drivers.map((d) => (
              <DriverRow key={d.link.id} d={d} />
            ))}
            <Text className="py-3 text-[11px] leading-4 text-fg-faint">
              Each driver is a separate possible cause — one is enough, several add up. Only the ones you tested positive for
              go into your plan.
            </Text>
          </Card>
        </View>
      ) : null}

      {plan.length ? (
        <View className="gap-3">
          <SectionLabel>Your plan</SectionLabel>
          <Pressable
            onPress={() => startSession(`ck_${subjectId}`)}
            accessibilityRole="button"
            accessibilityLabel={`Start your plan, about ${minutes}`}
            className="flex-row items-center justify-center gap-2 rounded-xl bg-pain py-3.5 active:opacity-80"
          >
            <Icon name="play" size={18} color={palette.ink['950']} />
            <Text className="text-base font-bold text-ink-950">Start your plan · {minutes}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              for (const { exercise, dosage } of items)
                addToRoutine(exercise.id, { dosage: dosage === exercise.dosage ? undefined : dosage, source: driverOf ? { structureId: driverOf.id } : undefined });
              doneFeedback();
            }}
            accessibilityRole="button"
            accessibilityLabel="Add every drill in this plan to My Routines"
            className="flex-row items-center justify-center gap-2 rounded-xl border border-ink-600 py-3 active:opacity-70"
          >
            <Icon name="add-circle-outline" size={16} color={palette.fg.DEFAULT} />
            <Text className="text-sm font-semibold text-fg">Add all to My Routines</Text>
          </Pressable>
          {plan.map((b) => (
            <View key={b.key} className="gap-2">
              <View className="gap-0.5 pt-1">
                <Text className="text-[15px] font-bold text-fg">{b.title}</Text>
                <Text className="text-xs leading-4 text-fg-muted">{b.why}</Text>
              </View>
              {b.items.map(({ exercise, dosage }) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  dosage={dosage}
                  note={dosage.perSide === exercise.dosage.perSide ? undefined : `Your ${result.side} side only`}
                  source={driverOf ? { structureId: driverOf.id } : undefined}
                />
              ))}
            </View>
          ))}
          <Text className="text-xs leading-4 text-fg-muted">Retest in 2–3 weeks: redo the check and see what has changed.</Text>
        </View>
      ) : null}

      {ruledOut.length ? (
        <Disclosure title={`Ruled out (${ruledOut.length})`} subtitle="Sources your answers spoke against" icon="close-circle-outline">
          <View className="gap-3">
            {ruledOut.map((s) => (
              <View key={s.id} className="gap-1.5">
                <Text className="text-sm font-semibold text-fg">{s.name}</Text>
                <Reasons s={s} />
              </View>
            ))}
          </View>
        </Disclosure>
      ) : null}

      {footer}
    </View>
  );
}

/** Earlier checks of the same subject: date and what led each time (re-scored with today's content). */
function CheckHistory({ subjectId }: { subjectId: string }) {
  const history = useCheckHistory(subjectId);
  if (!history.length || !isCheckSubjectId(subjectId)) return null;
  const summary = (h: SavedCheck): string => {
    const r = check.result(subjectId, h.answers);
    if (!r) return 'no result';
    if (r.stoppedBy) return `stopped: ${r.stoppedBy.title}`;
    const lead = r.sources.find((x) => x.verdict !== 'unlikely' && x.supported);
    return lead ? `${lead.name} · ${VERDICT[lead.verdict].label.toLowerCase()}` : 'no clear source';
  };
  return (
    <Disclosure title={`Earlier checks (${history.length})`}>
      <View className="gap-1.5">
        {history.map((h) => (
          <View key={h.completedAt} className="flex-row gap-2">
            <Text className="w-16 text-xs tabular-nums text-fg-faint">
              {new Date(h.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
            </Text>
            <Text className="flex-1 text-xs leading-4 text-fg-muted">{summary(h)}</Text>
          </View>
        ))}
      </View>
    </Disclosure>
  );
}
