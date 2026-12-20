/**
 * Influence diagram: upstream drivers (left) → focused structure (hub) → downstream effects (right).
 * Node colour = the far structure's state (green mobility, cyan stability, red overload);
 * edge width = how often the chain is the real driver; dashed edge = coaching heuristic.
 * Horizontal layout means edges never cross nodes, however many links a structure has.
 */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon, type IconName } from '@/components/ui/primitives';
import type { ChainNode, DriverVerdict, KineticChain } from '@/data';
import type { KineticLinkId, Structure } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { palette, stateLabel, toneClass, toneForState, toneHex } from '@/theme/semantic';

const PILL_H = 46;
const PILL_GAP = 8;
const HUB_H = 72;
const EDGE_ZONE = 14;
const ARROW = 5;
const EMPTY_H = 64;

/** Marks from the guided check on the driver pills. */
const VERDICT_MARK: Record<DriverVerdict, { icon: IconName; color: string; label: string } | null> = {
  likely: { icon: 'checkmark-circle', color: toneHex.pain, label: 'likely yours' },
  possible: { icon: 'help-circle-outline', color: toneHex.caution, label: 'possible' },
  untested: null,
  unlikely: { icon: 'close-circle-outline', color: palette.fg.faint, label: 'ruled out' },
};

const curve = (x1: number, y1: number, x2: number, y2: number): string => {
  const mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
};
const arrowHead = (x: number, y: number): string => `M${x - ARROW},${y - 3.5} L${x},${y} L${x - ARROW},${y + 3.5} Z`;

interface Placed {
  node: ChainNode;
  x: number;
  y: number;
}

function useLayout(width: number, chain: KineticChain) {
  return useMemo(() => {
    if (!width) return null;
    // Hub scales with the screen; pills take the rest (≈107 pt each on a 393 pt phone).
    const hubW = Math.round(Math.min(104, Math.max(86, width * 0.28)));
    const pillW = Math.floor((width - hubW - EDGE_ZONE * 2) / 2);
    const colH = (n: number) => (n ? n * PILL_H + (n - 1) * PILL_GAP : EMPTY_H);
    const height = Math.max(colH(chain.upstream.length), colH(chain.downstream.length), HUB_H);
    const hubX = pillW + EDGE_ZONE;
    const hubY = (height - HUB_H) / 2;
    const hubCy = hubY + HUB_H / 2;

    const place = (nodes: readonly ChainNode[], x: number): Placed[] => {
      const top = (height - colH(nodes.length)) / 2;
      return nodes.map((node, i) => ({ node, x, y: top + i * (PILL_H + PILL_GAP) }));
    };
    const up = place(chain.upstream, 0);
    const down = place(chain.downstream, width - pillW);
    const spread = (n: number, i: number) => (n <= 1 ? 0 : (i - (n - 1) / 2) * Math.min(12, (HUB_H - 24) / (n - 1)));

    const edges = [
      ...up.map((p, i) => {
        const x1 = p.x + pillW;
        const y1 = p.y + PILL_H / 2;
        const x2 = hubX;
        const y2 = hubCy + spread(up.length, i);
        return { node: p.node, d: curve(x1, y1, x2 - ARROW, y2), arrow: arrowHead(x2, y2) };
      }),
      ...down.map((p, i) => {
        const x1 = hubX + hubW;
        const y1 = hubCy + spread(down.length, i);
        const x2 = p.x;
        const y2 = p.y + PILL_H / 2;
        return { node: p.node, d: curve(x1, y1, x2 - ARROW, y2), arrow: arrowHead(x2, y2) };
      }),
    ];
    return { pillW, hubW, height, hubX, hubY, up, down, edges };
  }, [width, chain]);
}

