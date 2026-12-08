import { SAMPLE_TRACE } from './concept-visuals'
import type { LessonDraft } from './lesson-build'
import type { Snippet } from './types'

/** A hand-written lesson that shows what Mentor makes, before any agent has run. */
export const SAMPLE_SNIPPET: Omit<Snippet, 'id' | 'capturedAt'> = {
  workspaceId: null,
  file: 'sample/src/api/fetch-with-retry.ts',
  language: 'typescript',
  agent: 'claude',
  source: 'tool',
  code: `export async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
  let lastError: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url)
      if (response.status < 500) return response
      lastError = new Error(\`Server error \${response.status}\`)
    } catch (error) {
      lastError = error
    }
    if (attempt < attempts) {
      const delay = 2 ** attempt * 100 + Math.random() * 100
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  throw new Error(\`Gave up on \${url} after \${attempts} attempts\`, { cause: lastError })
}`
}

export const SAMPLE_DRAFT: LessonDraft = {
  lesson: {
    title: 'Retrying a request with exponential backoff',
    concepts: ['retry-backoff', 'async-await', 'try-catch', 'http-fetch'],
    predict: {
      question:
        'The server answers 404 on the first try. How many requests does `fetchWithRetry` make, and what does it return?',
      answer:
        'One request. Line 6 returns any response below 500 right away, so a 404 comes straight back to the caller. Only 5xx errors and network failures are retried.'
    },
    whatItDoes:
      'It calls `fetch` up to `attempts` times. A response below 500 is returned immediately; a server error (5xx) or a network failure is remembered and retried after a growing pause. If every attempt fails it throws one error that keeps the last failure as its `cause`.',
    whyThisWay:
      'Only some failures are worth retrying. A 404 or 400 will fail the same way every time, but a 503 or a dropped connection is often temporary. Waiting longer after each failure (about 200 ms, then 400 ms: the "exponential backoff") gives a struggling server room to recover, and the random extra delay ("jitter") stops many clients from retrying at the same instant. Keeping `cause` means the final error still explains what really went wrong.',
    steps: [
      {
        label: 'Try the request (lines 3-5)',
        detail:
          'The loop counts attempts from 1; `await fetch(url)` pauses this function until the response arrives.'
      },
      {
        label: 'Decide whether to retry (lines 6-7)',
        detail:
          'Anything below 500 is a real answer and is returned. A 5xx becomes `lastError` and the loop continues.'
      },
      {
        label: 'Remember network failures (lines 8-10)',
        detail:
          '`fetch` throws when there is no response at all (offline, DNS, reset); the catch stores it instead of crashing.'
      },
      {
        label: 'Back off before the next try (lines 11-13)',
        detail:
          'The delay doubles each attempt plus up to 100 ms of jitter; awaiting a Promise around `setTimeout` is how you sleep in async code.'
      },
      {
        label: 'Fail with context (line 16)',
        detail:
          'After the last attempt it throws one clear error and attaches the real failure as `cause`.'
      }
    ],
    pitfalls: [
      'Retrying requests that change data (a POST that charges a card) can do it twice; only retry idempotent requests or use an idempotency key.',
      'Without a cap on attempts or total time, a retry loop can hang a user-facing request for a long time.',
      '`fetch` does not throw on 4xx or 5xx, so code that only uses try/catch never sees server errors.'
    ],
    tryIt:
      'Change it so a `429 Too Many Requests` is also retried, and wait for the number of seconds in its `Retry-After` header when there is one.',
    alternatives:
      'Libraries such as `p-retry` or `ky` give you the same behavior with options for jitter and abort signals; hand-written loops are fine when you need only this.',
    visual: SAMPLE_TRACE
  },
  cards: [
    {
      kind: 'predict',
      conceptId: 'retry-backoff',
      prompt: 'The server answers 503 three times in a row. What does `fetchWithRetry(url)` do?',
      answer:
        'It makes three requests, waiting about 200-300 ms then 400-500 ms between them, and then throws "Gave up on … after 3 attempts" with the 503 error as `cause`.'
    },
    {
      kind: 'explain',
      conceptId: 'try-catch',
      prompt: 'Why is a 404 returned to the caller instead of retried?',
      answer:
        'A 404 is a definite answer: the resource does not exist, and asking again will not change that. Retries are for temporary failures such as 5xx errors and dropped connections.'
    },
    {
      kind: 'spot-bug',
      conceptId: 'async-await',
      prompt: 'What goes wrong if line 13 is written without `await`?',
      answer:
        'The loop would not wait at all: all attempts would fire back to back, defeating the backoff. The Promise would be created and ignored.',
      code: 'new Promise((resolve) => setTimeout(resolve, delay))'
    }
  ],
  newConcepts: []
}
