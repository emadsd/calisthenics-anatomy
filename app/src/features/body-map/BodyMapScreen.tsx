/**
 * Body Map tab — the 3D, whole-body entry point.
 *   Mode A "Where does it hurt?": tap the spot → the zone lights up and the muscles that refer pain
 *     there glow, with their trigger-point X's; the card ranks them.
 *   Mode B "Explore": tap a muscle → it glows, its X's appear and its referral pattern heats up.
 * A list toggle lays the accessible list (same queries) over the 3D view; the GL view stays mounted
 * but stops drawing, so switching back is instant and the camera flies to anything picked in the list.
 * Deep links: /?zone=pz_… (Mode A) · /?structure=mus_…&trp=trp_… (Mode B); in-app links add `at`.
 */
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EMPTY_REQUEST, xrayFor, type DrawRequest, type XrayLevel } from '@/anatomy3d/drawState';
import type { FocusTarget } from '@/anatomy3d/focus';
import type { BodySide } from '@/anatomy3d/picking';
import { atlasCredit } from '@/anatomy3d/runtime';
import { AnatomyView, type AnatomyViewHandle, type BodyTap, type StructureTap } from '@/components/anatomy3d/AnatomyView';
import { ViewPresets, XrayControl } from '@/components/anatomy3d/ViewerControls';
import { Badge, Chip, Icon, IconButton, SegmentedControl } from '@/components/ui/primitives';
import { anatomy, dataset } from '@/data';
import {
  isPainZoneId,
  isStructureId,
  isTriggerPointId,
  type PainZoneId,
  type StructureId,
  type TriggerPointId,
} from '@/domain/schema';
import { tapFeedback } from '@/lib/haptics';
import { openCheck, openStructure } from '@/lib/navigation';
import { reportError } from '@/lib/report';
import { palette, toneHex } from '@/theme/semantic';
import { BodyMapList } from './BodyMapList';

type Mode = 'hurt' | 'explore';

const MODEL_CREDIT = atlasCredit();

/** Approximate height of a selection card; the camera frames its subject above it. */
const CARD_INSET = 250;
/** Extra card height when it lists what lies under the tapped spot. */
const BENEATH_ROW = 40;
/** The zone card's "Find the source" button. */
const FIND_ROW = 48;

interface ZoneSelection {
  zoneId: PainZoneId;
  side: BodySide;
}
interface StructureSelection {
  id: StructureId;
  side: BodySide;
}

const sideLabel = (side: BodySide) => (side === 'right' ? 'Right' : 'Left');

/** Zones a structure (or one of its trigger points) refers essential pain into — framed with it. */
const essentialZones = (id: StructureId, trp: TriggerPointId | null = null) =>
  [...anatomy.referralMap(id, trp)].filter(([, i]) => i === 'essential').map(([z]) => z);

