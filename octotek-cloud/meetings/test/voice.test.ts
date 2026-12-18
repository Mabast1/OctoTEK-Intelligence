import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryKv } from '../src/kv'
import { isOwnerSpeaker } from '../src/owner'
import type { AccountSettings, ColleagueProfile, LiveEvent, Meeting } from '../src/types'
import { ANSWER_AFTER_QUIET_MS, ANSWER_QUESTION_AFTER_MS, VoiceDirector } from '../src/voice'
import { addressedTo, callsSomeone, isResume, mentions } from '../src/voice-addressing'
import { takeFirstClause, takeSentences } from '../src/voice-speech'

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
    // Longer names opening a line may be misheard by two letters.
    expect(
      addressedTo('osgo can you introduce yourself', [{ botId: 'b', name: 'Bosco' }])?.botId
    ).toBe('b')
    expect(addressedTo('also can you check', [{ botId: 'b', name: 'Bosco' }])).toBeNull()
    expect(addressedTo('Miso, can you remove yourself from the meeting', team)?.intent).toBe(
      'leave'
    )
    expect(addressedTo('Miso, please drop off now', team)?.intent).toBe('leave')
    expect(addressedTo('Miso, can you drop off the notes later?', team)?.intent).toBe('ask')
    // Short names must be heard exactly.
    expect(addressedTo('Hey Al, thoughts?', [{ botId: 'b', name: 'Ali' }])).toBeNull()
  })
})

describe('isResume', () => {
  it('hears a short ask to go on, by name or not, but not ordinary talk', () => {
    expect(addressedTo('Nova, go on', [NOVA])?.intent).toBe('resume')
    expect(addressedTo('Nova, sorry, go ahead', [NOVA])?.intent).toBe('resume')
    expect(addressedTo('Nova, you can continue', [NOVA])?.intent).toBe('resume')
    expect(addressedTo('Nova, go', [NOVA])?.intent).toBe('leave')
    expect(isResume('okay, keep going')).toBe(true)
    expect(isResume('what were you saying?')).toBe(true)
    expect(isResume("let's go ahead with the launch")).toBe(false)
    expect(isResume('continue the rollout next week')).toBe(false)
    expect(mentions('Nova wait', 'Nova')).toBe(true)
    expect(mentions('the nova launch slipped', 'Nova')).toBe(true)
    expect(mentions('we should ship it', 'Nova')).toBe(false)
  })
})

describe('callsSomeone', () => {
  it('hears a line that calls an unknown name and asks something, not ordinary talk', () => {
    expect(callsSomeone('oscar can you stop', ['Mabast'])).toBe(true)
    expect(callsSomeone('okay oscar could you read that again', [])).toBe(true)
    expect(callsSomeone('we can do that tomorrow', [])).toBe(false)
    expect(callsSomeone('Sam can you send the deck', ['Sam Lee'])).toBe(false)
  })
})

