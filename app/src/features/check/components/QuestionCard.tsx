/**
 * One question of the guided check: what to do (an animated demonstration, or the 3D body for a
 * press test), the steps, the question, and big answer buttons. Tapping an answer moves on.
 */
import { Pressable, Text, View } from 'react-native';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { Badge, Icon, type IconName } from '@/components/ui/primitives';
import { anatomy, type CheckOption, type CheckQuestion, type OptionTone, type SourceScore } from '@/data';
import { cx } from '@/lib/cx';
import { palette, stateLabel, toneClass, toneHex, type Tone } from '@/theme/semantic';
import { STAGE_EYEBROW, VERDICT } from '../labels';
import { PressView } from './PressView';

const URGENCY: Record<string, { label: string; tone: Tone }> = {
  emergency: { label: 'Emergency', tone: 'emergency' },
  urgent: { label: 'Within 24 h', tone: 'caution' },
  soon: { label: 'See a clinician', tone: 'caution' },
};

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <View className="gap-2">
      {steps.map((s, i) => (
        <View key={s} className="flex-row gap-2.5">
          <Text className="w-4 text-sm font-bold text-focus">{i + 1}</Text>
          <Text className="flex-1 text-sm leading-5 text-fg">{s}</Text>
        </View>
      ))}
    </View>
  );
}

function Note({ tone, icon, children }: { tone: Tone; icon: IconName; children: string }) {
  return (
    <View className={cx('flex-row gap-2 rounded-xl p-3', toneClass[tone].bg)}>
      <Icon name={icon} size={15} color={toneHex[tone]} />
      <Text className="flex-1 text-[13px] leading-5 text-fg">{children}</Text>
    </View>
  );
}

function OptionButton({ o, selected, onPress, showDetail }: { o: CheckOption; selected: boolean; onPress: () => void; showDetail: boolean }) {
  const tone: OptionTone = o.tone ?? 'focus';
  const t = toneClass[tone as Tone];
  const quiet = tone === 'neutral';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={o.detail && showDetail ? `${o.label}. ${o.detail}` : o.label}
      className={cx(
        'flex-row items-center gap-3 rounded-xl border px-3.5 active:opacity-75',
        quiet ? 'py-2.5' : 'py-3.5',
        selected ? cx('border-2', t.border, t.bg) : quiet ? 'border-ink-700 bg-transparent' : 'border-ink-600 bg-ink-850',
      )}
    >
      {!quiet ? <View className={cx('h-2.5 w-2.5 rounded-full', t.solid)} /> : null}
      <View className="flex-1 gap-0.5">
        <Text className={cx(quiet ? 'text-sm text-fg-muted' : 'text-[15px] font-semibold leading-5 text-fg')}>{o.label}</Text>
        {o.detail && showDetail ? <Text className="text-xs leading-4 text-fg-faint">{o.detail}</Text> : null}
      </View>
      {!quiet ? <Icon name="chevron-forward" size={16} color={palette.fg.faint} /> : null}
    </Pressable>
  );
}

function Ranking({ ranking }: { ranking: readonly SourceScore[] }) {
  const open = ranking.filter((r) => r.verdict !== 'unlikely');
  const backed = open.filter((r) => r.supported);
  const shown = (backed.length ? backed : open).slice(0, 4);
  return (
    <View className="gap-2">
      {shown.map((r) => (
        <View key={r.id} className="gap-1 rounded-xl border border-ink-700 bg-ink-900 p-3">
          <View className="flex-row items-center gap-2">
            <Text className="flex-1 text-[15px] font-semibold text-fg">{r.name}</Text>
            <Badge label={VERDICT[r.verdict].label} tone={VERDICT[r.verdict].tone} />
          </View>
          {r.reasons
            .filter((x) => x.weight > 0)
            .slice(0, 2)
            .map((x) => (
              <Text key={x.text} className="text-xs leading-4 text-fg-muted">
                + {x.text}
              </Text>
            ))}
        </View>
      ))}
    </View>
  );
}

