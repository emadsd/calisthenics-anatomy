/**
 * One measure over time: one or two lines on one axis that starts at zero, with a dot per day. The line above
 * the plot reads out one day — the latest, until a tap or a sideways slide picks another. Up and down stays
 * with the page.
 */
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { palette } from '@/theme/semantic';
import { linePath, nearest, scaleFor } from './scale';

export interface ChartPoint {
  /** Time (ms). */
  x: number;
  y: number;
  /** An outlined dot instead of a filled one. */
  hollow?: boolean;
  /** Part of the line, but not a day to read out. */
  carried?: boolean;
}

export interface ChartLine {
  key: string;
  color: string;
  points: ChartPoint[];
}

interface TimeChartProps {
  lines: ChartLine[];
  /** Y ticks; the first and last are the axis' ends. */
  ticks: readonly number[];
  formatTick?: (v: number) => string;
  formatX: (x: number) => string;
  /** What a day says: the value first, then the detail. */
  readout: (x: number) => { value: string; detail: string };
  /** Defaults to the first and last day. */
  xDomain?: readonly [number, number];
  /** Holds each value until the next one, and on to the right edge (levels). */
  step?: boolean;
  /** A light wash under a single line. */
  area?: boolean;
  /** Mark the points themselves, not only the one read out — when there are few enough of them. */
  dots?: boolean;
  height?: number;
  /** The background it sits on — dots get a thin ring of it where they cross a line. */
  surface?: string;
  accessibilityLabel: string;
}

const LEFT = 34;
const RIGHT = 12;
const TOP = 10;
const X_LABELS = 20;
/** Past this many days the dots would run into each other: only the read-out day and the latest keep theirs. */
const MAX_DOTS = 12;
/** Axis labels sit in fixed places: a large system font grows them only this much (the read-out grows freely). */
const MAX_FONT_SCALE = 1.2;

