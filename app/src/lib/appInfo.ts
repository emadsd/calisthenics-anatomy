/**
 * Which build is installed: "Version 1.1.0 · build 12". EAS gives every build its own number (eas.json,
 * `autoIncrement`), and crash reports carry the same one, so a crash or a screenshot leads to one build — and
 * from there to its commit. Read defensively, like src/lib/report.ts: null in the web preview.
 */
interface Installed {
  nativeApplicationVersion?: string | null;
  nativeBuildVersion?: string | null;
}

function installed(): Installed {
  try {
    return (require('expo-application') as Installed | undefined) ?? {};
  } catch {
    return {};
  }
}

const { nativeApplicationVersion: version, nativeBuildVersion: build } = installed();

export const appVersion: string | null = version ? `Version ${version}${build ? ` · build ${build}` : ''}` : null;
