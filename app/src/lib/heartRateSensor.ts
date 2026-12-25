/**
 * Bluetooth heart-rate sensors through the app's own Android module (modules/heart-rate-sensor). Null where that
 * isn't built in — Expo Go, iOS, the web preview — and everything about heart rate then stays out of the way.
 */
import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid } from 'react-native';
import type { Radio, RadioEvents } from '@/features/watch/sensorLink';

export interface HeartRateSensor extends Radio {
  /** What Android has to be asked for: "Nearby devices", or location on Android 11 and earlier. */
  permissions: string[];
  /** Android's "Turn on Bluetooth?" question. */
  turnOn(): Promise<boolean>;
  addListener<E extends keyof RadioEvents>(event: E, listener: RadioEvents[E]): { remove(): void };
}

export const heartRateSensor: HeartRateSensor | null = requireOptionalNativeModule<HeartRateSensor>('HeartRateSensor');

/** blocked = Android won't ask any more: only the app's page in the phone's settings helps */
export type Permission = 'granted' | 'denied' | 'blocked';

/** Asks for what the sensor needs; answers at once when it was allowed before. */
export async function askForBluetooth(sensor: HeartRateSensor): Promise<Permission> {
  try {
    const answers: string[] = Object.values(await PermissionsAndroid.requestMultiple(sensor.permissions as Parameters<typeof PermissionsAndroid.requestMultiple>[0]));
    if (answers.every((a) => a === 'granted')) return 'granted';
    return answers.includes('never_ask_again') ? 'blocked' : 'denied';
  } catch {
    return 'denied';
  }
}
