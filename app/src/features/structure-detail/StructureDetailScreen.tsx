/**
 * Muscle / Joint Detail & Kinetic Chain screen — route: /structure/[id]?trp=<triggerPointId>
 *
 *  ┌ Header (back · region · save) + title, badges, summary
 *  ├ 3D referral card: the structure on the 3D body, TrP X's, referred-pain heat, TrP chips, legend
 *  ├ Strengthen (muscles): its strengthening drills with a demo and Start, or what to train instead
 *  ├ Sticky tabs: [Trigger points | Mobility] · [Kinetic chain] · [Anatomy]
 *  └ Tab content
 *
 * Selecting a trigger point anywhere (marker, chip, card) drives both the heatmap and the
 * expanded protocol card, so "where it is" and "where it hurts" stay in sync.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, IconButton, SegmentedControl, type SegmentOption } from '@/components/ui/primitives';
import { isTriggerPointId, type TriggerPointId } from '@/domain/schema';
import { goBack } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { DetailHeader } from './components/DetailHeader';
import { AnatomyPanel, ChainPanel, MobilityPanel, TriggerPointsPanel } from './components/panels';
import { ReferralMap3DCard } from './components/ReferralMap3DCard';
import { StrengthenCard } from './components/StrengthenCard';
import { useStructureDetail } from './useStructureDetail';

type Tab = 'primary' | 'chain' | 'anatomy';

export default function StructureDetailScreen() {
  const params = useLocalSearchParams<{ id: string; trp?: string }>();
  const detail = useStructureDetail(params.id);
  const insets = useSafeAreaInsets();
  const markViewed = useUserStore((s) => s.markViewed);

  const initialTrp =
    isTriggerPointId(params.trp) && detail?.triggerPoints.some((t) => t.id === params.trp) ? params.trp : null;
  const [selectedTrpId, setSelectedTrpId] = useState<TriggerPointId | null>(initialTrp);
  const [tab, setTab] = useState<Tab>('primary');

  const structureId = detail?.structure.id;
  useEffect(() => {
    if (structureId) markViewed(structureId);
  }, [structureId, markViewed]);

  if (!detail) {
    return (
      <View className="flex-1 bg-ink-950 px-4" style={{ paddingTop: insets.top + 8 }}>
        <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
        <View className="mt-6">
          <EmptyState icon="help-circle-outline" title="Not found" body="This muscle or joint isn’t in the current content pack." />
        </View>
      </View>
    );
  }

  const { structure, region, triggerPoints, chain } = detail;
  const isMuscle = structure.kind === 'muscle';
  const tabs: SegmentOption<Tab>[] = [
    isMuscle
      ? { key: 'primary', label: 'Trigger points', icon: 'locate-outline' }
      : { key: 'primary', label: 'Mobility', icon: 'sync-outline' },
    { key: 'chain', label: `Chain · ${chain.upstream.length + chain.downstream.length}`, icon: 'git-network-outline' },
    { key: 'anatomy', label: 'Anatomy', icon: 'body-outline' },
  ];

  const selectTrp = (id: TriggerPointId | null) => {
    setSelectedTrpId(id);
    if (id) setTab('primary');
  };

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView
        stickyHeaderIndices={[3]}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4">
          <DetailHeader structure={structure} region={region} triggerPointCount={triggerPoints.length} />
        </View>

        <View className="px-4">
          <ReferralMap3DCard
            structure={structure}
            triggerPoints={triggerPoints}
            selectedTrpId={selectedTrpId}
            onSelectTrp={selectTrp}
          />
        </View>

        {/* How to strengthen it comes first after "where it is" (muscles only; kept as a child so the
            sticky-tab index stays fixed). */}
        <View className="px-4">{structure.kind === 'muscle' ? <StrengthenCard muscle={structure} /> : null}</View>

        {/* Sticky — keep an opaque background so content scrolls underneath cleanly. */}
        <View className="bg-ink-950 px-4 pb-3 pt-4">
          <SegmentedControl options={tabs} value={tab} onChange={setTab} />
        </View>

        <View className="px-4">
          {tab === 'primary' ? (
            isMuscle ? (
              <TriggerPointsPanel detail={detail} selectedTrpId={selectedTrpId} onSelectTrp={selectTrp} />
            ) : (
              <MobilityPanel detail={detail} />
            )
          ) : null}
          {tab === 'chain' ? <ChainPanel detail={detail} /> : null}
          {tab === 'anatomy' ? <AnatomyPanel detail={detail} /> : null}
          <Text className="mt-8 text-center text-[11px] text-fg-faint">
            Educational content — not a diagnosis or a substitute for a clinician.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
