/**
 * Mode B map on the detail screen: the structure glowing on the 3D body (right side), its trigger
 * point X's and the referred-pain heat (solid = essential, stipple = spillover). Selecting a point
 * (chip or X) narrows the heat to that point's referral and re-frames the camera.
 * The GL view only exists while this screen is focused: chain hopping pushes detail screen on detail
 * screen, and each live GL context (with 4× MSAA) costs tens of MB of GPU memory.
 */
import { useIsFocused } from 'expo-router';
import { useMemo, useRef, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { xrayFor, type DrawRequest } from '@/anatomy3d/drawState';
import type { FocusTarget } from '@/anatomy3d/focus';
import { AnatomyView, type AnatomyViewHandle, type ViewPreset } from '@/components/anatomy3d/AnatomyView';
import { Card, Chip, Icon, SectionLabel } from '@/components/ui/primitives';
import { anatomy, dataset } from '@/data';
import { isTriggerPointId, type Structure, type TriggerPoint, type TriggerPointId } from '@/domain/schema';
import { tapFeedback } from '@/lib/haptics';
import { openInBodyMap } from '@/lib/navigation';
import { palette, toneHex } from '@/theme/semantic';

interface Props {
  structure: Structure;
  triggerPoints: readonly TriggerPoint[];
  selectedTrpId: TriggerPointId | null;
  onSelectTrp: (id: TriggerPointId | null) => void;
}

const VIEW_STYLE = { height: 340, borderRadius: 14, borderWidth: 1, borderColor: palette.ink['700'] } as const;

const PRESETS: { key: ViewPreset; label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'right', label: 'Side' },
];

