/**
 * Mode B map on the detail screen: the structure glowing on the 3D body (right side), its trigger
 * point X's and the referred-pain heat (solid = essential, stipple = spillover). Selecting a point
 * (chip or X) narrows the heat to that point's referral and re-frames the camera. A muscle of a limb is shown with
 * that limb alone. Its tendons are white; "Ligaments" turns the other muscles to glass and shows the joint's.
 * The GL view only exists while this screen is focused: chain hopping pushes detail screen on detail
 * screen, and each live GL context (with 4× MSAA) costs tens of MB of GPU memory.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { xrayFor, type DrawRequest } from '@/anatomy3d/drawState';
import type { FocusTarget } from '@/anatomy3d/focus';
import { LIGAMENT_REGIONS, ligamentsNear } from '@/anatomy3d/ligaments';
import { limbOfRegion } from '@/anatomy3d/limbs';
import { loadAnatomyAsync } from '@/anatomy3d/runtime';
import { AnatomyView, type AnatomyViewHandle, type ViewPreset } from '@/components/anatomy3d/AnatomyView';
import { Card, Chip, Icon, SectionLabel } from '@/components/ui/primitives';
import { anatomy, dataset } from '@/data';
import { isTriggerPointId, type Structure, type TriggerPoint, type TriggerPointId } from '@/domain/schema';
import { cx } from '@/lib/cx';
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

/** As they look in the 3D view (anatomy3d/shaders). */
const MUSCLE_HEX = '#C4574C';
const TENDON_HEX = '#E8E1D6';
const LIGAMENT_HEX = '#6DB7E8';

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

  const [ligaments, setLigaments] = useState(false);
  // Which ligaments there are around it: known once the 3D body is loaded.
  const [near, setNear] = useState<readonly string[]>([]);
  useEffect(() => {
    let alive = true;
    void loadAnatomyAsync(dataset).then((b) => {
      if (alive) setNear(ligamentsNear(b, structure.id));
    });
    return () => {
      alive = false;
    };
  }, [structure.id]);

  const request: DrawRequest = useMemo(
    () => ({
      xray: xrayFor(dataset, [structure.id]),
      side: 'right',
      highlights: [{ structureId: structure.id, amount: 1 }],
      limb: limbOfRegion(structure.regionId),
      ligaments,
      heat: [...referral].map(([zoneId, intensity]) => ({ zoneId, intensity })),
      markers: triggerPoints.map((t) => ({
        trpId: t.id,
        state: selectedTrpId === null ? ('normal' as const) : t.id === selectedTrpId ? ('selected' as const) : ('dimmed' as const),
      })),
    }),
    [structure.id, structure.regionId, referral, triggerPoints, selectedTrpId, ligaments],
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
            <Pressable
              onPress={() => viewer.current?.reset()}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Best view"
              className="justify-center rounded-lg px-2 py-1 active:bg-ink-800"
            >
              <Icon name="scan-outline" size={14} color={toneHex.focus} />
            </Pressable>
          </View>
          <View className="absolute right-2 top-2" pointerEvents="box-none">
            <Pressable
              onPress={() => openInBodyMap(structure.id, selectedTrpId ?? undefined)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Show it on the Body tab"
              className="h-8 w-8 items-center justify-center rounded-full border border-ink-700 bg-ink-900/90 active:opacity-70"
            >
              <Icon name="expand-outline" size={15} color={palette.fg.DEFAULT} />
            </Pressable>
          </View>
          <View className="absolute bottom-2 left-2 flex-row gap-1.5" pointerEvents="none">
            <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
              <Text className="text-[10px] font-semibold text-fg-faint">Drag sideways to turn</Text>
            </View>
            {deep && !ligaments ? (
              <View className="rounded-full bg-ink-900/90 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-focus">X-ray on</Text>
              </View>
            ) : null}
          </View>
          {near.length ? (
            <View className="absolute bottom-2 right-2" pointerEvents="box-none">
              <Pressable
                onPress={() => {
                  tapFeedback();
                  setLigaments((on) => !on);
                }}
                hitSlop={6}
                accessibilityRole="switch"
                accessibilityState={{ checked: ligaments }}
                accessibilityLabel="Show the ligaments"
                className={cx('flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-70', ligaments ? 'border-focus bg-focus/20' : 'border-ink-600 bg-ink-900/90')}
              >
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: LIGAMENT_HEX }} />
                <Text className="text-[11px] font-semibold text-fg">Ligaments</Text>
              </Pressable>
            </View>
          ) : null}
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
          . <Text className="font-semibold text-fg">Where to press:</Text> {selectedTrp.location}
        </Text>
      ) : triggerPoints.length ? (
        <Text className="text-xs leading-4 text-fg-muted">
          <Text className="font-semibold text-pain-soft">TrP</Text> = trigger point: a tight, sore spot in the muscle. The ✕ is where you press; the red
          areas are where the pain can show up.
        </Text>
      ) : null}
      {ligaments && near.length ? (
        <Text className="text-xs leading-4 text-fg-muted">
          <Text className="font-semibold text-fg">Ligaments</Text> tie bone to bone; a <Text className="font-semibold text-fg">tendon</Text> ties the muscle to bone. In blue
          here: {near.map((r) => LIGAMENT_REGIONS[r]).join('; ')}.
        </Text>
      ) : null}

      <Legend structureLabel={structure.kind === 'muscle' ? 'Muscle' : 'Joint'} showReferral={triggerPoints.length > 0} tendon={structure.kind === 'muscle'} ligaments={ligaments && near.length > 0} />
    </Card>
  );
}

function Legend({ structureLabel, showReferral, tendon, ligaments }: { structureLabel: string; showReferral: boolean; tendon: boolean; ligaments: boolean }) {
  const item = (swatch: ReactNode, label: string) => (
    <View key={label} className="flex-row items-center gap-1.5">
      {swatch}
      <Text className="text-[11px] text-fg-muted">{label}</Text>
    </View>
  );
  const swatch = (fill: string) => (
    <Svg width={14} height={14}>
      <Rect x={1} y={1} width={12} height={12} rx={3} fill={fill} />
    </Svg>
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
          <Rect x={1} y={1} width={12} height={12} rx={3} fill={tendon ? MUSCLE_HEX : TENDON_HEX} stroke={toneHex.focus} strokeWidth={1.2} />
        </Svg>,
        structureLabel,
      )}
      {tendon ? item(swatch(TENDON_HEX), 'Its tendon') : null}
      {ligaments ? item(swatch(LIGAMENT_HEX), 'Ligament') : null}
    </View>
  );
}
