/**
 * Exit-report QA (src/lib/appExits.ts): which of Android's exit records a launch reports, and how each reads.
 * Run: npm run check:exits
 */
import { EXIT_REASONS, FIRST_LOOK_BACK_DAYS, MAX_REPORTS, describeExit, newExits, reportedMark, type AppExit } from '../src/lib/appExits';

const errors: string[] = [];
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks += 1;
  if (!ok) errors.push(msg);
};

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 30, 12, 0, 0);
const exit = (over: Partial<AppExit>): AppExit => ({
  timestamp: NOW - DAY,
  reason: 3,
  status: 0,
  importance: 400,
  pssKb: 655_360,
  rssKb: 900_000,
  description: null,
  processName: 'com.calisthenicsanatomy.app',
  ...over,
});

// Which records are new.
const kill = exit({ reason: 2, status: 9, importance: 100, timestamp: NOW - 2 * DAY, description: 'kill by powerkeeper' });
const lowMem = exit({ timestamp: NOW - 1 * DAY });
const update = exit({ reason: 16, timestamp: NOW - 3 * DAY });
const self = exit({ reason: 1, timestamp: NOW - 4 * DAY });
const old = exit({ reason: 2, timestamp: NOW - (FIRST_LOOK_BACK_DAYS + 1) * DAY });
const all = [update, old, kill, self, lowMem];

const first = newExits(all, null, NOW);
check(first.length === 2, `first launch reports the kill and the low-memory end, got ${first.length}`);
check(first[0] === lowMem && first[1] === kill, 'newest first');
check(!first.includes(update) && !first.includes(self), 'an update or the app closing itself is not reported');
check(!first.includes(old), `nothing older than ${FIRST_LOOK_BACK_DAYS} days on the first launch`);

const mark = reportedMark(all, null);
check(mark === lowMem.timestamp, 'the mark is the newest record');
check(newExits(all, mark, NOW).length === 0, 'the next launch reports nothing twice');
check(reportedMark([], mark) === mark, 'no records keep the mark');
check(reportedMark([], null) === null, 'no records and no mark stay unmarked');

const later = exit({ reason: 6, timestamp: NOW - 1000 });
const second = newExits([...all, later], mark, NOW);
check(second.length === 1 && second[0] === later, 'only an end after the mark is new');

const many = Array.from({ length: 12 }, (_, i) => exit({ timestamp: NOW - (i + 1) * 60_000 }));
check(newExits(many, null, NOW).length === MAX_REPORTS, `at most ${MAX_REPORTS} reports a launch`);
check(newExits([exit({ timestamp: Number.NaN })], null, NOW).length === 0, 'a record without a time is skipped');
check(reportedMark([exit({ timestamp: Number.NaN })], null) === null, 'a record without a time sets no mark');

// How they read.
const line = describeExit(kill, 'Version 1.3.0 · build 7');
check(line.startsWith('App ended: killed by a signal, on screen'), `cause first: ${line}`);
for (const part of ['status 9', 'PSS 640 MB', '"kill by powerkeeper"', 'at 2026-12-28T12:00:00.000Z', 'reported by Version 1.3.0 · build 7'])
  check(line.includes(part), `the line has "${part}": ${line}`);
check(describeExit(lowMem, null).startsWith('App ended: low memory, in the background'), 'low memory in the background');
check(!describeExit(lowMem, null).includes('status'), 'status 0 is left out');
check(describeExit(exit({ reason: 99, importance: 7, pssKb: 0, rssKb: 0 }), null).startsWith('App ended: reason 99, importance 7'), 'unknown codes stay readable');
check(!describeExit(exit({ pssKb: 0, rssKb: 0 }), null).includes('MB'), 'no memory figures when Android gives none');
check(describeExit(exit({ description: 'x'.repeat(500) }), null).length < 400, 'a long description is cut');
for (let r = 0; r <= 16; r++) check(!!EXIT_REASONS[r], `reason ${r} has words`);

for (const e of errors) console.error(`ERROR ${e}`);
console.log(`exits: ${checks} checks · ${errors.length} errors`);
if (errors.length) process.exit(1);
