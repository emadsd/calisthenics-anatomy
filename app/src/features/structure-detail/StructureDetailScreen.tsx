/**
 * Muscle / joint page — route: /structure/[id]?trp=<triggerPointId>
 *
 *  ┌ Back · region · save, then the name
 *  ├ 3D referral card: the structure on the 3D body, TrP X's, referred-pain heat, TrP chips, legend
 *  ├ Sticky tabs — a muscle: Pain · Strengthen · Chain · Anatomy; a joint: Mobility · Chain · Anatomy
 *  └ Tab content
 *
 * Opened for a trigger point (from the 3D body or a pain area) it starts on Pain, otherwise on how to train it.
 * Selecting a trigger point anywhere (marker, chip, card) drives both the heatmap and the expanded card, so
 * "where it is" and "where it hurts" stay in sync.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackBar } from '@/components/ui/PageHeader';
import { EmptyState, SegmentedControl, type SegmentOption } from '@/components/ui/primitives';
import { isTriggerPointId, type TriggerPointId } from '@/domain/schema';
import { useUserStore } from '@/store/useUserStore';
import { DetailHeader } from './components/DetailHeader';
import { AnatomyPanel, ChainPanel, MobilityPanel, StrengthenPanel, TriggerPointsPanel } from './components/panels';
import { ReferralMap3DCard } from './components/ReferralMap3DCard';
import { useStructureDetail } from './useStructureDetail';

type Tab = 'pain' | 'strengthen' | 'mobility' | 'chain' | 'anatomy';
const MUSCLE_TABS: readonly SegmentOption<Tab>[] = [
  { key: 'pain', label: 'Pain' },
  { key: 'strengthen', label: 'Strengthen' },
  { key: 'chain', label: 'Chain' },
  { key: 'anatomy', label: 'Anatomy' },
];
const JOINT_TABS: readonly SegmentOption<Tab>[] = [
  { key: 'mobility', label: 'Mobility' },
  { key: 'chain', label: 'Chain' },
  { key: 'anatomy', label: 'Anatomy' },
];

export default function StructureDetailScreen() {
  const params = useLocalSearchParams<{ id: string; trp?: string }>();
  const detail = useStructureDetail(params.id);
  const insets = useSafeAreaInsets();
  const markViewed = useUserStore((s) => s.markViewed);

  const initialTrp =
    isTriggerPointId(params.trp) && detail?.triggerPoints.some((t) => t.id === params.trp) ? params.trp : null;
  const [selectedTrpId, setSelectedTrpId] = useState<TriggerPointId | null>(initialTrp);
  const isMuscle = detail?.structure.kind === 'muscle';
  const [tab, setTab] = useState<Tab>(isMuscle ? (initialTrp ? 'pain' : 'strengthen') : 'mobility');

  const structureId = detail?.structure.id;
  useEffect(() => {
    if (structureId) markViewed(structureId);
  }, [structureId, markViewed]);

  if (!detail) {
    return (
      <View className="flex-1 gap-6 bg-ink-950 px-4" style={{ paddingTop: insets.top + 8 }}>
        <BackBar />
        <EmptyState icon="help-circle-outline" title="Not found" body="This muscle or joint isn’t in this version of the app." />
      </View>
    );
  }

  const { structure, region, triggerPoints } = detail;
  const selectTrp = (id: TriggerPointId | null) => {
    setSelectedTrpId(id);
    if (id) setTab(isMuscle ? 'pain' : 'mobility');
  };

  return (
    // The scrolling starts below the phone's clock, or that is where the tabs would stick.
    <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top }}>
      <ScrollView
        stickyHeaderIndices={[2]}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4">
          <DetailHeader structure={structure} region={region} />
        </View>

        <View className="px-4">
          <ReferralMap3DCard
            structure={structure}
            triggerPoints={triggerPoints}
            selectedTrpId={selectedTrpId}
            onSelectTrp={selectTrp}
          />
        </View>

        {/* Sticky — keep an opaque background so content scrolls underneath cleanly. */}
        <View className="bg-ink-950 px-4 pb-3 pt-4">
          <SegmentedControl options={isMuscle ? MUSCLE_TABS : JOINT_TABS} value={tab} onChange={setTab} fit />
        </View>

        <View className="px-4">
          {tab === 'pain' ? <TriggerPointsPanel detail={detail} selectedTrpId={selectedTrpId} onSelectTrp={selectTrp} /> : null}
          {tab === 'strengthen' && structure.kind === 'muscle' ? <StrengthenPanel muscle={structure} exercises={detail.exercises} /> : null}
          {tab === 'mobility' ? <MobilityPanel detail={detail} /> : null}
          {tab === 'chain' ? <ChainPanel detail={detail} /> : null}
          {tab === 'anatomy' ? <AnatomyPanel detail={detail} /> : null}
          <Text className="mt-8 text-center text-xs text-fg-faint">Educational content — not a diagnosis or a substitute for a clinician.</Text>
        </View>
      </ScrollView>
    </View>
  );
}
