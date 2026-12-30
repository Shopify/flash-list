/**
 * Stops a list that keeps re-measuring without getting anywhere.
 *
 * A layout pass that changes a size schedules another one synchronously, and a
 * size that never settles makes that chain endless until React throws "Maximum
 * update depth exceeded". Healthy lists also chain many passes while they draw
 * progressively, so only passes that add no rows to the render stack are
 * counted, and new data starts the count again.
 *
 * The count is cleared from a microtask because effects, passive ones included,
 * are flushed in between those synchronous renders. A microtask only runs once
 * React has finished the whole chain. A promise is used, not a timer, so that
 * tests with fake timers still see the count reset.
 */
export class LayoutPassGuard {
  // A pass can cost two React commits and React allows 50 nested updates.
  static readonly maxStalledPasses = 10;

  private stalledPasses = 0;
  private mostRendered = 0;
  private isResetScheduled = false;
  private data: unknown;

  countPass(renderedCount: number, data: unknown) {
    if (!this.isResetScheduled) {
      this.isResetScheduled = true;
      this.resetWhenIdle();
    }
    if (data !== this.data || renderedCount > this.mostRendered) {
      this.data = data;
      this.mostRendered = renderedCount;
      this.stalledPasses = 0;
    } else {
      this.stalledPasses++;
    }
  }

  private async resetWhenIdle() {
    await Promise.resolve();
    this.stalledPasses = 0;
    this.mostRendered = 0;
    this.isResetScheduled = false;
  }

  /** False once the chain is too long to ask for another pass. */
  canMeasureAgain() {
    return this.stalledPasses <= LayoutPassGuard.maxStalledPasses;
  }

  /** One pass beyond the limit still commits, so the list is shown. */
  canCommit() {
    return this.stalledPasses <= LayoutPassGuard.maxStalledPasses + 1;
  }
}
