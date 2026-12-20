/**
 * Press test: the muscle on the 3D body with the one trigger point to press (X) and where its pain
 * travels (red). Mirrored for a left-sided complaint. Each press question mounts its own card-sized
 * GL view (the previous one is released on unmount), and only while the check screen is focused.
 */
import { useIsFocused } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { xrayFor, type DrawRequest } from '@/anatomy3d/drawState';
import type { FocusTarget } from '@/anatomy3d/focus';
import { AnatomyView } from '@/components/anatomy3d/AnatomyView';
import { anatomy, dataset } from '@/data';
import type { Structure, TriggerPoint } from '@/domain/schema';
import { palette } from '@/theme/semantic';

const VIEW_STYLE = { height: 300, borderRadius: 14, borderWidth: 1, borderColor: palette.ink['700'] } as const;

export function PressView({ trp, structure, side }: { trp: TriggerPoint; structure: Structure; side: 'right' | 'left' }) {
  const focused = useIsFocused();
  const request: DrawRequest = useMemo(
    () => ({
      xray: xrayFor(dataset, [structure.id]),
      side,
      highlights: [{ structureId: structure.id, amount: 1 }],
      heat: trp.referrals.map((r) => ({ zoneId: r.painZoneId, intensity: r.intensity })),
      markers: [{ trpId: trp.id, state: 'selected' as const }],
    }),
    [structure.id, trp, side],
  );
  const focus: FocusTarget = {
    kind: 'structure',
    id: structure.id,
    side,
    include: trp.referrals.filter((r) => r.intensity === 'essential').map((r) => r.painZoneId),
    trp: trp.id,
  };
  const zones = trp.referrals
    .filter((r) => r.intensity === 'essential')
    .map((r) => anatomy.painZone(r.painZoneId)?.name.toLowerCase())
    .filter(Boolean)
    .join(', ');

  return focused ? (
    <AnatomyView
      variant="card"
      request={request}
      focus={focus}
      focusKey={`${trp.id}:${side}`}
      active={focused}
      accessibilityLabel={`3D view: ${structure.name} ${trp.code} marked with an X${zones ? `; its pain travels to the ${zones}` : ''}`}
      style={VIEW_STYLE}
    >
      <View className="absolute bottom-2 left-2 flex-row gap-1.5" pointerEvents="none">
        <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
          <Text className="text-[10px] font-semibold text-pain-soft">✕ press here</Text>
        </View>
        <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
          <Text className="text-[10px] font-semibold text-fg-faint">red = where it can hurt</Text>
        </View>
      </View>
    </AnatomyView>
  ) : (
    <View style={[VIEW_STYLE, { backgroundColor: palette.ink['950'] }]} />
  );
}
