import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Chip, Icon, SectionLabel, type IconName } from '@/components/ui/primitives';
import { anatomy, type SearchHit } from '@/data';
import { openPainZone, openSkill, openStructure } from '@/lib/navigation';
import { palette, toneHex, type Tone } from '@/theme/semantic';

const pluralize = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

const SUGGESTIONS = ['front of shoulder', 'side stitch', 'handstand', 'lats', 'wrist', 'serratus'];

const GROUPS: { kind: SearchHit['kind']; title: string }[] = [
  { kind: 'painZone', title: 'Where it hurts' },
  { kind: 'structure', title: 'Muscles & joints' },
  { kind: 'skill', title: 'Skills' },
  { kind: 'exercise', title: 'Exercises' },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const hits = useMemo(() => anatomy.search(query, 30), [query]);
  const closeOnly = hits.length > 0 && hits.every((h) => h.fuzzy);

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 }}
      >
        <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-fg">
          Search
        </Text>
        <View className="flex-row items-center gap-2 rounded-xl border border-ink-600 bg-ink-850 px-3">
          <Icon name="search-outline" size={18} color={palette.fg.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Muscle, pain area, skill or drill"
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

        {query.trim().length < 2 ? (
          <View className="flex-row flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} icon="sparkles-outline" onPress={() => setQuery(s)} />
            ))}
          </View>
        ) : hits.length ? (
          <>
            {closeOnly ? (
              <Text className="-mb-2 text-xs text-fg-muted">
                Nothing spelled “{query.trim()}” — closest matches:
              </Text>
            ) : null}
            {GROUPS.map((g) => {
              const group = hits.filter((h) => h.kind === g.kind);
              return group.length ? (
                <View key={g.kind} className="gap-2">
                  <SectionLabel>{g.title}</SectionLabel>
                  {group.map((h) => (
                    <HitRow key={`${h.kind}-${h.item.id}`} hit={h} />
                  ))}
                </View>
              ) : null;
            })}
          </>
        ) : (
          <Text className="text-sm text-fg-muted">No matches for “{query}”.</Text>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ icon, tone, title, subtitle, onPress }: { icon: IconName; tone: Tone; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="flex-row items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5 active:opacity-80"
    >
      <Icon name={icon} size={18} color={toneHex[tone]} />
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

function HitRow({ hit }: { hit: SearchHit }) {
  switch (hit.kind) {
    case 'structure':
      return (
        <Row icon="fitness-outline" tone="focus" title={hit.item.name} subtitle={hit.item.summary} onPress={() => openStructure(hit.item.id)} />
      );
    case 'painZone':
      return (
        <Row
          icon="radio-button-on"
          tone="pain"
          title={hit.item.name}
          subtitle={`${pluralize(anatomy.referralSources(hit.item.id).length, 'possible source')} · ${hit.item.clinicalName}`}
          onPress={() => openPainZone(hit.item.id)}
        />
      );
    case 'skill':
      return <Row icon="barbell-outline" tone="stab" title={hit.item.name} subtitle={hit.item.summary} onPress={() => openSkill(hit.item.id)} />;
    case 'exercise':
      return <ExerciseCard exercise={hit.item} />;
  }
}
