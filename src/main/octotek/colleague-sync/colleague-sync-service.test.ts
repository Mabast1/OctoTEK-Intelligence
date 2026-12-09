import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ColleagueSnapshot } from '../../../shared/octotek/colleague-sync-snapshot'
import { OctotekColleagueSync } from './colleague-sync-service'
import type { ColleagueHost } from './colleague-sync-types'

type Row = { syncId: string; updatedAt: number; deleted: boolean; hash: string; data: unknown }
const ENDPOINT = 'https://login.test/v1/octotek/colleagues'

function fakeServer() {
  const rows = new Map<string, Row>()
  const fetch = async (url: string, init: RequestInit) => {
    const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
    if (url === ENDPOINT) {
      return send(200, { colleagues: [...rows.values()].map(({ data: _d, ...rest }) => rest) })
    }
    const syncId = decodeURIComponent(url.slice(ENDPOINT.length + 1))
    const current = rows.get(syncId)
    if (init.method !== 'PUT') {
      return current ? send(200, current) : send(404, { error: 'not_found' })
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the body is what the client under test sends, in this shape.
    const body = JSON.parse(String(init.body)) as Omit<Row, 'syncId'>
    if (current && current.updatedAt >= body.updatedAt) {
      return send(409, { error: 'stale', current })
    }
    const saved = { syncId, ...body, data: body.deleted ? null : body.data }
    rows.set(syncId, saved)
    return send(200, saved)
  }
  return { rows, fetch }
}

const snapshot = (name: string, soul: string): ColleagueSnapshot => ({
  v: 1,
  name,
  agent: 'claude',
  avatar: 'mascot:A1',
  role: 'Designer',
  roleColor: 'pink',
  soul,
  skills: [{ path: 'review/SKILL.md', text: `# Review for ${name}` }]
})

function computer(server: ReturnType<typeof fakeServer>, clock: { t: number }) {
  const bots = new Map<string, ColleagueSnapshot>()
  let next = 0
  let ready = true
  const broken = new Set<string>()
  let roleShown: string | undefined
  const host: ColleagueHost = {
    ready: () => ready,
    list: () => (ready ? [...bots].map(([botId, s]) => ({ botId, name: s.name })) : []),
    read: async (botId) => {
      if (broken.has(botId)) {
        throw new Error('unsupported imagePng')
      }
      const found = bots.get(botId)
      return found ? { ...found, ...(roleShown ? { roleShown } : {}) } : null
    },
    create: async (s) => {
      const botId = `bot-${(next += 1)}`
      bots.set(botId, structuredClone(s))
      return botId
    },
    apply: async (botId, s) => {
      bots.set(botId, structuredClone(s))
    },
    remove: async (botId) => {
      bots.delete(botId)
    }
  }
  const sync = new OctotekColleagueSync({
    statePath: join(mkdtempSync(join(tmpdir(), 'octotek-colleagues-')), 'state.json'),
    fetch: server.fetch,
    host,
    isEnabled: () => true,
    now: () => clock.t,
    getAccount: async () => ({
      userId: 'user-1',
      endpoint: ENDPOINT,
      withAccessToken: async (operation) => ({ value: await operation('token') })
    })
  })
  return {
    bots,
    sync,
    setReady: (value: boolean) => {
      ready = value
    },
    add: (s: ColleagueSnapshot) => {
      const botId = `bot-${(next += 1)}`
      bots.set(botId, s)
      return botId
    },
    showRole: (value: string) => {
      roleShown = value
    },
    breakBot: (botId: string, value: boolean) => {
      if (value) {
        broken.add(botId)
      } else {
        broken.delete(botId)
      }
    }
  }
}

describe('colleague sync', () => {
  it('carries colleagues, their edits and removals between computers', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, clock)
    const b = computer(server, clock)
    a.add(snapshot('Echo', 'I review designs.'))

    expect(await a.sync.sync()).toBe('updated')
    expect(await b.sync.sync()).toBe('updated')
    expect([...b.bots.values()]).toEqual([snapshot('Echo', 'I review designs.')])

    // Nothing changed: no writes either way.
    expect(await a.sync.sync()).toBe('in-sync')
    expect(await b.sync.sync()).toBe('in-sync')

    clock.t = 2000
    const [bId] = [...b.bots.keys()]
    b.bots.set(bId, { ...snapshot('Echo', 'I review designs and copy.'), roleColor: 'blue' })
    await b.sync.sync()
    await a.sync.sync()
    expect([...a.bots.values()][0]).toMatchObject({
      soul: 'I review designs and copy.',
      roleColor: 'blue'
    })

    clock.t = 3000
    a.bots.clear()
    await a.sync.sync()
    await b.sync.sync()
    expect(b.bots.size).toBe(0)
    expect([...server.rows.values()][0]).toMatchObject({ deleted: true, data: null })
  })

  it('sends back the badge shown here when the account copy came from an older build', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const old = computer(server, clock)
    old.add(snapshot('Mark', 'I am the CTO.'))
    await old.sync.sync()

    const fresh = computer(server, clock)
    fresh.showRole('CTO')
    clock.t = 2000
    await fresh.sync.sync()
    expect([...server.rows.values()][0].data).toMatchObject({ roleShown: 'CTO' })
  })

  it('adopts a same-named colleague on a new computer instead of making a second one', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, clock)
    a.add(snapshot('Echo', 'From the account.'))
    await a.sync.sync()

    const b = computer(server, clock)
    b.add(snapshot('echo', 'Made here before signing in.'))
    await b.sync.sync()
    expect(b.bots.size).toBe(1)
    expect([...b.bots.values()][0].soul).toBe('From the account.')
    expect(server.rows.size).toBe(1)
  })

  it('never reads bots that are off or not loaded as removed', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, clock)
    a.add(snapshot('Echo', 'Still here.'))
    await a.sync.sync()

    a.setReady(false)
    expect(await a.sync.sync()).toBe('waiting')
    expect([...server.rows.values()][0].deleted).toBe(false)
  })

  it('keeps a colleague it cannot read, reports it, and still syncs the rest', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, clock)
    const markId = a.add(snapshot('Mark', 'I lead engineering.'))
    a.add(snapshot('Echo', 'I review designs.'))
    await a.sync.sync()
    expect(server.rows.size).toBe(2)

    clock.t = 2000
    a.breakBot(markId, true)
    a.add(snapshot('Quinn', 'I test things.'))
    expect(await a.sync.sync()).toBe('updated')
    expect(server.rows.size).toBe(3)
    expect([...server.rows.values()].every((row) => !row.deleted)).toBe(true)
    expect(a.sync.getStatus().problems).toEqual([{ name: 'Mark', message: 'unsupported imagePng' }])
    expect(a.bots.has(markId)).toBe(true)
  })
})
