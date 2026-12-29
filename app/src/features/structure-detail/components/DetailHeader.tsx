import { Text, View } from 'react-native';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { IconButton } from '@/components/ui/primitives';
import type { BodyRegion, Structure } from '@/domain/schema';
import { useIsFavorite, useUserStore } from '@/store/useUserStore';

export function DetailHeader({ structure, region }: { structure: Structure; region: BodyRegion }) {
  const favorite = useIsFavorite(structure.id);
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);
  const named = structure.kind === 'joint' ? structure.segments : structure.latinName.toLowerCase() === structure.name.toLowerCase() ? '' : structure.latinName;
  const kind = `${structure.kind === 'joint' ? 'Joint' : 'Muscle'}${named ? ` · ${named}` : ''}`;
  return (
    <View className="gap-3 pb-4">
      <BackBar label={region.name}>
        <IconButton
          icon={favorite ? 'bookmark' : 'bookmark-outline'}
          active={favorite}
          onPress={() => toggleFavorite(structure.id)}
          accessibilityLabel={favorite ? `Remove ${structure.name} from your saved muscles` : `Save ${structure.name}`}
        />
      </BackBar>
      <View className="gap-1">
        <PageTitle>{structure.name}</PageTitle>
        <Text className="text-sm text-fg-faint">{kind}</Text>
      </View>
    </View>
  );
}