export function QuestionCard({
  q,
  side,
  selected,
  onAnswer,
}: {
  q: CheckQuestion;
  side: 'right' | 'left';
  selected?: string;
  onAnswer: (optionId: string) => void;
}) {
  const mirror = side === 'left';
  const eyebrow = `${STAGE_EYEBROW[q.stage]}${q.count > 1 ? ` · ${q.index} of ${q.count}` : ''}`;
  const options = (list: readonly CheckOption[], showDetail = true) => (
    <View className="gap-2">
      {list.map((o) => (
        <OptionButton key={o.id} o={o} selected={selected === o.id} onPress={() => onAnswer(o.id)} showDetail={showDetail} />
      ))}
    </View>
  );

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-focus">{eyebrow}</Text>
        <Text accessibilityRole="header" className="text-2xl font-bold tracking-tight text-fg">
          {q.title}
        </Text>
      </View>

      {q.stage === 'side' ? (
        <>
          <Text className="text-sm leading-5 text-fg-muted">
            A few quick questions and movements, each with a demonstration, narrow down where your pain comes from and what
            overloads it. About 3–5 minutes. It’s a self-check, not a diagnosis.
          </Text>
          <Text className="text-[15px] font-semibold text-fg">{q.prompt}</Text>
          {options(q.options)}
        </>
      ) : null}

      {q.stage === 'safety' ? (
        <>
          <Text className="text-[15px] font-semibold leading-6 text-fg">{q.prompt}</Text>
          <View className="gap-2">
            {q.flags.map((f) => {
              const u = URGENCY[f.urgency] ?? URGENCY.soon!;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => onAnswer(f.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`This applies: ${f.title}. ${f.signs.join('. ')}`}
                  className="gap-1.5 rounded-xl border border-ink-700 bg-ink-850 p-3 active:opacity-75"
                >
                  <View className="flex-row items-center gap-2">
                    <Text className="flex-1 text-sm font-semibold text-fg">{f.title}</Text>
                    <Badge label={u.label} tone={u.tone} />
                  </View>
                  {f.signs.map((s) => (
                    <Text key={s} className="text-xs leading-4 text-fg-muted">
                      · {s}
                    </Text>
                  ))}
                  <Text className={cx('mt-0.5 text-xs font-semibold', toneClass[u.tone].text)}>This applies →</Text>
                </Pressable>
              );
            })}
          </View>
          {options(q.options.filter((o) => o.id === 'none'))}
        </>
      ) : null}

      {q.stage === 'where' ? (
        <>
          <Text className="text-sm leading-5 text-fg-muted">{q.prompt} The questions that follow depend on it.</Text>
          {options(q.options)}
        </>
      ) : null}

      {q.stage === 'movement' ? (
        <>
          <ExerciseDemo key={q.id} exerciseId={q.test.id} tone="pain" aspect={1.12} mirror={mirror} controls="full" title={q.test.name} />
          <Steps steps={q.test.steps} />
          {q.test.caution ? (
            <Note tone="caution" icon="warning-outline">
              {q.test.caution}
            </Note>
          ) : null}
          <Text className="text-[17px] font-bold leading-6 text-fg">{q.prompt}</Text>
          {options(q.options)}
        </>
      ) : null}

      {q.stage === 'press' ? (
        <>
          <PressView trp={q.trp} structure={q.structure} side={side} />
          <View className="gap-1.5">
            <Text className="text-sm font-semibold text-fg">
              {q.trp.code} · {q.trp.name}
              <Text className="font-normal text-fg-muted"> — {q.trp.location}</Text>
            </Text>
            <Text className="text-sm leading-5 text-fg-muted">{q.trp.palpation}</Text>
          </View>
          <Text className="text-[17px] font-bold leading-6 text-fg">{q.prompt}</Text>
          {options(q.options)}
        </>
      ) : null}

      {q.stage === 'source' ? (
        <>
          <Text className="text-sm leading-5 text-fg-muted">
            From your answers so far. Next: a quick self-test for each thing that commonly overloads it.
          </Text>
          <Ranking ranking={q.ranking} />
          <Text className="text-[17px] font-bold leading-6 text-fg">{q.prompt}</Text>
          {options(q.options)}
        </>
      ) : null}

      {q.stage === 'drivers' ? (
        <>
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Text className="text-xs text-fg-faint">Checks whether</Text>
            {q.links.map((l) => (
              <Badge key={l.id} label={`${anatomy.structure(l.cause.structureId)?.shortName ?? anatomy.structure(l.cause.structureId)?.name ?? ''} · ${stateLabel[l.cause.state]}`} tone="stab" />
            ))}
            <Text className="text-xs text-fg-faint">overloads the {q.driverOf.name.toLowerCase()}</Text>
          </View>
          <ExerciseDemo key={q.id} exerciseId={q.assessment.id} tone="stab" aspect={1.12} mirror={mirror} controls="full" title={q.assessment.name} />
          <Steps steps={q.assessment.steps} />
          <Note tone="mob" icon="checkmark-circle-outline">
            {`Pass: ${q.assessment.pass}`}
          </Note>
          <Text className="text-[17px] font-bold leading-6 text-fg">Did you pass?</Text>
          {options(q.options, false)}
        </>
      ) : null}
    </View>
  );
}
