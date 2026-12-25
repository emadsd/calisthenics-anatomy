/**
 * The connection to one heart-rate sensor: looking for it, connecting, and finding it again when it drops out. Pure:
 * the Bluetooth module (src/lib/heartRateSensor.ts) and the clock are passed in, so scripts/check-watch.ts can put it
 * through every case in Node.
 *
 * It only ever connects to the sensor it was given. In a gym there may be ten others in range.
 */
import { parseHeartRate } from './heart';

/** off = Bluetooth is switched off · denied = the permission is missing */
export type BluetoothState = 'unsupported' | 'denied' | 'off' | 'on';

export interface Sensor {
  id: string;
  /** Sensors may announce themselves before they give a name. */
  name: string | null;
}

export type LinkEnd = 'timeout' | 'failed' | 'refused' | 'no heart rate' | 'lost' | 'off';

/** What the Bluetooth module can do; every call answers with the state it met. */
export interface Radio {
  getState(): BluetoothState;
  startScan(): Promise<BluetoothState>;
  stopScan(): Promise<unknown>;
  connectedDevices(): Promise<Sensor[]>;
  connect(id: string): Promise<BluetoothState>;
  disconnect(): Promise<unknown>;
}

/** What it reports. */
export interface RadioEvents {
  onAdapter: (e: { on: boolean }) => void;
  onFound: (e: Sensor) => void;
  onScanFailed: (e: { code: number }) => void;
  onLink: (e: { id: string; state: 'ready' | 'closed'; why?: LinkEnd }) => void;
  onReading: (e: { id: string; bytes: number[] }) => void;
}

export interface Clock {
  now(): number;
  /** Runs `work` after `ms`; returns a way to call it off. */
  later(ms: number, work: () => void): () => void;
}

export interface SensorState {
  /** away = the sensor wasn't found, or is gone */
  phase: 'idle' | 'searching' | 'connecting' | 'connected' | 'away';
  /** What stands in the way of looking at all. */
  blocked: Exclude<BluetoothState, 'on'> | null;
  /** The sensor being looked for, connected to or last tried. */
  sensor: Sensor | null;
  /** While choosing: sensors nearby … */
  found: Sensor[];
  /** … and, when there are none, devices the phone is connected to already. */
  connected: Sensor[];
  /** How the last attempt ended, unless it went well. */
  why: LinkEnd | null;
  /** The latest reading, and when it came. */
  bpm: number | null;
  at: number;
}

export const NO_SENSOR: SensorState = { phase: 'idle', blocked: null, sensor: null, found: [], connected: [], why: null, bpm: null, at: 0 };

/** How long one search lasts, and the break before the next one (only for a sensor that was there before). */
export const SEARCH_MS = 60_000;
export const BREAK_MS = 30_000;
/** Nothing found by then: a watch may share its heart rate with a phone it's connected to without announcing it. */
export const OFFER_CONNECTED_MS = 8_000;
/** Attempts to connect in a row before it takes a break. */
const TRIES = 3;
/** An app that starts looking more than five times in 30 s is ignored by Android, without a word. */
const SCAN_WINDOW_MS = 30_000;
const SCANS_PER_WINDOW = 4;
const SCANNING_TOO_OFTEN = 6;

type Wanted = { kind: 'nothing' } | { kind: 'choice' } | { kind: 'sensor'; sensor: Sensor };

export interface SensorLink extends RadioEvents {
  /** Stay connected to this sensor: find it, connect, and find it again when it's lost. */
  follow(sensor: Sensor): void;
  /** Look for every sensor nearby, to pick one. */
  choose(): void;
  /** Connect to one of those found, and follow it from then on. */
  pick(sensor: Sensor): void;
  /** Look again after "not found" or a missing permission. */
  retry(): void;
  stop(): void;
}

