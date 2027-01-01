/**
 * Animated demonstration (src/demo). The demo being played is drawn in 3D on the GPU (DemoSurface: the
 * human body, floor shadows, the target area glowing on the skin, every display frame); until it starts,
 * and while another one plays, a picture of the same body stands in its place, framed the same
 * (./pictures). If 3D can't start on a device, every demo becomes a simpler 2D figure drawn with
 * react-native-svg (animated at ~30 fps) and the failure is reported.
 *
 * Controls (`controls`):
 *   none    — tap to pause / play (small previews)
 *   compact — + drag sideways to turn the figure, reset
 *   full    — + Front / Side / Back / Top, freeze on any step, half speed and full screen
 *
 * Only one demo animates at a time (starting one pauses the others), nothing animates on an
 * unfocused screen, and "Reduce motion" shows a still of the working position with a play button.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AccessibilityInfo, Image, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { demoFor } from '@/data/seed/demos';
import { cueAt, drawFrame, frameAt, frameView, keyAt, keyTimes, prepareClip, stepKeys, stillTime, type CamView, type Clip, type DrawItem, type Tone, type ViewBox } from '@/demo';
import type { AssessmentId, ExerciseId, ProvocationId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { reportError } from '@/lib/report';
import { palette } from '@/theme/semantic';
import { Icon, type IconName } from '../ui/primitives';
import { DemoSurface } from './DemoSurface';
import { PICTURES } from './pictures';

// ─── One animation at a time ─────────────────────────────────────────────────────────────
// `activeToken` is the demo playing now. `glToken` is the demo holding the one 3D view: the last one
// started (it keeps the 3D view when paused, so the picture doesn't change style), until another
// starts or it unmounts. `glOff` turns 3D off for the session after a GL failure.
let activeToken: object | null = null;
let glToken: object | null = null;
let glOff = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const setActive = (t: object | null) => {
  activeToken = t;
  if (t) glToken = t;
  notify();
};
/** Brings this demo's 3D view up without playing it (to turn it, or freeze it on a step). */
const holdView = (t: object) => {
  if (glToken === t) return;
  glToken = t;
  if (activeToken !== t) activeToken = null;
  notify();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const useActiveToken = () => useSyncExternalStore(subscribe, () => activeToken);
const useGlToken = () => useSyncExternalStore(subscribe, () => (glOff ? null : glToken));
const useGlOff = () => useSyncExternalStore(subscribe, () => glOff);

/** The 3D view's background (a shade above the card, like a screen inside it). */
const BG3D: readonly [number, number, number] = [0x0f / 255, 0x14 / 255, 0x1d / 255];

/** Any demo id: an exercise (ex_…), a movement question (pv_…) or a self-test (as_…). */
export type DemoId = ExerciseId | AssessmentId | ProvocationId;

// ─── Caches (preparing a clip solves its first pose; framing projects cached samples) ─────
/** The last ones shown: a clip holds ~¼ MB, and "Watch all" goes through well over a hundred. */
const KEPT_CLIPS = 24;
const clips = new Map<string, Clip>();
function clipFor(id: DemoId): Clip | null {
  const spec = demoFor(id);
  if (!spec) return null;
  const c = clips.get(id) ?? prepareClip(spec);
  // To the end of the line; the first in it was shown longest ago.
  clips.delete(id);
  clips.set(id, c);
  for (const old of clips.keys()) {
    if (clips.size <= KEPT_CLIPS) break;
    clips.delete(old);
  }
  return c;
}
const views = new Map<string, ViewBox>();
function viewFor(id: DemoId, clip: Clip, aspect: number, cam: CamView | null): ViewBox {
  const k = `${id}@${aspect.toFixed(3)}@${cam ? `${Math.round(cam.yaw)}/${Math.round(cam.elev)}` : 'own'}`;
  let v = views.get(k);
  if (!v) {
    if (views.size > 400) views.clear();
    v = frameView(clip, aspect, cam ?? undefined);
    views.set(k, v);
  }
  return v;
}

export const hasDemo = (id: DemoId): boolean => !!demoFor(id);

/** Width / height of the pictures (tools/pictures). */
const PICTURE_ASPECT = 1.6;

type Controls = 'none' | 'compact' | 'full';

interface ExerciseDemoProps {
  exerciseId: DemoId;
  tone: Tone;
  /** width / height of the drawing. */
  aspect?: number;
  /** Start animating on mount (otherwise a still with a play button). */
  autoPlay?: boolean;
  /** Show the left side (mirror image). */
  mirror?: boolean;
  /** Pause while false (e.g. the screen is not focused or the session is paused). */
  active?: boolean;
  controls?: Controls;
  /** Shown at the top of the full-screen view. */
  title?: string;
  /** Already the full-screen view (no further expand button). */
  inFullScreen?: boolean;
  className?: string;
}

const PRESETS: { key: string; label: string; a11y: string; view: (own: CamView) => CamView }[] = [
  { key: 'front', label: 'Front', a11y: 'Front view', view: () => ({ yaw: 0, elev: 8 }) },
  { key: 'side', label: 'Side', a11y: 'Side view', view: () => ({ yaw: -90, elev: 8 }) },
  { key: 'back', label: 'Back', a11y: 'Back view', view: () => ({ yaw: 180, elev: 10 }) },
  { key: 'top', label: 'Top', a11y: 'View from above', view: (c) => ({ yaw: c.yaw, elev: 62 }) },
];
const DEG_PER_PX = 0.55;
/** Volume shading (~50 gradients a frame). Set to false for flat fills if a low-end phone stutters. */
const SHADE = true;
/** Height of the cue line + controls under the drawing in the full-screen view (two-line cue). */
const FULL_CONTROLS_H = 128;

function SvgItems({ items, uid }: { items: DrawItem[]; uid: string }) {
  const defs: ReactNode[] = [];
  const paths = items.map((it, i) => {
    let fill = it.fill;
    if (it.grad) {
      const id = `${uid}g${i}`;
      const stops = it.grad.stops.map(([o, c]) => <Stop key={o} offset={o} stopColor={c} />);
      defs.push(
        it.grad.kind === 'linear' ? (
          <LinearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={it.grad.x1} y1={it.grad.y1} x2={it.grad.x2} y2={it.grad.y2}>
            {stops}
          </LinearGradient>
        ) : (
          <RadialGradient
            key={id}
            id={id}
            gradientUnits="userSpaceOnUse"
            cx={it.grad.cx}
            cy={it.grad.cy}
            r={it.grad.r}
            fx={it.grad.fx}
            fy={it.grad.fy}
            {...(it.grad.transform ? { gradientTransform: it.grad.transform } : {})}
          >
            {stops}
          </RadialGradient>
        ),
      );
      fill = `url(#${id})`;
    }
    return (
      <Path
        key={i}
        d={it.d}
        fill={fill}
        stroke={it.stroke}
        strokeWidth={it.sw}
        strokeLinejoin="round"
        strokeLinecap="round"
        {...(it.dash ? { strokeDasharray: it.dash } : {})}
        opacity={it.op}
      />
    );
  });
  return (
    <>
      {defs.length ? <Defs>{defs}</Defs> : null}
      {paths}
    </>
  );
}

function Pill({ label, a11y, on, onPress, icon }: { label?: string; a11y: string; on?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={a11y}
      className={cx('flex-row items-center gap-1 rounded-lg px-2 py-1', on ? 'bg-focus/25' : 'active:bg-ink-800')}
    >
      {icon ? <Icon name={icon} size={13} color={on ? palette.focus.DEFAULT : palette.fg.muted} /> : null}
      {label ? <Text className={cx('text-[11px] font-semibold', on ? 'text-focus' : 'text-fg-muted')}>{label}</Text> : null}
    </Pressable>
  );
}

export function ExerciseDemo({
  exerciseId,
  tone,
  aspect = 1.6,
  autoPlay = true,
  mirror = false,
  active = true,
  controls = 'none',
  title,
  inFullScreen = false,
  className,
}: ExerciseDemoProps) {
  const clip = useMemo(() => clipFor(exerciseId), [exerciseId]);
  const token = useRef<object>({}).current;
  const current = useActiveToken();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [time, setTime] = useState(() => (clip ? stillTime(clip) : 0));
  const timeRef = useRef(time);
  timeRef.current = time;
  const [cam, setCam] = useState<CamView | null>(null);
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [full, setFull] = useState(false);
  const resumeAfterFull = useRef(false);
  const own: CamView = { yaw: clip?.spec.view?.yaw ?? -90, elev: clip?.spec.view?.elev ?? 8 };
  // When mirrored for the left side, the picture is flipped: turning right should still turn right.
  const flip = mirror ? -1 : 1;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (!alive) return;
        setReduceMotion(v);
        if (!v && autoPlay) setActive(token);
      })
      .catch(() => {
        if (alive && autoPlay) setActive(token);
      });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      alive = false;
      sub.remove();
      if (glToken === token) glToken = null;
      if (activeToken === token) setActive(null);
      else notify();
    };
    // Mount-only: autoPlay is read once, like a video's autoplay attribute.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new exercise or side in the same view. The guided session keeps one demo, so one 3D view, for the
  // whole session instead of a new GL context per step: back to the working position and the demo's own
  // camera. Set during render, so the 3D view never draws the new clip at the old clip's time.
  const [shown, setShown] = useState({ clip, mirror });
  if (shown.clip !== clip || shown.mirror !== mirror) {
    setShown({ clip, mirror });
    const t0 = clip ? stillTime(clip) : 0;
    timeRef.current = t0;
    setTime(t0);
    setCam(null);
  }
  // ...and it starts playing as a freshly mounted demo would (autoPlay, unless Reduce motion is on).
  const shownRef = useRef({ clip, mirror });
  useEffect(() => {
    const prev = shownRef.current;
    if (prev.clip === clip && prev.mirror === mirror) return;
    shownRef.current = { clip, mirror };
    if (autoPlay && !reduceMotion) setActive(token);
    else if (activeToken === token) setActive(null);
    // Runs on a change of exercise or side only; autoPlay and reduceMotion are read as they are then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip, mirror]);

  // Tabs stay mounted when hidden — only the focused screen animates.
  const focused = useIsFocused();
  const playing = !!clip && active && focused && current === token && !full;

  // 3D: this demo holds the GPU view (and the screen is showing) → DemoSurface draws it. Its picture stays
  // underneath until the first 3D frame is up; the 2D figure only shows on a device without 3D.
  const glHolder = useGlToken();
  const gl3d = !!clip && glHolder === token && focused && !full;
  const glFailed = useGlOff();
  const picture = glFailed ? undefined : PICTURES[exerciseId]?.still;
  const [glReady, setGlReady] = useState(false);
  useEffect(() => {
    if (!gl3d) setGlReady(false);
  }, [gl3d]);
  const glDriven = gl3d && glReady;
  // Back to the picture's own moment, so the 3D view takes over from exactly what is on screen.
  useEffect(() => {
    if (gl3d || !clip || !picture) return;
    const t = stillTime(clip);
    timeRef.current = t;
    setTime(t);
  }, [gl3d, clip, picture]);

  useEffect(() => {
    if (!playing || !clip || glDriven || picture) return;
    let raf = 0;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      if (dt >= 0.033) {
        last = now;
        const t = (timeRef.current + Math.min(dt, 0.25) * speedRef.current) % clip.duration;
        timeRef.current = t;
        setTime(t);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, clip, glDriven, picture]);

  // Drag sideways to turn the figure (vertical drags still scroll the page).
  const dragged = useRef(0);
  const yaw0 = useRef(0);
  const camRef = useRef(cam);
  camRef.current = cam;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
        onPanResponderGrant: () => {
          yaw0.current = (camRef.current ?? own).yaw;
          holdView(token);
        },
        onPanResponderMove: (_e, g) => {
          dragged.current = Date.now();
          const base = camRef.current ?? own;
          setCam({ yaw: yaw0.current - g.dx * DEG_PER_PX * flip, elev: base.elev });
        },
        onPanResponderRelease: () => {
          dragged.current = Date.now();
        },
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [own.yaw, own.elev, flip],
  );

  const view = useMemo(() => (clip ? viewFor(exerciseId, clip, aspect, cam) : null), [clip, exerciseId, aspect, cam]);
  // The picture stands exactly where the 3D view will draw the same pose.
  const still = useMemo(() => {
    if (!picture || !clip || !view) return null;
    const p = viewFor(exerciseId, clip, PICTURE_ASPECT, null);
    const pct = (v: number): `${number}%` => `${Math.round(v * 10000) / 100}%`;
    return { left: pct((p.x - view.x) / view.w), top: pct((p.y - view.y) / view.h), width: pct(p.w / view.w), height: pct(p.h / view.h) };
  }, [picture, clip, view, exerciseId]);
  const items = useMemo(
    () => (clip && view && !still ? drawFrame(clip, frameAt(clip, time), view, time, tone, { cam: cam ?? undefined, shade: SHADE }) : []),
    [clip, view, time, tone, cam, still],
  );
  const cues = useMemo(() => (clip ? clip.keys.flatMap((k, i) => (k.cue && k.cue !== clip.keys[i - 1]?.cue ? [k.cue] : [])) : []), [clip]);
  const times = useMemo(() => (clip ? keyTimes(clip) : []), [clip]);
  const steps = useMemo(() => (clip ? stepKeys(clip) : []), [clip]);
  if (!clip || !view) return null;
  // While another demo has the 3D view, this one shows its picture: the cue is that moment's.
  const now = still && !gl3d ? stillTime(clip) : time;
  const cue = cueAt(clip, now);
  const keyIndex = keyAt(clip, now).index;
  const atStep = steps.find((k) => k >= keyIndex && clip.keys[k]?.cue === cue);
  const toggle = () => {
    if (Date.now() - dragged.current < 350) return; // the click that ends a drag
    setActive(playing ? null : token);
  };
  const turnTo = (v: CamView | null) => {
    holdView(token);
    setCam(v);
  };
  const freeze = (key: number) => {
    setActive(null);
    holdView(token);
    const t = times[key] ?? 0;
    timeRef.current = t;
    setTime(t);
  };
  const rotated = !!cam && (Math.abs(((cam.yaw - own.yaw + 540) % 360) - 180) > 1 || Math.abs(cam.elev - own.elev) > 1);
  const showControls = controls !== 'none';

  const drawing = (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={`${playing ? 'Pause' : 'Play'} the demonstration${cues.length ? `: ${cues.join(', then ')}` : ''}${mirror ? ' (left side)' : ''}`}
      accessibilityHint={showControls ? 'Drag sideways to turn the figure' : undefined}
      style={{ aspectRatio: aspect, width: '100%' }}
    >
      <View
        style={{ flex: 1, overflow: 'hidden', backgroundColor: palette.ink['850'], transform: mirror ? [{ scaleX: -1 }] : [] }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {still && picture ? (
          <Image source={picture} style={{ position: 'absolute', ...still }} resizeMode="stretch" fadeDuration={0} />
        ) : (
          <Svg width="100%" height="100%" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}>
            <SvgItems items={items} uid={uid} />
          </Svg>
        )}
      </View>
      {gl3d ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: glReady ? 1 : 0 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <DemoSurface
            clip={clip}
            view={view}
            tone={tone}
            cam={cam}
            mirror={mirror}
            playing={playing}
            time={time}
            speed={speed}
            detailHands={view.h < 95}
            background={BG3D}
            onTime={(t) => {
              timeRef.current = t;
              setTime(t);
            }}
            onReady={() => setGlReady(true)}
            onFailure={(reason) => {
              glOff = true;
              reportError(new Error(`3D demo: ${reason}`));
              notify();
            }}
          />
        </View>
      ) : null}
      <View className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-ink-950/70" pointerEvents="none">
        <Icon name={playing ? 'pause' : 'play'} size={14} color={palette.fg.DEFAULT} />
      </View>
      {mirror ? (
        <View className="absolute left-2 top-2 rounded-full bg-ink-950/70 px-2 py-0.5" pointerEvents="none">
          <Text className="text-[10px] font-semibold text-fg-muted">Left side</Text>
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <View className={cx('overflow-hidden rounded-lg border border-ink-700 bg-ink-900', className)}>
      {showControls ? (
        <View {...pan.panHandlers}>
          {drawing}
          <View className="absolute bottom-2 left-2 flex-row items-center gap-1 rounded-full bg-ink-950/70 px-2 py-0.5" pointerEvents="none">
            <Icon name="swap-horizontal" size={11} color={palette.fg.faint} />
            <Text className="text-[10px] font-semibold text-fg-faint">Drag to turn</Text>
          </View>
          {controls === 'full' && !inFullScreen ? (
            <Pressable
              onPress={() => {
                tapFeedback();
                resumeAfterFull.current = playing;
                setFull(true);
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Show the demonstration full screen"
              className="absolute right-11 top-2 h-7 w-7 items-center justify-center rounded-full bg-ink-950/70 active:opacity-70"
            >
              <Icon name="expand-outline" size={14} color={palette.fg.DEFAULT} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        drawing
      )}

      {cue ? (
        <View className="flex-row items-center gap-1.5 border-t border-ink-700 px-2.5 py-1.5">
          <Icon name={reduceMotion && !playing ? 'pause-circle-outline' : 'play-circle-outline'} size={13} color={palette.fg.faint} />
          <Text numberOfLines={2} className="flex-1 text-xs leading-4 text-fg-muted">
            {cue}
          </Text>
        </View>
      ) : null}

      {controls === 'full' || (controls === 'compact' && rotated) ? (
        <View className="gap-1.5 border-t border-ink-700 px-1.5 py-1.5">
          <View className="flex-row flex-wrap items-center gap-0.5">
            {controls === 'full'
              ? PRESETS.map((p) => {
                  const v = p.view(cam ?? own);
                  const on = !!cam && Math.round(cam.yaw) === Math.round(v.yaw) && Math.round(cam.elev) === Math.round(v.elev);
                  return <Pill key={p.key} label={p.label} a11y={p.a11y} on={on} onPress={() => turnTo(v)} />;
                })
              : null}
            {rotated ? <Pill icon="refresh" label="Reset" a11y="Reset the view" onPress={() => turnTo(null)} /> : null}
            <View className="flex-1" />
            {controls === 'full' ? (
              <Pill label="½×" a11y={speed === 1 ? 'Play at half speed' : 'Play at normal speed'} on={speed !== 1} onPress={() => setSpeed(speed === 1 ? 0.5 : 1)} />
            ) : null}
          </View>
          {controls === 'full' && steps.length > 1 ? (
            <View className="flex-row flex-wrap items-center gap-1">
              <Text className="ml-1 mr-0.5 text-[10px] font-semibold uppercase tracking-[0.6px] text-fg-faint">Step</Text>
              {steps.map((k, i) => (
                <Pill
                  key={k}
                  label={String(i + 1)}
                  a11y={`Freeze on step ${i + 1}${clip.keys[k]?.cue ? `: ${clip.keys[k]?.cue}` : ''}`}
                  on={!playing && atStep === k}
                  onPress={() => freeze(k)}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {controls === 'full' && !inFullScreen ? (
        <FullScreen
          visible={full}
          onClose={() => {
            // Hand the animation back to the small view if it was playing (the full view stops on unmount).
            if (resumeAfterFull.current) setActive(token);
            setFull(false);
          }}
          title={title}
          exerciseId={exerciseId}
          tone={tone}
          mirror={mirror}
        />
      ) : null}
    </View>
  );
}

function FullScreen({
  visible,
  onClose,
  title,
  exerciseId,
  tone,
  mirror,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  exerciseId: DemoId;
  tone: Tone;
  mirror: boolean;
}) {
  const insets = useSafeAreaInsets();
  // Fill the screen: the drawing takes whatever height the cue and the controls leave.
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const aspect = box ? Math.min(2.4, Math.max(0.45, (box.w - 16) / Math.max(220, box.h - FULL_CONTROLS_H))) : 0.78;
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}>
        <View className="flex-row items-center gap-3 px-4 pb-3">
          <Text numberOfLines={1} className="flex-1 text-base font-bold text-fg">
            {title ?? 'Demonstration'}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close full screen"
            className="h-9 w-9 items-center justify-center rounded-full border border-ink-700 bg-ink-900 active:opacity-70"
          >
            <Icon name="close" size={18} color={palette.fg.DEFAULT} />
          </Pressable>
        </View>
        <View className="flex-1 px-2" onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {visible && box ? (
            <ExerciseDemo exerciseId={exerciseId} tone={tone} aspect={aspect} mirror={mirror} controls="full" inFullScreen title={title} />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
