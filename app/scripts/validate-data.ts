/**
 * CI gate for content: `npm run validate:data`
 * Prints integrity errors/warnings plus the Mode A ranking for every pain zone (content QA).
 * Exits with code 1 when there are errors.
 */
import { buildAnatomy } from '../src/anatomy3d/bundle';
import { atlasSourceHash } from '../src/anatomy3d/atlas/importer';
import { ATLAS } from '../src/anatomy3d/generated/atlas';
import { PACKED_SCENE } from '../src/anatomy3d/generated/scene';
import { sceneSourceHash } from '../src/anatomy3d/pack';
import { validateBundle } from '../src/anatomy3d/validateScene';
import { anatomy, dataset, validateDataset, validateStrength, validateVersions } from '../src/data';

const report = validateDataset(dataset);
// Every muscle shows how to strengthen it (a drill, or why it isn't a strength target).
for (const message of validateStrength(dataset)) report.errors.push({ level: 'error', path: 'src/data/seed/strength', message });
// "Do it with": what each version is called is what it needs.
for (const message of validateVersions(dataset)) report.errors.push({ level: 'error', path: 'src/data/seed/versions.ts', message });
// 3D checks: every structure meshes, every trigger-point marker lands on its own muscle, and the
// shipped (pre-generated) scene matches the current content.
for (const issue of validateBundle(dataset, buildAnatomy(dataset, { occlusion: false }))) {
  (issue.level === 'error' ? report.errors : report.warnings).push(issue);
}
if (!PACKED_SCENE || PACKED_SCENE.sourceHash !== sceneSourceHash(dataset)) {
  report.errors.push({
    level: 'error',
    path: 'src/anatomy3d/generated/scene.ts',
    message: 'the generated 3D scene is stale — run `npm run build:scene`',
  });
}

if (ATLAS && ATLAS.sourceHash !== atlasSourceHash(dataset)) {
  report.errors.push({
    level: 'error',
    path: 'src/anatomy3d/generated/atlas.ts',
    message: 'the imported anatomy atlas was built for older content — run `npm run import:atlas -- <export dir>` again',
  });
}

console.log(`Dataset v${dataset.version}`);
console.log(
  `  ${dataset.structures.length} structures · ${dataset.triggerPoints.length} trigger points · ` +
    `${dataset.painZones.length} pain zones · ${dataset.kineticLinks.length} kinetic links · ` +
    `${dataset.exercises.length} exercises · ${dataset.skills.length} skills · ${dataset.redFlags.length} red flags`,
);

for (const issue of [...report.errors, ...report.warnings]) {
  console.log(`  ${issue.level === 'error' ? '✖' : '⚠'} ${issue.path}: ${issue.message}`);
}

console.log('\nMode A — "Where does it hurt?" rankings');
for (const zone of dataset.painZones) {
  const sources = anatomy.referralSources(zone.id);
  const line = sources
    .map((s) => `${s.tier === 'primary' ? '●' : '○'} ${s.structure.name} (${s.triggerPoints.map((t) => t.code).join('/')})`)
    .join('  ');
  console.log(`  ${zone.name.padEnd(28)} ${line || '—'}`);
}

console.log('\nKinetic chains');
for (const s of dataset.structures.filter((x) => x.coverage === 'full')) {
  const chain = anatomy.kineticChain(s.id);
  const fmt = (n: (typeof chain.upstream)[number]) => `${n.other.name} [${n.otherState}${n.loop ? ' ↻' : ''}]`;
  console.log(`  ${s.name}`);
  console.log(`    ↑ upstream:   ${chain.upstream.map(fmt).join(', ') || '—'}`);
  console.log(`    ↓ downstream: ${chain.downstream.map(fmt).join(', ') || '—'}`);
  console.log(`    ⚑ red flags:  ${anatomy.redFlagsFor(s.id).map((f) => f.id).join(', ')}`);
}

console.log(`\n${report.errors.length} error(s), ${report.warnings.length} warning(s)`);
// Typed without @types/node so the app's tsconfig doesn't need Node typings.
(globalThis as unknown as { process?: { exit(code: number): void } }).process?.exit(report.errors.length ? 1 : 0);