export function ReferralMap3DCard({ structure, triggerPoints, selectedTrpId, onSelectTrp }: Props) {
  const viewer = useRef<AnatomyViewHandle>(null);
  const focused = useIsFocused();
  const referral = useMemo(() => anatomy.referralMap(structure.id, selectedTrpId), [structure.id, selectedTrpId]);
  const deep = structure.kind === 'joint' || structure.layer !== 'superficial';

  const request: DrawRequest = useMemo(
    () => ({
      xray: xrayFor(dataset, [structure.id]),
      side: 'right',
      highlights: [{ structureId: structure.id, amount: 1 }],
      heat: [...referral].map(([zoneId, intensity]) => ({ zoneId, intensity })),
      markers: triggerPoints.map((t) => ({
        trpId: t.id,
        state: selectedTrpId === null ? ('normal' as const) : t.id === selectedTrpId ? ('selected' as const) : ('dimmed' as const),
      })),
    }),
    [structure.id, referral, triggerPoints, selectedTrpId],
  );

  const focus: FocusTarget = {
    kind: 'structure',
    id: structure.id,
    side: 'right',
    include: [...referral].filter(([, i]) => i === 'essential').map(([z]) => z),
    trp: selectedTrpId,
  };

  const selectedTrp = triggerPoints.find((t) => t.id === selectedTrpId);
  const essentialNames = [...referral]
    .filter(([, i]) => i === 'essential')
    .map(([id]) => anatomy.painZone(id)?.name)
    .filter(Boolean)
    .join(', ');

  return (
    <Card className="gap-3">
      <SectionLabel right={<Text className="text-[11px] text-fg-faint">Right side</Text>}>
        {triggerPoints.length ? 'Trigger points & referral' : 'Location'}
      </SectionLabel>

      {focused ? (
        <AnatomyView
          ref={viewer}
          variant="card"
          request={request}
          focus={focus}
          focusKey={`${structure.id}:${selectedTrpId ?? 'all'}`}
          active={focused}
          onTapMarker={(id) => {
            if (!isTriggerPointId(id)) return;
            tapFeedback();
            onSelectTrp(id === selectedTrpId ? null : id);
          }}
          accessibilityLabel={`3D view of ${structure.name}${essentialNames ? `, referring pain to ${essentialNames}` : ''}`}
          style={VIEW_STYLE}
        >
          <View className="absolute left-2 top-2 flex-row gap-1 rounded-xl border border-ink-700 bg-ink-900/90 p-1" pointerEvents="box-none">
            {PRESETS.map((p) => (
              <Pressable
                key={p.key}
                onPress={() => viewer.current?.setView(p.key)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={`${p.label} view`}
                className="rounded-lg px-2 py-1 active:bg-ink-800"
              >
                <Text className="text-[11px] font-semibold text-fg-muted">{p.label}</Text>
              </Pressable>
            ))}
          </View>
          <View className="absolute right-2 top-2" pointerEvents="box-none">
            <Pressable
              onPress={() => openInBodyMap(structure.id, selectedTrpId ?? undefined)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Open in the full-screen body map"
              className="h-8 w-8 items-center justify-center rounded-full border border-ink-700 bg-ink-900/90 active:opacity-70"
            >
              <Icon name="expand-outline" size={15} color={palette.fg.DEFAULT} />
            </Pressable>
          </View>
          <View className="absolute bottom-2 left-2 flex-row gap-1.5" pointerEvents="none">
            <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
              <Text className="text-[10px] font-semibold text-fg-faint">Drag to spin · pinch to zoom</Text>
            </View>
            {deep ? (
              <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-focus">X-ray on</Text>
              </View>
            ) : null}
          </View>
        </AnatomyView>
      ) : (
        <View style={[VIEW_STYLE, { backgroundColor: palette.ink['950'] }]} />
      )}

      {triggerPoints.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-2">
          <Chip label="All points" selected={selectedTrpId === null} tone="pain" onPress={() => onSelectTrp(null)} />
          {triggerPoints.map((t) => (
            <Chip
              key={t.id}
              label={`${t.code} · ${t.name}`}
              tone="pain"
              dot
              selected={t.id === selectedTrpId}
              onPress={() => onSelectTrp(t.id === selectedTrpId ? null : t.id)}
              accessibilityLabel={`${t.code}, ${t.name}`}
            />
          ))}
        </ScrollView>
      ) : null}

      {selectedTrp ? (
        <Text className="text-xs leading-4 text-fg-muted">
          <Text className="font-semibold text-pain-soft">{selectedTrp.code}</Text> refers to{' '}
          {selectedTrp.referrals
            .map((r) => `${anatomy.painZone(r.painZoneId)?.name ?? r.painZoneId}${r.intensity === 'spillover' ? ' (spillover)' : ''}`)
            .join(', ')}
          .
        </Text>
      ) : null}

      <Legend structureLabel={structure.kind === 'muscle' ? 'Muscle' : 'Joint'} showReferral={triggerPoints.length > 0} />
    </Card>
  );
}

function Legend({ structureLabel, showReferral }: { structureLabel: string; showReferral: boolean }) {
  const item = (swatch: ReactNode, label: string) => (
    <View key={label} className="flex-row items-center gap-1.5">
      {swatch}
      <Text className="text-[11px] text-fg-muted">{label}</Text>
    </View>
  );
  return (
    <View className="flex-row flex-wrap gap-x-4 gap-y-1.5 border-t border-ink-700 pt-3">
      {showReferral
        ? [
            item(
              <Svg width={14} height={14}>
                <Rect x={1} y={1} width={12} height={12} rx={3} fill={toneHex.pain} fillOpacity={0.7} />
              </Svg>,
              'Essential pain',
            ),
            item(
              <Svg width={14} height={14}>
                <Defs>
                  <Pattern id="legend3d-stipple" patternUnits="userSpaceOnUse" width={3} height={3}>
                    <Circle cx={1.5} cy={1.5} r={0.8} fill={toneHex.pain} />
                  </Pattern>
                </Defs>
                <Rect x={1} y={1} width={12} height={12} rx={3} fill="url(#legend3d-stipple)" stroke={toneHex.pain} strokeOpacity={0.6} strokeWidth={1} />
              </Svg>,
              'Spillover',
            ),
            item(
              <Svg width={14} height={14}>
                <Path d="M3,3 L11,11 M11,3 L3,11" stroke={toneHex.pain} strokeWidth={2.2} strokeLinecap="round" />
              </Svg>,
              'Trigger point',
            ),
          ]
        : null}
      {item(
        <Svg width={14} height={14}>
          <Rect x={1} y={1} width={12} height={12} rx={3} fill={toneHex.focus} fillOpacity={0.35} stroke={toneHex.focus} strokeWidth={1.2} />
        </Svg>,
        structureLabel,
      )}
    </View>
  );
}
