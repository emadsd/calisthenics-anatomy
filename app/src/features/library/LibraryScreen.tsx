/**
 * Exercises — the second tab: what should one exercise train, where, and with what? Several choices at once find the
 * exercises that do all of it in one movement (mobility and strength, stability and the back, shoulders with a band on
 * a barbell). A tap shows them one after the other, each with its demonstration, or makes a routine of them. Above it,
 * the app's one search (exercises, muscles and joints, pain areas, skills and tracks).
 */
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { TabHeader } from '@/components/ui/PageHeader';
import { Chip, Icon, SectionLabel, type IconName } from '@/components/ui/primitives';
import { GEAR, GEAR_LABEL, NO_MIX, PARTS, PART_LABEL, QUALITIES, QUALITY_LABEL, anatomy, mixFromText, mixSize, mixTitle, mixer, type GearId, type Mix, type PartId, type SearchHit } from '@/data';
import type { Exercise, Quality } from '@/domain/schema';
import { mixContext } from '@/features/exercise/context';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { openExercise, openPainZone, openRoutine, openSkill, openStructure, openTrack } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { categoryTone, palette, qualityTone, toneClass, toneHex, type Tone } from '@/theme/semantic';

const GROUPS: { kind: SearchHit['kind']; title: string }[] = [
  { kind: 'exercise', title: 'Exercises' },
  { kind: 'structure', title: 'Muscles & joints' },
  { kind: 'painZone', title: 'Where it hurts' },
  { kind: 'track', title: 'Tracks' },
  { kind: 'skill', title: 'Skills' },
];

type Row = { key: string; title: string } | { key: string; hit: SearchHit } | { key: string; exercise: Exercise; from?: string };

/** What fits the choices, each knowing its place: the page of one goes on to the next. */
const fitting = (mix: Mix): Row[] => {
  const chosen = mixSize(mix) > 0;
  let at = 0;
  return mixer.groups(mix).flatMap((g): Row[] => [
    ...(g.title ? [{ key: g.key, title: g.title }] : []),
    ...g.exercises.map((exercise) => ({ key: `${g.key}-${exercise.id}`, exercise, from: chosen ? mixContext(mix, at++) : undefined })),
  ]);
};

const toggled = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const added = <T,>(list: readonly T[], x: T): readonly T[] => (list.includes(x) ? list : [...list, x]);
/** What the found ones have in common, said plainly: "do both at once", "do all of it at once", "use both at once". */
function together(mix: Mix, found: number): string {
  const aims = mix.trains.length + mix.parts.length;
  const [verb, n] = aims > 1 ? ['do', mixSize(mix)] : mix.gear.length > 1 ? ['use', mix.gear.length] : ['', 0];
  return n ? ` ${verb}${found !== 1 ? '' : verb === 'do' ? 'es' : 's'} ${n === 2 ? 'both' : 'all of it'} at once` : ' · choose more to combine';
}

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [mix, setMix] = useState<Mix>(NO_MIX);
  const searching = query.trim().length >= 2;
  const hits = useMemo(() => (searching ? anatomy.search(query, 60) : []), [query, searching]);
  const typed = useMemo(() => (searching ? mixFromText(query) : null), [query, searching]);
  const closeOnly = !typed && hits.length > 0 && hits.every((h) => h.fuzzy);

  const rows = useMemo((): Row[] => {
    if (searching) {
      // The kind with the best match first.
      const named = GROUPS.map((g) => ({ ...g, group: hits.filter((h) => h.kind === g.kind) }))
        .filter((g) => g.group.length)
        .sort((a, b) => (b.group[0]?.score ?? 0) - (a.group[0]?.score ?? 0))
        .flatMap((g): Row[] => [{ key: g.kind, title: g.title }, ...g.group.map((hit) => ({ key: `${hit.kind}-${hit.item.id}`, hit }))]);
      if (!typed) return named;
      const fit = fitting(typed);
      const found = mixer.find(typed).length || mixer.turns(typed).length;
      const typedRows: Row[] = fit.length ? [{ key: 'mix', title: `${mixTitle(typed)} · ${found}` }, ...fit] : [];
      // "mobility strength" can only mean this; "mobility" alone is also the name of things.
      return mixSize(typed) > 1 ? [...typedRows, ...named.filter((r) => !('hit' in r && r.hit.fuzzy))] : [...named, ...typedRows];
    }
    return fitting(mix);
  }, [searching, hits, typed, mix]);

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
          <View className="gap-3 pb-3">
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
              <Finder mix={mix} onChange={setMix} />
            )}
          </View>
        }
        ListEmptyComponent={<Text className="pt-4 text-sm text-fg-muted">{searching ? `No matches for “${query.trim()}”.` : 'No exercises here.'}</Text>}
        renderItem={({ item, index }) =>
          'title' in item ? (
            <SectionLabel className={index ? 'mt-5' : 'mt-1'}>{item.title}</SectionLabel>
          ) : (
            <View className="pb-2">{'exercise' in item ? <ExerciseRow exercise={item.exercise} from={item.from} kind /> : <Hit hit={item.hit} />}</View>
          )
        }
      />
    </View>
  );
}