export function TimeChart({
  lines,
  ticks,
  formatTick = String,
  formatX,
  readout,
  xDomain,
  step = false,
  area = false,
  dots = true,
  height = 150,
  surface = palette.ink['900'],
  accessibilityLabel,
}: TimeChartProps) {
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const xs = useMemo(() => {
    const all = lines.flatMap((l) => l.points);
    const days = all.filter((p) => !p.carried);
    return [...new Set((days.length ? days : all).map((p) => p.x))].sort((a, b) => a - b);
  }, [lines]);
  const last = xs[xs.length - 1];
  const at = picked !== null && xs.includes(picked) ? picked : last;
  const first = lines.reduce((m, l) => Math.min(m, l.points[0]?.x ?? m), Infinity);
  const domain: readonly [number, number] = xDomain ?? [first, last ?? first];
  const bottom = TOP + height;
  const box = { left: LEFT + 8, right: Math.max(LEFT + 9, width - RIGHT), top: TOP, bottom };
  const scale = scaleFor(domain, [ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1], box);

  // The gesture reads the latest scale through a ref: the responder is created once.
  const pick = useRef<(px: number) => void>(() => undefined);
  pick.current = (px) => {
    const x = xs[nearest(xs, px, scale)];
    if (x !== undefined && x !== at) setPicked(x);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
        onPanResponderGrant: (e) => pick.current(e.nativeEvent.locationX),
        onPanResponderMove: (e) => pick.current(e.nativeEvent.locationX),
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  if (at === undefined) return null;
  const said = readout(at);
  const move = (by: number) => {
    const x = xs[Math.min(xs.length - 1, Math.max(0, xs.indexOf(at) + by))];
    if (x !== undefined) setPicked(x);
  };
  const baseline = scale.y(ticks[0] ?? 0);
  const only = lines.length === 1 ? lines[0] : undefined;
  // Date labels: both ends, and the middle when there's room for three.
  const dates =
    domain[1] > domain[0]
      ? [
          { x: domain[0], align: 'left' as const },
          ...(width > 260 && domain[1] - domain[0] > 7 * 86_400_000 ? [{ x: (domain[0] + domain[1]) / 2, align: 'center' as const }] : []),
          { x: domain[1], align: 'right' as const },
        ]
      : [{ x: domain[0], align: 'center' as const }];

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: `${said.value}, ${said.detail}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      className="gap-1"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-base font-bold text-fg">{said.value}</Text>
        <Text className="flex-1 text-right text-xs text-fg-muted">{said.detail}</Text>
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: bottom + X_LABELS }} {...pan.panHandlers}>
        {width > 0 ? (
          <>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width={width} height={bottom + 6}>
                {ticks.map((t) => (
                  <Line key={t} x1={LEFT} x2={width - RIGHT + 6} y1={scale.y(t)} y2={scale.y(t)} stroke={palette.ink['700']} strokeWidth={1} />
                ))}
                <Line x1={scale.x(at)} x2={scale.x(at)} y1={TOP - 4} y2={baseline} stroke={palette.ink['500']} strokeWidth={1} />
                {area && only && only.points.length > 1 ? (
                  <Path
                    d={`${linePath(only.points, scale)}L${scale.x((only.points[only.points.length - 1] as ChartPoint).x).toFixed(1)} ${baseline.toFixed(1)}L${scale.x((only.points[0] as ChartPoint).x).toFixed(1)} ${baseline.toFixed(1)}Z`}
                    fill={only.color}
                    fillOpacity={0.1}
                  />
                ) : null}
                {lines.map((l) => (
                  <Path
                    key={l.key}
                    d={linePath(l.points, scale, step, step ? domain[1] : undefined)}
                    stroke={l.color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    fill="none"
                  />
                ))}
                {lines.flatMap((l) =>
                  l.points
                    .filter((p) => !p.carried && (p.x === at || (dots && (xs.length <= MAX_DOTS || p.x === last))))
                    .map((p) => {
                      const r = p.x === at ? 5.5 : 4;
                      return p.hollow ? (
                        <Circle key={`${l.key}${p.x}`} cx={scale.x(p.x)} cy={scale.y(p.y)} r={r - 0.5} fill={surface} stroke={l.color} strokeWidth={2} />
                      ) : (
                        <Circle key={`${l.key}${p.x}`} cx={scale.x(p.x)} cy={scale.y(p.y)} r={r + 1} fill={l.color} stroke={surface} strokeWidth={2} />
                      );
                    }),
                )}
              </Svg>
              {ticks.map((t) => (
                <Text
                  key={t}
                  numberOfLines={1}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  className="absolute text-right text-[10px] tabular-nums text-fg-faint"
                  style={{ left: 0, width: LEFT - 6, top: scale.y(t) - 7, lineHeight: 14 }}
                >
                  {formatTick(t)}
                </Text>
              ))}
              {dates.map((d) => (
                <Text
                  key={d.align}
                  numberOfLines={1}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  className="absolute text-[10px] text-fg-faint"
                  style={{
                    width: 90,
                    lineHeight: 14,
                    top: bottom + 5,
                    textAlign: d.align,
                    left: d.align === 'left' ? LEFT : d.align === 'right' ? width - RIGHT + 6 - 90 : scale.x(d.x) - 45,
                  }}
                >
                  {formatX(d.x)}
                </Text>
              ))}
            </View>
            <Pressable style={StyleSheet.absoluteFill} onPress={(e) => pick.current(e.nativeEvent.locationX)} importantForAccessibility="no" />
          </>
        ) : null}
      </View>
    </View>
  );
}

/** The shape of a series at a glance, ending in a dot. No axis, so small ups and downs are kept small. */
export function Sparkline({ values, color, width = 64, height = 24, surface = palette.ink['900'] }: { values: readonly number[]; color: string; width?: number; height?: number; surface?: string }) {
  const points = values.map((y, x) => ({ x, y }));
  const max = Math.max(1, ...values);
  const scale = scaleFor([0, values.length - 1], [Math.min(...values) - max * 0.15, max * 1.15], { left: 2, right: width - 6, top: 0, bottom: height });
  const end = points[points.length - 1];
  if (!end) return null;
  return (
    <Svg width={width} height={height}>
      {points.length > 1 ? <Path d={linePath(points, scale)} stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" /> : null}
      <Circle cx={scale.x(end.x)} cy={scale.y(end.y)} r={4} fill={color} stroke={surface} strokeWidth={2} />
    </Svg>
  );
}

/** Names the lines of a chart that has more than one. */
export function Legend({ items }: { items: readonly { label: string; color: string; hollow?: boolean }[] }) {
  return (
    <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
      {items.map((i) => (
        <View key={i.label} className="flex-row items-center gap-1.5">
          <View
            className="h-2.5 w-2.5 rounded-full"
            style={i.hollow ? { borderWidth: 2, borderColor: i.color } : { backgroundColor: i.color }}
          />
          <Text className="text-xs font-semibold text-fg-muted">{i.label}</Text>
        </View>
      ))}
    </View>
  );
}
