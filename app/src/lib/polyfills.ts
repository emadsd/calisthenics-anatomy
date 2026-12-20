/**
 * Hermes (React Native's JS engine) has no FinalizationRegistry / WeakRef, and three.js uses them.
 * Without these stand-ins the 3D view fails with "Property 'FinalizationRegistry' doesn't exist".
 * The stand-ins never collect anything: three still frees GPU memory through its own dispose() calls,
 * which AnatomyThreeScene makes. Import this before three.
 */
const g = globalThis as Record<string, unknown>;

if (typeof g.FinalizationRegistry === 'undefined') {
  g.FinalizationRegistry = class FinalizationRegistry<T> {
    constructor(_cleanup: (held: T) => void) {}
    register(_target: object, _held: T, _token?: object): void {}
    unregister(_token: object): boolean {
      return false;
    }
  };
}

if (typeof g.WeakRef === 'undefined') {
  g.WeakRef = class WeakRef<T extends object> {
    constructor(private readonly target: T) {}
    deref(): T {
      return this.target;
    }
  };
}

export {};
