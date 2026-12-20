/**
 * Entry to the guided check from a muscle's or joint's page (and a pain zone's card): before a
 * check, what it does and a Start button; after one, its headline and the way back to the result.
 */
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/ui/primitives';
import { check, type CheckSubjectId } from '@/data';
import { cx } from '@/lib/cx';
import { openCheck } from '@/lib/navigation';
import { useSavedCheck } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';

export function FindCauseCard({ subjectId, intro, className }: { subjectId: CheckSubjectId; intro: string; className?: string }) {
  const saved = useSavedCheck(subjectId);
  const result = saved ? check.result(subjectId, saved.answers) : null;
  const top = result?.sources.find((s) => s.verdict !== 'unlikely' && s.supported);
  const likely = result?.drivers.filter((d) => d.verdict === 'likely') ?? [];
  const date = saved ? new Date(saved.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';

  return (
    <View className={cx('gap-3 rounded-2xl border border-focus/40 bg-focus/10 p-4', className)}>
      <View className="flex-row items-center gap-2">
        <Icon name="search-circle-outline" size={20} color={toneHex.focus} />
        <Text accessibilityRole="header" className="flex-1 text-base font-bold text-fg">
          {saved ? `Your check · ${date}` : 'Find your cause'}
        </Text>
      </View>

      {result ? (
        <View className="gap-1">
          {result.stoppedBy ? (
            <Text className="text-sm leading-5 text-fg">Stopped at a warning sign: {result.stoppedBy.title.toLowerCase()} — see a clinician.</Text>
          ) : (
            <>
              <Text className="text-sm leading-5 text-fg">
                {top ? `${top.verdict === 'likely' ? 'Most likely' : 'Possibly'}: ${top.name}` : 'Nothing stood out clearly'}
              </Text>
              {result.driverOf ? (
                <Text className="text-sm leading-5 text-fg-muted">
                  {likely.length
                    ? `Overloaded by: ${likely.map((d) => `${d.cause.name.toLowerCase()} (${d.link.cause.state})`).join(', ')}`
                    : `No driver of the ${result.driverOf.name.toLowerCase()} tested positive`}
                </Text>
              ) : null}
            </>
          )}
        </View>
      ) : (
        <Text className="text-sm leading-5 text-fg-muted">{intro}</Text>
      )}

      <View className="flex-row gap-2">
        {saved ? (
          <Pressable
            onPress={() => openCheck(subjectId, { result: true })}
            accessibilityRole="button"
            accessibilityLabel="See your check result"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-focus py-3 active:opacity-80"
          >
            <Text className="text-sm font-bold text-ink-950">See result</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => openCheck(subjectId)}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Redo the check' : 'Start the guided check'}
          className={cx(
            'flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-3 active:opacity-80',
            saved ? 'border border-ink-600' : 'bg-focus',
          )}
        >
          <Icon name={saved ? 'refresh' : 'play'} size={15} color={saved ? palette.fg.DEFAULT : palette.ink['950']} />
          <Text className={cx('text-sm font-bold', saved ? 'text-fg' : 'text-ink-950')}>{saved ? 'Redo' : 'Start the check · 3–5 min'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
