/**
 * List mode of the Body tab — the screen-reader-friendly twin of the 3D view.
 *  Mode A "Where does it hurt?": pain zone → ranked trigger-point sources (primary / secondary)
 *  Mode B "Explore": what you saved and opened last, then every muscle and joint → detail screen
 */
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Badge, Chip, Icon, SectionLabel } from '@/components/ui/primitives';
import { anatomy, type ReferralSource } from '@/data';
import type { PainZone, PainZoneId, Structure, StructureId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { openStructure } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';

export function BodyMapList({
  mode,
  openZone,
  onToggleZone,
}: {
  mode: 'hurt' | 'explore';
  openZone: PainZoneId | null;
  onToggleZone: (id: PainZoneId) => void;
}) {
  const zonesByRegion = useMemo(
    () =>
      anatomy
        .regions()
        .map((region) => ({ region, zones: anatomy.painZones().filter((z) => z.regionId === region.id) }))
        .filter((g) => g.zones.length),
    [],
  );
  const byRegion = useMemo(
    () =>
      anatomy
        .regions()
        .map((region) => ({ region, items: anatomy.structures().filter((s) => s.regionId === region.id) }))
        .filter((g) => g.items.length),
    [],
  );
  if (mode === 'hurt') {
    return (
      <View className="gap-4">
        <Text className="text-sm leading-5 text-fg-muted">
          Pick where you feel it. Trigger points usually hurt somewhere else — we rank the muscles that commonly refer
          pain there.
        </Text>
        {zonesByRegion.map(({ region, zones }) => (
          <View key={region.id} className="gap-2">
            <SectionLabel>{region.name}</SectionLabel>
            {zones.map((z) => (
              <ZoneRow key={z.id} zone={z} open={openZone === z.id} onToggle={() => onToggleZone(z.id)} />
            ))}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View className="gap-4">
      <Kept />
      {byRegion.map(({ region, items }) => (
        <StructureGroup key={region.id} title={region.name} items={items} />
      ))}
    </View>
  );
}

/** The muscles and joints you bookmarked, and the last few you opened. */
function Kept() {
  const favorites = useUserStore((s) => s.favorites);
  const recent = useUserStore((s) => s.recent);
  const chips = (ids: readonly StructureId[], icon?: 'bookmark') =>
    ids.map((id) => {
      const s = anatomy.structure(id);
      return s ? <Chip key={id} label={s.name} icon={icon} tone="focus" onPress={() => openStructure(id)} /> : null;
    });
  const last = recent.filter((id) => !favorites.includes(id)).slice(0, 6);
  return favorites.length || last.length ? (
    <View className="gap-4">
      {favorites.length ? (
        <View>
          <SectionLabel>Saved</SectionLabel>
          <View className="flex-row flex-wrap gap-2">{chips(favorites, 'bookmark')}</View>
        </View>
      ) : null}
      {last.length ? (
        <View>
          <SectionLabel>Opened last</SectionLabel>
          <View className="flex-row flex-wrap gap-2">{chips(last)}</View>
        </View>
      ) : null}
    </View>
  ) : null;
}

function ZoneRow({ zone, open, onToggle }: { zone: PainZone; open: boolean; onToggle: () => void }) {
  const sources = useMemo(() => anatomy.referralSources(zone.id), [zone.id]);
  const primary = sources.filter((s) => s.tier === 'primary');
  const secondary = sources.filter((s) => s.tier === 'secondary');

  return (
    <View className={cx('rounded-2xl border bg-ink-850', open ? 'border-pain/40' : 'border-ink-700')}>
      <Pressable
        onPress={() => {
          tapFeedback();
          onToggle();
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${zone.name}, ${sources.length} possible sources`}
        className="flex-row items-center gap-3 p-3.5 active:opacity-80"
      >
        <View className="h-8 w-8 items-center justify-center rounded-full bg-pain/15">
          <Icon name="radio-button-on" size={14} color={toneHex.pain} />
        </View>
        <View className="flex-1">
          <Text className="text-[15px] font-semibold text-fg">{zone.name}</Text>
          <Text className="text-xs text-fg-faint">{zone.clinicalName}</Text>
        </View>
        <Text className="text-xs font-semibold text-fg-faint">{sources.length}</Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} color={palette.fg.faint} />
      </Pressable>
      {open ? (
        <View className="gap-3 border-t border-ink-700 p-3.5">
          {primary.length ? <SourceGroup title="Primary suspects" sources={primary} zoneId={zone.id} /> : null}
          {secondary.length ? <SourceGroup title="Also possible (spillover)" sources={secondary} zoneId={zone.id} /> : null}
          {!sources.length ? <Text className="text-sm text-fg-muted">No mapped sources yet.</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function SourceGroup({ title, sources, zoneId }: { title: string; sources: ReferralSource[]; zoneId: PainZoneId }) {
  return (
    <View className="gap-2">
      <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-fg-faint">{title}</Text>
      {sources.map((s) => {
        // Open the detail with the most relevant point pre-selected (essential referral first).
        const best =
          s.triggerPoints.find((t) => t.referrals.some((r) => r.painZoneId === zoneId && r.intensity === 'essential')) ??
          s.triggerPoints[0];
        return (
          <Pressable
            key={s.structure.id}
            onPress={() => openStructure(s.structure.id, best?.id)}
            accessibilityRole="button"
            accessibilityLabel={`${s.structure.name}, ${s.tier} source`}
            className="flex-row items-center gap-3 rounded-xl bg-ink-800 px-3 py-2.5 active:opacity-80"
          >
            <View className={cx('h-2 w-2 rounded-full', s.tier === 'primary' ? 'bg-pain' : 'bg-pain/40')} />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-fg">{s.structure.name}</Text>
              <Text className="text-xs text-fg-faint">{s.triggerPoints.map((t) => `${t.code} ${t.name}`).join(' · ')}</Text>
            </View>
            {s.structure.coverage === 'full' ? <Badge label="Protocol" tone="mob" /> : null}
            <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
          </Pressable>
        );
      })}
    </View>
  );
}

function StructureGroup({ title, items }: { title: string; items: readonly Structure[] }) {
  if (!items.length) return null;
  return (
    <View className="gap-2">
      <SectionLabel>{title}</SectionLabel>
      {items.map((s) => {
        const trpCount = anatomy.triggerPointsFor(s.id).length;
        return (
          <Pressable
            key={s.id}
            onPress={() => openStructure(s.id)}
            accessibilityRole="button"
            accessibilityLabel={`${s.name}, ${s.kind}`}
            className="flex-row items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5 active:opacity-80"
          >
            <View className="h-8 w-8 items-center justify-center rounded-full bg-focus/15">
              <Icon name={s.kind === 'muscle' ? 'fitness-outline' : 'git-commit-outline'} size={15} color={toneHex.focus} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-semibold text-fg">{s.name}</Text>
              <Text numberOfLines={1} className="text-xs text-fg-faint">
                {s.summary}
              </Text>
            </View>
            {trpCount ? <Badge label={`${trpCount} TrP`} tone="pain" /> : null}
            {s.kind === 'joint' ? <Badge label="Joint" tone="focus" /> : null}
            <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
          </Pressable>
        );
      })}
    </View>
  );
}
