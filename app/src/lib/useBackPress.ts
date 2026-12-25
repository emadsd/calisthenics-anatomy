/**
 * Android's Back — the button, or a swipe from the edge of the screen — for a screen that must not simply
 * close. `gestureEnabled: false` stops iOS's swipe only: on Android the navigator pops the top screen on
 * every Back, unless a listener added after its own answers first, as this one does.
 *
 * The handler returns true when it dealt with Back, false to let the screen close as usual.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

export function useBackPress(handler: () => boolean): void {
  const latest = useRef(handler);
  latest.current = handler;
  // Only the screen on top answers: screens underneath stay mounted.
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => latest.current());
    return () => sub.remove();
  }, [focused]);
}
