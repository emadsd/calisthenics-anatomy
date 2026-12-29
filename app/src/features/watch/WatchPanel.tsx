/**
 * Watch & heart rate: the buzz on the watch, the heart-rate sensor, and longer rests. The same panel is a screen of
 * its own (from Train) and opens over a running session.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, Text, View } from 'react-native';
import { Card, Chip, Disclosure, Icon, Toggle, type IconName } from '@/components/ui/primitives';
import { cx } from '@/lib/cx';
import { useNow } from '@/lib/useNow';
import { setWatch, useWatchSettings } from '@/store/useWatchSettings';
import { palette, toneHex } from '@/theme/semantic';
import { testCue } from './cues';
import { REST_LIMITS } from './heart';
import { buzzPermission, clearCue, onCuePress, sendCue, type BuzzPermission } from './notifications';
import {
  allowBluetooth,
  currentBpm,
  findSensors,
  followChosen,
  forgetSensor,
  pickSensor,
  searchAgain,
  sensorSupported,
  stopChoosing,
  turnOnBluetooth,
  useSensor,
  useSensorConnection,
} from './sensor';
import type { LinkEnd, Sensor } from './sensorLink';

export function WatchPanel() {
  useSensorConnection();
  useEffect(() => stopChoosing, []);
  const sensor = useWatchSettings((s) => s.sensor);
  return (
    <View className="gap-4">
      <BuzzCard />
      {sensorSupported ? <HeartCard /> : null}
      {sensorSupported && sensor ? <RestCard /> : null}
    </View>
  );
}

const openSettings = () => void Linking.openSettings().catch(() => undefined);

// ─── The buzz ───────────────────────────────────────────────────────────────────────────

/** The test cue belongs to no session. */
const TEST_RUN = -1;

