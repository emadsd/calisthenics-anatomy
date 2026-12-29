/** The two kinds of page heading: a tab's big title, and the bar of a page stacked over the tabs (Back first). */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { goBack } from '@/lib/navigation';
import { IconButton } from './primitives';

export function TabHeader({ title, children }: { title: string; /** Buttons on the right. */ children?: ReactNode }) {
  return (
    <View className="min-h-[40px] flex-row items-center gap-2">
      <Text accessibilityRole="header" className="flex-1 text-3xl font-bold tracking-tight text-fg">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Back, what kind of page this is, and at most one button. The page's own title goes below it. */
export function BackBar({ label, children }: { label?: string; children?: ReactNode }) {
  return (
    <View className="min-h-[40px] flex-row items-center gap-3">
      <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
      <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-fg-faint">
        {label ?? ''}
      </Text>
      {children}
    </View>
  );
}

export function PageTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-[27px] font-bold leading-8 tracking-tight text-fg">
      {children}
    </Text>
  );
}
