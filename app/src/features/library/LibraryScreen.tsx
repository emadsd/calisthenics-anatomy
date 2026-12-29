/**
 * Exercises — the second tab: every exercise with its picture, by kind and body part, and the app's one search
 * (exercises, muscles and joints, pain areas, skills and tracks).
 */
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { TabHeader } from '@/components/ui/PageHeader';
import { Chip, Icon, SectionLabel, SegmentedControl, type IconName, type SegmentOption } from '@/components/ui/primitives';
import { anatomy, type SearchHit } from '@/data';
import type { Exercise, ExerciseCategory, RegionId } from '@/domain/schema';
import { CATEGORY_ORDER } from '@/features/session/buildSession';
import { openPainZone, openSkill, openStructure, openTrack } from '@/lib/navigation';
import { categoryLabel, categoryTone, palette, toneHex, type Tone } from '@/theme/semantic';

type Kind = 'all' | ExerciseCategory;
/** Strength first here: a session runs the other way round. */
const ORDER: readonly ExerciseCategory[] = [...CATEGORY_ORDER].reverse();
const KINDS: readonly SegmentOption<Kind>[] = [{ key: 'all', label: 'All' }, ...ORDER.map((c) => ({ key: c, label: categoryLabel[c] }))];

/** Shorter than the regions' own names, for one line of chips. */
const PART_LABEL: Record<string, string> = {
  rg_head: 'Head', rg_neck: 'Neck', rg_shoulder: 'Shoulder', rg_arm: 'Arm', rg_wrist_hand: 'Wrist & hand', rg_chest: 'Chest', rg_upper_back: 'Upper back',
  rg_abdomen: 'Core', rg_lower_back: 'Lower back', rg_hip: 'Hip', rg_thigh: 'Thigh', rg_knee: 'Knee', rg_leg: 'Calf & shin', rg_ankle_foot: 'Ankle & foot',
};

/** Every exercise by kind, then name, with the body parts it works. */
let library: { exercise: Exercise; parts: Set<RegionId> }[] | null = null;
const allExercises = () =>
  (library ??= anatomy
    .exercises()
    .map((exercise) => ({
      exercise,
      parts: new Set(exercise.targets.structureIds.flatMap((id) => anatomy.structure(id)?.regionId ?? [])),
    }))
    .sort((a, b) => ORDER.indexOf(a.exercise.category) - ORDER.indexOf(b.exercise.category) || a.exercise.name.localeCompare(b.exercise.name)));

const GROUPS: { kind: SearchHit['kind']; title: string }[] = [
  { kind: 'exercise', title: 'Exercises' },
  { kind: 'structure', title: 'Muscles & joints' },
  { kind: 'painZone', title: 'Where it hurts' },
  { kind: 'track', title: 'Tracks' },
  { kind: 'skill', title: 'Skills' },
];

