import * as Haptics from 'expo-haptics';

/** Light selection tick. Fire-and-forget; silently ignored where haptics are unavailable (web). */
export function tapFeedback(): void {
  Haptics.selectionAsync().catch(() => undefined);
}

/** Countdown tick (3 · 2 · 1). */
export function tickFeedback(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/** A timer ran out / a set is done — felt without looking at the phone. */
export function doneFeedback(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