export function createSensorLink(radio: Radio, clock: Clock, publish: (state: SensorState) => void): SensorLink {
  let state = NO_SENSOR;
  let wanted: Wanted = { kind: 'nothing' };
  let timers: (() => void)[] = [];
  /** Answers from the module that arrive after things have moved on are dropped: each step gets a new number. */
  let turn = 0;
  let scanStarts: number[] = [];
  let tries = 0;
  /** It was connected since `follow`: worth looking for again and again. */
  let wasThere = false;
  /** Connecting without having seen it announce itself, because the phone is connected to it anyway. */
  let direct = false;
  /** That didn't work: it has to announce itself. */
  let noDirect = false;

  const set = (patch: Partial<SensorState>) => {
    state = { ...state, ...patch };
    publish(state);
  };
  const nextTurn = (): number => {
    timers.forEach((cancel) => cancel());
    timers = [];
    return ++turn;
  };
  const later = (ms: number, work: () => void) => {
    const mine = turn;
    timers.push(clock.later(ms, () => mine === turn && work()));
  };
  /** Waits for the module's answer, if nothing else has happened by then. */
  const answered = <T,>(call: Promise<T>, then: (value: T) => void, failed: () => void = () => undefined) => {
    const mine = turn;
    call.then(
      (value) => mine === turn && then(value),
      () => mine === turn && failed(),
    );
  };
  const quietly = (call: Promise<unknown>) => void call.catch(() => undefined);

  const block = (why: Exclude<BluetoothState, 'on'>) => {
    nextTurn();
    set({ phase: 'away', blocked: why, bpm: null });
  };

  const search = () => {
    nextTurn();
    const bluetooth = radio.getState();
    if (bluetooth !== 'on') return block(bluetooth);
    set({ phase: 'searching', blocked: null, bpm: null, ...(wanted.kind === 'sensor' ? { sensor: wanted.sensor } : {}) });
    const now = clock.now();
    scanStarts = scanStarts.filter((t) => now - t < SCAN_WINDOW_MS);
    const oldest = scanStarts[scanStarts.length - SCANS_PER_WINDOW];
    if (oldest === undefined) scan();
    else later(oldest + SCAN_WINDOW_MS - now, scan);
  };

  const scan = () => {
    scanStarts.push(clock.now());
    answered(radio.startScan(), (met) => met !== 'on' && block(met), () => giveUp('failed'));
    later(SEARCH_MS, () => giveUp(null));
    if (wanted.kind === 'choice') {
      later(OFFER_CONNECTED_MS, () => {
        if (!state.found.length) answered(radio.connectedDevices(), (connected) => !state.found.length && set({ connected }));
      });
    } else if (wanted.kind === 'sensor' && !noDirect) {
      const { sensor } = wanted;
      answered(radio.connectedDevices(), (list) => {
        if (list.some((d) => d.id === sensor.id)) connect(sensor, true);
      });
    }
  };

  /** Ends a search. A sensor that was there before is looked for again after a break; another one waits for the user. */
  const giveUp = (why: LinkEnd | null) => {
    nextTurn();
    quietly(radio.stopScan());
    set({ phase: 'away', why, bpm: null });
    if (wanted.kind === 'sensor' && wasThere) later(BREAK_MS, search);
  };

  const connect = (sensor: Sensor, isDirect = false) => {
    nextTurn();
    direct = isDirect;
    set({ phase: 'connecting', blocked: null, sensor, why: null, bpm: null });
    answered(radio.connect(sensor.id), (met) => met !== 'on' && block(met), () => ended('failed'));
  };

  const arrived = () => {
    nextTurn();
    wasThere = true;
    tries = 0;
    set({ phase: 'connected', blocked: null, why: null });
  };

  const ended = (why: LinkEnd) => {
    nextTurn();
    if (wanted.kind !== 'sensor') return set({ phase: 'idle', bpm: null });
    set({ why, bpm: null });
    if (why === 'off') return block('off');
    if (why === 'lost') return search();
    if (direct) {
      // Connected for its own app only. It may still announce itself.
      noDirect = true;
      return search();
    }
    if (why === 'no heart rate' || why === 'refused') return set({ phase: 'away' });
    tries += 1;
    if (tries < TRIES) {
      set({ phase: 'searching' });
      return later(1000, search);
    }
    tries = 0;
    giveUp(why);
  };

  const start = (next: Wanted) => {
    wanted = next;
    tries = 0;
    wasThere = false;
    direct = false;
    noDirect = false;
  };
  const isCurrent = (id: string): boolean => (state.phase === 'connecting' || state.phase === 'connected') && state.sensor?.id === id;

  return {
    follow(sensor) {
      if (wanted.kind === 'sensor' && wanted.sensor.id === sensor.id && !state.blocked && state.phase !== 'away' && state.phase !== 'idle') return;
      start({ kind: 'sensor', sensor });
      set({ found: [], connected: [], why: null });
      search();
    },
    choose() {
      // Whatever was connected lets go: it announces itself again and shows up in the list.
      if (state.phase === 'connecting' || state.phase === 'connected') quietly(radio.disconnect());
      start({ kind: 'choice' });
      set({ sensor: null, found: [], connected: [], why: null });
      search();
    },
    pick(sensor) {
      start({ kind: 'sensor', sensor });
      connect(sensor);
    },
    retry() {
      tries = 0;
      noDirect = false;
      if (wanted.kind === 'choice') set({ found: [], connected: [] });
      if (wanted.kind !== 'nothing') {
        set({ why: null });
        search();
      }
    },
    stop() {
      nextTurn();
      start({ kind: 'nothing' });
      quietly(radio.stopScan());
      quietly(radio.disconnect());
      set(NO_SENSOR);
    },

    onAdapter({ on }) {
      if (wanted.kind === 'nothing') return;
      if (on) search();
      else block('off');
    },
    onFound(sensor) {
      if (state.phase !== 'searching') return;
      if (wanted.kind === 'choice') {
        // One that comes again (now with its name) keeps its place in the list.
        const known = state.found.some((f) => f.id === sensor.id);
        set({ found: known ? state.found.map((f) => (f.id === sensor.id ? sensor : f)) : [...state.found, sensor], connected: [] });
      } else if (wanted.kind === 'sensor') {
        const { id, name } = wanted.sensor;
        // Many sensors change their address now and then; their name stays.
        if (sensor.id !== id && (name === null || sensor.name !== name)) return;
        wanted = { kind: 'sensor', sensor: { id: sensor.id, name: sensor.name ?? name } };
        connect(wanted.sensor);
      }
    },
    onScanFailed({ code }) {
      if (state.phase !== 'searching') return;
      giveUp('failed');
      if (code === SCANNING_TOO_OFTEN) later(SCAN_WINDOW_MS, search);
    },
    onLink({ id, state: link, why }) {
      if (!isCurrent(id)) return;
      if (link === 'closed') ended(why ?? 'failed');
      else if (state.phase === 'connecting') arrived();
    },
    onReading({ id, bytes }) {
      if (!isCurrent(id)) return;
      if (state.phase === 'connecting') arrived();
      const bpm = parseHeartRate(bytes);
      set({ bpm, at: bpm === null ? state.at : clock.now() });
    },
  };
}
