import type { Card, Grade } from './types'

const DAY = 24 * 60 * 60 * 1000
const MINUTE = 60 * 1000
const MIN_EASE = 1.3
const MAX_INTERVAL_DAYS = 180

/**
 * A small SM-2 style scheduler. Each successful recall pushes the next review further out
 * (spacing); a lapse brings the card back in ten minutes and lowers its ease.
 */
export function schedule(card: Card, grade: Grade, now: number): Card {
  let { ease, interval, reps, lapses } = card
  switch (grade) {
    case 'again':
      lapses += 1
      reps = 0
      interval = 0
      ease = Math.max(MIN_EASE, ease - 0.2)
      return { ...card, ease, interval, reps, lapses, due: now + 10 * MINUTE, lastReviewed: now }
    case 'hard':
      interval = reps === 0 ? 0.5 : Math.max(1, interval * 1.2)
      ease = Math.max(MIN_EASE, ease - 0.15)
      break
    case 'good':
      interval = reps === 0 ? 1 : reps === 1 ? 3 : interval * ease
      break
    case 'easy':
      interval = reps === 0 ? 3 : reps === 1 ? 6 : interval * ease * 1.3
      ease = ease + 0.15
      break
  }
  reps += 1
  interval = Math.min(MAX_INTERVAL_DAYS, Math.round(interval * 10) / 10)
  return { ...card, ease, interval, reps, lapses, due: now + interval * DAY, lastReviewed: now }
}

export function isCorrect(grade: Grade): boolean {
  return grade !== 'again'
}

export function dueCards(cards: readonly Card[], now: number): Card[] {
  return cards.filter((card) => card.due <= now).sort((a, b) => a.due - b.due)
}

export function nextDue(cards: readonly Card[], now: number): number | null {
  let next: number | null = null
  for (const card of cards) {
    if (card.due > now && (next === null || card.due < next)) {
      next = card.due
    }
  }
  return next
}

export function newCardFields(
  now: number,
  delayMs = 0
): Pick<Card, 'due' | 'interval' | 'ease' | 'reps' | 'lapses'> {
  return { due: now + delayMs, interval: 0, ease: 2.5, reps: 0, lapses: 0 }
}