function BuzzCard() {
  const buzz = useWatchSettings((s) => s.buzz);
  const [permission, setPermission] = useState<BuzzPermission>('granted');
  const [test, setTest] = useState<'sent' | 'pressed' | null>(null);
  // Is it (still) allowed? Asked again on the way back from the phone's settings.
  useEffect(() => {
    if (!buzz && permission === 'granted') return;
    const look = () => void buzzPermission(false).then(setPermission);
    if (buzz) look();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });
    return () => sub.remove();
  }, [buzz, permission]);
  useEffect(() => {
    const stop = onCuePress((p) => {
      if (p.run !== TEST_RUN) return;
      setTest('pressed');
      clearCue(TEST_RUN);
    });
    return () => {
      stop();
      clearCue(TEST_RUN);
    };
  }, []);
  const change = async (on: boolean) => {
    setTest(null);
    if (!on) {
      clearCue();
      return setWatch({ buzz: false });
    }
    const answer = await buzzPermission(true);
    setPermission(answer);
    if (answer === 'granted') setWatch({ buzz: true });
  };
  return (
    <Card className="gap-3 bg-ink-900">
      <Header icon="watch-outline" title="Buzz on your watch" right={<Toggle on={buzz} onChange={(on) => void change(on)} accessibilityLabel="Buzz on your watch" />} />
      <Text className="text-sm leading-5 text-fg-muted">
        Your watch tells you when a hold or a rest is over and what comes next. Press Done on it when a set is finished.
      </Text>
      {permission !== 'granted' ? (
        <Notice text={permission === 'unavailable' ? 'Notifications don’t work in this version of the app.' : 'It works through notifications, and they’re switched off for this app.'}>
          {permission === 'blocked' ? <Action label="Open settings" onPress={openSettings} /> : permission === 'denied' ? <Action label="Allow" onPress={() => void change(true)} /> : null}
        </Notice>
      ) : null}
      {buzz && permission === 'granted' ? (
        <View className="flex-row flex-wrap items-center gap-3">
          <Action
            label={test ? 'Send another test' : 'Send a test'}
            onPress={() => {
              setTest('sent');
              sendCue(testCue, TEST_RUN);
            }}
          />
          {test ? (
            <View className="flex-1 flex-row items-center gap-1.5">
              <Icon name={test === 'pressed' ? 'checkmark-circle' : 'paper-plane-outline'} size={16} color={test === 'pressed' ? toneHex.mob : palette.fg.muted} />
              <Text className="flex-1 text-xs text-fg-muted">{test === 'pressed' ? 'The Done button got through' : 'Sent. It takes a second or two.'}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {buzz && permission === 'granted' && test === 'sent' ? (
        <Hint text="Nothing on the watch? Open Garmin Connect and send another test, or go through the steps below." />
      ) : null}
      {buzz ? (
        <Disclosure title="Setting it up on a Garmin">
          <Steps
            steps={[
              'On the phone: Garmin Connect → Menu → Settings → Notifications → App Notifications → switch on Calisthenics Anatomy. (Another watch: the same in its own app.)',
              // Where these two are differs between HyperOS versions: the search and App info find them on all.
              'A Xiaomi, Redmi or POCO phone may close Garmin Connect in the background, and then nothing reaches the watch. To keep it running, search the phone’s Settings for “autostart” and switch it on for Garmin Connect.',
              'Then hold the Garmin Connect icon → App\u00a0info → Battery\u00a0saver (or Power) → No\u00a0restrictions.',
              'On the watch: hold the middle-left button → Watch Settings → Connectivity → Phone → Notifications → Status: On.',
              'In the same place, choose the longest Timeout: the Done button then stays on the watch’s screen for more of a set.',
              'Recording an activity meanwhile? Then the watch’s Focus Modes decide whether notifications come through.',
            ]}
          />
        </Disclosure>
      ) : null}
      {buzz ? <Hint text="Keep the session open on the phone: it pauses when you lock the screen or leave the app." /> : null}
    </Card>
  );
}

// ─── The sensor ─────────────────────────────────────────────────────────────────────────

const ENDED: Record<Exclude<LinkEnd, 'off' | 'lost'>, string> = {
  'no heart rate': 'Connected, but it shares no heart rate. Switch on Broadcast Heart Rate on the watch, then try again.',
  refused: 'It turned the connection down. It may be connected to another phone or app.',
  timeout: 'It didn’t answer. Keep it close and try again.',
  failed: 'That didn’t work. Keep it close and try again.',
};

function HeartCard() {
  const mine = useWatchSettings((s) => s.sensor);
  const state = useSensor((s) => s);
  const bpm = currentBpm(state, useNow(state.bpm !== null));
  const [blocked, setBlocked] = useState(false);
  const find = () => void findSensors().then((p) => setBlocked(p === 'blocked'));
  const allow = () => void allowBluetooth().then((p) => setBlocked(p === 'blocked'));
  /** Nothing to follow yet, or on the way to another one: the list. */
  const choosing = state.sensor === null && state.phase !== 'idle';
  const sensor = state.sensor ?? (choosing ? null : mine);
  const searching = state.phase === 'searching';
  const list = state.found.length ? state.found : state.connected;

  return (
    <Card className="gap-3 bg-ink-900">
      <Header
        icon="heart-outline"
        title="Heart rate"
        right={
          state.phase === 'connected' ? (
            <Text accessibilityLabel={bpm ? `${bpm} beats per minute` : 'No reading'} className="text-2xl font-bold tabular-nums text-fg">
              {bpm ?? '–'}
              <Text className="text-xs font-semibold text-fg-faint"> bpm</Text>
            </Text>
          ) : null
        }
      />
      {state.blocked === 'unsupported' ? (
        <Notice text="This phone has no Bluetooth Low Energy, which heart-rate sensors use." />
      ) : state.blocked === 'off' ? (
        <Notice text="Bluetooth is off.">
          <Action label="Turn it on" onPress={turnOnBluetooth} />
        </Notice>
      ) : state.blocked === 'denied' ? (
        <Notice text="To look for your watch, the app needs Android’s “Nearby devices” permission.">
          <Action label={blocked ? 'Open settings' : 'Allow'} onPress={blocked ? openSettings : allow} />
        </Notice>
      ) : choosing ? (
        <>
          {searching ? <Busy text={state.found.length ? 'Tap yours. Still looking for more…' : 'Looking for sensors nearby…'} /> : null}
          {!searching && !list.length ? <Text className="text-sm leading-5 text-fg-muted">No sensor found. Is the broadcast running on the watch?</Text> : null}
          {!state.found.length && list.length ? (
            <Text className="text-sm leading-5 text-fg-muted">Nothing is broadcasting a heart rate yet. If your watch is one of these, tap it — it may work without:</Text>
          ) : null}
          {list.map((s) => (
            <SensorRow key={s.id} sensor={s} sure={!!state.found.length} />
          ))}
          <View className="flex-row flex-wrap gap-2.5">
            {searching ? null : <Action label="Search again" onPress={find} />}
            {/* The one used before is still remembered. */}
            {mine ? <Action label={`Back to ${nameOf(mine)}`} onPress={followChosen} quiet /> : null}
          </View>
        </>
      ) : sensor ? (
        <>
          {state.phase === 'connected' ? (
            <View className="flex-row items-center gap-2">
              <Icon name="checkmark-circle" size={16} color={toneHex.mob} />
              <Text className="flex-1 text-sm text-fg">{nameOf(sensor)}</Text>
            </View>
          ) : state.phase === 'away' ? (
            <Text className="text-sm leading-5 text-fg-muted">
              {state.why && state.why !== 'lost' && state.why !== 'off' ? ENDED[state.why] : `${nameOf(sensor)} isn’t in range, or its broadcast is off.`}
            </Text>
          ) : (
            <Busy text={state.phase === 'connecting' ? `Connecting to ${nameOf(sensor)}…` : `Looking for ${nameOf(sensor)}…`} />
          )}
          <View className="flex-row flex-wrap gap-2.5">
            {state.phase === 'away' ? <Action label="Search again" onPress={searchAgain} /> : null}
            <Action label="Use another one" onPress={find} quiet />
            {mine ? <Action label="Forget it" onPress={forgetSensor} quiet /> : null}
          </View>
        </>
      ) : (
        <>
          <Text className="text-sm leading-5 text-fg-muted">
            See your heart rate during sessions and how it went afterwards. Works with a watch that broadcasts it, or any Bluetooth chest strap.
          </Text>
          <Action label="Find my watch or strap" onPress={find} main />
        </>
      )}
      <Disclosure title="How to switch it on (Garmin)">
        <View className="gap-3">
          <Steps
            steps={[
              'Hold the middle-left button → Watch Settings → Health & Wellness → Wrist Heart Rate → Broadcast Heart Rate. (Shortcut: hold the upper-left button and pick it there.)',
              'Press the upper-right button to start, then search here.',
              'Recording an activity too? Switch on Broadcast Heart Rate in that activity’s settings: it then starts and ends with it.',
            ]}
          />
          <Hint text="Fenix 8 not found? Many of them send it over ANT+ only, which phones can’t receive: the Bluetooth sign on the broadcast screen stays grey. Starting a Virtual Run on the watch usually gets it going." />
        </View>
      </Disclosure>
      <Hint text="On the wrist, trust the numbers in the rests: gripping a bar or bending the wrist throws them off. A chest strap reads well all the time." />
    </Card>
  );
}

const nameOf = (s: Sensor): string => s.name?.trim() || `Sensor ${s.id.slice(-5)}`;

function SensorRow({ sensor, sure }: { sensor: Sensor; sure: boolean }) {
  return (
    <Pressable
      onPress={() => pickSensor(sensor)}
      accessibilityRole="button"
      accessibilityLabel={`Use ${nameOf(sensor)}`}
      className="flex-row items-center gap-3 rounded-xl border border-ink-600 bg-ink-850 px-3.5 py-3 active:opacity-70"
    >
      <Icon name={sure ? 'heart' : 'bluetooth-outline'} size={16} color={palette.fg.muted} />
      <Text className="flex-1 text-sm font-semibold text-fg">{nameOf(sensor)}</Text>
      <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
    </Pressable>
  );
}

// ─── Longer rests ───────────────────────────────────────────────────────────────────────

function RestCard() {
  const under = useWatchSettings((s) => s.restUnder);
  return (
    <Card className="gap-3 bg-ink-900">
      <Header icon="hourglass-outline" title="Rest until you’ve recovered" />
      <Text className="text-sm leading-5 text-fg-muted">A rest goes on until your heart rate is under this — two minutes longer at most, and you can always skip it.</Text>
      <View className="flex-row flex-wrap gap-2">
        {REST_LIMITS.map((bpm) => (
          <Chip
            key={bpm}
            label={bpm ? String(bpm) : 'Off'}
            tone="stab"
            selected={under === bpm}
            onPress={() => setWatch({ restUnder: bpm })}
            accessibilityLabel={bpm ? `Rest until under ${bpm} beats per minute` : 'Rests as planned'}
          />
        ))}
      </View>
    </Card>
  );
}

// ─── Parts ──────────────────────────────────────────────────────────────────────────────

function Header({ icon, title, right }: { icon: IconName; title: string; right?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <Icon name={icon} size={18} color={palette.fg.DEFAULT} />
      <Text accessibilityRole="header" className="flex-1 text-base font-bold text-fg">
        {title}
      </Text>
      {right}
    </View>
  );
}

function Action({ label, onPress, main, quiet }: { label: string; onPress: () => void; main?: boolean; quiet?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      className={cx('items-center rounded-full border px-4 py-2 active:opacity-70', main ? 'border-stab bg-stab py-3' : quiet ? 'border-ink-600' : 'border-stab/50 bg-stab/10')}
    >
      <Text className={cx('font-semibold', main ? 'text-base text-ink-950' : quiet ? 'text-xs text-fg-muted' : 'text-xs text-stab')}>{label}</Text>
    </Pressable>
  );
}

function Notice({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <View className="gap-2.5 rounded-xl border border-caution/40 bg-caution/10 p-3">
      <Text className="text-sm leading-5 text-fg">{text}</Text>
      {children ? <View className="flex-row">{children}</View> : null}
    </View>
  );
}

function Busy({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <ActivityIndicator size="small" color={palette.stab.DEFAULT} />
      <Text className="flex-1 text-sm text-fg-muted">{text}</Text>
    </View>
  );
}

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <View className="gap-2">
      {steps.map((s, i) => (
        <View key={s} className="flex-row gap-2.5">
          <Text className="w-4 text-xs font-bold leading-5 text-fg-faint">{i + 1}</Text>
          <Text className="flex-1 text-sm leading-5 text-fg-muted">{s}</Text>
        </View>
      ))}
    </View>
  );
}

function Hint({ text }: { text: string }) {
  return <Text className="text-xs leading-4 text-fg-faint">{text}</Text>;
}
