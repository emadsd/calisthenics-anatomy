/**
 * The heart-rate sensor for the screens: `useSensor` is what they show, and while one of them needs it
 * (`useSensorConnection`) the chosen sensor stays connected. The rules are in ./sensorLink; here they meet the real
 * Bluetooth, the clock and the saved choice.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { askForBluetooth, heartRateSensor, type Permission } from '@/lib/heartRateSensor';
import { setWatch, useWatchSettings } from '@/store/useWatchSettings';
import { STALE_MS } from './heart';
import { NO_SENSOR, createSensorLink, type Sensor, type SensorState } from './sensorLink';

/** Heart rate needs the installed Android app. */
export const sensorSupported = heartRateSensor !== null;

export const useSensor = create<SensorState>()(() => NO_SENSOR);

const link =
  heartRateSensor &&
  createSensorLink(
    heartRateSensor,
    {
      now: () => Date.now(),
      later: (ms, work) => {
        const timer = setTimeout(work, ms);
        return () => clearTimeout(timer);
      },
    },
    (state) => {
      useSensor.setState(state);
      if (state.phase === 'connected' && state.sensor) remember(state.sensor);
    },
  );
if (heartRateSensor && link) {
  heartRateSensor.addListener('onAdapter', link.onAdapter);
  heartRateSensor.addListener('onFound', link.onFound);
  heartRateSensor.addListener('onScanFailed', link.onScanFailed);
  heartRateSensor.addListener('onLink', link.onLink);
  heartRateSensor.addListener('onReading', link.onReading);
}

/** A sensor becomes "yours" once it has really connected — and again when its address or name has changed. */
function remember(sensor: Sensor): void {
  const { sensor: known } = useWatchSettings.getState();
  if (known?.id !== sensor.id || known.name !== sensor.name) setWatch({ sensor });
}

// ─── Who needs it ───────────────────────────────────────────────────────────────────────

/** Screens that need the sensor now. It's let go a moment after the last one, so going from one to the next keeps it. */
let holders = 0;
let lettingGo: ReturnType<typeof setTimeout> | undefined;
const LET_GO_MS = 3000;

/** Goes (back) to the chosen sensor; without one, or with nobody needing it, to nothing. */
export function followChosen(): void {
  const { sensor } = useWatchSettings.getState();
  if (sensor && holders) link?.follow(sensor);
  else link?.stop();
}

/** Keeps the chosen sensor connected while this screen is open. */
export function useSensorConnection(): void {
  const ready = useWatchSettings((s) => s.ready);
  useEffect(() => {
    if (!ready || !link || !heartRateSensor) return;
    const sensor = heartRateSensor;
    clearTimeout(lettingGo);
    holders += 1;
    if (useWatchSettings.getState().sensor) followChosen();
    // Back from the phone's settings, where the permission or Bluetooth may have been switched on.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && useSensor.getState().blocked && sensor.getState() === 'on') link.retry();
    });
    return () => {
      sub.remove();
      holders -= 1;
      if (!holders) lettingGo = setTimeout(() => link.stop(), LET_GO_MS);
    };
  }, [ready]);
}

/** The heart rate now, or null when there's no recent reading. */
export function currentBpm({ bpm, at }: SensorState, now: number): number | null {
  return bpm !== null && now - at < STALE_MS ? bpm : null;
}

// ─── Choosing one ───────────────────────────────────────────────────────────────────────

/** Asks for the permission, if it's missing. */
const askIfNeeded = async (): Promise<Permission> => {
  if (!heartRateSensor) return 'denied';
  return heartRateSensor.getState() === 'denied' ? askForBluetooth(heartRateSensor) : 'granted';
};

/** Looks for every sensor nearby. Without the permission it does so too: the state then says that it's missing. */
export async function findSensors(): Promise<Permission> {
  const permission = await askIfNeeded();
  link?.choose();
  return permission;
}
/** The search was stopped by a missing permission: asks for it and goes on. */
export async function allowBluetooth(): Promise<Permission> {
  const permission = await askIfNeeded();
  link?.retry();
  return permission;
}
/** Leaving the list without picking one: back to the sensor used before. */
export function stopChoosing(): void {
  const { sensor, phase } = useSensor.getState();
  if (sensor === null && phase !== 'idle') followChosen();
}
export const pickSensor = (sensor: Sensor): void => link?.pick(sensor);
export const searchAgain = (): void => link?.retry();
export const turnOnBluetooth = (): void => void heartRateSensor?.turnOn().catch(() => undefined);

/** Disconnects and forgets the sensor. */
export function forgetSensor(): void {
  setWatch({ sensor: null });
  link?.stop();
}
