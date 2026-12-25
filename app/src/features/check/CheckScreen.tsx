/**
 * Guided check ("Find your cause") — route: /check/[id]?view=result
 * `id` is a muscle/joint (opened from its page) or a pain zone (opened from the body map).
 *
 *  ┌ Header: close · "Find your cause" + subject · progress (Safety · Where · Moves · Press · Drivers)
 *  ├ One question at a time: demonstration (animated mannequin, or the 3D body for a press test),
 *  │ steps, the question, big answer buttons · Back
 *  └ Result: likely source with reasons · what overloads it · plan (start / save) · redo
 *
 * The question sequence is re-derived from the answers on every change (src/data/check.ts), so
 * Back just drops the last answer — the phone's Back too, so an edge swipe can't throw the check away.
 * Finishing saves the answers; the result is re-scored on read.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, Icon, IconButton } from '@/components/ui/primitives';
import { check, isCheckSubjectId, type CheckWalk } from '@/data';
import { cx } from '@/lib/cx';
import { doneFeedback, tapFeedback } from '@/lib/haptics';
import { goBack } from '@/lib/navigation';
import { useBackPress } from '@/lib/useBackPress';
import { useSavedCheck, useUserStore } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';
import { QuestionCard } from './components/QuestionCard';
import { ResultView } from './components/ResultView';
import { STEPS, stepOf } from './labels';

function Progress({ walk }: { walk: CheckWalk }) {
  const at = walk.next ? stepOf(walk.next.stage) : STEPS.length;
  return (
    <View className="flex-row gap-1.5" accessibilityLabel={walk.next ? `Step ${at + 1} of ${STEPS.length}: ${STEPS[at]?.label}` : 'Finished'}>
      {STEPS.map((s, i) => (
        <View key={s.key} className="flex-1 gap-1">
          <View className={cx('h-1 rounded-full', i < at ? 'bg-focus' : i === at ? 'bg-focus/60' : 'bg-ink-700')} />
          <Text className={cx('text-[9.5px] font-semibold uppercase tracking-[0.4px]', i === at ? 'text-focus' : i < at ? 'text-fg-muted' : 'text-fg-faint')}>
            {s.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const sameAnswers = (a: Record<string, string>, b: Record<string, string> | undefined) =>
  !!b && Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

export default function CheckScreen() {
  const params = useLocalSearchParams<{ id: string; view?: string }>();
  const subjectId = isCheckSubjectId(params.id) ? params.id : null;
  const insets = useSafeAreaInsets();
  const saved = useSavedCheck(params.id ?? '');
  const saveCheck = useUserStore((s) => s.saveCheck);
  const [answers, setAnswers] = useState<Record<string, string>>(() => (params.view === 'result' && saved ? { ...saved.answers } : {}));
  const walk = useMemo(() => (subjectId ? check.walk(subjectId, answers) : null), [subjectId, answers]);
  const result = useMemo(() => (subjectId && walk?.done ? check.result(subjectId, answers) : null), [subjectId, walk?.done, answers]);
  /** Answers taken back with Back — shown as the current choice when that question returns. */
  const undone = useRef<Record<string, string>>({});

  // Finishing saves the answers (once per distinct set — reopening a saved result doesn't re-save it).
  useEffect(() => {
    if (!subjectId || !walk?.done || sameAnswers(answers, saved?.answers)) return;
    saveCheck(subjectId, answers);
    doneFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walk?.done, answers]);

  /** Back one question: keep only the answers before the last one asked (stale branches go too).
   *  False when there's no question to go back to. */
  const stepBack = (): boolean => {
    const last = walk?.asked[walk.asked.length - 1];
    if (!walk || !last) return false;
    tapFeedback();
    if (answers[last.id] !== undefined) undone.current[last.id] = answers[last.id]!;
    const keep = walk.asked.slice(0, -1).map((q) => q.id);
    setAnswers((a) => Object.fromEntries(keep.flatMap((k) => (a[k] !== undefined ? [[k, a[k]!]] : []))));
    return true;
  };
  // Android's Back steps back through the questions; on the first one and on the (saved) result it closes.
  useBackPress(() => !!walk?.next && stepBack());

  if (!subjectId || !walk) {
    return (
      <View className="flex-1 bg-ink-950 px-4" style={{ paddingTop: insets.top + 8 }}>
        <IconButton icon="close" onPress={goBack} accessibilityLabel="Close" />
        <View className="mt-6">
          <EmptyState icon="help-circle-outline" title="Nothing to check" body="This muscle, joint or pain area isn’t in the current content pack." />
        </View>
      </View>
    );
  }

  const answer = (qid: string, optionId: string) => {
    tapFeedback();
    setAnswers((a) => ({ ...a, [qid]: optionId }));
  };
  const back = () => {
    if (!stepBack()) goBack();
  };
  const side = answers.side === 'left' ? 'left' : 'right';
  const lastAnswer = walk.next ? undone.current[walk.next.id] : undefined;

  return (
    <View className="flex-1 bg-ink-950">
      <View className="gap-3 border-b border-ink-800 bg-ink-950 px-4 pb-3" style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center gap-3">
          <IconButton icon="close" onPress={goBack} accessibilityLabel="Close the check" />
          <View className="flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-fg-faint">Find your cause</Text>
            <Text numberOfLines={1} className="text-base font-bold text-fg">
              {walk.title}
            </Text>
          </View>
          <Icon name="search-circle-outline" size={22} color={toneHex.focus} />
        </View>
        <Progress walk={walk} />
      </View>

      {/* Keyed by the question: every new question (and the result) starts at the top. */}
      <ScrollView
        key={walk.next?.id ?? 'result'}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {walk.next ? (
          <View className="gap-5">
            <QuestionCard key={walk.next.id} q={walk.next} side={side} selected={lastAnswer} onAnswer={(o) => answer(walk.next!.id, o)} />
            {walk.asked.length ? (
              <Pressable
                onPress={back}
                accessibilityRole="button"
                accessibilityLabel="Back to the previous question"
                className="flex-row items-center gap-1.5 self-start py-2 active:opacity-70"
              >
                <Icon name="arrow-back" size={15} color={palette.fg.muted} />
                <Text className="text-sm font-semibold text-fg-muted">Back</Text>
              </Pressable>
            ) : null}
          </View>
        ) : result ? (
          <View className="gap-4">
            <ResultView
              subjectId={subjectId}
              title={walk.title}
              completedAt={sameAnswers(answers, saved?.answers) ? saved?.completedAt : Date.now()}
              result={result}
              onRedo={() => {
                undone.current = {};
                setAnswers({});
              }}
            />
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Change your last answer"
              className="flex-row items-center gap-1.5 self-center py-2 active:opacity-70"
            >
              <Icon name="arrow-back" size={15} color={palette.fg.muted} />
              <Text className="text-sm font-semibold text-fg-muted">Change my last answer</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