type Row = { key: string; title: string } | { key: string; hit: SearchHit } | { key: string; exercise: Exercise };

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [part, setPart] = useState<RegionId | null>(null);
  const searching = query.trim().length >= 2;
  const hits = useMemo(() => (searching ? anatomy.search(query, 60) : []), [query, searching]);
  const closeOnly = hits.length > 0 && hits.every((h) => h.fuzzy);

  const parts = useMemo(() => {
    const used = new Set(allExercises().flatMap((e) => (kind === 'all' || e.exercise.category === kind ? [...e.parts] : [])));
    return anatomy.regions().filter((r) => used.has(r.id));
  }, [kind]);
  const shown = useMemo(
    () => allExercises().filter((e) => (kind === 'all' || e.exercise.category === kind) && (!part || e.parts.has(part))),
    [kind, part],
  );

  const rows = useMemo((): Row[] => {
    if (searching)
      // The kind with the best match first.
      return GROUPS.map((g) => ({ ...g, group: hits.filter((h) => h.kind === g.kind) }))
        .filter((g) => g.group.length)
        .sort((a, b) => (b.group[0]?.score ?? 0) - (a.group[0]?.score ?? 0))
        .flatMap((g): Row[] => [{ key: g.kind, title: g.title }, ...g.group.map((hit) => ({ key: `${hit.kind}-${hit.item.id}`, hit }))]);
    return ORDER.flatMap((c): Row[] => {
      const group = shown.filter((e) => e.exercise.category === c);
      return group.length ? [{ key: c, title: `${categoryLabel[c]} · ${group.length}` }, ...group.map(({ exercise }) => ({ key: exercise.id, exercise }))] : [];
    });
  }, [searching, hits, shown]);

  const pickKind = (k: Kind) => {
    setKind(k);
    if (part && !allExercises().some((e) => (k === 'all' || e.exercise.category === k) && e.parts.has(part))) setPart(null);
  };

  return (
    <View className="flex-1 bg-ink-950">
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={9}
        windowSize={9}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16 }}
        ListHeaderComponent={
          <View className="gap-3 pb-1">
            <TabHeader title="Exercises" />
            <View className="flex-row items-center gap-2 rounded-xl border border-ink-600 bg-ink-850 px-3">
              <Icon name="search-outline" size={18} color={palette.fg.faint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Exercise, muscle or where it hurts"
                placeholderTextColor={palette.fg.faint}
                selectionColor={palette.stab.DEFAULT}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                accessibilityLabel="Search"
                className="flex-1 py-3 text-base text-fg"
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
                  <Icon name="close-circle" size={18} color={palette.fg.faint} />
                </Pressable>
              ) : null}
            </View>
            {searching ? (
              closeOnly ? <Text className="text-xs text-fg-muted">Nothing spelled “{query.trim()}” — closest matches:</Text> : null
            ) : (
              <>
                <SegmentedControl options={KINDS} value={kind} onChange={pickKind} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-2">
                  <Chip label="Whole body" tone="focus" selected={part === null} onPress={() => setPart(null)} />
                  {parts.map((r) => (
                    <Chip key={r.id} label={PART_LABEL[r.id] ?? r.name} tone="focus" selected={part === r.id} onPress={() => setPart(part === r.id ? null : r.id)} />
                  ))}
                </ScrollView>
              </>
            )}
          </View>
        }
        ListEmptyComponent={<Text className="pt-4 text-sm text-fg-muted">{searching ? `No matches for “${query.trim()}”.` : 'No exercises here.'}</Text>}
        renderItem={({ item }) =>
          'title' in item ? (
            <SectionLabel className="mt-5">{item.title}</SectionLabel>
          ) : (
            <View className="pb-2">{'exercise' in item ? <ExerciseRow exercise={item.exercise} /> : <Hit hit={item.hit} />}</View>
          )
        }
      />
    </View>
  );
}

const pluralize = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

function HitRow({ icon, tone, title, subtitle, onPress }: { icon: IconName; tone: Tone; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="flex-row items-center gap-3 rounded-xl border border-ink-700 bg-ink-900 p-3 active:opacity-75"
    >
      <Icon name={icon} size={19} color={toneHex[tone]} />
      <View className="flex-1">
        <Text className="text-[15px] font-semibold text-fg">{title}</Text>
        <Text numberOfLines={1} className="text-xs text-fg-faint">
          {subtitle}
        </Text>
      </View>
      <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
    </Pressable>
  );
}

function Hit({ hit }: { hit: SearchHit }) {
  switch (hit.kind) {
    case 'exercise':
      return <ExerciseRow exercise={hit.item} kind />;
    case 'structure':
      return <HitRow icon="fitness-outline" tone="focus" title={hit.item.name} subtitle={hit.item.summary} onPress={() => openStructure(hit.item.id)} />;
    case 'painZone':
      return (
        <HitRow
          icon="radio-button-on"
          tone="pain"
          title={hit.item.name}
          subtitle={`${pluralize(anatomy.referralSources(hit.item.id).length, 'possible source')} · ${hit.item.clinicalName}`}
          onPress={() => openPainZone(hit.item.id)}
        />
      );
    case 'skill':
      return <HitRow icon="barbell-outline" tone="stab" title={hit.item.name} subtitle={hit.item.summary} onPress={() => openSkill(hit.item.id)} />;
    case 'track':
      return <HitRow icon="trending-up-outline" tone={categoryTone.stability} title={hit.item.name} subtitle={hit.item.summary} onPress={() => openTrack(hit.item.id)} />;
  }
}