/** What to train, where and with what, several at a time, and what comes of it. A choice that would leave nothing is dimmed. */
function Finder({ mix, onChange }: { mix: Mix; onChange: (mix: Mix) => void }) {
  const makeRoutine = useUserStore((s) => s.makeRoutine);
  const counts = useMemo(() => mixer.counts(mix), [mix]);
  // Where no one exercise does all of it: how many pairs do it in turns.
  const inTurns = useMemo(
    () =>
      new Map<Quality | PartId | GearId, number>([
        ...QUALITIES.filter((q) => !counts[q]).map((q) => [q, mixer.turns({ ...mix, trains: added(mix.trains, q) }).length] as const),
        ...PARTS.filter((p) => !counts[p]).map((p) => [p, mixer.turns({ ...mix, parts: added(mix.parts, p) }).length] as const),
        ...GEAR.filter((g) => !counts[g]).map((g) => [g, mixer.turns({ ...mix, gear: added(mix.gear, g) }).length] as const),
      ]),
    [mix, counts],
  );
  const size = mixSize(mix);
  const found = useMemo(() => mixer.find(mix).length, [mix]);
  const pairs = useMemo(() => (found ? 0 : mixer.turns(mix).length), [mix, found]);
  const routine = useMemo(() => (size && (found > 1 || pairs) ? mixer.routine(mix) : []), [mix, size, found, pairs]);
  const first = useMemo(() => mixer.groups(mix)[0]?.exercises[0], [mix]);
  const all = found || pairs * 2;
  const title = mixTitle(mix);
  const row = <T extends PartId | GearId>(ids: readonly T[], label: Record<T, string>, chosen: readonly T[], choose: (next: T[]) => void) =>
    ids.map((id) => {
      const selected = chosen.includes(id);
      const none = !counts[id] && !inTurns.get(id) && !selected;
      return (
        <View key={id} className={none ? 'opacity-40' : undefined}>
          <Chip label={label[id]} tone="focus" selected={selected} onPress={none ? undefined : () => choose(toggled(chosen, id))} />
        </View>
      );
    });
  return (
    <>
      <View className="flex-row flex-wrap justify-between gap-y-2">
        {QUALITIES.map((q) => (
          <QualityTile
            key={q}
            label={QUALITY_LABEL[q]}
            count={counts[q]}
            pairs={inTurns.get(q) ?? 0}
            tone={qualityTone[q]}
            selected={mix.trains.includes(q)}
            onPress={() => onChange({ ...mix, trains: toggled(mix.trains, q) })}
          />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-center gap-2 pr-2">
        {row(PARTS, PART_LABEL, mix.parts, (parts) => onChange({ ...mix, parts }))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-center gap-2 pr-2">
        <Text className="text-xs font-semibold text-fg-faint">With</Text>
        {row(GEAR, GEAR_LABEL, mix.gear, (gear) => onChange({ ...mix, gear }))}
      </ScrollView>
      {size ? (
        <View className="gap-2.5 rounded-xl border border-ink-700 bg-ink-900 p-3">
          <View className="flex-row items-start gap-3">
            <View className="flex-1 gap-0.5">
              <Text accessibilityRole="header" className="text-base font-bold text-fg">
                {title}
              </Text>
              <Text accessibilityLiveRegion="polite" className="text-[13px] text-fg-muted">
                {pairs
                  ? `No one exercise does ${size === 2 ? 'both' : 'all of it'}. ${pairs === 1 ? 'One pair does' : `${pairs} pairs do`} it in turns: release a muscle, then work it.`
                  : `${found} exercise${found === 1 ? '' : 's'}${together(mix, found)}`}
              </Text>
            </View>
            <Pressable onPress={() => onChange(NO_MIX)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear the choices" className="py-0.5 active:opacity-60">
              <Text className="text-[13px] font-semibold text-fg-muted">Clear</Text>
            </Pressable>
          </View>
          {routine.length && first ? (
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => {
                  tapFeedback();
                  openExercise(first.id, mixContext(mix, 0));
                }}
                accessibilityRole="button"
                accessibilityLabel={`Watch all ${all} ${title} exercises, one after the other`}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-stab px-2 py-2.5 active:opacity-80"
              >
                <Icon name="play" size={16} color={palette.ink['950']} />
                <Text className="shrink text-sm font-bold text-ink-950">Watch all {all}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  tapFeedback();
                  openRoutine(makeRoutine(title, routine.map((e) => e.id)));
                }}
                accessibilityRole="button"
                accessibilityLabel={`Make a routine of ${routine.length} ${title} exercises`}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-ink-600 bg-ink-800 px-2 py-2.5 active:opacity-70"
              >
                <Icon name="list-outline" size={17} color={palette.fg.DEFAULT} />
                <Text className="shrink text-sm font-semibold text-fg">Routine of {routine.length}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : (
        <Text className="text-[13px] leading-5 text-fg-muted">Choose two or more, like Mobility and Strength, or Bands and Barbell: you get exercises that do both at once.</Text>
      )}
    </>
  );
}

function QualityTile({ label, count, pairs, tone, selected, onPress }: { label: string; count: number; pairs: number; tone: Tone; selected: boolean; onPress: () => void }) {
  const t = toneClass[tone];
  const n = count || pairs;
  const none = !n && !selected;
  return (
    <Pressable
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      disabled={none}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: none }}
      accessibilityLabel={`${label}, ${n} ${count || !pairs ? 'exercise' : 'pair'}${n === 1 ? '' : 's'}`}
      className={cx(
        'min-h-[44px] w-[32%] flex-row flex-wrap content-center items-center justify-center gap-x-1.5 rounded-xl border px-1 py-1.5',
        selected ? cx(t.bg, t.border) : 'border-ink-600 bg-ink-800',
        none ? 'opacity-40' : 'active:opacity-70',
      )}
    >
      <Text className={cx('text-[13px] font-semibold', selected ? t.text : 'text-fg')}>{label}</Text>
      <Text className={cx('text-[11px]', selected ? t.text : 'text-fg-faint')}>{n}</Text>
    </Pressable>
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