describe('takeFirstClause', () => {
  it('cuts the first long enough clause so the voice can start, and keeps the rest', () => {
    expect(takeFirstClause('Sure, the deck went out Friday, and Sam has it')).toEqual({
      clause: 'Sure, the deck went out Friday,',
      rest: 'and Sam has it'
    })
    expect(takeFirstClause('Yes, so')).toBeNull()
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

  function setup(
    speaking: ColleagueProfile['speaking'] = 'addressed',
    checks = false,
    answers: ColleagueProfile['answers'] = 'owner',
    lookupAfterMs = 0,
    name = NOVA.name
  ) {
    vi.useFakeTimers()
    const meeting = {
      id: 'm1',
      title: 'Weekly',
      state: 'in_call',
      people: ['Sam Lee', 'Alex'],
      colleagues: [{ botId: 'bot-nova', state: 'in_call', primary: true, attempts: 0 }]
    } as unknown as Meeting
    const nova = {
      ...NOVA,
      name,
      role: 'Designer',
      soul: '',
      speaking,
      answers
    } as unknown as ColleagueProfile
    const sent: LiveEvent[] = []
    const spoken: string[] = []
    const asked: {
      question: string
      maybe: boolean
      resume?: { question: string; said: string }
    }[] = []
    let release: () => void = () => {}
    const director = new VoiceDirector({
      now: () => Date.now(),
      productName: 'Pintella™',
      reply: async (input, hooks, signal) => {
        asked.push({
          question: input.question,
          maybe: input.maybe ?? false,
          ...(input.resume ? { resume: input.resume } : {})
        })
        // Not meant for it: stays quiet, as the real writer does on SKIP.
        if (input.maybe && !input.question.includes('?')) {
          return
        }
        await hooks.onSentence(`About ${input.question}.`)
        if (checks && hooks.lookup) {
          if (lookupAfterMs) {
            await new Promise((resolve) => setTimeout(resolve, lookupAfterMs))
          }
          hooks.onChecking()
          if (signal.aborted) {
            return
          }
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
        request.purpose === 'brief'
          ? 'Sam has standup at 9 tomorrow.'
          : new Promise<string>((resolve, reject) => {
              release = () => resolve(`Found ${request.request}.`)
              signal.addEventListener('abort', () => reject(new Error('aborted')))
            }),
      speak: async () => new Uint8Array([1, 2, 3]).buffer,
      meeting: async () => meeting,
      colleague: async () => nova,
      settings: async () =>
        ({ ownerName: 'Sam', ownerEmails: [], handle: 'sam', timeZone: 'UTC' }) as AccountSettings,
      transcript: async () => [],
      addSpokenLine: async (_m, _b, _n, text) => void spoken.push(text),
      leave: async () => {},
      send: (_m, event) => void sent.push(event),
      keepAlive: () => {},
      store: new MemoryKv(),
      log: () => {}
    })
    return { director, sent, spoken, asked, finish: () => release() }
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
  })

  it('stops at its name mid-answer, takes the new request, and picks the old answer up on "go on"', async () => {
    const { director, sent, spoken, asked, finish } = setup()
    const says = () => sent.filter((event) => event.type === 'say').map((event) => event.text)
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_QUESTION_AFTER_MS + 10)
    expect(says()).toEqual(['About Nova, what is the plan?.'])
    // The first sentence plays out, then its name alone cuts it off before the next one.
    await vi.advanceTimersByTimeAsync(4_000)
    director.partial('m1', 'Sam', 'Nova')
    expect(sent.at(-2)).toEqual({ type: 'hush', botId: 'bot-nova' })
    // It keeps writing silently: nothing more is voiced, and only what was heard is in the notes.
    finish()
    await vi.advanceTimersByTimeAsync(10)
    expect(says()).toHaveLength(1)
    expect(spoken).toEqual(['About Nova, what is the plan?.'])

    // The new request is answered.
    await director.heard('m1', 'Sam', 'Nova, who is on the call?')
    await vi.advanceTimersByTimeAsync(ANSWER_QUESTION_AFTER_MS + 10)
    expect(says().at(-1)).toBe('About Nova, who is on the call?.')
    finish()
    await vi.advanceTimersByTimeAsync(8_000)

    // "Go on" resumes exactly where it stopped, without writing it again.
    const before = asked.length
    await director.heard('m1', 'Sam', 'okay go on')
    await vi.advanceTimersByTimeAsync(10)
    expect(says().at(-1)).toBe('And one more thing.')
    expect(asked).toHaveLength(before)
    // Picked up once: a second "go on" has nothing left to resume.
    await vi.advanceTimersByTimeAsync(4_000)
    const count = says().length
    await director.heard('m1', 'Sam', 'go on')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(says().slice(count)).not.toContain('And one more thing.')
  })

  it('repeats the sentence it was cut off in, and writes the rest anew if it never finished', async () => {
    const { director, sent, asked } = setup('addressed', true, 'owner', 500)
    const says = () => sent.filter((event) => event.type === 'say').map((event) => event.text)
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_QUESTION_AFTER_MS + 10)
    // Cut off mid-sentence, before its lookup: the lookup is dropped, nothing was heard.
    director.partial('m1', 'Alex', 'sorry one second')
    await vi.advanceTimersByTimeAsync(10)
    expect(sent.some((event) => event.type === 'voice' && event.state === 'checking')).toBe(false)

    // Asked to go on before it finished writing: it waits for the rest, then goes on.
    const going = director.heard('m1', 'Sam', 'Nova, continue')
    await vi.advanceTimersByTimeAsync(600)
    await going
    await vi.advanceTimersByTimeAsync(10)
    expect(asked.at(-1)?.resume).toEqual({ question: 'Nova, what is the plan?', said: '' })
    expect(says().at(-1)).toBe('About Nova, continue.')
  })

  it('replays a real call: stops on "stop", misheard names and talk over it, and goes on when asked', async () => {
    const { director, sent, spoken, finish } = setup('addressed', false, 'owner', 0, 'Bosco')
    const says = () => sent.filter((event) => event.type === 'say').map((event) => event.text)
    const hushes = () => sent.filter((event) => event.type === 'hush').length
    const intro = 'About hey bosco can you introduce yourself.'
    await director.heard('m1', 'Sam', 'hey bosco can you introduce yourself')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    finish()
    await vi.advanceTimersByTimeAsync(10)
    expect(says()).toEqual([intro, 'And one more thing.'])
    // Written in full but still playing: a bare "stop" from the owner cuts it off at once.
    await vi.advanceTimersByTimeAsync(1_000)
    director.partial('m1', 'Sam', 'stop')
    expect(hushes()).toBe(1)
    await director.heard('m1', 'Sam', 'stop talking')
    await director.heard('m1', 'Sam', 'stop talking bosco stop talking')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 3)
    expect(says()).toHaveLength(2)
    expect(spoken).toEqual([])

    // "Bosco continue": the sentence it was cut off in, then the rest, nothing written anew.
    await director.heard('m1', 'Sam', 'bosco continue')
    await vi.advanceTimersByTimeAsync(10)
    expect(says().slice(2)).toEqual([intro, 'And one more thing.'])

    // Its name misheard as "Oscar", said over it: it stops, and "can you stop" gets no answer.
    await vi.advanceTimersByTimeAsync(1_000)
    const before = hushes()
    director.partial('m1', 'Sam', 'oscar can')
    expect(hushes()).toBe(before + 1)
    await director.heard('m1', 'Sam', 'oscar can you stop')
    await director.heard('m1', 'Sam', 'osco stop')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 3)
    expect(says()).toHaveLength(4)

    // One long run-on line that ends in "Bosco, continue" picks it up again.
    await director.heard(
      'm1',
      'Sam',
      'last concan can you stop talking posco can you stop talking bosco continue'
    )
    await vi.advanceTimersByTimeAsync(10)
    expect(says().slice(4)).toEqual([intro, 'And one more thing.'])
  })

  it('treats what its owner says after talking over it as meant for it', async () => {
    const { director, sent, asked, finish } = setup()
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_QUESTION_AFTER_MS + 10)
    finish()
    await vi.advanceTimersByTimeAsync(1_000)
    // Owner known from the first line: two words over it are enough.
    director.partial('m1', 'Sam', 'actually wait')
    expect(sent.some((event) => event.type === 'hush')).toBe(true)
    await director.heard('m1', 'Sam', 'actually make it shorter')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(asked.at(-1)).toEqual({ question: 'actually make it shorter', maybe: false })
  })

  it('lets only its owner make it go on', async () => {
    const { director, sent, finish } = setup()
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_QUESTION_AFTER_MS + 10)
    director.partial('m1', 'Alex', 'hang on a sec')
    finish()
    await vi.advanceTimersByTimeAsync(10)
    const count = sent.filter((event) => event.type === 'say').length
    await director.heard('m1', 'Alex', 'go on')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(sent.filter((event) => event.type === 'say')).toHaveLength(count)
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
    // Noted once its last words have played out.
    await vi.advanceTimersByTimeAsync(4_500)
    expect(spoken).toEqual(['About Nova, what is the plan?. Found the plan.'])
  })

  it('keeps answering follow-ups without its name, and stays quiet for talk not meant for it', async () => {
    const { director, sent, asked, finish } = setup('addressed', true, 'anyone')
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    finish()
    await vi.advanceTimersByTimeAsync(6_500)
    expect(sent.at(-1)).toEqual({ type: 'voice', botId: 'bot-nova', state: 'idle' })

    // A minute later, no name: still part of the conversation.
    await vi.advanceTimersByTimeAsync(60_000)
    await director.heard('m1', 'Sam', 'what happened to the octopus?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    finish()
    await vi.advanceTimersByTimeAsync(5_000)
    await director.heard('m1', 'Alex', 'I can take that one.')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(asked).toEqual([
      { question: 'Nova, what is the plan?', maybe: false },
      { question: 'what happened to the octopus?', maybe: false },
      { question: 'I can take that one.', maybe: true }
    ])
    const says = sent.filter((event) => event.type === 'say').map((event) => event.text)
    expect(says.at(-1)).toBe('Found the plan.')
    expect(says).toHaveLength(4)

    // Long after the last word, a bare question is the room's again.
    await vi.advanceTimersByTimeAsync(120_000)
    await director.heard('m1', 'Sam', 'what is for lunch?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 2)
    expect(asked).toHaveLength(3)
  })

  it('answers a question asked while it is still checking right after, without dropping either', async () => {
    const { director, sent, asked, finish } = setup('addressed', true)
    await director.heard('m1', 'Sam', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    expect(sent.at(-1)).toEqual({ type: 'voice', botId: 'bot-nova', state: 'checking' })
    await vi.advanceTimersByTimeAsync(5_000)
    await director.heard('m1', 'Sam', 'can you take a look at what we spoke about last?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 2)
    expect(sent.some((event) => event.type === 'hush')).toBe(false)
    expect(asked).toHaveLength(1)
    finish()
    // The next answer starts once the found answer has played out, never over it.
    await vi.advanceTimersByTimeAsync(3_500)
    expect(asked.map((entry) => entry.question)).toEqual([
      'Nova, what is the plan?',
      'can you take a look at what we spoke about last?'
    ])
    finish()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(sent.filter((event) => event.type === 'say').map((event) => event.text)).toEqual([
      'About Nova, what is the plan?.',
      'Found the plan.',
      'About can you take a look at what we spoke about last?.',
      'Found the plan.'
    ])
  })

  it('answers only its owner unless set to answer anyone', async () => {
    const { director, sent, asked, finish } = setup('addressed', true)
    await director.heard('m1', 'Alex', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS * 2)
    expect(asked).toEqual([])
    expect(sent).toEqual([])
    await director.heard('m1', 'Sam Lee', 'Nova, what is the plan?')
    await vi.advanceTimersByTimeAsync(ANSWER_AFTER_QUIET_MS + 10)
    finish()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(asked.map((entry) => entry.question)).toEqual(['Nova, what is the plan?'])
    // Anyone may still tell it to be quiet.
    await director.heard('m1', 'Alex', 'Nova, stop talking')
    expect(sent.at(-1)).toEqual({ type: 'voice', botId: 'bot-nova', state: 'idle' })
  })
})

describe('isOwnerSpeaker', () => {
  const hints = { ownerName: 'Mabast N', claimed: [], remembered: [], people: [] as string[] }

  it('knows the owner by full name, a lone first name, or a name they claimed', () => {
    expect(isOwnerSpeaker('Mabast N', hints)).toBe(true)
    expect(isOwnerSpeaker('mabast (OctoTEK)', hints)).toBe(true)
    expect(isOwnerSpeaker('Sam', hints)).toBe(false)
    // Two people named Mabast: a first name alone is not enough.
    expect(isOwnerSpeaker('Mabast', { ...hints, people: ['Mabast', 'Mabast Ali'] })).toBe(false)
    expect(isOwnerSpeaker('Mabast N', { ...hints, people: ['Mabast N', 'Mabast Ali'] })).toBe(true)
    expect(isOwnerSpeaker("Mabast's iPhone", { ...hints, remembered: ["Mabast's iPhone"] })).toBe(
      true
    )
    expect(isOwnerSpeaker('Boardroom', { ...hints, claimed: ['Boardroom'] })).toBe(true)
    // Once they pointed themselves out, nobody else passes on their name alone.
    expect(isOwnerSpeaker('Mabast N', { ...hints, claimed: ['Boardroom'] })).toBe(false)
  })
})
