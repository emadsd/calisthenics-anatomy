import { Pressable, Text, View } from 'react-native';
import type { BodyRegion, Structure } from '@/domain/schema';
import { anatomy } from '@/data';
import { goBack, openCheck } from '@/lib/navigation';
import { useIsFavorite, useUserStore } from '@/store/useUserStore';
import { Badge, Icon, IconButton } from '@/components/ui/primitives';
import { toneHex } from '@/theme/semantic';

const LAYER_LABEL = { superficial: 'Superficial', intermediate: 'Intermediate', deep: 'Deep' } as const;

export function DetailHeader({
  structure,
  region,
  triggerPointCount,
}: {
  structure: Structure;
  region: BodyRegion;
  triggerPointCount: number;
}) {
  const favorite = useIsFavorite(structure.id);
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);

  return (
    <View className="gap-4 pb-4">
      <View className="flex-row items-center justify-between">
        <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
        <Text className="text-[11px] font-semibold uppercase tracking-[1.6px] text-fg-faint">{region.name}</Text>
        <IconButton
          icon={favorite ? 'bookmark' : 'bookmark-outline'}
          active={favorite}
          onPress={() => toggleFavorite(structure.id)}
          accessibilityLabel={favorite ? `Remove ${structure.name} from favourites` : `Save ${structure.name}`}
        />
      </View>

      <View className="gap-1">
        <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-fg">
          {structure.name}
        </Text>
        {structure.kind === 'muscle' ? (
          <Text className="text-sm italic text-fg-faint">{structure.latinName}</Text>
        ) : (
          <Text className="text-sm text-fg-faint">{structure.segments}</Text>
        )}
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        <Badge label={structure.kind === 'muscle' ? 'Muscle' : 'Joint'} tone="focus" />
        {structure.kind === 'muscle' ? <Badge label={LAYER_LABEL[structure.layer]} /> : null}
        {triggerPointCount ? <Badge label={`${triggerPointCount} trigger point${triggerPointCount > 1 ? 's' : ''}`} tone="pain" /> : null}
        {structure.coverage === 'summary' ? <Badge label="Linked · summary" tone="caution" /> : null}
      </View>

      <Text className="text-[15px] leading-6 text-fg-muted">{structure.summary}</Text>

      {triggerPointCount || anatomy.kineticChain(structure.id).upstream.length ? (
        <Pressable
          onPress={() => openCheck(structure.id)}
          accessibilityRole="button"
          accessibilityLabel={`Find your cause: a guided check for pain around the ${structure.name.toLowerCase()}`}
          className="flex-row items-center gap-2.5 rounded-xl border border-focus/40 bg-focus/10 px-3 py-2.5 active:opacity-75"
        >
          <Icon name="search-circle-outline" size={20} color={toneHex.focus} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-fg">Is this your pain? Find your cause</Text>
            <Text className="text-xs text-fg-muted">Guided check with demonstrations · 3–5 min</Text>
          </View>
          <Icon name="chevron-forward" size={16} color={toneHex.focus} />
        </Pressable>
      ) : null}
    </View>
  );
}
