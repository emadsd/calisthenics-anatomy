/**
 * Crash and error reporting through Expo Observe (expo-observe). Release builds send uncaught JS errors and
 * native crashes on their own once the library is installed; this adds errors the app catches and recovers
 * from (the root error screen, a 3D view that couldn't start). Loaded defensively: in Expo Go (no native
 * module) or the web preview, reporting is simply off.
 */
type Reporter = { reportError: (error: unknown) => void };

let reporter: Reporter | null | undefined;

function load(): Reporter | null {
  if (reporter !== undefined) return reporter;
  try {
    const mod = require('expo-observe') as { Observe?: Reporter } | undefined;
    reporter = mod?.Observe && typeof mod.Observe.reportError === 'function' ? mod.Observe : null;
  } catch {
    reporter = null;
  }
  return reporter;
}

/** Reports a handled error; never throws (and never changes the error it's given). */
export function reportError(error: unknown): void {
  try {
    load()?.reportError(error);
  } catch {
    // Reporting must never break the app.
  }
}
