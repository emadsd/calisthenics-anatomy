import { Text, View } from 'react-native';
import type { Assessment } from '@/domain/schema';
import { toneHex } from '@/theme/semantic';
import { Disclosure, Icon } from '../ui/primitives';

/** Self-test: how to check whether a kinetic link / restriction applies to YOU. */
export function AssessmentCard({ assessment, defaultOpen = false }: { assessment: Assessment; defaultOpen?: boolean }) {
  return (
    <View className="rounded-xl border border-ink-700 bg-ink-900 px-3">
      <Disclosure title={assessment.name} subtitle={assessment.purpose} icon="clipboard-outline" tone="focus" defaultOpen={defaultOpen}>
        <View className="gap-3">
          <View className="gap-2">
            {assessment.steps.map((step, i) => (
              <View key={step} className="flex-row gap-2.5">
                <Text className="w-4 text-sm font-bold text-focus">{i + 1}</Text>
                <Text className="flex-1 text-sm leading-5 text-fg">{step}</Text>
              </View>
            ))}
          </View>
          <View className="flex-row gap-2 rounded-lg bg-mob/10 p-2.5">
            <Icon name="checkmark-circle-outline" size={15} color={toneHex.mob} />
            <Text className="flex-1 text-xs leading-4 text-fg">
              <Text className="font-semibold text-mob">Pass · </Text>
              {assessment.pass}
            </Text>
          </View>
          <View className="flex-row gap-2 rounded-lg bg-pain/10 p-2.5">
            <Icon name="close-circle-outline" size={15} color={toneHex.pain} />
            <Text className="flex-1 text-xs leading-4 text-fg">
              <Text className="font-semibold text-pain-soft">If not · </Text>
              {assessment.ifFail}
            </Text>
          </View>
        </View>
      </Disclosure>
    </View>
  );
}
