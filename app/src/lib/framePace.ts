/**
 * Keeps a 3D view in step with the phone's GPU. expo-gl takes a frame at once and draws it later, on a thread of its
 * own, and nothing says when. On a phone that draws slower than it is asked to, frames pile up: the picture falls
 * further and further behind, and closing the view has to wait until the whole pile is drawn, with the app standing
 * still. So now and then this waits for the last frame (no time at all when the phone keeps up), and a phone that is
 * late gets its next frame only when it is about ready for it: one on its way at most.
 */

/** One frame in so many is checked while all is well… */
const EVERY = 20;
/** …the first few, and this many after one that was late, every time. */
const WATCH = 8;
/** Waited longer than this for a frame (ms): it was late. Twice in a row: the phone is slow, not just starting up. */
const LATE_MS = 4;
/** Ask for the next frame this much early (ms): better a short wait here than a display frame missed. */
const EARLY_MS = 6;
/** Done in time: try a little faster. */
const FASTER = 0.8;
/** A longer gap than this between two display frames (ms) was a pause, not the display's own beat. */
const PAUSE_MS = 50;
/** No phone is asked to wait longer than this for its next frame (ms), whatever was measured. */
const LONGEST_MS = 1000;

export class FramePace {
  /** How long a frame takes this phone, from being asked for to being on the screen (ms); 0 while it keeps up. */
  private cost = 0;
  private asked = 0;
  private frames = 0;
  /** The last frame that was checked. */
  private checked = 0;
  private late = false;
  /** Frames still to check one by one. */
  private watch = WATCH;
  /** From one display frame to the next (ms). Whoever draws faster than this never falls behind. */
  private beat = 16;
  private last = 0;

  constructor(
    /** Comes back when everything asked for so far is drawn (`gl.flushEXP`). */
    private readonly settle: () => void,
    private readonly clock: () => number = Date.now,
  ) {}

  /** Time for another frame? To be asked at every display frame, before drawing. */
  ready(): boolean {
    const now = this.clock();
    const gap = now - this.last;
    this.last = now;
    if (gap > 0 && gap < PAUSE_MS) this.beat += (gap - this.beat) * 0.1;
    const since = now - this.asked;
    if (since >= 0 && since < this.cost - EARLY_MS) return false;
    if (this.frames !== this.checked && (this.watch || this.frames % EVERY === 0)) {
      this.checked = this.frames;
      this.settle();
      const done = this.clock();
      const took = done - this.asked;
      if (done - now > LATE_MS && took > this.beat) {
        if (this.late) this.cost = Math.min(took, LONGEST_MS);
        this.late = true;
        this.watch = WATCH;
      } else {
        this.late = false;
        if (this.watch) this.watch--;
        this.cost = this.cost * FASTER > this.beat ? this.cost * FASTER : 0;
      }
    }
    return true;
  }

  /** A frame has been asked for. */
  drew(): void {
    this.asked = this.clock();
    this.frames++;
  }
}
