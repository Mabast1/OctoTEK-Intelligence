import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ColleagueProfile, LiveEvent, Meeting } from '../src/types'
import { ANSWER_AFTER_QUIET_MS, VoiceDirector } from '../src/voice'
import { addressedTo } from '../src/voice-addressing'
import { takeSentences } from '../src/voice-speech'

const NOVA = { botId: 'bot-nova', name: 'Nova' }
const MISO = { botId: 'bot-miso', name: 'Miso' }

describe('addressedTo', () => {
  it('hears a name that opens or closes the line, misheard by a letter, but not one in passing', () => {
    const team = [NOVA, MISO]
    expect(addressedTo('Hey Nova, what did we decide?', team)).toEqual({
      botId: 'bot-nova',
      intent: 'ask'
    })
    expect(addressedTo('What do you think, Meso?', team)?.botId).toBe('bot-miso')
    expect(addressedTo('okay mi so can you recap', team)?.botId).toBe('bot-miso')
    expect(addressedTo('Nova sent the deck this morning to everyone', team)).toBeNull()
    expect(addressedTo('Nova can you recap', team)?.botId).toBe('bot-nova')
    expect(addressedTo('I think Nova sent the deck this morning', team)).toBeNull()
    expect(addressedTo('Miso, you can leave now', team)?.intent).toBe('leave')
    expect(addressedTo('Miso, stop talking', team)?.intent).toBe('quiet')
    // Short names must be heard exactly.
    expect(addressedTo('Hey Al, thoughts?', [{ botId: 'b', name: 'Ali' }])).toBeNull()
  })
})

describe('takeSentences', () => {
  it('keeps every word exactly once and holds an unfinished sentence', () => {
    const text = 'Dr. Lee agreed. We ship on Friday! Pricing stays at 3.5 percent, and'
    const first = takeSentences(text, false)
    expect(first.sentences).toEqual(['Dr. Lee agreed.', 'We ship on Friday!'])
    expect(first.rest).toBe('Pricing stays at 3.5 percent, and')
    expect(takeSentences(`${first.rest} that is it.`, true).sentences).toEqual([
      'Pricing stays at 3.5 percent, and that is it.'
    ])
  })
})

describe('VoiceDirector', () => {
  afterEach(() => vi.useRealTimers())

  function setup(speaking: ColleagueProfile['speaking'] = 'addressed', checks = false) {
    vi.useFakeTimers()
    const meeting = {
      id: 'm1',
      title: 'Weekly',
      state: 'in_call',
      people: ['Sam'],
      colleagues: [{ botId: 'bot-nova', state: 'in_call', primary: true, attempts: 0 }]
    } as unknown as Meeting
    const nova = { ...NOVA, role: 'Designer', soul: '', speaking } as unknown as ColleagueProfile
    const sent: LiveEvent[] = []
    const spoken: string[] = []
    let release: () => void = () => {}
    const director = new VoiceDirector({
      now: () => Date.now(),
      productName: 'Pintella™',
      reply: async (input, hooks, signal) => {
        await hooks.onSentence(`About ${input.question}.`)
        if (checks && hooks.lookup) {
          hooks.onChecking()
          await hooks.onSentence(await hooks.lookup('the plan', signal))
          return
        }
        await new Promise<void>((resolve) => {
          release = resolve
          signal.addEventListener('abort', () => resolve())
        })
        await hooks.onSentence('And one more thing.')
      },
      desktop: () => async (request, signal) =>
        new Promise<string>((resolve, reject) => {
          release = () => resolve(`Found ${request.request}.`)
          signal.addEventListener('abort', () => reject(new Error('aborted')))
        }),
      speak: async () => new Uint8Array([1, 2, 3]).buffer,
      meeting: async () => meeting,
      colleague: async () => nova,
      settings: async () => undefined,
      transcript: async () => [],
      addSpokenLine: async (_m, _b, _n, text) => void spoken.push(text),
      leave: async () => {},
      send: (_m, event) => void sent.push(event),
      keepAlive: () => {},
      log: () => {}
    })
    return { director, sent, spoken, finish: () => release() }
  }

  it('answers only after the speaker pauses, and stops when someone talks over it', async () => {
    const { director, sent, spoken } = setup()
    await director.heard('m1', 'Sam', 'Nova,')
    await director.heard('m1', 'Sam', 'what is the plan?')
    director.partial('m1', 'Sam', 'and')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS - 100)
    expect(sent.some((event) => event.type === 'say')).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    const says = sent.filter((event) => event.type === 'say')
    expect(says.map((event) => event.text)).toEqual(['About Nova, what is the plan?.'])

    director.partial('m1', 'Sam', 'wait hold on')
    await vi.advanceTimersByTimeAsync(10)
    expect(sent.at(-2)).toEqual({ type: 'hush', botId: 'bot-nova' })
    expect(sent.filter((event) => event.type === 'say')).toHaveLength(1)
    expect(spoken).toEqual(['About Nova, what is the plan?.'])
  })

  it('stays silent when its owner set it to listen only', async () => {
    const { director, sent } = setup('off')
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 2)
    expect(sent).toEqual([])
  })

  it('keeps checking while the room talks, then answers with what it found', async () => {
    const { director, sent, spoken, finish } = setup('addressed', true)
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(sent.at(-1)).toEqual({ type: 'voice', botId: 'bot-nova', state: 'checking' })
    // Long enough for the first sentence to be over, then the room keeps talking.
    await vi.advanceTimersByTimeAsync(5_000)
    director.partial('m1', 'Sam', 'meanwhile let us look at the budget')
    expect(sent.some((event) => event.type === 'hush')).toBe(false)
    finish()
    await vi.advanceTimersByTimeAsync(10)
    expect(sent.filter((event) => event.type === 'say').map((event) => event.text)).toEqual([
      'About Nova, what is the plan?.',
      'Found the plan.'
    ])
    expect(spoken).toEqual(['About Nova, what is the plan?. Found the plan.'])
  })
})
