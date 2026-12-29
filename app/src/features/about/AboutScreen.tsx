/** About — /about: the build, where your data is, what the app is not, and who made the anatomy models. */
import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { atlasCredit } from '@/anatomy3d/runtime';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Card, Icon, SectionLabel } from '@/components/ui/primitives';
import { dataset } from '@/data';
import { appVersion } from '@/lib/appInfo';
import { openWatch } from '@/lib/navigation';
import { palette } from '@/theme/semantic';

/** CC BY-SA asks for this credit; it is reached from the 3D body and from Progress. */
const MODEL_CREDIT = atlasCredit();

const openLicence = () => void Linking.openURL('https://creativecommons.org/licenses/by-sa/4.0/').catch(() => undefined);

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionLabel>{title}</SectionLabel>
      <Card className="gap-2.5">{children}</Card>
    </View>
  );
}
const Line = ({ children }: { children: ReactNode }) => (
  <Text selectable className="text-sm leading-5 text-fg-muted">
    {children}
  </Text>
);

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 18 }}>
        <BackBar />
        <View className="gap-1">
          <PageTitle>About</PageTitle>
          {appVersion ? (
            <Text selectable className="text-sm text-fg-muted">
              {appVersion}
            </Text>
          ) : null}
          <Text className="text-sm text-fg-faint">
            {dataset.exercises.length} exercises · {dataset.structures.length} muscles and joints · {dataset.triggerPoints.length} trigger points
          </Text>
        </View>

        <Pressable
          onPress={openWatch}
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-4 active:opacity-75"
        >
          <Icon name="watch-outline" size={20} color={palette.fg.DEFAULT} />
          <Text className="flex-1 text-[15px] font-semibold text-fg">Watch & heart rate</Text>
          <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
        </Pressable>

        <Part title="Your data">
          <Line>Your history, levels, routines and checks are stored on this phone only. Everything works offline.</Line>
        </Part>

        <Part title="Not medical advice">
          <Line>
            The app is for learning and training. It doesn’t diagnose, and it doesn’t replace a clinician. Referral maps follow Travell & Simons’ Trigger Point
            Manual.
          </Line>
        </Part>

        <Part title="Anatomy models">
          {MODEL_CREDIT ? <Line>{MODEL_CREDIT}. Simplified, grouped and coloured for this app.</Line> : null}
          <Pressable onPress={openLicence} accessibilityRole="link" className="self-start active:opacity-70">
            <Text className="text-sm font-semibold text-focus">Creative Commons BY-SA 4.0 licence</Text>
          </Pressable>
          <Line>Person in the demonstrations: MakeHuman base mesh, CC0 1.0.</Line>
        </Part>
      </ScrollView>
    </View>
  );
}
