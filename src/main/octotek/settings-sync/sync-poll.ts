/** How a sync pass ended, as both sync services report it. */
export type SyncPollOutcome =
  | 'disabled'
  /** Not ready yet here (colleagues still loading): try again soon. */
  | 'waiting'
  | 'signed-out'
  | 'reconnect-required'
  | 'in-sync'
  | 'updated'
  | 'failed'

/**
 * The check for changes made on other computers: soon after something changed, then less and less
 * often while nothing does, and not at all once signed out, switched off or failing. App focus and
 * sign-in still sync, and any later pass starts the checks again.
 */
export class SyncPoll {
  private timer: ReturnType<typeof setTimeout> | null = null
  private delay: number

  constructor(
    private readonly run: () => unknown,
    private readonly baseMs: number,
    private readonly maxMs: number
  ) {
    this.delay = baseMs
  }

  settle(outcome: SyncPollOutcome): void {
    this.cancel()
    if (outcome === 'updated' || outcome === 'waiting') {
      this.delay = this.baseMs
    } else if (outcome === 'in-sync') {
      this.delay = Math.min(this.delay * 2, this.maxMs)
    } else {
      this.delay = this.baseMs
      return
    }
    this.timer = setTimeout(() => {
      this.timer = null
      void this.run()
    }, this.delay)
    this.timer.unref?.()
  }

  cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
}