export function KineticChainGraph({
  focal,
  chain,
  selectedLinkId,
  onSelect,
  verdicts,
}: {
  focal: Structure;
  chain: KineticChain;
  selectedLinkId: KineticLinkId | null;
  onSelect: (node: ChainNode) => void;
  /** Driver verdicts from the user's guided check, if it tested this structure's drivers. */
  verdicts?: ReadonlyMap<string, DriverVerdict> | null;
}) {
  const [width, setWidth] = useState(0);
  const layout = useLayout(width, chain);

  const pill = (p: Placed, pillW: number) => {
    const tone = toneForState(p.node.otherState);
    const selected = p.node.link.id === selectedLinkId;
    const verdict = p.node.direction === 'upstream' ? verdicts?.get(p.node.link.id) : undefined;
    const mark = verdict ? VERDICT_MARK[verdict] : null;
    return (
      <Pressable
        key={`${p.node.direction}-${p.node.link.id}`}
        onPress={() => {
          tapFeedback();
          onSelect(p.node);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${p.node.direction === 'upstream' ? 'Possible cause' : 'Effect'}: ${p.node.other.name}, ${
          stateLabel[p.node.otherState]
        }${p.node.loop ? ', feedback loop' : ''}${mark ? `, your check: ${mark.label}` : ''}`}
        style={{ position: 'absolute', left: p.x, top: p.y, width: pillW, height: PILL_H }}
        className={cx(
          'justify-center rounded-xl border px-2',
          selected ? cx(toneClass[tone].border, toneClass[tone].bg, 'border-2') : 'border-ink-600 bg-ink-800 active:opacity-80',
        )}
      >
        <View className="flex-row items-center gap-1">
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} className="flex-1 text-[11.5px] font-semibold text-fg">
            {p.node.other.shortName ?? p.node.other.name}
          </Text>
          {p.node.loop ? <Icon name="repeat" size={12} color={toneHex.caution} /> : null}
          {mark ? <Icon name={mark.icon} size={13} color={mark.color} /> : null}
        </View>
        <View className="mt-0.5 flex-row items-center gap-1">
          <View className={cx('h-1.5 w-1.5 rounded-full', toneClass[tone].solid)} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            className={cx('flex-1 text-[9.5px] font-bold uppercase tracking-[0.2px]', toneClass[tone].text)}
          >
            {stateLabel[p.node.otherState]}
          </Text>
        </View>
      </Pressable>
    );
  };

  const emptyColumn = (x: number, w: number, text: string, height: number) => (
    <View
      style={{ position: 'absolute', left: x, top: (height - EMPTY_H) / 2, width: w, height: EMPTY_H }}
      className="items-center justify-center rounded-xl border border-dashed border-ink-600 px-2"
    >
      <Text className="text-center text-[11px] leading-4 text-fg-faint">{text}</Text>
    </View>
  );

  return (
    <View className="gap-2">
      <View className="flex-row justify-between">
        <Text className="text-[10px] font-bold uppercase tracking-[1.2px] text-fg-faint">Drivers →</Text>
        <Text className="text-[10px] font-bold uppercase tracking-[1.2px] text-fg-faint">→ Effects</Text>
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: layout?.height ?? 160 }}>
        {layout ? (
          <>
            <Svg width={width} height={layout.height} style={{ position: 'absolute', left: 0, top: 0 }}>
              {layout.edges.map((e) => {
                const color = toneHex[toneForState(e.node.otherState)];
                const selected = e.node.link.id === selectedLinkId;
                const opacity = selected ? 1 : selectedLinkId ? 0.38 : 0.7;
                return (
                  <Path key={`${e.node.direction}-${e.node.link.id}-edge`} d={e.d} fill="none" stroke={color} strokeOpacity={opacity}
                    strokeWidth={0.6 + e.node.link.strength * 0.6 + (selected ? 0.6 : 0)}
                    strokeDasharray={e.node.link.evidence === 'heuristic' ? [4, 3] : undefined}
                  />
                );
              })}
              {layout.edges.map((e) => (
                <Path
                  key={`${e.node.direction}-${e.node.link.id}-arrow`}
                  d={e.arrow}
                  fill={toneHex[toneForState(e.node.otherState)]}
                  fillOpacity={e.node.link.id === selectedLinkId ? 1 : selectedLinkId ? 0.38 : 0.8}
                />
              ))}
            </Svg>

            {layout.up.length
              ? layout.up.map((p) => pill(p, layout.pillW))
              : emptyColumn(0, layout.pillW, 'No drivers mapped — often the root of the chain', layout.height)}
            {layout.down.length
              ? layout.down.map((p) => pill(p, layout.pillW))
              : emptyColumn(width - layout.pillW, layout.pillW, 'No downstream effects mapped', layout.height)}

            <View
              accessible
              accessibilityLabel={`${focal.name}: ${chain.upstream.length} drivers, ${chain.downstream.length} effects`}
              style={{ position: 'absolute', left: layout.hubX, top: layout.hubY, width: layout.hubW, height: HUB_H }}
              className="items-center justify-center rounded-2xl border-2 border-focus/70 bg-focus/10 px-1"
            >
              <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} className="text-center text-[11px] font-bold leading-4 text-fg">
                {focal.shortName ?? focal.name}
              </Text>
              <Text className="mt-0.5 text-[9px] font-bold uppercase tracking-[1px] text-focus">
                {focal.kind === 'muscle' ? 'Muscle' : 'Joint'}
              </Text>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}