export default function BodyMapScreen() {
  const params = useLocalSearchParams<{ zone?: string; structure?: string; trp?: string; at?: string }>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const viewer = useRef<AnatomyViewHandle>(null);

  const [mode, setMode] = useState<Mode>('hurt');
  const [listView, setListView] = useState(false);
  /** Why the 3D body can't run on this device (null = fine). Switches to the list; "Try 3D again" remounts. */
  const [glFailure, setGlFailure] = useState<string | null>(null);
  const [glAttempt, setGlAttempt] = useState(0);
  const [zoneSel, setZoneSel] = useState<ZoneSelection | null>(null);
  const [structSel, setStructSel] = useState<StructureSelection | null>(null);
  const [trpSel, setTrpSel] = useState<TriggerPointId | null>(null);
  /** Structures under the last tapped spot (deeper first after the tapped one), offered as chips. */
  const [beneath, setBeneath] = useState<StructureId[]>([]);
  const [xrayManual, setXrayManual] = useState<XrayLevel | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ target: FocusTarget; key: string }>({ target: { kind: 'body' }, key: 'body' });

  // Deep links from Search / detail screens.
  useEffect(() => {
    if (isPainZoneId(params.zone)) {
      setMode('hurt');
      setStructSel(null);
      selectZone(params.zone, 'right');
    } else if (isStructureId(params.structure)) {
      const id = params.structure;
      setMode('explore');
      setZoneSel(null);
      const trp = isTriggerPointId(params.trp) ? params.trp : null;
      setStructSel({ id, side: 'right' });
      setBeneath([]);
      setTrpSel(trp);
      setFocus({
        target: { kind: 'structure', id, side: 'right', include: essentialZones(id, trp), trp },
        key: `structure:${id}:${Date.now()}`,
      });
    }
    setXrayManual(null);
    setNotice(null);
    // selectZone only sets state; the effect is keyed on the incoming params (`at` = fresh link).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.zone, params.structure, params.trp, params.at]);

  const sources = useMemo(() => (zoneSel ? anatomy.referralSources(zoneSel.zoneId) : []), [zoneSel]);

  const request: DrawRequest = useMemo(() => {
    if (mode === 'hurt' && zoneSel) {
      const primary = sources.filter((s) => s.tier === 'primary');
      const auto = xrayFor(dataset, primary.map((s) => s.structure.id));
      return {
        xray: xrayManual ?? auto,
        side: zoneSel.side,
        highlights: sources.map((s) => ({ structureId: s.structure.id, amount: s.tier === 'primary' ? 1 : 0.4 })),
        heat: [{ zoneId: zoneSel.zoneId, intensity: 'essential' }],
        markers: primary.flatMap((s) => s.triggerPoints.map((t) => ({ trpId: t.id, state: 'normal' as const }))),
      };
    }
    if (mode === 'explore' && structSel) {
      const trps = anatomy.triggerPointsFor(structSel.id);
      const referral = anatomy.referralMap(structSel.id, trpSel);
      return {
        xray: xrayManual ?? xrayFor(dataset, [structSel.id]),
        side: structSel.side,
        highlights: [{ structureId: structSel.id, amount: 1 }],
        heat: [...referral].map(([zoneId, intensity]) => ({ zoneId, intensity })),
        markers: trps.map((t) => ({
          trpId: t.id,
          state: trpSel === null ? ('normal' as const) : t.id === trpSel ? ('selected' as const) : ('dimmed' as const),
        })),
      };
    }
    return { ...EMPTY_REQUEST, xray: xrayManual ?? 'surface' };
  }, [mode, zoneSel, structSel, trpSel, sources, xrayManual]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setZoneSel(null);
    setStructSel(null);
    setBeneath([]);
    setTrpSel(null);
    setXrayManual(null);
    setNotice(null);
  };

  /** Select a pain zone and fly the camera to it plus its primary trigger points. */
  function selectZone(zoneId: PainZoneId, side: BodySide) {
    setZoneSel({ zoneId, side });
    const includeTrps = anatomy
      .referralSources(zoneId)
      .filter((s) => s.tier === 'primary')
      .flatMap((s) => s.triggerPoints.map((t) => t.id));
    setFocus({ target: { kind: 'zone', id: zoneId, side, includeTrps }, key: `zone:${zoneId}:${side}:${Date.now()}` });
  }

  const onTapBody = (tap: BodyTap | null) => {
    const best = tap?.zones.find((z) => z.gap <= 0) ?? tap?.zones[0];
    if (!tap || !best) {
      setZoneSel(null);
      setNotice(tap ? 'No mapped pain zone right there yet — try a spot nearby or use the list.' : null);
      return;
    }
    tapFeedback();
    setNotice(null);
    setXrayManual(null);
    selectZone(best.zoneId as PainZoneId, best.side);
  };

  const onToggleListZone = (id: PainZoneId) => {
    setNotice(null);
    setXrayManual(null);
    if (zoneSel?.zoneId === id) setZoneSel(null);
    else selectZone(id, zoneSel?.side ?? 'right');
  };

  /** Select a structure in Explore and fly to it with the zones it refers into. */
  function selectStructure(id: StructureId, side: BodySide, under: StructureId[]) {
    setStructSel({ id, side });
    setBeneath(under);
    setTrpSel(null);
    setXrayManual(null);
    setFocus({
      target: { kind: 'structure', id, side, include: essentialZones(id) },
      key: `structure:${id}:${side}:${Date.now()}`,
    });
  }

  const onTapStructure = (tap: StructureTap | null) => {
    if (!tap) {
      setStructSel(null);
      setBeneath([]);
      setTrpSel(null);
      return;
    }
    tapFeedback();
    selectStructure(tap.structureId as StructureId, tap.side, tap.beneath.filter(isStructureId));
  };

  /** A chip from "Under it here": select that structure; the auto x-ray depth peels back what covers it. */
  const onSelectBeneath = (id: StructureId) => {
    if (!structSel) return;
    selectStructure(id, structSel.side, beneath.slice(beneath.indexOf(id) + 1));
  };

  const onTapMarker = (trpId: string) => {
    if (!isTriggerPointId(trpId)) return;
    const owner = anatomy.triggerPoint(trpId)?.structureId;
    if (mode === 'hurt' && owner) {
      openStructure(owner, trpId);
      return;
    }
    tapFeedback();
    setTrpSel((cur) => (cur === trpId ? null : trpId));
  };

  const autoXray = !xrayManual && (zoneSel !== null || structSel !== null);
  const hint =
    mode === 'hurt'
      ? zoneSel
        ? null
        : 'Tap where you feel it — we light up the muscles that refer pain there.'
      : structSel
        ? null
        : 'Tap any muscle to see its trigger points and where they send pain.';

  return (
    <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center justify-between gap-3 px-4 pb-3">
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-fg">
            Body Map
          </Text>
          <Text className="text-xs text-fg-faint">
            Whole body · {dataset.structures.length} structures · {dataset.triggerPoints.length} trigger points
          </Text>
          {/* CC BY-SA attribution for an imported anatomy atlas (none for the built-in body). */}
          {MODEL_CREDIT ? (
            <Text className="mt-0.5 text-[10px] leading-3 text-fg-faint" numberOfLines={2}>
              {MODEL_CREDIT}
            </Text>
          ) : null}
        </View>
        <IconButton
          icon={listView ? 'body-outline' : 'list-outline'}
          onPress={() => setListView((v) => !v)}
          accessibilityLabel={listView ? 'Show the 3D body' : 'Show as a list'}
        />
      </View>

      <View className="px-4 pb-3">
        <SegmentedControl
          options={[
            { key: 'hurt', label: 'Where does it hurt?', icon: 'locate-outline' },
            { key: 'explore', label: 'Explore', icon: 'body-outline' },
          ]}
          value={mode}
          onChange={switchMode}
        />
      </View>

      <View className="flex-1">
        <View
          className="flex-1"
          accessibilityElementsHidden={listView}
          importantForAccessibility={listView ? 'no-hide-descendants' : 'auto'}
        >
          <AnatomyView
            key={glAttempt}
            ref={viewer}
            variant="full"
            onUnavailable={(reason) => {
              reportError(new Error(`3D view unavailable: ${reason}`));
              setGlFailure(reason);
              setListView(true);
            }}
            request={request}
            focus={focus.target}
            focusKey={focus.key}
            active={focused && !listView}
            bottomInset={
              zoneSel || structSel
                ? CARD_INSET + (mode === 'explore' && beneath.length ? BENEATH_ROW : 0) + (mode === 'hurt' && zoneSel ? FIND_ROW : 0)
                : 0
            }
            onTapBody={mode === 'hurt' ? onTapBody : undefined}
            onTapStructure={mode === 'explore' ? onTapStructure : undefined}
            onTapMarker={onTapMarker}
            accessibilityLabel={
              mode === 'hurt'
                ? 'Interactive 3D body. Tap where it hurts. Use the list button for an accessible list.'
                : 'Interactive 3D body. Tap a muscle to explore it. Use the list button for an accessible list.'
            }
            style={{ flex: 1 }}
          >
            <View className="absolute left-3 top-2" pointerEvents="box-none">
              <XrayControl value={request.xray} auto={autoXray} onChange={setXrayManual} />
            </View>
            <View className="absolute right-3 top-2" pointerEvents="box-none">
              <ViewPresets onPreset={(p) => viewer.current?.setView(p)} onReset={() => viewer.current?.reset()} />
            </View>
            {hint || notice ? (
              <View className="absolute inset-x-6 bottom-4 items-center" pointerEvents="none">
                <View className="rounded-full border border-ink-700 bg-ink-900/90 px-4 py-2">
                  <Text className="text-center text-xs text-fg-muted">{notice ?? hint}</Text>
                </View>
              </View>
            ) : null}
          </AnatomyView>

          {/* Cards float over the canvas so its size (and the camera) never jumps. */}
          <View className="absolute inset-x-0 bottom-0" pointerEvents="box-none">
            {mode === 'hurt' && zoneSel ? <ZoneCard selection={zoneSel} onClose={() => setZoneSel(null)} /> : null}
            {mode === 'explore' && structSel ? (
              <StructureCard
                selection={structSel}
                trpSel={trpSel}
                onSelectTrp={setTrpSel}
                beneath={beneath}
                onSelectBeneath={onSelectBeneath}
                onClose={() => {
                  setStructSel(null);
                  setBeneath([]);
                  setTrpSel(null);
                }}
              />
            ) : null}
          </View>
        </View>

        {listView ? (
          <View className="absolute inset-0 bg-ink-950">
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
              {glFailure ? (
                <View className="mb-3 gap-2 rounded-xl border border-caution/40 bg-caution/10 p-3" accessibilityRole="alert">
                  <Text className="text-sm font-semibold text-fg">The 3D body isn't available on this device, so here's the list.</Text>
                  <Text selectable className="text-xs text-fg-faint">
                    {glFailure}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setGlFailure(null);
                      setGlAttempt((n) => n + 1);
                      setListView(false);
                    }}
                    accessibilityRole="button"
                    className="self-start rounded-full border border-ink-600 px-3 py-1.5 active:opacity-70"
                  >
                    <Text className="text-xs font-semibold text-fg">Try 3D again</Text>
                  </Pressable>
                </View>
              ) : null}
              <BodyMapList mode={mode} openZone={zoneSel?.zoneId ?? null} onToggleZone={onToggleListZone} />
            </ScrollView>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ─── Selection cards ─────────────────────────────────────────────────────────────────────

function CardShell({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  return (
    <View className="mx-3 mb-3 gap-3 rounded-3xl border border-ink-700 bg-ink-850 p-4" accessibilityLabel={label}>
      <Pressable
        onPress={onClose}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Clear selection"
        className="absolute right-3 top-3 z-10 h-8 w-8 items-center justify-center rounded-full bg-ink-800 active:opacity-70"
      >
        <Icon name="close" size={16} color={palette.fg.muted} />
      </Pressable>
      {children}
    </View>
  );
}

function ZoneCard({ selection, onClose }: { selection: ZoneSelection; onClose: () => void }) {
  const zone = anatomy.painZone(selection.zoneId);
  const sources = anatomy.referralSources(selection.zoneId);
  const primary = sources.filter((s) => s.tier === 'primary');
  const secondary = sources.filter((s) => s.tier === 'secondary');
  if (!zone) return null;
  return (
    <CardShell onClose={onClose} label={`${zone.name}: ${sources.length} possible sources`}>
      <View className="flex-row items-center gap-2 pr-10">
        <View className="h-2.5 w-2.5 rounded-full bg-pain" />
        <Text className="flex-1 text-[17px] font-bold text-fg" numberOfLines={1}>
          {zone.name}
        </Text>
        <Badge label={sideLabel(selection.side)} tone="neutral" />
      </View>
      <Text className="-mt-2 text-xs text-fg-faint">{zone.clinicalName}</Text>
      {primary.length ? (
        <View className="gap-1.5">
          <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-fg-faint">Likely sources · glowing</Text>
          <View className="flex-row flex-wrap gap-2">
            {primary.map((s) => (
              <Chip
                key={s.structure.id}
                label={s.structure.name}
                tone="focus"
                selected
                onPress={() => openStructure(s.structure.id, s.triggerPoints[0]?.id)}
                accessibilityLabel={`${s.structure.name}, primary source. Open its protocol.`}
              />
            ))}
          </View>
        </View>
      ) : null}
      {secondary.length ? (
        <View className="gap-1.5">
          <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-fg-faint">Also possible (spillover)</Text>
          <View className="flex-row flex-wrap gap-2">
            {secondary.map((s) => (
              <Chip
                key={s.structure.id}
                label={s.structure.name}
                onPress={() => openStructure(s.structure.id, s.triggerPoints[0]?.id)}
                accessibilityLabel={`${s.structure.name}, secondary source. Open its protocol.`}
              />
            ))}
          </View>
        </View>
      ) : null}
      {!sources.length ? <Text className="text-sm text-fg-muted">No mapped sources for this zone yet.</Text> : null}
      {sources.length ? (
        <Pressable
          onPress={() => openCheck(zone.id)}
          accessibilityRole="button"
          accessibilityLabel={`Find the source of pain at the ${zone.name.toLowerCase()}: a guided check`}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-focus py-2.5 active:opacity-80"
        >
          <Icon name="search-circle-outline" size={17} color={palette.ink['950']} />
          <Text className="text-sm font-bold text-ink-950">Which one is it? Find the source</Text>
        </Pressable>
      ) : null}
      <Text className="text-[11px] leading-4 text-fg-faint">Tap a glowing muscle’s X or a name for the release protocol.</Text>
    </CardShell>
  );
}

function StructureCard({
  selection,
  trpSel,
  onSelectTrp,
  beneath,
  onSelectBeneath,
  onClose,
}: {
  selection: StructureSelection;
  trpSel: TriggerPointId | null;
  onSelectTrp: (id: TriggerPointId | null) => void;
  beneath: readonly StructureId[];
  onSelectBeneath: (id: StructureId) => void;
  onClose: () => void;
}) {
  const s = anatomy.structure(selection.id);
  const trps = anatomy.triggerPointsFor(selection.id);
  if (!s) return null;
  const selected = trps.find((t) => t.id === trpSel);
  const refersTo = (selected ? [selected] : trps)
    .flatMap((t) => t.referrals.filter((r) => r.intensity === 'essential').map((r) => anatomy.painZone(r.painZoneId)?.name))
    .filter((n, i, a): n is string => !!n && a.indexOf(n) === i);
  return (
    <CardShell onClose={onClose} label={`${s.name} selected`}>
      <View className="flex-row items-center gap-2 pr-10">
        <Text className="flex-1 text-[17px] font-bold text-fg" numberOfLines={1}>
          {s.name}
        </Text>
        <Badge label={sideLabel(selection.side)} tone="neutral" />
        {s.kind === 'muscle' ? <Badge label={s.layer} tone="focus" /> : <Badge label="Joint" tone="focus" />}
      </View>
      <Text className="-mt-1 text-[13px] leading-5 text-fg-muted" numberOfLines={2}>
        {s.summary}
      </Text>
      {beneath.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-center gap-2 pr-2">
          <View className="flex-row items-center gap-1">
            <Icon name="layers-outline" size={13} color={palette.fg.faint} />
            <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-fg-faint">Under it here</Text>
          </View>
          {beneath.map((id) => {
            const name = anatomy.structure(id)?.name ?? id;
            return (
              <Chip
                key={id}
                label={name}
                tone="focus"
                onPress={() => onSelectBeneath(id)}
                accessibilityLabel={`${name} lies under ${s.name} here. Select it.`}
              />
            );
          })}
        </ScrollView>
      ) : null}
      {trps.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-2">
          <Chip label="All points" tone="pain" selected={trpSel === null} onPress={() => onSelectTrp(null)} />
          {trps.map((t) => (
            <Chip
              key={t.id}
              label={`${t.code} · ${t.name}`}
              tone="pain"
              dot
              selected={t.id === trpSel}
              onPress={() => onSelectTrp(t.id === trpSel ? null : t.id)}
            />
          ))}
        </ScrollView>
      ) : null}
      {refersTo.length ? (
        <Text className="text-xs leading-4 text-fg-muted">
          <Text className="font-semibold text-pain-soft">Refers to </Text>
          {refersTo.join(', ')}
        </Text>
      ) : null}
      <Pressable
        onPress={() => openStructure(s.id, trpSel ?? undefined)}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-2 rounded-xl bg-focus/15 py-3 active:opacity-80"
      >
        <Text className="text-sm font-semibold text-focus">{trps.length ? 'Open protocol & kinetic chain' : 'Open details'}</Text>
        <Icon name="arrow-forward" size={15} color={toneHex.focus} />
      </Pressable>
    </CardShell>
  );
}
