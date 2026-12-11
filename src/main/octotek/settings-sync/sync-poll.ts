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

/**
 * A safety net against any sync loop: at most `limit` trips to the account in `windowMs`. A loop
 * once used up the login service's daily requests within hours; this caps one computer at a few
 * an hour more than normal use needs.
 */
export class SyncBudget {
  private times: number[] = []

  constructor(
    private readonly now: () => number,
    private readonly limit = 20,
    private readonly windowMs = 10 * 60_000
  ) {}

  /** Counts a trip; false once the window's budget is spent. */
  take(): boolean {
    const now = this.now()
    this.times = this.times.filter((at) => now - at < this.windowMs)
    if (this.times.length >= this.limit) {
      return false
    }
    this.times.push(now)
    return true
  }
}
