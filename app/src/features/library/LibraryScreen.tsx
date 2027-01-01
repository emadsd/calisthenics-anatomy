/**
 * Exercises — the second tab: what should one exercise train, and where? Several choices at once find the exercises
 * that do all of it in one movement (mobility and strength, stability and the back), and a tap makes a routine of
 * them. Above it, the app's one search (exercises, muscles and joints, pain areas, skills and tracks).
 */
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { TabHeader } from '@/components/ui/PageHeader';
import { Chip, Icon, SectionLabel, type IconName } from '@/components/ui/primitives';
import { NO_MIX, PARTS, PART_LABEL, QUALITIES, QUALITY_LABEL, anatomy, mixFromText, mixSize, mixTitle, mixer, type Mix, type SearchHit } from '@/data';
import type { Exercise } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { openPainZone, openRoutine, openSkill, openStructure, openTrack } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { categoryTone, palette, qualityTone, toneClass, toneHex, type Tone } from '@/theme/semantic';

const GROUPS: { kind: SearchHit['kind']; title: string }[] = [
  { kind: 'exercise', title: 'Exercises' },
  { kind: 'structure', title: 'Muscles & joints' },
  { kind: 'painZone', title: 'Where it hurts' },
  { kind: 'track', title: 'Tracks' },
  { kind: 'skill', title: 'Skills' },
];

type Row = { key: string; title: string } | { key: string; hit: SearchHit } | { key: string; exercise: Exercise };

const toggled = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
/** What the found ones have in common, said plainly: "do both at once", "do all of it at once". */
const together = (n: number): string => (n === 2 ? 'do both at once' : 'do all of it at once');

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
      const found = mixer.find(typed);
      const fitting: Row[] = found.length ? [{ key: 'mix', title: `${mixTitle(typed)} · ${found.length}` }, ...found.map(({ exercise }) => ({ key: `mix-${exercise.id}`, exercise }))] : [];
      // "mobility strength" can only mean this; "mobility" alone is also the name of things.
      return mixSize(typed) > 1 ? [...fitting, ...named.filter((r) => !('hit' in r && r.hit.fuzzy))] : [...named, ...fitting];
    }
    const found = mixer.find(mix);
    if (mix.trains.length) return found.map(({ exercise }) => ({ key: exercise.id, exercise }));
    return QUALITIES.flatMap((q): Row[] => {
      const group = found.filter((f) => f.trains[0] === q);
      return group.length ? [{ key: q, title: QUALITY_LABEL[q] }, ...group.map(({ exercise }) => ({ key: exercise.id, exercise }))] : [];
    });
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
            <View className="pb-2">{'exercise' in item ? <ExerciseRow exercise={item.exercise} kind /> : <Hit hit={item.hit} />}</View>
          )
        }
      />
    </View>
  );
}

/** What to train and where, several at a time, and what comes of it. A choice that would leave nothing is dimmed. */
function Finder({ mix, onChange }: { mix: Mix; onChange: (mix: Mix) => void }) {
  const makeRoutine = useUserStore((s) => s.makeRoutine);
  const counts = useMemo(() => mixer.counts(mix), [mix]);
  const size = mixSize(mix);
  const found = useMemo(() => mixer.find(mix).length, [mix]);
  const routine = useMemo(() => (size && found > 1 ? mixer.routine(mix) : []), [mix, size, found]);
  const title = mixTitle(mix);
  return (
    <>
      <View className="flex-row flex-wrap justify-between gap-y-2">
        {QUALITIES.map((q) => (
          <QualityTile
            key={q}
            label={QUALITY_LABEL[q]}
            count={counts[q]}
            tone={qualityTone[q]}
            selected={mix.trains.includes(q)}
            onPress={() => onChange({ ...mix, trains: toggled(mix.trains, q) })}
          />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-2">
        {PARTS.map((p) => {
          const selected = mix.parts.includes(p);
          const none = !counts[p] && !selected;
          return (
            <View key={p} className={none ? 'opacity-40' : undefined}>
              <Chip label={PART_LABEL[p]} tone="focus" selected={selected} onPress={none ? undefined : () => onChange({ ...mix, parts: toggled(mix.parts, p) })} />
            </View>
          );
        })}
      </ScrollView>
      {size ? (
        <View className="gap-2.5 rounded-xl border border-ink-700 bg-ink-900 p-3">
          <View className="flex-row items-start gap-3">
            <View className="flex-1 gap-0.5">
              <Text accessibilityRole="header" className="text-base font-bold text-fg">
                {title}
              </Text>
              <Text accessibilityLiveRegion="polite" className="text-[13px] text-fg-muted">
                {found} exercise{found === 1 ? '' : 's'}
                {size > 1 ? ` ${found === 1 ? together(size).replace('do', 'does') : together(size)}` : ' · choose more to combine'}
              </Text>
            </View>
            <Pressable onPress={() => onChange(NO_MIX)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear the choices" className="py-0.5 active:opacity-60">
              <Text className="text-[13px] font-semibold text-fg-muted">Clear</Text>
            </Pressable>
          </View>
          {routine.length ? (
            <Pressable
              onPress={() => {
                tapFeedback();
                openRoutine(makeRoutine(title, routine.map((e) => e.id)));
              }}
              accessibilityRole="button"
              accessibilityLabel={`Make a routine of ${routine.length} ${title} exercises`}
              className="flex-row items-center justify-center gap-2 rounded-xl border border-ink-600 bg-ink-800 py-2.5 active:opacity-70"
            >
              <Icon name="list-outline" size={17} color={palette.fg.DEFAULT} />
              <Text className="text-sm font-semibold text-fg">Make a routine of {routine.length}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <Text className="text-[13px] leading-5 text-fg-muted">Choose two or more, like Mobility and Strength: you get exercises that do both at once.</Text>
      )}
    </>
  );
}

function QualityTile({ label, count, tone, selected, onPress }: { label: string; count: number; tone: Tone; selected: boolean; onPress: () => void }) {
  const t = toneClass[tone];
  const none = !count && !selected;
  return (
    <Pressable
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      disabled={none}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: none }}
      accessibilityLabel={`${label}, ${count} exercise${count === 1 ? '' : 's'}`}
      className={cx(
        'min-h-[44px] w-[32%] flex-row flex-wrap content-center items-center justify-center gap-x-1.5 rounded-xl border px-1 py-1.5',
        selected ? cx(t.bg, t.border) : 'border-ink-600 bg-ink-800',
        none ? 'opacity-40' : 'active:opacity-70',
      )}
    >
      <Text className={cx('text-[13px] font-semibold', selected ? t.text : 'text-fg')}>{label}</Text>
      <Text className={cx('text-[11px]', selected ? t.text : 'text-fg-faint')}>{count}</Text>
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
