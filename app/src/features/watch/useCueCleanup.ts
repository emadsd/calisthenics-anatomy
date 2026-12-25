/** For the root layout: takes away a cue that an earlier run of the app left behind — its buttons lead nowhere. */
import { useEffect } from 'react';
import { useWatchSettings } from '@/store/useWatchSettings';
import { clearLeftovers } from './notifications';

export function useCueCleanup(): void {
  // Only with the buzz on: nobody else has any, or needs the notification code loaded.
  const buzz = useWatchSettings((s) => s.ready && s.buzz);
  useEffect(() => {
    if (buzz) clearLeftovers();
  }, [buzz]);
}
