/**
 * Contact sheets of the exercise demos: one row per drill, one frame per key pose, with the cue under each frame.
 *
 *   npm run demo:sheets                     every drill → demo-sheets/demos-all-<n>.svg
 *   npm run demo:sheets -- couch,90_90      only drills whose id contains one of the fragments
 *
 * Writes SVG (open it in any browser). If `rsvg-convert` is installed (librsvg), a PNG is written next to it.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dataset } from '../src/data';
import { DEMOS, TEST_DEMOS } from '../src/data/seed/demos';
import { cueAt, drawFrame, frameAt, frameView, keyTimes, prepareClip, svgItems } from '../src/demo';
import type { DemoSpec, Tone } from '../src/demo';
import { categoryTone } from '../src/theme/semantic';

const OUT_DIR = 'demo-sheets';
const PER_SHEET = 8;
const CELL: [number, number] = [210, 158];

interface Row {
  label: string;
  spec: DemoSpec;
  tone: Tone;
}

/** The demo draws in the three drill colours only (red release · green mobility · cyan stability). */
const demoTone = (t: string): Tone => (t === 'mob' || t === 'stab' ? t : 'pain');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function sheetSvg(rows: Row[]): string {
  const [cw, ch] = CELL;
  const clips = rows.map((r) => prepareClip(r.spec));
  const cols = Math.max(1, ...clips.map((c) => keyTimes(c).length));
  const rowH = ch + 34;
  const W = cw * cols + 8;
  const H = rowH * rows.length + 8;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui, sans-serif">`,
    `<rect width="${W}" height="${H}" fill="#05070B"/>`,
  ];
  rows.forEach((row, ri) => {
    const clip = clips[ri]!;
    const view = frameView(clip, cw / ch);
    const y = 4 + ri * rowH;
    parts.push(`<text x="6" y="${y + 14}" fill="#E9EEF5" font-size="13" font-weight="bold">${esc(row.label)}</text>`);
    keyTimes(clip).forEach((t, ci) => {
      const items = drawFrame(clip, frameAt(clip, t), view, t, row.tone);
      const x = 4 + ci * cw;
      const paths = svgItems(items, `r${ri}c${ci}g`);
      parts.push(
        `<svg x="${x}" y="${y + 20}" width="${cw - 4}" height="${ch}" viewBox="${view.x} ${view.y} ${view.w} ${view.h}">` +
          `<rect x="${view.x}" y="${view.y}" width="${view.w}" height="${view.h}" fill="#0A0E15"/>${paths}</svg>`,
      );
      const caption = `${t.toFixed(1)} s · ${cueAt(clip, t) ?? ''}`;
      const fits = caption.length <= 38 ? caption : `${caption.slice(0, 37)}…`;
      parts.push(`<text x="${x + 4}" y="${y + 20 + ch + 11}" fill="#A3AFC0" font-size="10">${esc(fits)}</text>`);
    });
  });
  parts.push('</svg>');
  return parts.join('');
}

function hasRsvg(): boolean {
  try {
    execFileSync('rsvg-convert', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const filter = process.argv[2]?.split(',').filter(Boolean);
const wanted = (id: string) => !filter || filter.some((f) => id.includes(f));
const rows: Row[] = [
  ...dataset.exercises
    .filter((e) => DEMOS[e.id] && wanted(e.id))
    .map((e) => ({ label: `${e.name} (${e.id})`, spec: DEMOS[e.id]!, tone: demoTone(categoryTone[e.category]) })),
  // Guided check: movement questions (red, they hunt for pain) and self-tests (cyan).
  ...dataset.provocations.filter((t) => TEST_DEMOS[t.id] && wanted(t.id)).map((t) => ({ label: `${t.name} (${t.id})`, spec: TEST_DEMOS[t.id]!, tone: 'pain' as Tone })),
  ...dataset.assessments.filter((a) => TEST_DEMOS[a.id] && wanted(a.id)).map((a) => ({ label: `${a.name} (${a.id})`, spec: TEST_DEMOS[a.id]!, tone: 'stab' as Tone })),
];

if (!rows.length) {
  console.error(filter ? `No drill id contains ${filter.join(' or ')}.` : 'No demos found.');
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const png = hasRsvg();
for (let i = 0; i < rows.length; i += PER_SHEET) {
  const base = `${OUT_DIR}/demos-${filter ? 'some' : 'all'}-${i / PER_SHEET + 1}`;
  writeFileSync(`${base}.svg`, sheetSvg(rows.slice(i, i + PER_SHEET)));
  if (png) execFileSync('rsvg-convert', ['-o', `${base}.png`, `${base}.svg`]);
  console.log(`${base}.svg${png ? ' (+ .png)' : ''}`);
}
console.log(`${rows.length} drill${rows.length === 1 ? '' : 's'}${png ? '' : ' · install librsvg (rsvg-convert) for PNGs'}`);
